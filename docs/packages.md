# Packages and starter updates

## Update packages

```bash
bun run update
```

This moves every package to its newest stable release that has been public for at least 7 days, major versions included, and runs all checks. If they fail, the old versions come back. Do it when you start a site and whenever you like. Dependabot also opens one pull request a week.

## Why 7 days

Most harmful releases are found and removed within days.

- `bunfig.toml` refuses anything younger and pins exact versions.
- `bun run audit:age` checks the age of every locked package, since installing from a lockfile skips that rule.
- `bunx` ignores the rule for tools that are not installed. Add `--minimum-release-age=604800`.
- No package may run a script while it installs: `trustedDependencies` in `package.json` is empty.
- `bun run audit` looks for known vulnerabilities.
- A Dependabot security update can be younger than 7 days, and then `audit:age` fails. Read what changed, then wait or decide with the owner.

`overrides` in `package.json` raises `css-what` and `domutils`, because `svgo`, which Astro installs, asks for versions with known vulnerabilities. It raises `ws` for the same reason: Cloudflare's local tools pin an older one. Remove them once `bun run audit` passes without them.

## Take improvements from the starter

A site is a copy, so it does not follow the starter. To see what changed there in the parts that are not your content:

```bash
git fetch https://github.com/fricklers/website-starter.git main
git diff HEAD FETCH_HEAD -- scripts tests examples docs .github .githooks public/_headers astro.config.ts AGENTS.md
```

Lines with `+` are in the starter and not in your site. Take a whole file you never changed with `git checkout FETCH_HEAD -- path/to/file`, and copy the rest by hand. Then run `bun run verify`.
