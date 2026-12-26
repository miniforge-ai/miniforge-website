# ci: Move GitHub Actions to Node.js 24 releases

## Overview

GitHub retired Node.js 20 from its runners on 2026-09-23 and now runs Node.js 20 actions under Node.js 24
with a warning. This change moves each such action in this repository to a release built for Node.js 24.

## Changes in Detail

| Action | From | To |
|---|---|---|
| `actions/checkout` | v4 | v7 |
| `actions/create-github-app-token` | v1 | v3 |

Notes:

1. `create-github-app-token` v3 deprecates `app-id`, so the input is now `client-id`. The action passes
   either input to the same authentication call, so the existing App ID value still works.
2. References pinned to a commit stay pinned to a commit. References to a tag stay on a tag.

## Testing Plan

1. Each target release declares `node24` in its `action.yml`, or is a composite action.
2. Each input these workflows pass exists in the target release's `action.yml`.
3. CI on this pull request runs the changed workflows that trigger on pull requests.

These workflows do not run on a pull request: `sync-content.yml`. Their first run after merge is their
first test.
