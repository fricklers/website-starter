import { existsSync } from "node:fs";
import { Resolver } from "node:dns/promises";
import { EXAMPLE_URL } from "../src/lib/address";
import { pageUrl, site } from "../src/site";
import { hookState } from "./hook";
import { report, steps, type Facts } from "./progress";
import { read } from "./run";
import { isFreeAddress } from "./site-file";

const GUIDE_DAYS = 183;

const EXAMPLE_TEXT = [
  "is a small repair shop",
  "fixed while you wait",
  "repairs while you wait",
  "The tire is flat",
  "Winter storage",
  "Do you repair electric bikes?",
  "bike repair shop that shows",
  "example shop in this website starter",
  "comes with this website starter",
  "hello@example.com",
];

const EXAMPLE_IMAGES = {
  "public/icon.svg": "8d3b40fc30bac84c1ae58dee997ffba649f5f79de99effc81fdd8ee6f9a04a0d",
  "public/icon.png": "a8d803918747203cfa24329fb6e71f97a699b0bc7f533a6fcf320eb263f1cad7",
  "public/share.png": "f2cec7ef9dd29178b702b0993219c24b3463f8c5597dbfb26e8bc113b1ddab72",
};

async function exampleText(): Promise<string[]> {
  const left: string[] = [];
  for (const file of new Bun.Glob("src/**/*.{astro,ts,tsx,md,mdx}").scanSync()) {
    const text = (await Bun.file(file).text()).replace(/\s+/g, " ");
    if (EXAMPLE_TEXT.some((phrase) => text.includes(phrase))) left.push(file);
  }
  return left.toSorted();
}

async function exampleImages(): Promise<string[]> {
  const left: string[] = [];
  for (const [path, example] of Object.entries(EXAMPLE_IMAGES)) {
    const file = Bun.file(path);
    const same =
      !(await file.exists()) || Bun.SHA256.hash(await file.arrayBuffer(), "hex") === example;
    if (same) left.push(path);
  }
  return left;
}

async function github(): Promise<Facts["github"]> {
  const origin = await read("git", "remote", "get-url", "origin");
  if (!origin) return "none";
  if (/[/:][^/]+\/website-starter(\.git)?$/.test(origin)) return "starter";
  if (await read("git", "status", "--porcelain")) return "uncommitted";
  const main = (await read("git", "ls-remote", "--heads", "origin", "main"))?.split(/\s/)[0];
  if (!main) return "unreachable";
  const included = await read("git", "merge-base", "--is-ancestor", "HEAD", main);
  return included === undefined ? "behind" : "current";
}

function address(): Facts["address"] {
  if (site.url === EXAMPLE_URL) return "unknown";
  return isFreeAddress(site.url) ? "free" : "own";
}

async function page(path: string): Promise<string | undefined> {
  try {
    const response = await fetch(pageUrl(path), { signal: AbortSignal.timeout(10_000) });
    return response.ok ? await response.text() : "";
  } catch {
    return undefined;
  }
}

async function online(): Promise<Facts["online"]> {
  if (!site.indexNow || site.url === EXAMPLE_URL) return "nothing";
  const [key, home] = await Promise.all([page("/indexnow-key.txt"), page("/")]);
  if (key === undefined || home === undefined) return "nothing";
  if (key.trim() !== site.indexNow) return "other-site";
  return home.includes(`rel="canonical" href="${pageUrl("/")}"`) ? "this-site" : "old-address";
}

async function token(): Promise<Facts["token"]> {
  const names = ["--json", "name", "--jq", ".[].name"];
  const [signedIn, variables, inEnvironment, inRepository] = await Promise.all([
    read("gh", "auth", "status"),
    read("gh", "variable", "list", ...names),
    read("gh", "secret", "list", ...names, "--env", "production"),
    read("gh", "secret", "list", ...names),
  ]);
  if (signedIn === undefined) return "unseen";
  if (!variables?.split("\n").includes("CLOUDFLARE_ACCOUNT_ID")) return "no-account";
  const secrets = `${inEnvironment}\n${inRepository}`.split("\n");
  return secrets.includes("CLOUDFLARE_API_TOKEN") ? "ready" : "no-token";
}

async function google(): Promise<boolean> {
  if (site.googleVerification) return true;
  const { hostname } = new URL(site.url);
  if (site.url === EXAMPLE_URL || isFreeAddress(site.url)) return false;
  const parent = hostname.split(".").slice(1).join(".");
  const dns = new Resolver({ timeout: 2_000, tries: 1 });
  const records = await Promise.all(
    [hostname, parent]
      .filter((name) => name.includes("."))
      .map((name) => dns.resolveTxt(name).catch(() => [])),
  );
  return records.flat(2).some((text) => text.startsWith("google-site-verification="));
}

async function guidesNote(): Promise<string | undefined> {
  const guide = Bun.file("docs/sources.md");
  if (!(await guide.exists())) return undefined;
  const checked = (await guide.text()).match(/^Last checked: (\d{4}-\d{2}-\d{2})$/m)?.[1];
  if (!checked) return "docs/sources.md does not say when the guides were last checked.";
  const days = (Date.now() - Date.parse(checked)) / (24 * 60 * 60 * 1000);
  return days > GUIDE_DAYS
    ? `The guides were last checked on ${checked}. Follow "Check them again" in docs/sources.md.`
    : undefined;
}

const [hook, text, images, repository, found, access, verified, config] = await Promise.all([
  hookState(),
  exampleText(),
  exampleImages(),
  github(),
  online(),
  token(),
  google(),
  Bun.file("cloudflare.config.ts").text(),
]);

console.log(
  report(
    steps({
      setUp: site.indexNow !== "",
      hook,
      exampleText: text,
      exampleImages: images,
      github: repository,
      address: address(),
      online: found,
      token: access,
      workersDev: !/workersDev: false/.test(config),
      google: verified,
    }),
  ),
);

const note = await guidesNote();
if (note) console.log(`\n${note}`);
if (existsSync("starter/copy.test.ts")) {
  console.log(
    "\nImproving the starter itself, not making a site? Follow starter/README.md instead.",
  );
}
