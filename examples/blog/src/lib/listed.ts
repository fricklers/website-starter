import { getPosts, postPath } from "@/lib/posts";
import { pages, site, type PageInfo } from "@/site";

export async function listedPages(): Promise<Record<string, PageInfo>> {
  const posts = await getPosts();
  const postPages = posts.map((post): [string, PageInfo] => [
    postPath(post),
    {
      label: post.data.title,
      title: `${post.data.title} | ${site.name}`,
      description: post.data.description,
    },
  ]);
  return { ...pages, ...Object.fromEntries(postPages) };
}
