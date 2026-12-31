import { pageUrl, site } from "../src/site";
import { publishedPaths } from "./published";

if (!site.indexNow) throw new Error("indexNow in src/site.ts is empty. Run bun run setup.");
const urlList = (await publishedPaths()).map(pageUrl);

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(site.url).host,
    key: site.indexNow,
    keyLocation: pageUrl("/indexnow-key.txt"),
    urlList,
  }),
  signal: AbortSignal.timeout(20_000),
});
if (!response.ok) {
  throw new Error(`IndexNow answered ${response.status}: ${await response.text()}`);
}
console.log(`IndexNow answered ${response.status} for ${urlList.length} pages`);
