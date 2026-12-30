import type { APIRoute } from "astro";
import { getPosts, postPath } from "@/lib/posts";
import { pages, pageUrl, site } from "@/site";

function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const items = posts.map((post) => {
    const url = pageUrl(postPath(post));
    return `<item>
<title>${escape(post.data.title)}</title>
<link>${url}</link>
<guid>${url}</guid>
<pubDate>${post.data.date.toUTCString()}</pubDate>
<description>${escape(post.data.description)}</description>
</item>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escape(site.name)}</title>
<link>${pageUrl("/blog")}</link>
<description>${escape(pages["/blog"]?.description ?? site.name)}</description>
<language>${site.language}</language>
<atom:link href="${pageUrl("/rss.xml")}" rel="self" type="application/rss+xml" />
${items.join("\n")}
</channel>
</rss>
`,
    { headers: { "Content-Type": "application/rss+xml" } },
  );
};
