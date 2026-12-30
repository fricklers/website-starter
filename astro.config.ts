import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { allowedElsewhere, site } from "./src/site";

export default defineConfig({
  site: site.url,
  output: "static",
  trailingSlash: "never",
  compressHTML: true,
  build: { format: "file", inlineStylesheets: "always" },
  devToolbar: { enabled: false },
  server: { host: "127.0.0.1", port: 4321 },
  integrations: [react()],
  image: { layout: "constrained", responsiveStyles: true },
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self'",
        "font-src 'self'",
        `connect-src ${["'self'", ...allowedElsewhere.connections].join(" ")}`,
        `frame-src ${allowedElsewhere.frames.join(" ") || "'none'"}`,
        "base-uri 'none'",
        "form-action 'none'",
      ],
      scriptDirective: { resources: ["'self'", ...allowedElsewhere.scripts] },
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: "attribute" }] },
    },
  },
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
