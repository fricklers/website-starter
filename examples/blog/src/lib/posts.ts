import { getCollection, type CollectionEntry } from "astro:content";
import { site } from "@/site";

export type Post = CollectionEntry<"blog">;

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("blog");
  return posts.toSorted(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id),
  );
}

export function postPath(post: Post): string {
  return `/blog/${post.id}`;
}

export function day(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const written = new Intl.DateTimeFormat(site.language, { dateStyle: "long", timeZone: "UTC" });

export function readableDay(date: Date): string {
  return written.format(date);
}
