import { readdir } from "node:fs/promises";
import { basename, dirname } from "node:path";
import type { Loader } from "astro/loaders";

const ERROR_PAGE = "404";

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
            if (id === ERROR_PAGE) {
              throw new Error(
                `${name} would be at /blog/404, and Cloudflare would show it for every missing post. Rename it, for example to about-404.md.`,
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
