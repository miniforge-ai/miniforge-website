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

const sourceOf = (url) => (/^(https?:)?\/\//.test(url) ? new URL(url, 'https://miniforge.ai').origin : "'self'");
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

const loads = {
  'script-src': (html) => tags(html, 'script').map((tag) => attribute(tag, 'src')),
  'style-src': (html) => tags(html, 'link')
    .filter((tag) => attribute(tag, 'rel') === 'stylesheet')
    .map((tag) => attribute(tag, 'href')),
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

test('the policy does not allow inline scripts', () => {
  assert.deepEqual(policy['default-src'], ["'none'"]);
  assert.deepEqual(policy['script-src'], ["'self'"]);
});

for (const { path, html } of pages) {
  test(`${path} loads only what the policy allows`, () => {
    for (const [directive, urlsIn] of Object.entries(loads)) {
      for (const url of urlsIn(html)) {
        assert.ok(url, `${directive}: inline script`);
        assert.ok(policy[directive].includes(sourceOf(url)), `${directive} does not allow ${url}`);
      }
    }
    assert.doesNotMatch(html, /<[^>]+\son\w+=["']/, 'inline event handler');
  });

  test(`${path} applies the saved theme`, () => {
    assert.match(html, /<script src="\/assets\/theme\.js"><\/script>/);
  });
}
