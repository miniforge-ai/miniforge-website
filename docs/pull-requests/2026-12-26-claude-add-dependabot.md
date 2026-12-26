# ci: Dependabot checks actions and npm packages monthly

## Overview

Adds `.github/dependabot.yml`. Once a month Dependabot looks for new
versions of the actions in `.github/workflows/` and of the npm packages
in `package.json`, and opens pull requests for them.

## Changes in Detail

- `github-actions` for `/`: monthly, every action in one group, so a
  month's action bumps arrive as one pull request.
- `npm` for `/`: monthly, at most 3 open pull requests. The only
  dependency is the `marked` dev dependency that `scripts/` uses.
  Dependabot updates `package.json` and `package-lock.json` together.

## Testing Plan

1. The file validates against the SchemaStore Dependabot v2 schema.
2. `npm test` passes on this branch, which is what a `marked` bump
   would need to keep passing.
3. After merge, Insights > Dependency graph > Dependabot lists both
   entries and their last check.

`sync-content.yml` does not run on a pull request, so the Workers
preview build is the only check a Dependabot pull request gets.
