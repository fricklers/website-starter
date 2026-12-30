import { expect, test } from "bun:test";
import { dist, files, htmlFiles, read } from "./built";

const MAX_KB = 400;

test.each(htmlFiles)("%s has images that are modern, sized and not too heavy", async (file) => {
  const problems: string[] = [];
  const sources = new Set<string>();
  new HTMLRewriter()
    .on("img", {
      element: (image) => {
        const source = image.getAttribute("src") ?? "";
        const sets = image.getAttribute("srcset")?.split(",") ?? [];
        for (const url of [source, ...sets.map((part) => part.trim().split(" ")[0] ?? "")]) {
          sources.add(url);
        }
        if (!image.hasAttribute("width") || !image.hasAttribute("height")) {
          problems.push(`${source} needs a width and height, or the page jumps while loading`);
        }
      },
    })
    .transform(await read(file));
  for (const source of sources) {
    if (!/\.(webp|avif|svg)$/.test(source)) {
      problems.push(`${source} should go through <Image>, see docs/pages.md`);
    }
    if (files.includes(source.slice(1)) && Bun.file(dist + source).size > MAX_KB * 1024) {
      problems.push(`${source} is over ${MAX_KB} KB`);
    }
  }
  expect(problems).toEqual([]);
});
