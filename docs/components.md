# Components

Pages are `.astro` files. shadcn components work in them and send no JavaScript.

## Add one

```bash
bun run component dialog
bun run format
git diff
```

This takes the newest shadcn that has been public for 7 days, and overwrites without asking. Undo changes it made to components you edited yourself.

- Do not add the `shadcn` package. `src/styles/shadcn.css` holds the parts of its shared CSS that are needed most. If a class is missing, copy it from `shadcn/tailwind.css` in that package.
- To make a link look like a button, use `buttonVariants` on an `<a>`, and `cn` to change its classes.

## When it must react to the visitor

First see if plain HTML does it. On the home page, choosing a repair opens its price and lights up that part of the bike. That is `<details name="repairs">` and the CSS selector `:has()`, without JavaScript.

If not, make a `.tsx` component and use it with `client:visible`. That sends React to the page, about 90 KB compressed. Text inside must be in the HTML before it opens, or search engines miss it. The shadcn accordion needs `hiddenUntilFound` for that.

## Make it look like yours

The example shows how far plain HTML and CSS go: big type, full-width color, one drawing used three ways. Keep that ambition, not the bike.

1. Pick one thing people remember: a photo, a drawing or the headline itself. Keep the rest quiet.
2. Choose two colors that belong to the subject. `--hero` is the header, first section and footer, `--panel` is the section that stands out.
3. Choose a heading font. Install its `@fontsource` package, then change `@font-face` and `--font-heading` in `src/styles/global.css` and the preload in `src/layouts/Base.astro`. Copy the `unicode-range` too, or the page downloads letters it does not need.
4. Look at the result on a phone and a wide screen, light and dark.

- `src/layouts/Text.astro` is a big title with text below it. Use it for simple pages.
- `src/layouts/Base.astro` is only the header and footer. Use it for pages with sections of their own.
- `class="wide"` lines a section up with the header.
- One movement when the page opens is enough. It stops by itself for visitors who ask for less motion.

## Colors and dark mode

Colors, fonts and corner radius are variables in `src/styles/global.css`, once for light and once for dark. Dark mode follows the visitor's system. There is no `.dark` class.

## Loading from another address

The security policy only allows this site. Add an exact address to `allowedElsewhere` in `src/site.ts`, and the policy and tests follow. Read [privacy](privacy.md) first. Never allow `unsafe-inline` or `unsafe-eval` for scripts.
