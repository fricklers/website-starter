# Images and accessibility

`bun run verify` checks what a machine can check. The rest is listed under "Check by hand".

## Images

Put the original in `src/assets`, not in `public`, and use Astro's `<Image>`:

```astro
---
import { Image } from "astro:assets";
import shop from "@/assets/shop.jpg";
---

<Image src={shop} alt="Two people repairing a bike at a workbench" />
```

The build turns it into WebP in several sizes, sets the width and height so the page does not jump, and loads it only when it is near the screen.

- **First image on the page:** add `priority`, so it loads right away.
- **Shown smaller than the full width:** add `width={400}`, the largest size it is shown at.
- **Originals:** about 2000 pixels wide is enough. Do not enlarge small ones.
- **Icons and logos:** use SVG.
- **Text in an image** cannot be read, searched or translated. Use real text.
- **Moving images:** use a short, silent video with controls, not a GIF.

`public` is for files that need a fixed address, such as `share.png` and `icon.png`. Those stay PNG, because not every app that shows link previews or icons reads WebP.

The tests fail on an image in an old format, without a size or over 400 KB.

### Alt text

Say what the image tells the reader, in one sentence, without "image of". Decoration gets an empty `alt=""`. An image that is a link says where the link goes.

## Accessibility

The aim is level AA of the newest finished [WCAG 2](https://www.w3.org/WAI/standards-guidelines/wcag/) version, which is [2.2](https://www.w3.org/WAI/WCAG22/quickref/) now. Passing the tests does not make a site compliant: tools find only part of the problems, and only a person can judge the rest.

### Tested on every page

- Language, one main part, a "Skip to content" link, and headings in order
- Alt text on images, and a name for every link, button and form field
- Unique ids and a natural tab order
- Contrast of at least 4.5 to 1 between the text and background colors in `src/styles/global.css`, light and dark

### When you write or change a page

- Use the element that fits: `<a>` goes somewhere, `<button>` does something. Never a `<div>` for either.
- Link text says where it goes. Not "here" or "read more".
- Every form field has a visible `<label>`. A placeholder is not a label. Say in words what went wrong and how to fix it.
- Never use color alone to say something.
- Make things people press at least 44 pixels high. WCAG asks for at least 24.
- Do not remove the focus outline without giving another one.
- Video needs captions, audio needs a transcript, and nothing starts playing with sound.
- Motion stops by itself for visitors who ask their system for less of it. Do not rely on motion to explain something.
- Use plain words and short sentences. Do not write "click": not everyone does.
- Before writing your own menu, dialog or tabs, take the shadcn one. It already handles the keyboard.

### Check by hand

Do this before the first publish and after big changes:

1. Put the mouse away. Reach and use everything with Tab, Enter, Space and Escape. You can always see where you are.
2. Zoom to 200%, and to 400% on a normal screen. Nothing disappears or needs sideways scrolling.
3. Listen to the page with VoiceOver (Mac, iPhone), NVDA (Windows) or TalkBack (Android). It makes sense without the screen.
4. Look at it in light, in dark and on a phone.
5. Run the free [axe DevTools](https://www.deque.com/axe/devtools/) extension or Lighthouse in Chrome, and fix what it finds.

### The law

In the EU, many online shops and other consumer services have had to be accessible since June 28, 2025. Other countries have their own rules, and there are exceptions, for example for some very small businesses. Check what applies to the site, and ask a professional if it matters.
