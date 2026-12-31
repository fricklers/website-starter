import { afterAll, expect, test } from "bun:test";
import { chmod, cp, mkdtemp, readdir, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const temp = await realpath(await mkdtemp(join(tmpdir(), "starter-")));
const SETUP = [
  "bun",
  "run",
  "setup",
  "--name",
  `Joe's "Café" & Co`,
  "--url",
  "https://joe.invalid",
  "--hook",
  "on",
];
const LIMIT = 90_000;
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_"))),
  GIT_CONFIG_GLOBAL: "/dev/null",
};

afterAll(() => rm(temp, { recursive: true }), LIMIT);

async function run(cwd: string, ...command: string[]) {
  const child = Bun.spawn(command, { cwd, env, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  const [out, error] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { code: await child.exited, text: out + error };
}

async function git(cwd: string, ...command: string[]) {
  const settings = ["user.name=t", "user.email=t@example.invalid", "core.hooksPath=/dev/null"];
  const result = await run(cwd, "git", ...settings.flatMap((item) => ["-c", item]), ...command);
  expect(result).toMatchObject({ code: 0 });
  return result.text;
}

async function copy(name: string, linkPackages = true): Promise<string> {
  const target = join(temp, name);
  const files = await git(root, "ls-files", "-co", "--exclude-standard");
  for (const file of files.trim().split("\n")) {
    if (await Bun.file(root + file).exists()) await cp(root + file, join(target, file));
  }
  await git(target, "init", "-q", "-b", "main");
  if (linkPackages) await symlink(`${root}node_modules`, join(target, "node_modules"));
  await git(target, "add", "-A", "--", ".", ...(linkPackages ? [":!node_modules"] : []));
  await git(target, "commit", "-qm", "Start");
  return target;
}

async function edit(file: string, from: string, to: string): Promise<void> {
  const text = await Bun.file(file).text();
  expect(text).toContain(from);
  await Bun.write(file, text.replaceAll(from, to));
}

async function next(cwd: string, extra: Record<string, string> = {}): Promise<string> {
  const child = Bun.spawn(["bun", "run", "next"], {
    cwd,
    env: { ...env, ...extra },
    stdout: "pipe",
    stderr: "inherit",
  });
  const text = await new Response(child.stdout).text();
  expect(await child.exited).toBe(0);
  return text;
}

async function expectLive(site: string, address: string): Promise<void> {
  const requested: string[] = [];
  using server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: (request) => {
      const { pathname } = new URL(request.url);
      requested.push(pathname);
      const page = pathname === "/" ? "/index" : decodeURIComponent(pathname);
      return new Response(Bun.file(join(site, `dist${page}.html`)));
    },
  });
  const settings = join(site, "src/site.ts");
  const original = await Bun.file(settings).text();
  await edit(settings, "https://joe.invalid", server.url.origin);
  const live = await run(site, "bun", "scripts/check-live.ts");
  await Bun.write(settings, original);
  expect(live.code, live.text).toBe(0);
  expect(requested).toContain(address);
}

async function sendInBrowser(dist: string): Promise<void> {
  const page = (await Bun.file(join(dist, "contact.html")).text())
    .replace(/<script src="https:\/\/challenges.+?<\/script>/, "")
    .replace("</form>", '<input type="hidden" name="cf-turnstile-response" value="token"></form>');
  const requests: ((outcome: string) => void)[] = [];
  using server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    routes: {
      "/contact": () => new Response(page, { headers: { "Content-Type": "text/html" } }),
      "/api/contact": async () => {
        const answer = Promise.withResolvers<string>();
        requests.push(answer.resolve);
        return Response.json({ outcome: await answer.promise });
      },
      "/_astro/*": (request) => new Response(Bun.file(dist + new URL(request.url).pathname)),
    },
  });
  await using view = new Bun.WebView({
    height: 1200,
    backend: process.platform === "darwin" ? "webkit" : { type: "chrome", url: false },
  });
  const until = async (expression: string) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await view.evaluate(expression)) return;
      await Bun.sleep(50);
    }
    throw new Error(`never true in the browser: ${expression}`);
  };
  const write = async (field: string, text: string) => {
    await view.click(field);
    await view.type(text);
  };
  const answerNext = async (outcome: string) => {
    for (let attempt = 0; requests.length === 0 && attempt < 100; attempt++) await Bun.sleep(50);
    const answer = requests.shift();
    if (!answer) throw new Error("the form sent nothing");
    answer(outcome);
  };
  const message = () => view.evaluate("document.querySelector('#message').value");

  await view.navigate(`${server.url.origin}/contact`);
  await write("#name", "Ann");
  await write("#email", "ann@home.invalid");
  await write("#message", "First");
  await view.click("form button");
  await until("document.querySelector('#contact-status').textContent.includes('Sending')");
  await write("#message", " and newer");
  expect(await message()).toBe("First");
  await answerNext("failed");
  await until("document.querySelector('#contact-status').textContent.includes('not sent')");
  await write("#message", " and newer");
  expect(await message()).toBe("First and newer");
  await view.click("form button");
  await until("document.querySelector('#contact-status').textContent.includes('Sending')");
  await answerNext("sent");
  await until("document.querySelector('#contact-status').textContent.includes('was sent')");
  expect(await message()).toBe("");
  expect(requests).toHaveLength(0);
}

test.concurrent(
  "a fresh copy in a folder with spaces and accents installs, sets up and passes its checks",
  async () => {
    const site = await copy("My Café Site 東京", false);
    for (const command of [
      ["bun", "install", "--frozen-lockfile"],
      SETUP,
      ["bun", "run", "typecheck"],
      ["bun", "run", "lint"],
      ["bun", "run", "format:check"],
      ["bun", "run", "build"],
      ["bun", "test"],
    ]) {
      const result = await run(site, ...command);
      expect(result.code, `${command.join(" ")}\n${result.text}`).toBe(0);
      if (command === SETUP) expect(result.text).toContain("BEFORE PUBLISHING");
    }
    expect(await Bun.file(join(site, "starter/README.md")).exists()).toBe(false);
    expect(await Bun.file(join(site, "dist/index.html")).text()).not.toContain("Northside");
    const steps = await next(site);
    expect(steps).toContain("[x] Name the site");
    expect(steps).toContain("[x] Pre-push hook: on");
    expect(steps).toContain("[ ] Replace the example text");
  },
  LIMIT,
);

test.concurrent(
  "setup works on edited pages and after stopping halfway",
  async () => {
    const site = await copy("edited");
    await Bun.write(join(site, "src/pages/about.astro"), "<p>Mine</p>\n");
    await edit(join(site, "cloudflare.config.ts"), "website-starter", "joe-invalid");
    await Bun.write(join(site, "starter/my-notes.md"), "Keep me\n");
    expect((await run(site, ...SETUP)).code).toBe(0);
    expect(await Bun.file(join(site, "src/site.ts")).text()).toContain("https://joe.invalid");
    expect(await readdir(join(site, "starter"))).toEqual(["my-notes.md"]);
    const again = await run(site, ...SETUP);
    expect(again.code).toBe(1);
    expect(again.text).toContain("Setup already ran");
  },
  LIMIT,
);

test.concurrent(
  "the pre-push hook can be off, and changed later",
  async () => {
    const site = await copy("hook");
    const active = async () => (await run(site, "git", "config", "core.hooksPath")).text.trim();
    await git(site, "config", "core.hooksPath", ".githooks");
    expect((await run(site, ...SETUP, "--hook", "off")).code).toBe(0);
    expect(await active()).toBe("");
    expect(await Bun.file(join(site, "package.json")).text()).not.toContain("core.hooksPath");
    expect(await next(site)).toContain("[x] Pre-push hook: off, as chosen");
    expect((await run(site, "bun", "run", "hook", "on")).code).toBe(0);
    expect(await active()).toBe(".githooks");
    expect(await next(site)).toContain("[x] Pre-push hook: on");
    expect((await run(site, "bun", "run", "format:check")).code).toBe(0);
  },
  LIMIT,
);

test.concurrent(
  "hooks that belong to someone else are never changed",
  async () => {
    const parent = join(temp, "existing-project");
    const [inside, configured, standard] = await Promise.all([
      copy("existing-project/website"),
      copy("configured"),
      copy("standard"),
    ]);
    await rm(join(inside, ".git"), { recursive: true });
    await git(parent, "init", "-q", "-b", "main");
    await Bun.write(join(standard, ".git/hooks/pre-commit"), "#!/bin/sh\n");
    const hooks = async (site: string) =>
      (await run(site, "git", "config", "--local", "core.hooksPath")).text.trim();
    const cases = [
      { site: inside, settings: [".husky", ".githooks", ""] },
      { site: configured, settings: [".husky"] },
      { site: standard, settings: [""] },
    ];
    for (const { site, settings } of cases) {
      for (const setting of settings) {
        if (setting) await git(site, "config", "core.hooksPath", setting);
        else await run(site, "git", "config", "--unset", "core.hooksPath");
        const installed = await run(site, "bun", "run", "prepare");
        expect(installed).toMatchObject({ code: 0, text: expect.stringContaining("left alone") });
        expect(await hooks(site)).toBe(setting);
        expect((await run(site, "bun", "run", "hook", "on")).code).toBe(1);
        expect(await hooks(site)).toBe(setting);
      }
      const last = settings.at(-1);
      expect(await next(site)).toContain("[?] Pre-push hook: on");
      expect((await run(site, ...SETUP, "--hook", "off")).code).toBe(0);
      expect(await hooks(site)).toBe(last ?? "");
      expect(await next(site)).toContain("[x] Pre-push hook: off, as chosen");
    }
  },
  LIMIT,
);

test.concurrent(
  "setup that cannot finish changes nothing",
  async () => {
    const site = await copy("broken");
    const badAddress = await run(site, ...SETUP, "--url", "http://joe.invalid/shop");
    expect(badAddress.code).toBe(1);
    const noChoice = await run(site, ...SETUP.slice(0, -2));
    expect(noChoice.code).toBe(1);
    expect(noChoice.text).toContain("Ask the person");
    await edit(join(site, "src/site.ts"), 'indexNow: ""', "indexNow: String()");
    await git(site, "commit", "-qam", "Edit");
    const result = await run(site, ...SETUP);
    expect(result.code).toBe(1);
    expect(result.text).toContain("Nothing was changed");
    expect(await git(site, "status", "--porcelain", "-uno")).toBe("");
  },
  LIMIT,
);

test.concurrent(
  "next sees example text and images until all are gone",
  async () => {
    const site = await copy("example");
    await git(site, "config", "core.hooksPath", ".githooks");
    await edit(join(site, "src/site.ts"), "website starter", "town");
    await edit(join(site, "src/site.ts"), "hello@example.com", "joe@joe.invalid");
    await edit(join(site, "src/site.ts"), "while you wait", "today");
    await edit(join(site, "src/site.ts"), "bike repair shop that shows", "place that shows");
    await rm(join(site, "public/icon.png"));
    await edit(join(site, "src/site.ts"), "https://example.com", "https://joe.invalid");
    await edit(join(site, "src/site.ts"), 'indexNow: ""', 'indexNow: "mine"');
    let steps = await next(site);
    expect(steps).toContain(
      "Example text is left in: src/pages/about.astro, src/pages/index.astro",
    );
    expect(steps).toContain("[ ] Replace the example images");

    for (const page of ["about", "index"]) {
      await Bun.write(join(site, `src/pages/${page}.astro`), "<p>Mine</p>\n");
    }
    steps = await next(site);
    expect(steps).toContain("[x] Replace the example text");
    expect(steps).toContain("public/icon.png");
    expect(steps).toContain("public/share.png");
  },
  LIMIT,
);

test.concurrent(
  "next wants this exact version on main",
  async () => {
    const site = await copy("pushed");
    const remote = join(temp, "remote.git");
    const step = "Put this version on GitHub";
    await git(temp, "init", "-q", "--bare", "-b", "main", remote);
    await Bun.write(join(site, ".git/info/exclude"), "node_modules\n");
    expect(await next(site)).toContain(`[ ] ${step}`);
    await git(site, "remote", "add", "origin", remote);
    await git(site, "push", "-q", "origin", "main");
    expect(await next(site)).toContain(`[x] ${step}`);
    await edit(join(site, "README.md"), "# Website starter", "# Joe");
    expect(await next(site)).toContain(`[ ] ${step}`);
    await git(site, "commit", "-qam", "Rename");
    expect(await next(site)).toContain(`[ ] ${step}`);
    await git(site, "push", "-q", "origin", "main");
    expect(await next(site)).toContain(`[x] ${step}`);
  },
  LIMIT,
);

test.concurrent(
  "next recognizes this site and the exact token name",
  async () => {
    const site = await copy("live");
    let key = "";
    let home = "https://old.invalid/";
    let secret = "CLOUDFLARE_API_TOKEN_OLD";
    using server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch: (request) => {
        const { pathname } = new URL(request.url);
        if (pathname === "/secret") return new Response(`CLOUDFLARE_ACCOUNT_ID\n${secret}`);
        if (pathname === "/indexnow-key.txt" && key) return new Response(key);
        return new Response(`<link rel="canonical" href="${home}">`);
      },
    });
    const url = server.url.origin;
    await edit(join(site, "src/site.ts"), "https://example.com", url);
    await edit(join(site, "src/site.ts"), 'indexNow: ""', 'indexNow: "mine"');
    await Bun.write(join(site, "bin/gh"), `#!/bin/sh\nexec curl -s ${url}/secret\n`);
    await chmod(join(site, "bin/gh"), 0o755);
    const path = { PATH: `${join(site, "bin")}:${process.env["PATH"]}` };

    let steps = await next(site, path);
    expect(steps).toContain("[ ] Put it online");
    expect(steps).toContain("[ ] Let GitHub publish");
    secret = "CLOUDFLARE_API_TOKEN";
    key = "mine\n";
    steps = await next(site, path);
    expect(steps).toContain("[ ] Put it online");
    expect(steps).toContain("[x] Let GitHub publish");
    home = `${url}/`;
    expect(await next(site, path)).toContain("[x] Put it online");
  },
  LIMIT,
);

test.concurrent(
  "a site without a domain can start free and get one later",
  async () => {
    const site = await copy("free");
    expect((await run(site, ...SETUP.filter((_, index) => index !== 5 && index !== 6))).code).toBe(
      0,
    );
    expect(await Bun.file(join(site, "cloudflare.config.ts")).text()).toMatch(
      /name: "joes-cafe-co-[0-9a-f]{6}"/,
    );
    expect(await Bun.file(join(site, "src/site.ts")).text()).toContain("https://example.com");
    const free = "https://joes-cafe-co.joe.workers.dev";
    expect((await run(site, "bun", "run", "address", free)).code).toBe(0);
    expect(await Bun.file(join(site, "src/site.ts")).text()).toContain(`url: "${free}"`);
    expect((await run(site, "bun", "run", "address", "http://joe.invalid")).code).toBe(1);
  },
  LIMIT,
);

test.concurrent(
  "setup writes nothing that the scan for secrets takes for a password",
  async () => {
    const site = await copy("secrets");
    expect((await run(site, ...SETUP)).code).toBe(0);
    const changes = await git(site, "diff", "-U0", "--", "src", "package.json", "*.config.ts");
    const added = changes.split("\n").filter((line) => /^\+[^+]/.test(line));
    expect(added.join("\n")).toMatch(/"[0-9a-f]{32}"/);
    for (const line of added) {
      expect(line).not.toMatch(/(access|auth|api|credential|creds|key|passw|secret|token)\w*"?:/i);
    }
  },
  LIMIT,
);

test.concurrent(
  "two new sites never share a Worker",
  async () => {
    const sites = [
      ["東京"],
      ["京都"],
      ["A B"],
      ["A-B"],
      ["A B"],
      ["Shop", "--url", "https://shop.example.org"],
      ["Shop", "--url", "https://shop-example.org"],
    ];
    const names = await Promise.all(
      sites.map(async (options, index) => {
        const site = await copy(`name-${index}`);
        const result = await run(
          site,
          "bun",
          "run",
          "setup",
          "--hook",
          "off",
          "--name",
          ...options,
        );
        expect(result.code, result.text).toBe(0);
        const config = await Bun.file(join(site, "cloudflare.config.ts")).text();
        return config.match(/name: "([a-z0-9][a-z0-9-]{0,61}[a-z0-9])"/)?.[1];
      }),
    );
    expect(names).not.toContain(undefined);
    expect(new Set(names).size).toBe(names.length);
  },
  LIMIT,
);

test.concurrent(
  "setup removes the starter's own texts, but keeps ones that were changed",
  async () => {
    const [untouched, changed] = await Promise.all([copy("untouched"), copy("changed")]);
    const policy = "# Security\n\nWrite to security@joe.invalid.\n";
    await Bun.write(join(changed, ".github/SECURITY.md"), policy);
    for (const site of [untouched, changed]) expect((await run(site, ...SETUP)).code).toBe(0);
    expect(await Bun.file(join(untouched, ".github/SECURITY.md")).exists()).toBe(false);
    expect(await readdir(untouched)).not.toContain("starter");
    expect(await Bun.file(join(changed, ".github/SECURITY.md")).text()).toBe(policy);
  },
  LIMIT,
);

test.concurrent(
  "a download without git installs, and next leads to a repository",
  async () => {
    const site = await copy("no-git", false);
    await rm(join(site, ".git"), { recursive: true });
    const result = await run(site, "bun", "install", "--frozen-lockfile");
    expect(result.code, result.text).toBe(0);
    expect((await run(site, ...SETUP, "--hook", "off")).code).toBe(0);
    expect(await next(site)).toContain("git init -b main");
    await git(site, "init", "-q", "-b", "main");
    const steps = await next(site);
    expect(steps).toContain("[x] Pre-push hook: off, as chosen");
    expect(steps).toContain("Next: Replace the example text");
  },
  LIMIT,
);

test.concurrent(
  "the contact form example works when its guide is followed",
  async () => {
    const site = await copy("form", false);
    expect((await run(site, "bun", "install", "--frozen-lockfile")).code).toBe(0);
    const output = join(site, ".cloudflare/output/v1/workers/default");
    const guide = await Bun.file(join(site, "docs/contact-form.md")).text();
    const [settings = "", worker = ""] = [...guide.matchAll(/```ts\n(.+?)```/gs)].map(
      ([, code = ""]) => code,
    );
    const scripts = guide.match(/```json\n(.+?)```/s)?.[1] ?? "";
    const copyExample = guide.match(/^cp .+$/m)?.[0].split(" ") ?? [];
    const change = async (file: string, from: RegExp, to: string) => {
      const text = await Bun.file(join(site, file)).text();
      expect(text).toMatch(from);
      await Bun.write(
        join(site, file),
        text.replace(from, () => to),
      );
    };
    expect((await run(site, "bun", "run", "build")).code).toBe(0);
    expect((await run(site, ...copyExample)).code).toBe(0);
    await change("src/site.ts", /export const allowedElsewhere = \{.+?\};\n/s, settings);
    await change("cloudflare.config.ts", /assets: .+\n/, worker);
    await change(
      "cloudflare.config.ts",
      /import .+\n/,
      'import { bindings, defineConfig } from "cf/config";\nimport { contactForm } from "./src/site.ts";\n',
    );
    await change("package.json", /"build": .+\n/, scripts);
    await change("package.json", /"deploy": "cf deploy",\n/, "");
    for (const command of ["format", "typecheck", "lint", "build"]) {
      const result = await run(site, "bun", "run", command);
      expect(result.code, `${command}\n${result.text}`).toBe(0);
    }
    expect(await Bun.file(`${output}/assets/contact.html`).text()).toContain("<form");
    for (const tests of ["tests", "tests/contact.test.ts"]) {
      const tested = await run(site, "bun", "test", tests);
      expect(tested.code, tested.text).toBe(0);
    }
    await sendInBrowser(join(site, "dist"));
    const plan = await run(site, "node_modules/.bin/cf", "deploy", "--prebuilt", "--dry-run");
    expect(plan.code, plan.text).toBe(0);
    expect(plan.text).toContain("website@mysite.com");
  },
  LIMIT,
);

test.concurrent(
  "the blog example works when its guide is followed",
  async () => {
    const site = await copy("blog", false);
    expect((await run(site, "bun", "install", "--frozen-lockfile")).code).toBe(0);
    expect((await run(site, ...SETUP)).code).toBe(0);
    const guide = await Bun.file(join(site, "docs/blog.md")).text();
    const copyExample = guide.match(/^cp -R .+$/m)?.[0].split(" ") ?? [];
    const menu = guide.match(/```ts\n(.+?)```/s)?.[1] ?? "";
    const post = guide.match(/```md\n(.+?)```/s)?.[1] ?? "";
    const posts = join(site, "src/content/blog");
    expect((await run(site, ...copyExample)).code).toBe(0);
    await edit(join(site, "src/site.ts"), '  "/contact": {', `${menu}  "/contact": {`);
    expect(await next(site)).toContain("src/content/blog/first-post.md");
    await cp(join(site, "public/share.png"), join(posts, "winter.jpg"));
    await Bun.write(join(posts, "winter-hours.md"), post);
    await Bun.write(
      join(posts, "cake.md"),
      `---\ntitle: "Tea & <cake>: now"\ndescription: Cake & tea.\ndate: 2026-12-03\nupdated: 2026-12-04\n---\n\n* Badly   formatted\n`,
    );
    await Bun.write(
      join(posts, "Café 東京.md"),
      "---\ntitle: Coffee\ndescription: Where to drink it.\ndate: 2026-11-30\n---\n\n[Here](/blog/caf%C3%A9-東京) and [here](/blog/café-東京).\n",
    );
    for (const command of [
      ["run", "format"],
      ["run", "typecheck"],
      ["run", "lint"],
      ["run", "format:check"],
      ["run", "build"],
      ["test", "tests"],
    ]) {
      const result = await run(site, "bun", ...command);
      expect(result.code, `${command.join(" ")}\n${result.text}`).toBe(0);
    }
    const built = (file: string) => Bun.file(join(site, "dist", file)).text();
    const [list, page, feed, sitemap, llms] = await Promise.all(
      ["blog.html", "blog/winter-hours.html", "rss.xml", "sitemap.xml", "llms.txt"].map(built),
    );
    expect(page).toContain('"@type":"BlogPosting"');
    expect(page).toMatch(/<img[^>]+srcset="[^"]+\.webp /);
    for (const text of [list, feed, sitemap, llms]) {
      const [newer = -1, older = -1] = ["/blog/cake", "/blog/winter-hours"].map((path) =>
        text?.indexOf(path),
      );
      expect(newer).toBeGreaterThan(-1);
      expect(older).toBeGreaterThan(newer);
    }
    expect(feed).toContain("<title>Tea &amp; &lt;cake&gt;: now</title>");

    expect(sitemap).toContain("/blog/caf%C3%A9-%E6%9D%B1%E4%BA%AC</loc>");
    await expectLive(site, "/blog/caf%C3%A9-%E6%9D%B1%E4%BA%AC");

    const twin = join(posts, "Winter Hours.md");
    await Bun.write(twin, post.replace("title: Winter hours", "title: Twin"));
    for (const cache of ["with", "without"]) {
      if (cache === "without") await rm(join(site, "node_modules/.astro"), { recursive: true });
      const collision = await run(site, "bun", "run", "build");
      expect(collision.code, `${cache} a cache\n${collision.text}`).not.toBe(0);
      expect(collision.text).toContain(
        "Winter Hours.md and winter-hours.md would both be at /blog/winter-hours",
      );
    }
    await rm(join(posts, "winter-hours.md"));
    const renamed = await run(site, "bun", "run", "build");
    expect(renamed.code, renamed.text).toBe(0);
    expect(await built("blog/winter-hours.html")).toContain("Twin");

    for (const [name, id] of [
      ["404.md", "404"],
      ["404!.md", "404"],
      ["index.md", "index"],
      ["Index!.md", "index"],
    ] as const) {
      await Bun.write(join(posts, name), post.replace("title: Winter hours", "title: Lost"));
      const reserved = await run(site, "bun", "run", "build");
      expect(reserved.code, `${name}\n${reserved.text}`).not.toBe(0);
      expect(reserved.text).toContain(`${name} would be at /blog/${id}, and`);
      expect(reserved.text).toContain("Rename it");
      await rm(join(posts, name));
    }

    await Bun.write(join(posts, "wrong.md"), "---\ntitle: No date\n---\n\nText.\n");
    const wrong = await run(site, "bun", "run", "build");
    expect(wrong.code).not.toBe(0);
    expect(wrong.text).toContain("wrong");
    expect(wrong.text).toContain("date");
    for (const file of await readdir(posts)) await rm(join(posts, file));
    for (const command of [
      ["run", "build"],
      ["test", "tests"],
    ]) {
      const result = await run(site, "bun", ...command);
      expect(result.code, `without posts: ${command.join(" ")}\n${result.text}`).toBe(0);
    }
  },
  LIMIT,
);

test.concurrent(
  "images are optimized, and the checks catch careless ones",
  async () => {
    const site = await copy("images");
    const page = join(site, "src/pages/about.astro");
    const about = await Bun.file(page).text();
    await cp(join(site, "public/share.png"), join(site, "src/assets/shop.png"));
    await edit(join(site, "src/site.ts"), "scripts: []", 'scripts: ["https://stats.invalid/a.js"]');
    const build = async (image: string) => {
      const imports = `import { Image } from "astro:assets";\nimport shop from "@/assets/shop.png";\n`;
      await Bun.write(
        page,
        about.replace("import ", `${imports}import `).replace("</Text>", `${image}</Text>`),
      );
      const built = await run(site, "bun", "run", "build");
      expect(built.code, built.text).toBe(0);
      return run(site, "bun", "test", "tests");
    };
    const good = await build('<Image src={shop} alt="The shop" priority />');
    expect(good.code, good.text).toBe(0);
    const html = await Bun.file(join(site, "dist/about.html")).text();
    expect(html).toMatch(/<img[^>]+srcset="[^"]+\.webp /);
    expect(html).toContain("script-src 'self' https://stats.invalid/a.js");
    const bad = await build('<img src="/share.png" />');
    expect(bad.text).toContain("(fail) about.html has images");
    expect(bad.text).toContain("(fail) about.html describes its images");
  },
  LIMIT,
);

test.concurrent(
  "next says when the guides are old",
  async () => {
    const site = await copy("guides");
    const guide = join(site, "docs/sources.md");
    const text = await Bun.file(guide).text();
    const dated = (days: number) => {
      const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      return Bun.write(guide, text.replace(/^Last checked: .+$/m, `Last checked: ${date}`));
    };
    await dated(30);
    expect(await next(site)).not.toContain("guides were last checked");
    await dated(200);
    expect(await next(site)).toContain("guides were last checked");
  },
  LIMIT,
);

test("setup recognizes the starter's own texts", async () => {
  const source = await Bun.file(`${root}scripts/setup.ts`).text();
  for (const file of [".github/SECURITY.md", "starter/README.md"]) {
    const hash = Bun.SHA256.hash(await Bun.file(root + file).arrayBuffer(), "hex");
    expect(source, `the hash of ${file} in scripts/setup.ts`).toContain(`"${file}": "${hash}"`);
  }
});

test("every example phrase and image is still in the example", async () => {
  const source = await Bun.file(`${root}scripts/next.ts`).text();
  const phrases = source.match(/EXAMPLE_TEXT = \[(.+?)\];/s)?.[1]?.match(/"(.+?)"/g) ?? [];
  expect(phrases.length).toBeGreaterThan(0);
  const files = [...new Bun.Glob("src/**/*.{astro,ts}").scanSync(root)];
  const texts = await Promise.all(files.map((file) => Bun.file(root + file).text()));
  const example = texts.join(" ").replace(/\s+/g, " ");
  for (const phrase of phrases) expect(example).toContain(phrase.slice(1, -1));
  for (const [, file = "", hash = ""] of source.matchAll(/"(public\/.+?)": "([0-9a-f]{64})"/g)) {
    expect(Bun.SHA256.hash(await Bun.file(root + file).arrayBuffer(), "hex")).toBe(hash);
  }
});
