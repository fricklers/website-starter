import { expect, test } from "bun:test";
import { report, steps, type Facts, type Step } from "../scripts/progress";
import { isFreeAddress, parseAddress, setValue, slug } from "../scripts/site-file";

const finished: Facts = {
  setUp: true,
  hook: { wanted: "on", state: "on" },
  exampleText: [],
  exampleImages: [],
  github: "current",
  address: "own",
  online: "this-site",
  token: "ready",
  workersDev: false,
  google: true,
};

function unfinished(change: Partial<Facts>): string[] {
  return steps({ ...finished, ...change })
    .filter(({ status }: Step) => status.state === "todo")
    .map(({ title }) => title);
}

test("a finished site has nothing left, except what only a person knows", () => {
  expect(unfinished({})).toEqual([]);
  expect(report(steps(finished))).toContain("[?] Tell search engines");
  expect(report(steps(finished))).toContain("Nothing left");
});

test.each<[Partial<Facts>, string]>([
  [{ setUp: false }, "Name the site"],
  [{ hook: { wanted: "on", state: "off" } }, "Pre-push hook: on"],
  [{ hook: { wanted: "on", state: "no-repository" } }, "Pre-push hook: on"],
  [{ hook: { wanted: "off", state: "on" } }, "Pre-push hook: off, as chosen"],
  [{ exampleText: ["src/site.ts"] }, "Replace the example text"],
  [{ exampleImages: ["public/icon.svg"] }, "Replace the example images"],
  [{ github: "none" }, "Put this version on GitHub"],
  [{ github: "starter" }, "Put this version on GitHub"],
  [{ github: "uncommitted" }, "Put this version on GitHub"],
  [{ github: "unreachable" }, "Put this version on GitHub"],
  [{ github: "behind" }, "Put this version on GitHub"],
  [{ address: "unknown" }, "Put it online"],
  [{ online: "nothing" }, "Put it online"],
  [{ online: "other-site" }, "Put it online"],
  [{ online: "old-address" }, "Put it online"],
  [{ token: "unseen" }, "Let GitHub publish from now on"],
  [{ token: "no-account" }, "Let GitHub publish from now on"],
  [{ token: "no-token" }, "Let GitHub publish from now on"],
  [{ workersDev: true }, "Keep one address"],
  [{ google: false }, "Tell search engines"],
])("%j leaves only: %s", (change, title) => {
  expect(unfinished(change)).toEqual([title]);
});

test.each(["on", "off"] as const)("without a repository, git comes first: %s", (wanted) => {
  const text = report(steps({ ...finished, hook: { wanted, state: "no-repository" } }));
  expect(text).toContain("git init -b main");
  expect(text.includes("bun run hook on")).toBe(wanted === "on");
  expect(text).not.toContain("bun run hook off");
});

test.each(["own-hooks", "inside-another"] as const)("hooks of someone else: %s", (state) => {
  const asked = report(steps({ ...finished, hook: { wanted: "on", state } }));
  expect(asked).toContain("[?] Pre-push hook: on");
  expect(asked).toContain("left alone");
  const off = report(steps({ ...finished, hook: { wanted: "off", state } }));
  expect(off).toContain("[x] Pre-push hook: off, as chosen");
});

test("a free address keeps its workers.dev address", () => {
  expect(unfinished({ address: "free", workersDev: true })).toEqual([]);
});

test("the first unfinished step is the next one", () => {
  const text = report(steps({ ...finished, exampleText: ["src/site.ts"], google: false }));
  expect(text).toContain("Next: Replace the example text");
  expect(text).not.toContain("Next: Tell search engines");
});

test("addresses must be https, complete and without a path", () => {
  expect(parseAddress(" https://Joe.example ")?.origin).toBe("https://joe.example");
  for (const wrong of ["", "joe.com", "http://joe.com", "https://joe.com/x", "https://joe"]) {
    expect(parseAddress(wrong)).toBeUndefined();
  }
  expect(parseAddress("https://example.com")).toBeUndefined();
  expect(isFreeAddress("https://a.b.workers.dev")).toBe(true);
  expect(isFreeAddress("https://workers.dev.evil.example")).toBe(false);
});

test("names become safe Worker names", () => {
  expect(slug(`Joe's "Café" & Co`)).toBe("joes-cafe-co");
  expect(slug("東京")).toBe("my-site");
  expect(slug("a".repeat(80))).toHaveLength(54);
});

test("values are written as text, never as code", () => {
  const text = 'export const site = {\n  name: "Old",\n  url: "x",\n};\n';
  const name = '"; process.exit(); // ${1} $& \\';
  const changed = setValue(text, "name", name);
  expect(changed).toContain(`  name: ${JSON.stringify(name)},\n  url: "x",`);
  expect(setValue(changed, "name", "New")).toBe(text.replace("Old", "New"));
  expect(() => setValue(text, "missing", "x")).toThrow("missing");
});

test.each([
  ['"https://a.example", // change to "production"', '"new", // change to "production"'],
  [`'it\\'s', /* or 'this' */`, `"new", /* or 'this' */`],
  ['"a \\"b\\" c", other: "kept"', '"new", other: "kept"'],
  ['"last" // a "comment"', '"new" // a "comment"'],
  ['""', '"new"'],
])("only the value changes: %s", (before, after) => {
  const file = (value: string) => `export const site = {\n  url: ${value}\n};\n`;
  expect(setValue(file(before), "url", "new")).toBe(file(after));
});

test.each(['"https://" + host,', "`https://a.example`,", "address,"])(
  "a value that is not plain text is refused: %s",
  (value) => {
    expect(() => setValue(`{\n  url: ${value}\n}`, "url", "new")).toThrow("url");
  },
);

test("the example address is refused in every form", () => {
  expect(parseAddress("https://EXAMPLE.com/")).toBeUndefined();
});
