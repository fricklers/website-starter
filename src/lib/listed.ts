import { pages, type PageInfo } from "@/site";

export function listedPages(): Promise<Record<string, PageInfo>> {
  return Promise.resolve(pages);
}
