import { expect, test } from "bun:test";
import { attributes, htmlFiles, read } from "./built";

function missing(html: string, selector: string, name: string): string[] {
  const found: string[] = [];
  new HTMLRewriter()
    .on(selector, {
      element: (element) => {
        if (!element.hasAttribute(name)) found.push(element.getAttribute("src") ?? element.tagName);
      },
    })
    .transform(html);
  return found;
}

function names(html: string, selector: string): string[] {
  const found: string[] = [];
  const add = (text: string) => {
    if (found.length > 0) found[found.length - 1] += text;
  };
  new HTMLRewriter()
    .on(selector, {
      element: (element) => void found.push(element.getAttribute("aria-label") ?? ""),
      text: (chunk) => add(chunk.text),
    })
    .on(
      selector
        .split(",")
        .map((part) => `${part} img`)
        .join(","),
      { element: (element) => add(element.getAttribute("alt") ?? "") },
    )
    .transform(html);
  return found.map((name) => name.trim());
}

test.each(htmlFiles)("%s has a language, one main part and headings in order", async (file) => {
  const html = await read(file);
  expect(attributes(html, "html", "lang")[0]).not.toBe("");
  expect(attributes(html, "main", "id")).toEqual(["main"]);
  expect(attributes(html, 'a[href="#main"]', "href")).toHaveLength(1);
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(([, level]) => Number(level));
  expect(levels[0]).toBe(1);
  for (const [index, level] of levels.entries()) {
    expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
  }
});

test.each(htmlFiles)("%s describes its images", async (file) => {
  expect(missing(await read(file), "img", "alt")).toEqual([]);
});

test.each(htmlFiles)("%s names every link, button and form field", async (file) => {
  const html = await read(file);
  expect(names(html, "a,button,summary")).not.toContain("");
  const labels = attributes(html, "label[for]", "for");
  const unnamed = new Set<string>();
  new HTMLRewriter()
    .on('input:not([type="hidden"]), select, textarea', {
      element: (element) => {
        const id = element.getAttribute("id") ?? "";
        const named = element.hasAttribute("aria-label") || element.hasAttribute("aria-labelledby");
        if (!named && !labels.includes(id)) unnamed.add(id || element.tagName);
      },
    })
    .transform(html);
  expect([...unnamed]).toEqual([]);
});

test.each(htmlFiles)("%s uses every id once and keeps the natural tab order", async (file) => {
  const html = await read(file);
  const ids = attributes(html, "[id]", "id");
  expect(new Set(ids).size).toBe(ids.length);
  for (const index of attributes(html, "[tabindex]", "tabindex")) {
    expect(Number(index)).toBeLessThanOrEqual(0);
  }
});

const css = await Bun.file(new URL("../src/styles/global.css", import.meta.url)).text();
const [light = "", dark = ""] = [...css.matchAll(/:root \{(.+?)\}/gs)].map(([, block]) => block);

function variables(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (.+?);/g)].map(([, name, value]) => [name, value]),
  );
}

function luminance(colors: Record<string, string>, name: string): number {
  const value = colors[name] ?? "";
  const reference = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  if (reference) return luminance(colors, reference);
  const rgb = Bun.color(value, "[rgb]");
  if (!rgb) throw new Error(`--${name} in src/styles/global.css is not a color: ${value}`);
  const [red = 0, green = 0, blue = 0] = rgb.map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const themes = { light: variables(light), dark: { ...variables(light), ...variables(dark) } };
const pairs = [
  ["foreground", "background"],
  ["muted-foreground", "background"],
  ["hero-foreground", "hero"],
  ["hero-accent", "hero"],
  ["hero", "hero-foreground"],
  ["panel-foreground", "panel"],
  ["muted-foreground", "muted"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
] as const;

test.each(
  Object.entries(themes).flatMap(([theme, colors]) =>
    pairs.map(([text, back]) => ({ theme, colors, text, back })),
  ),
)("$text on $back is easy to read in $theme mode", ({ colors, text, back }) => {
  const [low = 0, high = 0] = [luminance(colors, text), luminance(colors, back)].toSorted(
    (a, b) => a - b,
  );
  expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(4.5);
});
