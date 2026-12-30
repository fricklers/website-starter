import { pages, pageUrl } from "../src/site";

const ATTEMPTS = 12;

async function problem(path: string): Promise<string | undefined> {
  const built = await Bun.file(`dist/${path === "/" ? "index" : path.slice(1)}.html`).text();
  try {
    const response = await fetch(pageUrl(path), { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return `answered ${response.status}`;
    return (await response.text()) === built ? undefined : "does not match this build";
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

const results = await Promise.all(Object.keys(pages).map(check));
if (results.includes(false)) process.exit(1);
