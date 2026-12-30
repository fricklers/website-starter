import { contactForm, site } from "../src/site";

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_BYTES = 32_768;
const FIELDS = { name: 100, email: 254, message: 5_000, token: 2_048 };

const STATUS = {
  sent: 200,
  incomplete: 400,
  "not-verified": 403,
  "too-many": 429,
  failed: 502,
};

export type Outcome = keyof typeof STATUS;
type Message = Record<keyof typeof FIELDS, string>;

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
  EMAIL: {
    send(message: {
      to: string;
      from: { email: string; name: string };
      replyTo: string;
      subject: string;
      text: string;
    }): Promise<unknown>;
  };
  TURNSTILE_SECRET: string;
  CONTACT_TO: string;
}

async function readBody(request: Request): Promise<string | undefined> {
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return undefined;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

function parse(body: string): Message | undefined {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (typeof data !== "object" || data === null) return undefined;
  const given = new Map<string, unknown>(Object.entries(data));
  const message: Message = { name: "", email: "", message: "", token: "" };
  for (const field of ["name", "email", "message", "token"] as const) {
    const value = given.get(field);
    if (typeof value !== "string") return undefined;
    message[field] = value.trim();
    if (!message[field] || message[field].length > FIELDS[field]) return undefined;
  }
  const oneLine = !/\p{Cc}/u.test(message.name);
  return oneLine && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(message.email)
    ? message
    : undefined;
}

async function verified(token: string, address: string, host: string, env: Env): Promise<boolean> {
  const response = await fetch(VERIFY, {
    method: "POST",
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: token,
      remoteip: address,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Turnstile answered ${response.status}`);
  const result: { success: boolean; hostname?: string; action?: string } = await response.json();
  return result.success && result.hostname === host && result.action === "contact";
}

async function handle(request: Request, env: Env): Promise<Outcome> {
  const address = request.headers.get("CF-Connecting-IP") ?? "";
  if (!(await env.LIMIT.limit({ key: address })).success) return "too-many";
  const body = await readBody(request);
  const message = body === undefined ? undefined : parse(body);
  if (!message) return "incomplete";
  const { hostname } = new URL(request.url);
  if (!(await verified(message.token, address, hostname, env))) return "not-verified";
  await env.EMAIL.send({
    to: env.CONTACT_TO,
    from: { email: contactForm.from, name: site.name },
    replyTo: message.email,
    subject: `Message from ${message.name}`,
    text: `${message.message}\n\n${message.name}\n${message.email}`,
  });
  return "sent";
}

function reply(status: number, outcome: Outcome, extra: Record<string, string> = {}): Response {
  return Response.json(
    { outcome },
    {
      status,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra },
    },
  );
}

export async function answer(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return reply(405, "incomplete", { Allow: "POST" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return reply(403, "not-verified");
  }
  if (request.headers.get("Content-Type") !== "application/json") return reply(415, "incomplete");
  try {
    const outcome = await handle(request, env);
    return reply(STATUS[outcome], outcome);
  } catch (error) {
    console.error("The contact form failed:", error instanceof Error ? error.message : error);
    return reply(STATUS.failed, "failed");
  }
}
