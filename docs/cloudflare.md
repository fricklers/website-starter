# Cloudflare

Your site is hosted on your own Cloudflare account, for $0 a month. You create the free account and sign in, and your agent does the rest with you.

Cloudflare calls the thing that serves the site a Worker. Its name is in `cloudflare.config.ts`.

To find a `cf` command, run `bunx cf cli search "what you want to do"`. Keep names, domains and IDs out of the search.

Agents: do what you can with `bunx cf` and `gh`. For steps that need the dashboard, tell the person what to do, or read [Help in the dashboard](#help-in-the-dashboard).

## What it costs

| What                                       | Price                                                                                                                         |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Serving the site, any number of visitors   | Free. [Static files are free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| An address like `my-site.name.workers.dev` | Free. Cloudflare means it for personal and hobby sites                                                                        |
| HTTPS, protection against attacks          | Free                                                                                                                          |
| A [form](contact-form.md), if you add one  | Free, up to 100,000 requests a day                                                                                            |
| A [blog](blog.md) in the site              | Free                                                                                                                          |
| A blog in EmDash, a CMS                    | Count on $5 a month. Most sites do not need it                                                                                |
| Your own domain                            | A yearly fee, wherever you buy it. The only thing you may want to pay for                                                     |

The free plan takes up to 20,000 files of at most 25 MiB each.

## Put it online

**Person:** create a free account at [dash.cloudflare.com](https://dash.cloudflare.com), then run this and approve it in the browser:

```bash
bunx cf auth login
bunx cf auth whoami
```

**Agent:**

```bash
bun run verify
bun run deploy
```

The first time, this creates the Worker and prints its `workers.dev` address. Until the site knows its address, its pages ask search engines not to list them, so this first version is never found by mistake.

Without a domain, the printed address is the address of the site. Tell the site about it and publish again:

```bash
bun run address https://my-site.name.workers.dev
bun run deploy
```

With a domain, go on with "Use your own domain" below. You can also do that later.

## Let GitHub publish

The site has to be online once before this, because the token only works for a Worker that exists.

**Person:** in Cloudflare, open **Workers & Pages**, the Worker, **Settings**, **Builds**. Next to **API token for external CI/CD**, choose **Create token**.

If the site already has its own domain, that domain is listed under **Scope** too. Remove it there: with it, the token could change routes for the whole domain. Only the name of the Worker should be left. The token can then publish this Worker and nothing else, and the domain stays connected.

Do not connect the repository on the same page: Cloudflare would then publish without waiting for the checks.

**Agent:** find the account ID with `bunx cf auth whoami` and store it:

```bash
gh variable set CLOUDFLARE_ACCOUNT_ID --body "the account ID"
```

**Person:** store the token. The command asks for it, so it never appears in the chat or the history:

```bash
gh api -X PUT repos/{owner}/{repo}/environments/production
gh secret set CLOUDFLARE_API_TOKEN --env production
```

Private repository on GitHub's free plan? Leave out the first line and `--env production`.

Then limit the `production` environment to `main` on GitHub, under **Settings**, **Environments**. Run the workflow from the **Actions** tab once the site is online: its last steps check the real address.

## Use your own domain

The domain must use Cloudflare's nameservers. It can stay registered where you bought it.

### You do not have a domain yet

Buy one in Cloudflare under **Domains**. It is ready to use, so go to "Attach it".

### The domain is somewhere else

1. In Cloudflare, choose **Domains**, **Onboard a domain**, and pick the free plan.
2. Compare the DNS records Cloudflare found with the ones at your current provider. **Copy every missing one, above all `MX` and `TXT`, or email stops working.** The scan does not always find everything.
3. If DNSSEC is on at the registrar, turn it off and wait until the old record has expired, usually a day. Otherwise the domain can stop working.
4. At the registrar, replace the nameservers with the two Cloudflare gives you. Look for "Nameservers" or "DNS" in the domain's settings.
5. Wait until Cloudflare shows the domain as active. Turn DNSSEC back on through Cloudflare if you want it.

You can check from the terminal:

```bash
dig +short NS mysite.com
```

### You cannot change the nameservers

Cloudflare's free plan cannot serve the domain then. Use another domain, keep the `workers.dev` address, or upload `dist` to a host that works with your DNS. Another host will not read `public/_headers`, so set those headers there.

### Attach it

1. If the domain already points to an old site, remove its `A`, `AAAA` or `CNAME` record for that exact name. Leave `MX` and `TXT` alone. The old site goes offline at this point, so ask first.
2. **Agent:** ask the person if the domain may be connected now. Then add this line under `workersDev` in `cloudflare.config.ts`, with the real domain:

   ```ts
   domains: ["mysite.com"],
   ```

   Run `bun run deploy`. Cloudflare adds the DNS record and the certificate. Then remove the line again and do not commit it: the token cannot manage domains, so publishing from GitHub would fail. The domain stays connected without it.

   **Or the person:** open the Worker in Cloudflare and add the domain on its **Domains** page.

3. If the site used the `workers.dev` address until now, run `bun run address https://mysite.com` and publish.

### Send www to the main address

1. In the domain's **DNS**, add an `AAAA` record named `www` with the content `100::`, proxied. It only gives the redirect something to work on.
2. Under **Rules**, create a redirect from the "Redirect from WWW to root" template.

### Turn off the second address

Once the domain works, set `workersDev: false` in `cloudflare.config.ts` and publish. The site then has one address, and search engines see no copy.

## Help in the dashboard

**Agent:** only when the person asks you to do it for them. Never use their everyday browser, because they are signed in to everything there. Cloudflare turns away sign-ins in a browser that is already being controlled, so connect after they signed in:

1. Start the normal Chrome with a new, empty folder as `--user-data-dir`, `--remote-debugging-address=127.0.0.1`, a free `--remote-debugging-port`, and Cloudflare's sign-in page.
2. **Person:** sign in to Cloudflare there, and to nothing else. Wait until they say it worked. If a check asks if they are human, only they answer it.
3. Connect, for example with Playwright's `connectOverCDP`, and do only what was agreed. Ask before changing a setting for the whole domain.
4. Never show a token, also not in a screenshot or a log. Send it straight to `gh secret set`.
5. Sign out, close that Chrome and delete the folder. Until then, other programs on the computer can use that sign-in too.

## Settings for the domain

Needed, or a check or a promise of this starter breaks:

| Setting                   | Set to | Why                                                                             |
| ------------------------- | ------ | ------------------------------------------------------------------------------- |
| Always Use HTTPS          | On     | Nobody lands on an insecure page                                                |
| Web Analytics             | Off    | It adds a script, which the security policy blocks. See [below](#web-analytics) |
| Email Address Obfuscation | Off    | It adds a script to pages with an email address, and the policy blocks it       |
| Managed `robots.txt`      | Off    | The site has its own. See [search](search.md#decide-what-ai-may-do)             |

Optional, your choice:

| Setting                 | Suggested | Why                                                                                           |
| ----------------------- | --------- | --------------------------------------------------------------------------------------------- |
| Network Error Logging   | Off       | It stores a reporting address in the visitor's browser. Always on for a `workers.dev` address |
| Bot Fight Mode          | Off       | It can set a cookie and block useful bots                                                     |
| Browser Integrity Check | Off       | It turns away simple scripts and some AI agents                                               |
| Blocking of AI bots     | Off       | Assistants cannot read or quote a site that blocks them. Turn it on to stay out               |

For encryption and DNSSEC, see [security](security.md#do-this-once-person). DDoS protection and the managed firewall rules stay on by themselves.

### Web Analytics

Cloudflare can add its visitor statistics to every page of a domain, subdomains included, without a change in your code. The privacy page of this starter says there are none.

- **Agent:** after connecting a domain, run `curl -s -H "Accept: text/html" https://mysite.com | grep cloudflareinsights` with the real address. No result means it is off. The check after publishing looks for it too.
- **Person:** if it is on, open **Web Analytics** in the menu of your Cloudflare account, not in the Worker. Choose **Manage site** next to the domain, then **Disable**. This stops it for every site on that domain. To keep it for the others, use **Rules** there.

**Observability** in the Worker is something else: the Worker's own logs. It adds nothing to your pages.

If you want visitor statistics, follow [privacy](privacy.md#add-cloudflare-web-analytics), so that the privacy page and the security policy match.

## When something fails

| What you see                                   | What to do                                                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `publish` is skipped                           | `CLOUDFLARE_ACCOUNT_ID` is missing in the GitHub variables                                           |
| A new domain does not open on this computer    | It can remember for some minutes that the address did not exist. Try a phone without Wi-Fi           |
| Authentication error while publishing          | The token is missing, expired or made for another Worker. Make a new one                             |
| "Check that the live site is this build" fails | The domain is not connected yet, or a Cloudflare setting changes the pages (settings for the domain) |
| "Required secrets" are missing                 | You added the contact form. The person runs `bun run secrets`                                        |
| "Cloudflare Web Analytics added to it"         | Turn it off, see [Web Analytics](#web-analytics)                                                     |
| Only "Tell search engines" fails               | The site is live. Run the job again later                                                            |
| The new version is broken                      | Revert the pull request and merge that                                                               |
