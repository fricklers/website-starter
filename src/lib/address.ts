export const EXAMPLE_URL = "https://example.com";

export function hasAddress(url: string): boolean {
  return new URL(url).origin !== EXAMPLE_URL;
}
