// The content security policy in _headers blocks whatever it does not
// list, and a blocked script or font fails without an error on the page.
// These tests compare the policy with what each page loads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, globSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

const pages = globSync(['*.html', 'architectures/*.html', 'blog/*.html'], { cwd: root })
  .map((path) => ({ path, html: read(path) }));

const headers = Object.fromEntries(
  [...read('_headers').matchAll(/^ +([\w-]+): (.+)$/gm)].map(([, name, value]) => [name, value])
);

const policy = Object.fromEntries(
  headers['Content-Security-Policy'].split('; ').map((directive) => {
    const [name, ...sources] = directive.split(' ');
    return [name, sources];
  })
);

// Cloudflare adds its Web Analytics beacon to live pages, so no page in the
// repo loads it. The trailing slash matches the versioned path after it.
const ANALYTICS_BEACON = 'https://static.cloudflareinsights.com/beacon.min.js/';

// The site answers on several hosts, so only a relative URL is always 'self'.
const PAGE_ORIGIN = 'https://page.invalid';

function sourceOf(url) {
  const { origin, protocol } = new URL(url, PAGE_ORIGIN);
  if (protocol !== 'https:' && protocol !== 'http:') return protocol;
  return origin === PAGE_ORIGIN ? "'self'" : origin;
}

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']?([^"'\\s>]*)`, 'i'))?.[1];

const stylesheets = (html) => tags(html, 'link')
  .filter((tag) => attribute(tag, 'rel') === 'stylesheet')
  .map((tag) => attribute(tag, 'href'));

const loads = {
  'script-src': (html) => tags(html, 'script').map((tag) => attribute(tag, 'src')),
  'style-src': stylesheets,
  // A Google Fonts stylesheet loads its font files from a second host.
  'font-src': (html) => stylesheets(html)
    .filter((url) => sourceOf(url) === 'https://fonts.googleapis.com')
    .map(() => 'https://fonts.gstatic.com'),
  'img-src': (html) => [
    ...tags(html, 'img').map((tag) => attribute(tag, 'src')),
    ...tags(html, 'link').filter((tag) => attribute(tag, 'rel') === 'icon').map((tag) => attribute(tag, 'href')),
  ],
};

test('every response gets the security headers', () => {
  assert.match(read('_headers'), /^\/\*$/m);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.deepEqual(policy['frame-ancestors'], ["'none'"]);
  assert.ok(headers['Referrer-Policy']);
  assert.ok(headers['Permissions-Policy']);
  assert.ok(headers['Strict-Transport-Security']);
});

test('a URL maps to the source the browser checks', () => {
  assert.equal(sourceOf('/assets/theme.js'), "'self'");
  assert.equal(sourceOf('HTTPS://example.org/a.js'), 'https://example.org');
  assert.equal(sourceOf('//example.org/a.js'), 'https://example.org');
  assert.equal(sourceOf('data:text/javascript,1'), 'data:');
  assert.equal(sourceOf('https://miniforge.ai/assets/theme.js'), 'https://miniforge.ai');
});

test('scripts come only from the site and the analytics beacon', () => {
  assert.deepEqual(policy['default-src'], ["'none'"]);
  assert.deepEqual(policy['script-src'], ["'self'", ANALYTICS_BEACON]);
});

test('the analytics beacon can report to its own host', () => {
  assert.deepEqual(policy['connect-src'], ["'self'"]);
});

for (const { path, html } of pages) {
  test(`${path} loads only what the policy allows`, () => {
    for (const [directive, urlsIn] of Object.entries(loads)) {
      const allowed = policy[directive] ?? policy['default-src'];
      for (const url of urlsIn(html)) {
        assert.ok(url, `${directive}: inline script`);
        assert.ok(allowed.includes(sourceOf(url)), `${directive} does not allow ${url}`);
      }
    }
    assert.doesNotMatch(html, /<[^>]+\son\w+\s*=/i, 'inline event handler');
  });

  test(`${path} applies the saved theme`, () => {
    assert.match(html, /<script src="\/assets\/theme\.js"><\/script>/);
  });
}
