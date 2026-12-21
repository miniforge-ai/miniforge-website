# miniforge.ai website

Static site for `https://miniforge.ai`, replacing the previous
Squarespace site. Same pattern as `miniforge-ai/thesium-marketing`:
plain HTML + one stylesheet, no framework, deployed via Cloudflare
Workers Builds (Static Assets), so the deploy is decoupled from the
product repos.

## What the site says

The site leads with governance and security: what an agent can reach,
what a change must pass, and what may be merged or deployed. Spec to
pull request is the main workflow that runs under those controls, not
the headline.

`governance.html` is a register of every control. To keep it true:

1. A control goes under "On the main branch" only when its pull
   request has merged. Link that pull request.
2. Work in review or in spec goes under "In progress".
3. When a limit is fixed, remove it from "Known limits" in the same
   change that adds the control.
4. After each pass over the list, update the date and commit at the
   top of the page.
5. The home page repeats a few of these controls. Update both.

## Design

Industrial. Brand palette kept from the original site (forge orange
`#FF5E1A`, mill gray `#DAD9D9`, black/white) extended with steel
darks. Space Grotesk display, IBM Plex Sans body, IBM Plex Mono for
small data. Signature elements: the checks panel on the home page
(choose a case, see which check stops it) and the engineering-drawing
title block used as the footer.

The rules come from `miniforge-standards`:
`foundations/ui-restraint.mdc` and `design/ux-miniforge.md`. In short:

1. Forge orange fills shapes. Text, links and focus rings use
   `--accent-text`, because forge orange on white is 3.1:1.
2. Pass and stop have their own colors, and always come with a word
   and a shape.
3. Sentence case. No label above a heading unless it carries data the
   heading does not.
4. Nothing moves unless the visitor did something.

`mule.html` shows every component. Add new ones there too.

## Layout

```
index.html               — home: hero, checks panel, what Miniforge
                           governs, status, latest posts
governance.html          — register of controls, work in progress and
                           known limits, each with its source
miniforge.html           — the spec to pull request workflow
products.html            — product line: Miniforge, Fleet, Control, Minibench
architectures/           — architecture portfolio ("drawing register")
  index.html             — register
  miniforge.html         — Miniforge as-built + target (6 panels)
blog/                    — GENERATED from posts/ (committed)
posts/*.md               — canonical blog content (frontmatter + markdown)
scripts/build-posts.mjs  — posts/*.md → blog/*.html + blog/index.html
about.html               — about + contact
404.html                 — fallback
mule.html                — design specimen page, not linked
style.css                — the whole design system
assets/                  — favicon, brand banner, architecture diagram
                           SVGs, and the scripts: theme.js (applies the
                           saved theme), theme-toggle.js (theme button),
                           checks.js (home page checks panel), viewer.js
                           (diagram viewer)
_headers                 — security headers, sent with every response
wrangler.toml            — Cloudflare Workers Static Assets config
.assetsignore            — keeps sources (posts/, scripts/, node_modules)
                           out of the deployed asset set
```

## Content pulled from GitHub

1. Blog posts live as markdown in `posts/` — the canonical copy for
   the site. Add or edit a post, then regenerate and commit both:

   ```
   npm install
   node scripts/build-posts.mjs
   ```

   The script also regenerates `feed.xml` (RSS 2.0, full content,
   absolute URLs) at the site root. Publishing a post updates the
   feed; an RSS-to-email service (e.g. Buttondown) pointed at
   `https://miniforge.ai/feed.xml` turns posts into a newsletter
   with no extra steps.

2. Architecture diagrams AND the ELI9 story pages are CANONICAL in
   `miniforge-ai/miniforge` and only projected here:
   `docs/architecture/diagrams/*.svg` lands in `assets/diagrams/`;
   `docs/architecture/ariadne/diagrams/*.svg` (the Ariadne panels)
   lands in `assets/diagrams/thesium/`; `*/explainers/*.html` from
   either tree lands in `architectures/` (URL mapping in
   `scripts/sync-diagrams.mjs`).
   Sync is automated: miniforge's `notify-website.yml` fires a
   `repository_dispatch` here on merge, and
   `.github/workflows/sync-content.yml` (also daily cron + manual)
   pulls, commits and pushes — Cloudflare redeploys. Manual run:
   `node scripts/sync-diagrams.mjs` (reads origin/main via git —
   local checkout state is irrelevant), commit the diff. Never edit
   a synced SVG or story HTML here. Each portfolio entry page links
   back to its source directory on GitHub.

   **This workflow reads only public repositories, on purpose.** It
   commits whatever it copies straight to this public repo, so the
   copy script's path list would be the only thing standing between a
   private file and publication. Do not grant it read access to a
   private repo. Ariadne was moved into the public miniforge repo
   (tag `ariadne/v1.6.0`) precisely so that grant could be dropped.

## Deploy via Cloudflare Workers Builds

One-time setup:

1. Cloudflare dashboard → Workers & Pages → Create → Workers →
   Connect to Git → pick `miniforge-ai/miniforge-website`.
2. No build command needed; asset directory is the repo root
   (`.assetsignore` trims it).
3. Add the custom domain `miniforge.ai` (and `www.miniforge.ai`)
   to the Worker, then point the domain's DNS at Cloudflare.

Cloudflare's extension stripping serves `/miniforge` from
`miniforge.html`, `/blog/<slug>` from `blog/<slug>.html`, etc.

## Security headers

Cloudflare reads `_headers` and adds its headers to every response,
including redirects and the 404 page. The file itself is not served.

The content security policy allows only what the pages load today.
Anything else is blocked, and the page shows no error: the script does
not run, or the font does not load. So:

1. Put scripts in `assets/`. Inline scripts and `onclick` attributes
   do not run.
2. Before loading from a new host, add the host to the policy.
3. Run `npm test`. It compares every page with the policy.
4. After a change goes live, open the site in a browser and check the
   console. Cloudflare adds its Web Analytics beacon to the live pages
   only, and only when the request accepts HTML. `curl` and the
   workers.dev preview do not show it.

Three entries are wider than the rest:

1. `style-src 'unsafe-inline'`: the ELI9 pages and the diagrams carry
   inline styles, and they are synced from another repo. The home page
   and `mule.html` have a few too.
2. `img-src data:`: Chrome draws the fold arrows in its view of
   `feed.xml` with `data:` images.
3. `script-src https://static.cloudflareinsights.com/beacon.min.js/`
   and `connect-src 'self'`: the Web Analytics beacon, and the
   `/cdn-cgi/rum` address it reports to. The trailing slash is needed,
   because the beacon's address continues with a version.

`Strict-Transport-Security` tells a browser to use only HTTPS for this
host for a year after each visit. It does not set `includeSubDomains`
or `preload`, because those bind every other host under
`miniforge.ai`. Check all of them before adding either one.

## Local preview

```
npx wrangler dev
```

This applies `_headers` and the extensionless URLs.
`python3 -m http.server 8901` also serves the pages, without either.
