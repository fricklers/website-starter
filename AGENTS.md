# AGENTS.md

**Improving the starter itself?** Follow `starter/README.md`, not this file's workflow. That folder is gone once a copy has become someone's site.

**Making or changing a site?** Run `bun run next`. It checks the state of the project and names the next step, who does it and the guide to read. Do that step, then run it again.

- `[x]` is checked. `[ ]` still has to be done. `[?]` cannot be checked from here, so check it where you have access, or ask the person.
- A step for a person needs one of their accounts. Find the easiest way together:
  1. You already have access, through a signed-in command, a connector or an API they set up for you: say what you will change, and do it once they agree.
  2. You could have access: offer it, and let them choose. In the browser, follow "Help in the dashboard" in `docs/cloudflare.md`.
  3. Otherwise, tell them exactly what to do, one thing at a time, and wait.
- Typing passwords, paying and accepting terms are always for the person. Never ask for a password or a token in the chat, and never go looking for one.

Most people here do not write code. Say what you need in plain words, one thing at a time, and do everything else yourself. Hosting is free: never suggest something paid without saying so and naming the free way.

Before setup, ask whether they own a domain (a free address works too), and whether all checks should run before every push. On is safest. Off suits a small site or someone who knows what they are doing, and GitHub still checks before publishing.

## What to do when

| Task                                                          | How                                                                                                               |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Add a page                                                    | Create `src/pages/name.astro` with `<Text path="/name" title="Name">` and add `/name` to `pages` in `src/site.ts` |
| Change a name, title or description                           | `src/site.ts`. The menu, sitemap, `llms.txt` and tests follow it                                                  |
| Add an image or write a page                                  | `docs/pages.md`: images and accessibility                                                                         |
| Add visitor numbers, a video, a map or anything with cookies  | `docs/privacy.md`, before writing code                                                                            |
| Add a blog, or write, change or remove a post                 | `docs/blog.md`. Suggest posts in the site first: they are free and need no login                                  |
| Add a contact form, or stop bots with Turnstile               | `docs/contact-form.md`: an example to copy in. Suggest the email address first                                    |
| Anything with passwords, keys, headers or the security policy | `docs/security.md`                                                                                                |
| Add a component, change the look                              | `docs/components.md`, `bun run component name`                                                                    |
| Update packages or the starter                                | `docs/packages.md`                                                                                                |
| Publish                                                       | Open a pull request. Merging to `main` publishes once `docs/cloudflare.md` is done                                |
| Domain, DNS or Cloudflare settings                            | `docs/cloudflare.md`                                                                                              |
| Search engines and AI assistants                              | `docs/search.md`                                                                                                  |

## Make it yours

The bike shop is made up. Ask the person what the site is for, who it is for, what visitors should do, whether AI may be trained on it, and whether they need visitor numbers (`docs/privacy.md` has the choices). Then:

1. Rewrite `pages` in `src/site.ts` and the files in `src/pages`. Remove what the site does not need, such as `src/components/Bike.astro`. Never invent facts, reviews, prices or customers.
2. Give the site its own look, as "Make it look like yours" in `docs/components.md` describes. Do not leave the green and pink of the bike shop.
3. Replace `public/icon.svg`, `public/icon.png` (512x512) and `public/share.png` (1200x630, the preview for shared links), and update `shareImageAlt`.
4. Put the site's public profiles in `sameAs`, and the AI choice in `src/pages/robots.txt.ts`.
5. Make `src/pages/privacy.astro` true for this site, and set `contact` in `src/site.ts`. No email address to show? Say on the contact and privacy pages how else to reach them, and remove `contact` and `src/components/Email.astro`.
6. Go through "Check by hand" in `docs/pages.md`.
7. Rewrite `README.md` for the site and remove `docs/preview.png`.

## Rules

- Run `bun run verify` before finishing, whether the pre-push hook is on or off. If it is on, never skip it. Only the person decides to change it, with `bun run hook on` or `off`.
- Bun does everything: `bun fmt`, `bun lint`, `bun check`, `bun test`. Do not add ESLint, Biome, Vitest or the `typescript` package. Prettier is there only because `bun fmt` uses it for `.astro` files.
- Never set `entrypoint` in `cloudflare.config.ts`. `cf build` then skips the site and leaves the old build to be published. `docs/contact-form.md` shows how to add a Worker.
- Run Cloudflare's tool with `bunx cf` or `bun run deploy`, never `bun --bun cf`: it can only read its config with Node.
- Never lower `minimumReleaseAge` or skip `audit`. Run other tools with `bunx --minimum-release-age=604800`.
- Never ask for, print or commit a password, token or secret key.
- Keep `compressHTML: true`. Astro's default drops the space between a word and a link on the next line. Keep a link in a sentence on one line, without classes, or its underline gets a stray space. `global.css` styles it.
- Guides get old. Before following a step that names a menu, price, plan, law, version or limit, check the official source in `docs/sources.md`. If they differ, follow the source, correct the guide and tell the person. Do not trust your own memory for these either.
- Aim for WCAG 2.2 level AA. Never remove an accessibility check to make a build pass, and never say the site is compliant because the checks pass.
- Put images in `src/assets` and use `<Image>`, so they become WebP in the right sizes.
- Do not add cookies, analytics or anything loaded from another company without asking. Read `docs/privacy.md` first.
