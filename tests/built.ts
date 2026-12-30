import { fileURLToPath } from "node:url";

export const dist = fileURLToPath(new URL("../dist/", import.meta.url));
export const files = [...new Bun.Glob("**/*").scanSync(dist)];
export const htmlFiles = files.filter((file) => file.endsWith(".html"));

export function read(file: string): Promise<string> {
  return Bun.file(dist + file).text();
}

export function attributes(html: string, selector: string, name: string): string[] {
  const found: string[] = [];
  new HTMLRewriter()
    .on(selector, { element: (element) => void found.push(element.getAttribute(name) ?? "") })
    .transform(html);
  return found;
}
