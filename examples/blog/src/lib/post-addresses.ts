import { readdir } from "node:fs/promises";
import { basename, dirname } from "node:path";
import type { Loader } from "astro/loaders";

const RESERVED = new Map([
  ["404", "for every missing post"],
  ["index", "at /blog/ instead of the list of posts"],
]);

export function checkAddresses(loader: Loader): Loader {
  return {
    ...loader,
    load: (context) => {
      const claimed = new Map<string, string>();
      return loader.load({
        ...context,
        parseData: async (entry) => {
          const { id, filePath } = entry;
          if (filePath) {
            const name = basename(filePath);
            const shown = RESERVED.get(id);
            if (shown) {
              throw new Error(
                `${name} would be at /blog/${id}, and Cloudflare would show it ${shown}. Rename it, for example to about-${id}.md.`,
              );
            }
            const stored = claimed.get(id) ?? context.store.get(id)?.filePath;
            claimed.set(id, name);
            const other = stored && basename(stored);
            if (other && other !== name && (await readdir(dirname(filePath))).includes(other)) {
              const files = [other, name].toSorted().join(" and ");
              throw new Error(`${files} would both be at /blog/${id}. Rename one of them.`);
            }
          }
          return context.parseData(entry);
        },
      });
    },
  };
}
