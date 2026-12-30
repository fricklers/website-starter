import { rm } from "node:fs/promises";
import config from "../cloudflare.config";
import { run } from "./run";

const OUTPUT = ".cloudflare/output";
const WORKER = `${OUTPUT}/v1/workers/default`;

async function fingerprints(folder: string): Promise<string[]> {
  const files = [...new Bun.Glob("**/*").scanSync({ cwd: folder, dot: true })].toSorted();
  return Promise.all(
    files.map(async (file) => {
      const content = await Bun.file(`${folder}/${file}`).arrayBuffer();
      return `${file} ${Bun.SHA256.hash(content, "hex")}`;
    }),
  );
}

async function addWorker(): Promise<void> {
  const built = await Bun.build({
    entrypoints: ["worker/index.ts"],
    outdir: `${WORKER}/bundle`,
    target: "browser",
    format: "esm",
  });
  if (built.outputs.length !== 1) throw new Error("The Worker has to be one file.");
  const settings = Bun.file(`${WORKER}/worker.config.json`);
  const manifest = {
    type: "complete",
    mainModule: "index.js",
    modules: { "index.js": { type: "esm" } },
  };
  await Bun.write(
    settings,
    JSON.stringify({ ...(await settings.json()), env: config.worker.env, manifest }),
  );
}

await rm(OUTPUT, { recursive: true, force: true });
if (!(await run("cf", "build"))) process.exit(1);
await addWorker();
if (!Bun.deepEquals(await fingerprints("dist"), await fingerprints(`${WORKER}/assets`))) {
  throw new Error("The files to publish are not the files that were built.");
}
