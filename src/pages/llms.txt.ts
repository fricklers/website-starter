import type { APIRoute } from "astro";
import { pages, pageUrl, site } from "@/site";

const list = Object.entries(pages)
  .map(([path, page]) => `- [${page.label}](${pageUrl(path)}): ${page.description}`)
  .join("\n");

export const GET: APIRoute = () =>
  new Response(`# ${site.name}

> ${pages["/"]?.description}

## Pages

${list}
`);
