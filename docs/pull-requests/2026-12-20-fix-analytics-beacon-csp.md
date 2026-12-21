# fix: allow the Cloudflare analytics beacon

Base branch: `main`. Depends on: #6 (merged).

## Overview

The content security policy from #6 blocks the Cloudflare Web Analytics beacon
on every live page. This change allows the beacon script and the address it
reports to.

## Motivation

Cloudflare adds the beacon to live pages at the edge, and only when the request
accepts HTML. Before #6, the HTML served to `curl` with its default `Accept`
header was compared with the repo, and the beacon was not in it. The workers.dev
preview does not get the beacon either. So the policy was built without it.

After #6 merged, Chrome reported this on every live page, and analytics
stopped collecting:

```
Loading the script 'https://static.cloudflareinsights.com/beacon.min.js/v…'
violates the following Content Security Policy directive: "script-src 'self'".
```

Nothing else on the live site broke: pages, fonts, the theme button, the checks
panel and the diagram viewer all work.

## Changes in detail

1. `_headers`: `script-src` allows
   `https://static.cloudflareinsights.com/beacon.min.js/`, and
   `connect-src 'self'` allows the beacon to post to `/cdn-cgi/rum` on the same
   host. Cloudflare's FAQ says automatic setup reports to that address.
2. The trailing slash matters. Cloudflare's FAQ gives the source without one,
   which matches only that exact path. The beacon loads from
   `beacon.min.js/<version>`, so that form still blocks it.
3. `scripts/security-headers.test.mjs`: pins both entries.
4. `README.md`: lists the beacon among the wider entries, and says to check
   the live site in a browser after a policy change.

## Testing plan

1. Three policies were tested on five live pages, including a story page and a
   404, by replacing the header in headless Chrome:
   1. The FAQ form with `connect-src 'self'`: the script is still blocked.
   2. The prefix form without `connect-src`: the report to `/cdn-cgi/rum` is
      blocked.
   3. The prefix form with `connect-src 'self'` (this change): no violations.
      The beacon loads and its report returns 204.
2. `npm test`: all pass.
3. After merge: the full browser check against `https://miniforge.ai` and
   `https://www.miniforge.ai`.

## Deployment plan

Merging publishes. Rollback: revert, which blocks the beacon again.

## Alternative

Turning off Web Analytics in Cloudflare would remove the beacon and keep
`script-src 'self'`. That is a product decision, so this change keeps the
analytics that ran before #6.
