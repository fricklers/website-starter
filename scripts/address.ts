import { parseAddress, setValue } from "./site-file";

const address = parseAddress(process.argv[2] ?? "");
if (!address) {
  console.error("Give the address, without a path: bun run address https://yoursite.com");
  process.exit(1);
}
const file = "src/site.ts";
await Bun.write(file, setValue(await Bun.file(file).text(), "url", address.origin));
console.log(`The site now says it lives at ${address.origin}. Publish it again: bun run deploy`);
