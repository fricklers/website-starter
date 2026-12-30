import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { read } from "./run";

const FOLDER = ".githooks";
const PREPARE = "bun scripts/hook.ts install";

export type Choice = "on" | "off";
export type HookState = Choice | "own-hooks" | "inside-another" | "no-repository";

export const LEFT_ALONE: Partial<Record<HookState, string>> = {
  "own-hooks": "This repository already has its own git hooks, so they were left alone.",
  "inside-another": "This folder is inside another git repository, so its hooks were left alone.",
};

export function isChoice(value: unknown): value is Choice {
  return value === "on" || value === "off";
}

export function withHook(packageJson: string, choice: Choice): string {
  const data = JSON.parse(packageJson);
  if (choice === "on") data.scripts.prepare = PREPARE;
  else delete data.scripts.prepare;
  return `${JSON.stringify(data, null, 2)}\n`;
}

async function state(): Promise<HookState> {
  const folder = await read("git", "rev-parse", "--show-prefix");
  if (folder === undefined) return "no-repository";
  if (folder) return "inside-another";
  const configured = await read("git", "config", "core.hooksPath");
  if (configured) return resolve(configured) === resolve(FOLDER) ? "on" : "own-hooks";
  const standard = await read("git", "rev-parse", "--git-path", "hooks");
  const files = standard ? await readdir(standard).catch(() => []) : [];
  return files.some((file) => /^[a-z-]+$/.test(file)) ? "own-hooks" : "off";
}

export async function applyHook(choice: Choice): Promise<HookState> {
  const before = await state();
  if (before === choice || !isChoice(before)) return before;
  if (choice === "on") await read("git", "config", "core.hooksPath", FOLDER);
  else await read("git", "config", "--unset", "core.hooksPath");
  return state();
}

export async function hookState(): Promise<{ wanted: Choice; state: HookState }> {
  const { scripts } = await Bun.file("package.json").json();
  return { wanted: scripts.prepare === PREPARE ? "on" : "off", state: await state() };
}

if (import.meta.main) {
  const choice = process.argv[2];
  if (choice === "install") {
    const note = LEFT_ALONE[await applyHook("on")];
    if (note) console.log(note);
    process.exit();
  }
  if (!isChoice(choice)) {
    console.error("Use: bun run hook on, or bun run hook off");
    process.exit(1);
  }
  const found = await applyHook(choice);
  if (choice === "on" && found !== "on") {
    console.error(
      LEFT_ALONE[found]
        ? `${LEFT_ALONE[found]} To run the checks before a push, add "bun run verify" to that pre-push hook.`
        : "Git could not be changed. Run this inside the git repository.",
    );
    process.exit(1);
  }
  if (choice === "off" && found === "on") {
    console.error(
      "The hook is still on. It is set outside this repository: check your git settings.",
    );
    process.exit(1);
  }
  await Bun.write("package.json", withHook(await Bun.file("package.json").text(), choice));
  console.log(`The pre-push hook is ${choice}. Commit package.json to keep it that way.`);
}
