# feat: lead the site with governance and security

Base branch: `main`. Depends on: nothing.

## Overview

The site now leads with what Miniforge controls: what an agent can reach, what
a change must pass, and what may be merged or deployed. Spec to pull request is
still described, as the main workflow that runs under those controls.

## Motivation

The old site sold an "autonomous software factory". Most recent work on
Miniforge is governance and security, and the site did not mention it. Some of
the old copy was also wrong: it said Miniforge merges pull requests when they
are ready and fixes review feedback, and the monitor phase does neither today
(miniforge issue 2750).

## Changes in detail

1. Home page: new headline, a checks panel, what Miniforge governs, and a list
   of what works today next to what is in progress.
2. `governance.html`, new: a register of controls on the main branch, work in
   progress, and known limits. Each control links to its pull request.
3. `miniforge.html`: the spec to pull request workflow, with the gates after
   each phase and what happens when a gate fails.
4. Products, about, architectures and 404: rewritten in the same register.
   Products and architectures are tables now.
5. Design: the palette, typefaces and title-block footer stay. Uppercase
   labels, tracking, cards and the moving pipeline are gone, following
   `ui-restraint` in `miniforge-standards`.
6. `assets/checks.js`, new: an ES module for the checks panel. All of its
   visible text is in the HTML.
7. `docs` is in `.assetsignore`, so this file is not published.

## Fixes to existing problems

1. Three links on the Ariadne page went to a private repository and returned
   404 to visitors. They now go to the copy in the public miniforge repository.
2. The logo was close to invisible on the light theme.
3. Article headings sat to the left of their text.
4. On phones, the drawing toolbar and one long word in a post made the page
   scroll sideways.
5. Links to a section of another page stayed at the top of that page.
6. Forge orange text on white had 3.1:1 contrast. Text now uses a darker
   orange.

## Testing plan

The repository has no test suite and no pull request checks. These were run by
hand against a local server:

1. Sideways scroll: 17 pages at 390, 768, 1280 and 1920 pixels. None scroll.
2. Contrast: 13 pages, both themes, 390 and 1280 pixels. No text is under the
   WCAG AA ratio. A deliberately bad color was caught, so the check can fail.
3. Links: no broken internal links, and every external link returned 200.
4. Checks panel: all five examples, by mouse and by keyboard, and with
   scripts off.
5. Tables: read from Chrome's accessibility tree at 1280 and 390 pixels. Rows,
   row headings and column headings are all present. Safari was not tested.
6. Claims: every pull request listed as on the main branch is merged, and the
   ones described as open are open. Control descriptions were read against
   miniforge commit 611477651.

## Deployment plan

Merging to `main` publishes the site through Cloudflare Workers Builds. The
edge caches HTML, so the old pages can stay up until the cache is purged.

Rollback: revert the merge commit.

## Not covered

1. The miniforge repository's README and GitHub description still say
   "autonomous software factory".
2. The site sends no security headers, such as a content security policy.
3. Fonts still load from Google Fonts.

## Size

This is over the 400-line guide in `pr-layering`. Each merge to `main` goes
live, so a partial change would publish navigation to a page that does not
exist, or styles that the live pages do not match. The blog pages and the feed
are generated. The commits separate the parts for review.
