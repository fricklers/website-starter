# GitHub

## 1. Create the repository

If you used the command in the README, it exists. Otherwise, from the project folder:

```bash
git init -b main
bun install
git add -A
git commit -m "Start the website"
gh repo create my-site --private --source . --push
```

### The pre-push hook

Setup asks whether you want it. When it is on, every push first runs `bun run verify` and stops if something fails. When it is off, pushes go straight through, and the checks on GitHub still have to pass before GitHub publishes the site.

Change it with `bun run hook on` or `bun run hook off`, then commit `package.json`, so other copies of the repository follow the same choice.

Hooks that are already there stay as they are: in a repository with its own git hooks, or when the site is a folder inside a larger repository. To run the checks there too, add `bun run verify` to that repository's pre-push hook, run from the folder of the site.

## 2. Turn on security alerts

```bash
gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts
```

Type `{owner}/{repo}` exactly like that: `gh` fills it in.

## 3. Protect main

Do this after the first push. Changes then go through a pull request with passing checks.

```bash
gh api -X POST repos/{owner}/{repo}/rulesets --input docs/protect-main.json
```

On a private repository this needs GitHub Pro or Team. On the free plan, skip it and still use pull requests.

## What runs

`.github/workflows/ci.yml` runs on every pull request, on `main` and every Monday:

| Job         | What it does                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------- |
| `checks`    | `bun run verify` and a trial publish                                                          |
| `secrets`   | Looks for passwords and keys in the whole history                                             |
| `workflows` | Looks for unsafe workflow settings                                                            |
| `publish`   | On `main` only, after the rest passes: publishes, checks the live pages, tells search engines |

`publish` is skipped until `CLOUDFLARE_ACCOUNT_ID` exists. See [Cloudflare](cloudflare.md).

About package updates, see [packages](packages.md).
