import { run } from "./run";

const files = ["package.json", "bun.lock"];
const before = await Promise.all(files.map((file) => Bun.file(file).text()));

if ((await run("bun", "update", "--latest")) && (await run("bun", "run", "verify"))) {
  console.log(
    "\nEvery package is on the newest release that is at least 7 days old. Look at the site before publishing: checks do not see everything.",
  );
} else {
  await Promise.all(files.map((file, index) => Bun.write(file, before[index] ?? "")));
  const restored = await run("bun", "install", "--frozen-lockfile");
  console.error(
    restored
      ? "\nThe update did not pass the checks, so the old versions are back. See the error above."
      : "\nThe update failed and so did going back. Run bun install and read the error.",
  );
  process.exit(1);
}
