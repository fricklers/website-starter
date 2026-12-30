# Security

A site that is only files has no login, database or server to break into. What is left is what the pages may load, who can publish, and which packages build it.

## On by default

| What                                                                                           | Where                                         |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Pages run only their own scripts. No inline scripts, no frames, no other sites                 | `astro.config.ts`, tested on every page       |
| No one can show the site inside theirs, and browsers only use HTTPS                            | `public/_headers`                             |
| The site cannot ask for the camera, microphone or location                                     | `public/_headers`                             |
| Packages are pinned, public for 7 days, checked for known problems, and run no install scripts | `bunfig.toml`, [packages](packages.md)        |
| Passwords and keys are looked for in the whole history                                         | `.github/workflows/ci.yml`                    |
| GitHub can publish this one Worker and do nothing else in Cloudflare                           | [The token](cloudflare.md#let-github-publish) |
| The publishing token is only visible to the step that publishes                                | `.github/workflows/ci.yml`                    |

## Do this once (person)

1. Turn on two-step sign-in, best with a passkey, for GitHub, Cloudflare, your email and the company where the domain is registered. Whoever gets into one of these owns the site.
2. Keep the domain locked against transfer, and let it renew by itself.
3. In Cloudflare, under **SSL/TLS**, **Edge Certificates**, set **Minimum TLS Version** to 1.2 and keep **TLS 1.3** on.
4. Under **DNS**, **Settings**, turn on DNSSEC. If the domain is registered elsewhere, add the record Cloudflare shows you there.

## Safe against quantum computers

Someone can record encrypted traffic today and open it once quantum computers are strong enough. Cloudflare already prevents that for this site, with nothing to set up: over TLS 1.3 it agrees on keys with `X25519MLKEM768`, which combines today's method with a post-quantum one. Current versions of the big browsers use it.

Open `https://mysite.com/cdn-cgi/trace` in a browser and look for `kex=X25519MLKEM768`. With OpenSSL 3.5 or newer:

```bash
openssl s_client -connect mysite.com:443 -groups X25519MLKEM768 </dev/null 2>/dev/null | grep -i "group"
```

This protects what is sent. The certificates that prove who the site is still use today's methods everywhere on the web. Cloudflare and the browsers will replace those, not you. Never add encryption of your own.

## Rules for agents

- Never ask for, print or commit a password, token or secret key. The person types it into a command that hides it.
- Never add `unsafe-inline` or `unsafe-eval` for scripts, or an address with `*`.
- Never put text from a visitor or another site in a page with `set:html`.
- A CMS brings a login and a database. Read [what it takes](blog.md#look-after-it) before adding one.
- Every form needs its check on the server. Start from the [example](contact-form.md).
- Run a tool that is not installed with `bunx --minimum-release-age=604800`. Plain `bunx` ignores the 7 days.
- When you find a weakness, stop and tell the person first.
