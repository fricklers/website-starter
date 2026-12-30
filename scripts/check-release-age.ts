const MIN_DAYS = 7;
const CONCURRENCY = 32;
const REGISTRY = "https://registry.npmjs.org";

function record(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${what} is not an object`);
  }
  return Object.fromEntries(Object.entries(value));
}

interface Entry {
  name: string;
  version: string;
}

function entries(text: string): Entry[] {
  const lock = record(Bun.JSONC.parse(text), "bun.lock");
  const found = new Map<string, Entry>();
  for (const value of Object.values(record(lock["packages"], "bun.lock packages"))) {
    const spec: unknown = Array.isArray(value) ? value[0] : undefined;
    if (typeof spec !== "string") continue;
    const at = spec.lastIndexOf("@");
    if (at <= 0) continue;
    const name = spec.slice(0, at);
    const version = spec.slice(at + 1);
    if (!/^\d/.test(version)) continue;
    found.set(spec, { name, version });
  }
  return [...found.values()];
}

async function retry<Value>(entry: Entry, look: () => Promise<Value>): Promise<Value> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await look();
    } catch (error) {
      if (attempt >= 3) {
        const reason = error instanceof Error ? error.message : error;
        throw new Error(`${entry.name}@${entry.version}: ${reason}`, { cause: error });
      }
      await Bun.sleep(500 * attempt);
    }
  }
}

async function get(url: string, method: "GET" | "HEAD"): Promise<Response> {
  const response = await fetch(url, { method, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

function uploadedAt({ name, version }: Entry): Promise<Date> {
  return retry({ name, version }, async () => {
    const file = `${name.split("/").pop()}-${version}.tgz`;
    const response = await get(`${REGISTRY}/${name}/-/${file}`, "HEAD");
    const date = new Date(response.headers.get("last-modified") ?? "");
    if (Number.isNaN(date.getTime())) throw new Error("no upload date");
    return date;
  });
}

function publishedAt({ name, version }: Entry): Promise<Date> {
  return retry({ name, version }, async () => {
    const response = await get(`${REGISTRY}/${name.replace("/", "%2F")}`, "GET");
    const time = record(record(await response.json(), "package")["time"], "time")[version];
    if (typeof time !== "string") throw new Error("no publish time");
    return new Date(time);
  });
}

async function main(): Promise<void> {
  const list = entries(await Bun.file(new URL("../bun.lock", import.meta.url)).text());
  if (list.length === 0) throw new Error("no packages found in bun.lock");
  const cutoff = Date.now() - MIN_DAYS * 24 * 60 * 60 * 1000;
  const young: string[] = [];
  const failed: string[] = [];
  let next = 0;
  async function worker(): Promise<void> {
    while (next < list.length) {
      const entry = list[next++];
      if (!entry) return;
      try {
        const uploaded = await uploadedAt(entry);
        const at = uploaded.getTime() > cutoff ? await publishedAt(entry) : uploaded;
        if (at.getTime() > cutoff) {
          young.push(`${entry.name}@${entry.version} published ${at.toISOString().slice(0, 10)}`);
        }
      } catch (error) {
        failed.push(error instanceof Error ? error.message : String(error));
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`checked ${list.length} locked packages against a ${MIN_DAYS}-day minimum age`);
  for (const line of young.toSorted()) console.error(`too new: ${line}`);
  for (const line of failed.toSorted()) console.error(`lookup failed: ${line}`);
  if (young.length > 0 || failed.length > 0) process.exit(1);
}

await main();
