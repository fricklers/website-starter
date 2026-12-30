import type { APIRoute } from "astro";
import { listedPages } from "@/lib/listed";
import { pageUrl } from "@/site";

export const GET: APIRoute = async () => {
  const urls = Object.keys(await listedPages()).map(
    (path) => `<url><loc>${pageUrl(path)}</loc></url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
