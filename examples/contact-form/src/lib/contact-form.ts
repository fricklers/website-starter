import type { Outcome } from "../../worker/contact";

declare global {
  interface Window {
    turnstile?: { reset(): void };
  }
}

type State = "ready" | "unchecked" | "sending" | Outcome;

const STATES: Record<State, { text: string; canEdit: boolean }> = {
  ready: { text: "", canEdit: true },
  unchecked: {
    text: "The spam check is still busy. Wait a moment and send again, or send an email.",
    canEdit: true,
  },
  sending: { text: "Sending your message.", canEdit: false },
  sent: { text: "Thank you. Your message was sent.", canEdit: true },
  incomplete: { text: "Check your name, email address and message.", canEdit: true },
  "not-verified": { text: "The spam check did not pass. Try again.", canEdit: true },
  "too-many": { text: "Too many messages. Try again in a minute.", canEdit: true },
  failed: { text: "Your message was not sent. Try again, or send an email.", canEdit: true },
};

function isOutcome(value: unknown): value is Outcome {
  return typeof value === "string" && value in STATES;
}

async function send(data: FormData): Promise<Outcome> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        email: data.get("email"),
        message: data.get("message"),
        token: data.get("cf-turnstile-response"),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const { outcome }: { outcome?: unknown } = await response.json();
    return isOutcome(outcome) ? outcome : "failed";
  } catch {
    return "failed";
  }
}

export function start(): void {
  const form = document.querySelector<HTMLFormElement>("#contact");
  const status = document.querySelector<HTMLElement>("#contact-status");
  const fields = form?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[required]");
  if (!form || !status || !fields) throw new Error("The contact form is not complete.");
  let state: State = "ready";

  function move(next: State): void {
    state = next;
    if (status) status.textContent = STATES[state].text;
    for (const field of fields ?? []) field.readOnly = !STATES[state].canEdit;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!STATES[state].canEdit) return;
    const data = new FormData(form);
    if (!data.get("cf-turnstile-response")) return move("unchecked");
    move("sending");
    const outcome = await send(data);
    if (outcome === "sent") form.reset();
    window.turnstile?.reset();
    move(outcome);
  });
}
