export const site = {
  name: "Northside Bikes",
  url: "https://example.com",
  language: "en",
  shareImageAlt: "Your bike, fixed while you wait",
  contact: "hello@example.com",
  sameAs: [] as string[],
  indexNow: "",
  googleVerification: "",
};

export const allowedElsewhere = {
  scripts: [] as string[],
  connections: [] as string[],
  frames: [] as string[],
};

export interface PageInfo {
  label: string;
  title: string;
  description: string;
  inFooter?: boolean;
}

export const pages: Record<string, PageInfo> = {
  "/": {
    label: "Home",
    title: `${site.name}: repairs while you wait`,
    description:
      "A made-up bike repair shop that shows what this website starter can do. Replace it with your own site.",
  },
  "/about": {
    label: "About",
    title: `About the shop | ${site.name}`,
    description: `Who runs ${site.name}, the example shop in this website starter.`,
  },
  "/contact": {
    label: "Contact",
    title: `Contact | ${site.name}`,
    description: `How to reach ${site.name}, the example shop in this website starter.`,
  },
  "/privacy": {
    label: "Privacy",
    title: `Privacy | ${site.name}`,
    description: `What ${site.name} does and does not know about you when you visit this website.`,
    inFooter: true,
  },
};

export function pageUrl(path: string): string {
  return new URL(path, site.url).href;
}
