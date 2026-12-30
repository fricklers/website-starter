import type { APIRoute } from "astro";
import { pageUrl } from "@/site";

export const GET: APIRoute = () =>
  new Response(`User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${pageUrl("/sitemap.xml")}
`);
