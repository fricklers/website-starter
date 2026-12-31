import { fileURLToPath } from "node:url";

const SITEMAP = fileURLToPath(new URL("../dist/sitemap.xml", import.meta.url));

export async function publishedPaths(): Promise<string[]> {
  const sitemap = await Bun.file(SITEMAP).text();
  const paths = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url = ""]) =>
    decodeURIComponent(new URL(url).pathname),
  );
  if (!paths.includes("/")) throw new Error("dist/sitemap.xml does not list the home page.");
  return paths;
}

export function builtFile(path: string): string {
  return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}
