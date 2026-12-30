import { afterEach, expect, spyOn, test } from "bun:test";
import { answer, type Env } from "../worker/contact";

const ADDRESS = "https://shop.invalid/api/contact";
const good = { name: "Ann", email: "ann@home.invalid", message: "Hello", token: "token" };
const passes = { success: true, hostname: "shop.invalid", action: "contact" };
const network = spyOn(globalThis, "fetch");
const log = spyOn(console, "error").mockImplementation(() => {});

afterEach(() => {
  network.mockReset();
  log.mockClear();
});

function turnstile(result: object, status = 200): void {
  network.mockImplementation(
    Object.assign(async () => Response.json(result, { status }), { preconnect: () => {} }),
  );
}

async function send(
  body: unknown,
  options: { headers?: Record<string, string>; free?: boolean; email?: () => Promise<void> } = {},
) {
  const sent: Parameters<Env["EMAIL"]["send"]>[0][] = [];
  const env: Env = {
    ASSETS: { fetch: async () => new Response() },
    LIMIT: { limit: async () => ({ success: options.free ?? true }) },
    EMAIL: {
      send: async (message) => {
        await options.email?.();
        sent.push(message);
      },
    },
    TURNSTILE_SECRET: "secret",
    CONTACT_TO: "owner@home.invalid",
  };
  const response = await answer(
    new Request(ADDRESS, {
      method: "POST",
      headers: {
        Origin: "https://shop.invalid",
        "Content-Type": "application/json",
        "CF-Connecting-IP": "192.0.2.1",
        ...options.headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );
  return { status: response.status, ...(await response.json()), sent };
}

test("a checked message goes to the owner, and answers go to the visitor", async () => {
  turnstile(passes);
  const { status, outcome, sent } = await send(good);
  expect([status, outcome]).toEqual([200, "sent"]);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    to: "owner@home.invalid",
    replyTo: "ann@home.invalid",
    subject: "Message from Ann",
  });
  const [address, request] = network.mock.calls[0] ?? [];
  expect(address).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
  expect(String(request?.body)).toBe("secret=secret&response=token&remoteip=192.0.2.1");
});

test.each([
  ["a failed check", { ...passes, success: false }],
  ["a token from another site", { ...passes, hostname: "other.invalid" }],
  ["a token for something else", { ...passes, action: "login" }],
])("%s sends nothing", async (_, result) => {
  turnstile(result);
  expect(await send(good)).toEqual({ status: 403, outcome: "not-verified", sent: [] });
});

test.each([
  ["no JSON", "name=Ann"],
  ["nothing", "null"],
  ["a missing field", { ...good, message: undefined }],
  ["an empty field", { ...good, name: "  " }],
  ["a field of the wrong kind", { ...good, name: ["Ann"] }],
  ["a second line in the name", { ...good, name: "Ann\r\nBcc: all@home.invalid" }],
  ["two email addresses", { ...good, email: "ann@home.invalid,bob@home.invalid" }],
  ["a message that is too long", { ...good, message: "x".repeat(5_001) }],
  ["a body that is too large", { ...good, extra: "x".repeat(40_000) }],
])("%s is refused before the spam check", async (_, body) => {
  expect(await send(body)).toEqual({ status: 400, outcome: "incomplete", sent: [] });
  expect(network).not.toHaveBeenCalled();
});

test("other websites, other formats and floods are refused", async () => {
  const other = await send(good, { headers: { Origin: "https://other.invalid" } });
  const plain = await send(good, { headers: { "Content-Type": "text/plain" } });
  const flood = await send(good, { free: false });
  expect([other.status, plain.status, flood.status]).toEqual([403, 415, 429]);
  expect(network).not.toHaveBeenCalled();
});

test("a message that cannot be sent is never called sent", async () => {
  turnstile({}, 500);
  expect(await send(good)).toEqual({ status: 502, outcome: "failed", sent: [] });
  turnstile(passes);
  const refused = await send(good, { email: () => Promise.reject(new Error("no")) });
  expect(refused).toEqual({ status: 502, outcome: "failed", sent: [] });
  expect(JSON.stringify(log.mock.calls)).not.toContain("ann@home.invalid");
});
