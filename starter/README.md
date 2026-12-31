# Working on the starter

This folder is for the starter itself. `bun run setup` removes it from a new site.

- Do not run `bun run setup` here, and ignore the steps in `bun run next`. Both are for someone making a site.
- Run `bun run verify`. Here it also tests `next` in every state, and makes fresh copies that go through setup, the checks, the contact form and blog examples and `next`.
- When `bun run next` says the guides are old, check them as `docs/sources.md` describes. Copies of the starter rely on that.
- Keep it small. Prefer removing something over adding an option, a dependency or a config file.
- `EXAMPLE_TEXT` and `EXAMPLE_IMAGES` in `scripts/next.ts` recognize the example. Change them together with the example. The tests fail if you forget.
- `docs/preview.png` is the home page at 1200x900. Replace it when the example changes.
- `STARTER_TEXTS` in `scripts/setup.ts` holds the hash of this file and of `.github/SECURITY.md`, so setup never removes one its owner changed. After editing either, the failing test shows the new hash.
- `indexNow` in `src/site.ts` has no "key" in its name on purpose. The scan for secrets on GitHub took most of these public keys for a password, and new sites could not publish.
- Pages use `site.name`, never the name itself, so setup only has to change `src/site.ts`.
- `examples/contact-form` is laid out like the project, so one `cp` puts it in place. The starter does not check it by itself: `starter/copy.test.ts` follows `docs/contact-form.md` in a fresh copy, with the code from that guide.
- `examples/blog` works the same way, with `docs/blog.md`. It replaces `src/lib/listed.ts`, which names every page for the head, the sitemap and `llms.txt`. The tests and the scripts after publishing read the built sitemap, so posts are covered too.
- `src/content/` is not formatted, so a post written on GitHub never fails the checks over a space.
- `inlineStylesheets: "always"` saves a request before the first paint. On a slow phone connection the example appeared a third sooner.
- Copies that share `node_modules` cannot build at the same time. A test that builds installs its own, except one.
- The tests drop every `GIT_` variable before running git. Git sets them for hooks, and without this the tests would change this repository instead of their copies.
