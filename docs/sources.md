# Keeping the guides true

Last checked: 2026-12-30

The guides mix things that last with things that change. When they disagree with an official source below, **the source wins**. Follow it, then correct the guide in the same commit.

## What lasts

Decide by these when a guide says nothing or looks outdated:

1. Real text in plain HTML, with the element that fits. Every browser, search engine and screen reader understands it, now and later.
2. Everyone can use it: with a keyboard, a screen reader, a small screen, a slow connection.
3. Send less. No script, font, image or package without a reason a visitor would agree with.
4. Collect nothing you do not need. Ask first when you do.
5. Say true, useful things in clear words. That outlives every search engine trick.
6. Use what browsers already do before adding a package. A new browser feature is fine when the page still works without it.
7. A trend is not a reason. Change the site when it helps the people who use it.

## What changes, and where to look

| Topic                         | Changes                                  | Official source                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accessibility                 | WCAG version and level                   | [W3C: WCAG overview](https://www.w3.org/WAI/standards-guidelines/wcag/)                                                                                                                                                                                                                                                               |
| Menus, dialogs, tabs          | How they should behave                   | [W3C: ARIA patterns](https://www.w3.org/WAI/ARIA/apg/)                                                                                                                                                                                                                                                                                |
| Accessibility law in the EU   | Who must comply, and exceptions          | [European Commission](https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/european-accessibility-act-eaa_en)                                                                                                                                                                          |
| Cookies and consent in the EU | What needs consent                       | [Your Europe](https://europa.eu/youreurope/business/growing/digitalising/online-privacy/index_en.htm)                                                                                                                                                                                                                                 |
| Google Search                 | What helps and what is ignored           | [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)                                                                                                                                            |
| AI signals and `llms.txt`     | Who supports them                        | [Content Signals](https://contentsignals.org), [llms.txt](https://llmstxt.org)                                                                                                                                                                                                                                                        |
| Speed                         | What Google measures, and the limits     | [Web Vitals](https://web.dev/articles/vitals)                                                                                                                                                                                                                                                                                         |
| Images                        | Formats and options                      | [Astro: images](https://docs.astro.build/en/guides/images/)                                                                                                                                                                                                                                                                           |
| Astro, shadcn, Base UI, Bun   | Commands, options, major versions        | [Astro](https://docs.astro.build), [shadcn](https://ui.shadcn.com/docs), [Base UI](https://base-ui.com), [Bun](https://bun.com/docs)                                                                                                                                                                                                  |
| Cloudflare                    | Menu names, plans, prices, limits        | [Static assets](https://developers.cloudflare.com/workers/static-assets/), [domains](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/), [a domain on a Worker](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [Web Analytics](https://developers.cloudflare.com/web-analytics/) |
| Turnstile, sending email      | Limits of the free plan, setup           | [Turnstile](https://developers.cloudflare.com/turnstile/), [Email Service](https://developers.cloudflare.com/email-service/)                                                                                                                                                                                                          |
| EmDash                        | Setup, updates, what needs the paid plan | [EmDash](https://docs.emdashcms.com/deployment/cloudflare/), [Cloudflare: EmDash](https://developers.cloudflare.com/workers/framework-guides/web-apps/emdash/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/)                           |
| Encryption                    | TLS versions, post-quantum               | [Cloudflare: post-quantum](https://developers.cloudflare.com/ssl/post-quantum-cryptography/)                                                                                                                                                                                                                                          |
| GitHub                        | What each plan includes                  | [Environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)                                                                                                                                                                                                                       |

## Check them again

`bun run next` says so when the date at the top is more than 6 months old.

1. See whether the starter already did it: [take improvements from the starter](packages.md#take-improvements-from-the-starter).
2. If not, open each source and compare it with the guide. Correct what changed, and any test that enforces it.
3. Change the date only after doing that.

Packages have their own rhythm: Dependabot weekly, or `bun run update`.
