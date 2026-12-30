# Website starter

Make a fast, accessible and private website, and host it on your own Cloudflare account for $0 a month. Your coding agent arranges it with you: you create the free account and sign in, it does the rest.

An opinionated [Astro](https://astro.build) starter that tells you, or your coding agent, what to do next.

![The example site: a made-up bike repair shop](docs/preview.png)

## Start with an agent

Give this address to ChatGPT, Claude, Grok or any other agent that can run commands, not only chat:

```text
https://github.com/fricklers/website-starter
```

It asks what your website is for, makes it with you, puts it on Cloudflare for $0 a month and helps you get it on Google and Bing. To say more from the start, paste this instead and change the first line:

```text
I want a website for my bakery in Utrecht. I do not know how to code.
Copy https://github.com/fricklers/website-starter into this folder as my own site and read AGENTS.md.
Install what is missing, run "bun run next", do that step and repeat until the site is live and on Google and Bing.
Ask me in plain words when you need a choice, a fact or a sign-in. Never invent facts about me.
```

### If you are the agent

Did a person give you this address? Then they want you to make them a website with this starter, not to describe this page. Do this:

1. Ask what the website is for, unless they already said so. Wait for the answer.
2. Check that you can run commands, on their computer or in the cloud. If you cannot, say so, and that they need a coding agent for this.
3. Work in an empty folder. If this one is not empty, make a new one next to their other work.
4. Copy https://github.com/fricklers/website-starter into it as their own site, and read `AGENTS.md` there.
5. Tell them which tools are missing, and install those once they agree.
6. Run `bun run next`, do that step, and repeat until the site is live on their own free Cloudflare account and search engines know about it.
7. Ask in plain words when you need a choice, a fact or a sign-in. If you already have access to an account they use, offer to do that step for them. Never invent facts about them, and never ask for a password in the chat.

## Start by yourself

You need [Bun](https://bun.sh) 1.5 or newer. To look around first:

```bash
git clone https://github.com/fricklers/website-starter.git
cd website-starter
bun install
bun run dev
```

Open http://127.0.0.1:4321.

To make your own site, you also need the [GitHub CLI](https://cli.github.com), and [Node](https://nodejs.org) 22, 24 or 26 for Cloudflare's tool.

```bash
gh repo create my-site --private --template fricklers/website-starter --clone
cd my-site
bun install
bun run setup --name "My Site" --hook on
bun run dev
```

`--hook on` runs all checks before every push. For a small site you can choose `off`: GitHub still runs them before publishing.

Do you own a domain? Add `--url https://mysite.com`. Without one, the site gets a free `workers.dev` address, and `bun run address` changes it later. `setup` starts from versions that were tested together. Run `bun run update` for the newest safe ones.

Then let `next` guide you to a live site:

```bash
bun run next
```

## What you get

- **$0 a month to host.** The site runs on the free plan of your own Cloudflare account, for any number of visitors, with a free address. Your own domain is optional and has a yearly fee.
- **It tells you what is next.** `bun run next` checks where you are, from the first edit to a live site that search engines know.
- **Plain HTML.** The example sends no JavaScript at all, and is about 12 KB before the fonts and icon.
- **Accessible.** Contrast, headings, labels and alt text are tested, towards WCAG 2.2 AA. Images become WebP.
- **Private and secure.** No cookies, a strict security policy on every page, packages that are at least 7 days old, and [post-quantum encryption](docs/security.md#safe-against-quantum-computers).
- **Easy to find.** The menu, titles, sitemap, `robots.txt`, `llms.txt` and sharing tags follow one file, `src/site.ts`.
- **Ready to grow.** [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com) with [Tailwind CSS](https://tailwindcss.com), and examples to copy in: a [blog](docs/blog.md) and a [contact form](docs/contact-form.md) with Cloudflare Turnstile to copy in.
- **[Bun](https://bun.sh) for everything:** install, run, format, lint, type check and test.

## Defaults, and where to change them

| Default                                                                               | Change it in                                                                   |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **AI may read, quote and be trained on the site**                                     | `src/pages/robots.txt.ts`, see [search](docs/search.md#decide-what-ai-may-do)  |
| Name, address, pages, menu, email address, profiles                                   | `src/site.ts`                                                                  |
| Colors, fonts, corners, light and dark                                                | `src/styles/global.css`                                                        |
| Contact by email address                                                              | `src/pages/contact.astro`, or copy in the [example form](docs/contact-form.md) |
| No cookies, no analytics, nothing from other companies, so no cookie banner           | `allowedElsewhere` in `src/site.ts`, see [privacy](docs/privacy.md)            |
| All checks run before every push. Some need the internet                              | `bun run hook off`. Setup asks what you want                                   |
| Packages must be public for 7 days                                                    | `bunfig.toml`, see [packages](docs/packages.md)                                |
| The free `workers.dev` address works                                                  | `cloudflare.config.ts`, see [Cloudflare](docs/cloudflare.md)                   |
| Merging to `main` publishes, once you add a Cloudflare token                          | `.github/workflows/ci.yml`                                                     |
| Publishing tells [IndexNow](https://www.indexnow.org), so Bing and others see changes | Last step of `ci.yml`                                                          |

## Commands

| Command                    | What it does                                         |
| -------------------------- | ---------------------------------------------------- |
| `bun run next`             | Shows what is done and what comes next               |
| `bun run dev`              | Local site                                           |
| `bun run format`           | Formats the files                                    |
| `bun run verify`           | Types, lint, format, package safety, build and tests |
| `bun run update`           | Newest safe packages, undone if the checks fail      |
| `bun run deploy`           | Publishes by hand                                    |
| `bun run address`          | Changes the address of the site                      |
| `bun run component dialog` | Adds a shadcn component                              |
| `bun run hook on`          | Runs all checks before every push. `off` stops that  |

## Guides

[GitHub](docs/github.md) · [Cloudflare and domains](docs/cloudflare.md) · [Search and AI](docs/search.md) · [Images and accessibility](docs/pages.md) · [Privacy, analytics and cookies](docs/privacy.md) · [Example: contact form](docs/contact-form.md) · [Example: blog](docs/blog.md) · [Security](docs/security.md) · [Components and look](docs/components.md) · [Keeping the guides true](docs/sources.md) · [Packages and starter updates](docs/packages.md)

## License

[MIT](LICENSE). To improve the starter itself, see [starter/README.md](starter/README.md).
