import { hasAddress } from "../src/lib/address";

export function parseAddress(text: string): URL | undefined {
  const url = URL.parse(text.trim());
  if (!url || url.protocol !== "https:" || !url.hostname.includes(".")) return undefined;
  if (url.href !== `${url.origin}/` || !hasAddress(url.origin)) return undefined;
  return url;
}

export function isFreeAddress(url: string): boolean {
  return new URL(url).hostname.endsWith(".workers.dev");
}

export function slug(text: string): string {
  const plain = text.normalize("NFKD").replace(/[\u0300-\u036f'’"]/g, "");
  const words = plain.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return words.slice(0, 54).replace(/^-|-$/g, "") || "my-site";
}

export function setValue(text: string, key: string, value: string): string {
  const quoted = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
  const line = new RegExp(`^(\\s+"?${key}"?: )(?:${quoted})(?=\\s*(?:,|}|/[/*]|$))`, "m");
  if (!line.test(text)) throw new Error(`there is no line with ${key}: "..."`);
  return text.replace(line, (_, start: string) => start + JSON.stringify(value));
}
