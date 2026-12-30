import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "./run";

const QUESTIONS = {
  TURNSTILE_SECRET: "Turnstile secret key:",
  CONTACT_TO: "Address that receives the messages, verified in Cloudflare:",
};

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!process.stdin.isTTY) {
  stop("The person runs this in their own terminal, so the secrets stay out of the chat.");
}

const secrets: Record<string, string> = {};
await run("stty", "-echo");
try {
  for (const [name, question] of Object.entries(QUESTIONS)) {
    secrets[name] = (prompt(question) ?? "").trim();
    console.log();
  }
} finally {
  await run("stty", "echo");
}
if (Object.values(secrets).includes("")) stop("Both are needed. Nothing was published.");

if (!(await run("bun", "run", "build"))) process.exit(1);
process.on("SIGINT", () => console.error("Stopping. Removing the secrets from this computer."));
const folder = await mkdtemp(join(tmpdir(), "secrets-"));
const file = join(folder, "secrets.json");
await writeFile(file, JSON.stringify(secrets), { mode: 0o600 });
const published = await run("cf", "deploy", "--prebuilt", "--secrets-file", file).finally(() =>
  rm(folder, { recursive: true }),
);
if (!published) process.exit(1);
