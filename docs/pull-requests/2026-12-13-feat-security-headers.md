# feat: send security headers with every response

Base branch: `main`. Depends on: nothing.

## Overview

The site now sends a content security policy, `nosniff`, a referrer policy, a
permissions policy, a framing rule and HSTS. The inline theme scripts moved to
files, so the policy can block every inline script.

## Motivation

`curl -sI https://miniforge.ai` showed none of these headers. The site leads
with governance and security, and had no protection of its own against injected
scripts or framing.

## Changes in detail

1. `_headers`, new: Cloudflare Workers Static Assets adds these headers to
   every response. `.assetsignore` does not exclude the file.
2. `assets/theme.js`, new: applies the saved theme. It replaces an inline
   script that was repeated in 20 pages. It is a classic script, not a module:
   a module runs after the first paint, and the wrong theme would show first.
3. `assets/theme-toggle.js`, new: the theme button, as an ES module. It
   replaces an inline script that was repeated in 16 pages. The button's labels
   are now in the HTML, and the script finds it by `data-action`.
   It also updates the label before it saves the choice. When the browser
   blocks storage, saving fails, and the old button then named the wrong theme.
4. `scripts/build-posts.mjs` and `scripts/sync-diagrams.mjs`: emit the script
   tags instead of the inline scripts. The blog and ELI9 pages were regenerated
   by these scripts, not edited. Before the change, both scripts reproduced the
   committed pages exactly.
5. `scripts/security-headers.test.mjs`, new: `npm test` compares what each page
   loads with the policy.
6. `.wrangler` is ignored by git and left out of the deployed files. The README
   now suggests `npx wrangler dev`, which creates it.

## Decisions

1. **Files, not hashes, for the theme scripts.** A hash in `_headers` would
   break without an error when someone edits one of 20 copies.
2. **`'unsafe-inline'` stays for styles.** The ELI9 pages and the diagrams
   carry inline styles and are synced from another repo. Scripts do not get it.
3. **`data:` is allowed for images.** Chrome draws the fold arrows in its view
   of `feed.xml` with `data:` images, and every footer links to the feed.
4. **No `upgrade-insecure-requests`.** `http://miniforge.ai` answers without a
   redirect to HTTPS. On such a page this directive would turn module scripts
   into cross-origin requests, which fail.
5. **HSTS covers only the host that sends it, for one year.**
   `includeSubDomains` and `preload` affect other hosts, so they are left out.

## Testing plan

1. `npm test`: 43 tests. Deliberate breaks, such as an inline script, an
   `onclick` attribute and an unlisted font host, each failed a test.
2. Chrome, every page plus a 404, the feed and two diagrams opened directly:
   no policy violations and no console errors.
3. Theme button on four pages: it switches, saves, and survives a reload. The
   saved theme is applied on all 20 pages.
4. First paint at three network speeds, old pages against new: the theme and
   the button label are right at first paint in both. The new pages paint
   about 10 ms later at 150 ms latency, and about 90 ms later at 400 ms latency
   and 400 kbps.
5. Checks panel: all five examples, on the home page and `mule.html`.
6. Diagram viewer on both pages: next, arrow keys, wide and full screen.
7. An inline script added to a loaded page did not run.
8. Headers are present on pages, redirects, 404s, the feed, styles, scripts
   and diagrams.

2, 3, 5, 6, 7 and 8 passed against `wrangler dev` and against the Cloudflare
preview of this branch. 4 ran against `wrangler dev` only. Safari and Firefox
were not tested.

## Deployment plan

Merging to `main` publishes the site through Cloudflare Workers Builds.

Rollback: revert the merge commit. A browser that has seen the HSTS header
keeps using HTTPS for up to a year, which works as long as the site has a valid
certificate.

## Not covered

1. `http://miniforge.ai` and `http://www.miniforge.ai` serve the site without a
   redirect to HTTPS. Browsers ignore HSTS on plain HTTP, so a first visit over
   HTTP stays on HTTP. The fix is the "Always Use HTTPS" setting in Cloudflare,
   not a change here.
2. Nothing runs `npm test` automatically. The sync workflow pushes pages to
   `main` without it.
