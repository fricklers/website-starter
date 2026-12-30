import { readdir, rm, rmdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { site } from "../src/site";
import { applyHook, isChoice, withHook } from "./hook";
import { run } from "./run";
import { parseAddress, setValue, slug } from "./site-file";

const STARTER_TESTS = ["starter/copy.test.ts", "starter/progress.test.ts"];
const STARTER_TEXTS = {
  ".github/SECURITY.md": "0fd7cd9ce3a7435940d924e5f5b9685d6bfe447978b4ed59408e701e75aa2fd2",
  "starter/README.md": "51de12d2d32fe33eafeafd7405c43c4464c752d3cfea3a153befffc895ea89e7",
};

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

if (site.indexNow) stop("Setup already ran. Change src/site.ts by hand from here on.");

const { values } = parseArgs({
  options: { name: { type: "string" }, url: { type: "string" }, hook: { type: "string" } },
});
const name = (values.name ?? prompt("Name of the site:") ?? "").trim();
if (!name) stop('Give a name: bun run setup --name "Your Site" --hook on');

const address = values.url === undefined ? undefined : parseAddress(values.url);
if (values.url !== undefined && !address) {
  stop("The address must be your own and look like https://yoursite.com, without a path.");
}

const hook = values.hook ?? prompt("Run all checks before every push? on or off:")?.trim();
if (!isChoice(hook)) {
  stop(`Ask the person, then add --hook on or --hook off:
  on   Every push first runs all checks here and stops if one fails. Safest.
  off  Pushes go straight through. Good for a small site or a quick start.
GitHub runs the same checks before publishing either way.`);
}

async function plan(file: string, change: (text: string) => string): Promise<[string, string]> {
  try {
    return [file, change(await Bun.file(file).text())];
  } catch (error) {
    stop(`Nothing was changed. ${file}: ${error instanceof Error ? error.message : error}`);
  }
}

const key = crypto.randomUUID().replaceAll("-", "");
const worker = `${slug(address?.hostname ?? name)}-${key.slice(0, 6)}`;
const planned = await Promise.all([
  plan("cloudflare.config.ts", (text) => setValue(text, "name", worker)),
  plan("package.json", (text) => withHook(setValue(text, "name", worker), hook)),
  plan("src/site.ts", (text) => {
    const named = setValue(setValue(text, "name", name), "indexNow", key);
    return address ? setValue(named, "url", address.origin) : named;
  }),
]);

for (const [file, text] of planned) await Bun.write(file, text);
await applyHook(hook);
for (const file of STARTER_TESTS) await rm(file, { force: true });
for (const [path, original] of Object.entries(STARTER_TEXTS)) {
  const file = Bun.file(path);
  if (!(await file.exists())) continue;
  if (Bun.SHA256.hash(await file.arrayBuffer(), "hex") === original) await rm(path);
  else console.log(`Kept ${path}, because it was changed.`);
}
const left = await readdir("starter").catch(() => undefined);
if (left?.length === 0) await rmdir("starter");

if (!(await run("bun", "run", "format"))) stop("The names are set, but formatting failed.");
console.log(`
${name} is set up. See it with: bun run dev

BEFORE PUBLISHING: the pages come from a made-up bike shop. Replace its services,
prices, opening hours, promises and contact details. They now appear under your name.
`);
await run("bun", "run", "next");
