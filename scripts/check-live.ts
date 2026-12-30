import { pageUrl } from "../src/site";
import { publishedPaths } from "./published";

const ATTEMPTS = 12;
const ANALYTICS = "static.cloudflareinsights.com";

async function problem(path: string): Promise<string | undefined> {
  const built = await Bun.file(`dist/${path === "/" ? "index" : path.slice(1)}.html`).text();
  try {
    const response = await fetch(pageUrl(path), {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return `answered ${response.status}`;
    const live = await response.text();
    if (live === built) return undefined;
    if (live.includes(ANALYTICS) && !built.includes(ANALYTICS))
      return "has Cloudflare Web Analytics added to it. Turn it off, see docs/cloudflare.md#web-analytics";
    return "does not match this build";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

async function check(path: string): Promise<boolean> {
  let found: string | undefined;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await Bun.sleep(5_000);
    found = await problem(path);
    if (!found) {
      console.log(`${pageUrl(path)} is live`);
      return true;
    }
  }
  console.error(`${pageUrl(path)} ${found}`);
  return false;
}

const results = await Promise.all((await publishedPaths()).map(check));
if (results.includes(false)) process.exit(1);
