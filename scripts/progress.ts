import { LEFT_ALONE, type Choice, type HookState } from "./hook";

export interface Facts {
  setUp: boolean;
  hook: { wanted: Choice; state: HookState };
  exampleText: string[];
  exampleImages: string[];
  github: "none" | "starter" | "uncommitted" | "unreachable" | "behind" | "current";
  address: "unknown" | "free" | "own";
  online: "nothing" | "other-site" | "old-address" | "this-site";
  token: "unseen" | "no-account" | "no-token" | "ready";
  workersDev: boolean;
  google: boolean;
}

export type Status =
  { state: "done" } | { state: "todo"; todo: string } | { state: "ask"; question: string };

export interface Step {
  title: string;
  who: "agent" | "person" | "both";
  guide: string;
  status: Status;
}

const done: Status = { state: "done" };

function todo(text: string): Status {
  return { state: "todo", todo: text };
}

const GITHUB: Record<Facts["github"], Status> = {
  none: todo("There is no repository yet. Create one and push main."),
  starter: todo("This copy still points to the starter. Give it its own repository."),
  uncommitted: todo("There are uncommitted changes. Commit them and get them on main."),
  unreachable: todo("main is not on GitHub, or GitHub cannot be reached."),
  behind: todo("main on GitHub does not have this version. Push, merge or pull."),
  current: done,
};

const TOKEN: Record<Facts["token"], Status> = {
  unseen: todo("The GitHub CLI is missing or signed out. Run: gh auth login"),
  "no-account": todo("GitHub has no CLOUDFLARE_ACCOUNT_ID variable."),
  "no-token": todo("GitHub has no CLOUDFLARE_API_TOKEN secret."),
  ready: done,
};

function prePush({ wanted, state }: Facts["hook"]): Status {
  if (wanted === state) return done;
  if (state === "own-hooks" || state === "inside-another") {
    if (wanted === "off") return done;
    return {
      state: "ask",
      question: `${LEFT_ALONE[state]} Should its pre-push hook also run "bun run verify" here?`,
    };
  }
  if (state === "no-repository") {
    const then = wanted === "on" ? " Then run: bun run hook on" : "";
    return todo(
      `There is no git repository here yet. Install git if it is missing, and in this folder run: git init -b main.${then}`,
    );
  }
  return todo(
    `Git does not follow this choice yet. In the git repository, run: bun run hook ${wanted}`,
  );
}

function online({ address, online: found }: Facts): Status {
  if (address === "unknown") {
    return todo(
      "Run bun run deploy. Search engines skip this first version. Then run bun run address with the address it prints, or with the person's own domain, and deploy again.",
    );
  }
  switch (found) {
    case "this-site":
      return done;
    case "old-address":
      return todo("The site is online, but still says it lives somewhere else. Publish it again.");
    case "other-site":
      return todo(
        "Another site answers at this address. Publish this one, then connect the domain.",
      );
    case "nothing":
      return todo(
        address === "own"
          ? "Nothing answers at this address. Publish, then connect the domain."
          : "Nothing answers at this address. Publish it: bun run deploy",
      );
  }
}

export function steps(facts: Facts): Step[] {
  const { hook, exampleText, exampleImages } = facts;
  return [
    {
      title: "Name the site",
      who: "both",
      guide: "README.md",
      status: facts.setUp
        ? done
        : todo(
            'Ask for the name, whether all checks should run before every push, and whether they own a domain. Then run: bun run setup --name "Your Site" --hook on (or off). With a domain, add: --url https://yoursite.com',
          ),
    },
    {
      title: hook.wanted === "on" ? "Pre-push hook: on" : "Pre-push hook: off, as chosen",
      who: "agent",
      guide: "docs/github.md",
      status: prePush(hook),
    },
    {
      title: "Replace the example text",
      who: "both",
      guide: "AGENTS.md, Make it yours",
      status:
        exampleText.length === 0
          ? done
          : todo(`Write the real text. Example text is left in: ${exampleText.join(", ")}`),
    },
    {
      title: "Replace the example images",
      who: "agent",
      guide: "AGENTS.md, Make it yours",
      status:
        exampleImages.length === 0
          ? done
          : todo(`Missing or still the example: ${exampleImages.join(", ")}`),
    },
    {
      title: "Put this version on GitHub",
      who: "both",
      guide: "docs/github.md",
      status: GITHUB[facts.github],
    },
    { title: "Put it online", who: "both", guide: "docs/cloudflare.md", status: online(facts) },
    {
      title: "Let GitHub publish from now on",
      who: "both",
      guide: "docs/cloudflare.md, Let GitHub publish",
      status: TOKEN[facts.token],
    },
    {
      title: "Keep one address",
      who: "agent",
      guide: "docs/cloudflare.md, Use your own domain",
      status:
        facts.address === "own" && facts.workersDev
          ? todo(
              "Once the domain works, set workersDev to false in cloudflare.config.ts and publish, so search engines find one site and not two.",
            )
          : done,
    },
    {
      title: "Tell search engines",
      who: "both",
      guide: "docs/search.md",
      status: facts.google
        ? {
            state: "ask",
            question:
              "Was the sitemap submitted to Google, and the site added to Bing? If not, do it together.",
          }
        : todo("Verify the site in Google Search Console, submit the sitemap and add it to Bing."),
    },
  ];
}

const MARKS: Record<Status["state"], string> = { done: "[x]", todo: "[ ]", ask: "[?]" };

export function report(list: Step[]): string {
  const lines = list.map(({ title, status }) => `${MARKS[status.state]} ${title}`);
  for (const { guide, status } of list) {
    if (status.state === "ask") {
      lines.push("", `Ask the person: ${status.question}`, `Guide: ${guide}`);
    }
  }
  for (const { title, who, guide, status } of list) {
    if (status.state !== "todo") continue;
    lines.push("", `Next: ${title}`, status.todo, `Who: ${who}`, `Guide: ${guide}`);
    return lines.join("\n");
  }
  lines.push(
    "",
    "Nothing left that can be checked from here. AGENTS.md says how to change the site.",
  );
  return lines.join("\n");
}
