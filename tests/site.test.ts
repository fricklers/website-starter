import { expect, test } from "bun:test";
import { hasAddress } from "../src/lib/address";
import { allowedElsewhere, pages, pageUrl, site } from "../src/site";
import { attributes, files, htmlFiles, read } from "./built";

const paths = Object.keys(pages);

function fileOf(path: string): string {
  return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}

test("src/site.ts lists every page in src/pages, and nothing else", () => {
  expect(htmlFiles.toSorted()).toEqual([...paths.map(fileOf), "404.html"].toSorted());
});

test("every page has its own title and description", () => {
  const info = Object.values(pages);
  expect(new Set(info.map((page) => page.title)).size).toBe(info.length);
  expect(new Set(info.map((page) => page.description)).size).toBe(info.length);
});

test.each(paths)("%s tells search engines what it is", async (path) => {
  const html = await read(fileOf(path));
  const ready = hasAddress(site.url);
  const address = ready ? [pageUrl(path)] : [];
  expect(attributes(html, 'link[rel="canonical"]', "href")).toEqual(address);
  expect(attributes(html, 'meta[property="og:url"]', "content")).toEqual(address);
  expect(attributes(html, 'meta[name="robots"]', "content")).toEqual(ready ? [] : ["noindex"]);
  expect(attributes(html, "h1", "id")).toHaveLength(1);
});

test("search engines skip the error page", async () => {
  expect(attributes(await read("404.html"), 'meta[name="robots"]', "content")).toEqual(["noindex"]);
});

test("the sharing image, sitemap, robots.txt and llms.txt are complete", async () => {
  expect(files).toContain("share.png");
  const [sitemap, robots, guide] = await Promise.all(
    ["sitemap.xml", "robots.txt", "llms.txt"].map(read),
  );
  expect(robots).toContain(`Sitemap: ${pageUrl("/sitemap.xml")}`);
  for (const path of paths) {
    expect(sitemap).toContain(`<loc>${pageUrl(path)}</loc>`);
    expect(guide).toContain(`](${pageUrl(path)})`);
  }
});

test("the home page describes the site", async () => {
  const json = (await read("index.html")).match(
    /<script type="application\/ld\+json">(.+?)<\/script>/s,
  );
  const data = JSON.parse(json?.[1] ?? "");
  expect(data["@graph"]).toContainEqual(
    expect.objectContaining({ "@type": "WebSite", name: site.name, url: pageUrl("/") }),
  );
});

test.each(htmlFiles)("%s links only to pages and files that exist", async (file) => {
  const targets = attributes(await read(file), 'a[href^="/"]', "href");
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    const path = target.replace(/[?#].*$/, "");
    expect([...paths, ...files.map((name) => `/${name}`)]).toContain(path);
  }
});

test.each(htmlFiles)(
  "%s loads only its own files and the addresses in src/site.ts",
  async (file) => {
    const html = await read(file);
    const loaded = [
      ...attributes(html, "script[src], img[src], iframe[src]", "src"),
      ...attributes(html, 'link:not([rel="canonical"])', "href"),
    ];
    const own = files.map((name) => `/${name}`);
    const elsewhere = Object.values(allowedElsewhere).flat();
    const unknown = loaded.filter(
      (url) => !own.includes(url) && !elsewhere.some((known) => `${url}/`.startsWith(`${known}/`)),
    );
    expect(unknown).toEqual([]);
  },
);

test.each(htmlFiles)("%s has a strict security policy", async (file) => {
  const html = await read(file);
  const [policy = ""] = attributes(html, 'meta[http-equiv="content-security-policy" i]', "content");
  expect(policy).toContain("default-src 'none'");
  const elsewhere = Object.values(allowedElsewhere).flat();
  const own = policy.split(/[\s;]+/).filter((part) => !elsewhere.includes(part));
  expect(own.join(" ").replace("style-src-attr 'unsafe-inline'", "")).not.toMatch(
    /unsafe|https?:|\*/,
  );
});
