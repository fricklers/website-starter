# Example: a contact form with Turnstile

The starter shows an email address, and that is enough for most sites. This is an example for when you want a form. It is not part of the site until you copy it in.

It costs nothing extra on Cloudflare's free plan, but the site needs its own domain on Cloudflare, because it has to send email from it.

Use it as the pattern for any form: [Turnstile](https://developers.cloudflare.com/turnstile/) stops bots only when a server asks Cloudflare whether the check is real. A widget on the page alone stops nobody.

## 1. Prepare Cloudflare (person)

1. **Email Service**, **Email Sending**, **Onboard Domain**: choose the site's domain. Does it already send email, for example through Google or Microsoft? Check first that it has a `TXT` record named `_dmarc`. Without one, Cloudflare adds a strict one, and mail from a service that is not set up well can then be refused.
2. **Email Service**, **Email Routing**, **Destination Addresses**: add the address where you want the messages, and open the link in the email you get. The free plan only sends to verified addresses.
3. **Turnstile**, add a widget: enter the site's domain, choose **Managed**. Give the agent the **site key**, which is public. Keep the **secret key** to yourself.

## 2. Copy the example in (agent)

```bash
cp -R examples/contact-form/. .
```

This replaces `src/pages/contact.astro` and adds the form, a small Worker, its tests and two scripts. Then change four files.

`src/site.ts`: add the settings, and allow Turnstile. `from` is an address at the onboarded domain and needs no mailbox.

```ts
export const contactForm = {
  siteKey: "the site key",
  from: "website@mysite.com",
};

export const allowedElsewhere = {
  scripts: ["https://challenges.cloudflare.com"],
  connections: [] as string[],
  frames: ["https://challenges.cloudflare.com"],
};
```

`cloudflare.config.ts`: import `bindings` from `cf/config` and `contactForm` from `./src/site.ts`, then replace `assets` with:

```ts
assets: { notFoundHandling: "404-page", runWorkerFirst: ["/api/*"] },
env: {
  ASSETS: bindings.assets(),
  LIMIT: bindings.rateLimit({ namespace: "1", simple: { limit: 5, period: 60 } }),
  EMAIL: bindings.sendEmail({ allowedSenderAddresses: [contactForm.from] }),
  TURNSTILE_SECRET: bindings.secret(),
  CONTACT_TO: bindings.secret(),
},
```

Do not add an `entrypoint`. `cf build` then skips a static site without a word, and the previous build gets published.

`package.json`: change these scripts. The new build adds the Worker and stops if it would publish anything but what was just built.

```json
"build": "bun scripts/build.ts",
"deploy": "bun run build && cf deploy --prebuilt",
"secrets": "bun scripts/secrets.ts",
```

`src/pages/privacy.astro`: say what happens to a message. Make it true for the site:

> We use your name, email address and message only to answer you. They arrive by email and are not kept on this website. Cloudflare Turnstile checks that you are not a bot. It uses technical data such as your IP address and browser, as its [privacy addendum](https://www.cloudflare.com/turnstile-privacy-policy/) explains.

Run `bun run verify` and commit. Do not get it on `main` yet: GitHub cannot publish the form while the secrets are missing.

## 3. Store the secrets and publish (person)

In your own terminal:

```bash
bun run secrets
```

It asks for the secret key and your address without showing them, and publishes the site with both. Cloudflare stores them encrypted, and later publishes keep them.

Then send a message on the live site and check that it arrives. Look in the spam folder too.

## What protects it

- The Worker accepts a spam check only for this site and this form.
- Only this site can use the form, five times a minute per visitor in each Cloudflare location.
- Every field has a maximum length, and the message is plain text.
- Nothing is stored, and messages never appear in logs.

Turnstile has [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) that show the widget locally. This Worker refuses them on purpose, because they work on every site.
