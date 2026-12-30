# Privacy, analytics and cookies

The starter sets no cookies, stores nothing in the browser, measures nothing and loads nothing from other companies. So it needs no cookie banner. One detail is Cloudflare's: on a free `workers.dev` address it always sends a header that asks the browser to report failed connections to Cloudflare. On your own domain you can [turn that off](cloudflare.md#settings-for-the-domain). The site still needs a privacy page, because the host handles IP addresses. That page is `src/pages/privacy.astro`: keep it true.

This is practical guidance, not legal advice. Rules differ by country and by kind of site.

## Do you need visitor numbers?

Start with the first one that answers your question.

| Choice                                | What you learn                                                           | Cookies                       | What to do                                         |
| ------------------------------------- | ------------------------------------------------------------------------ | ----------------------------- | -------------------------------------------------- |
| **Google Search Console** (suggested) | What people search for to find you, and how often they visit from Google | None                          | Nothing on the site. See [search](search.md)       |
| **Cloudflare's own traffic numbers**  | Requests, countries and errors. Counts bots too                          | None                          | Nothing on the site. Open the domain in Cloudflare |
| **Cloudflare Web Analytics**          | Page views, referrers and speed, for free                                | None, according to Cloudflare | Follow the steps below                             |
| **Google Analytics, ad pixels**       | Detailed behavior and ad results                                         | Yes                           | Ask for consent first. See below                   |

Agents: ask which question the person wants answered, then suggest the first row that answers it. Never add analytics because it is usual.

### Add Cloudflare Web Analytics

1. **Person:** in Cloudflare, open **Web Analytics**, add the site and choose **Enable with JS Snippet installation**. The automatic setup changes the pages, and then the security policy blocks it and the check after publishing fails. Copy the token from the snippet. It is not a secret.
2. **Agent:** in `src/site.ts`, set:

   ```ts
   export const allowedElsewhere = {
     scripts: ["https://static.cloudflareinsights.com/beacon.min.js"],
     connections: ["https://cloudflareinsights.com"],
   };
   ```

3. **Agent:** in `src/layouts/Base.astro`, before `</body>`, add:

   ```astro
   <script
     is:inline
     type="module"
     src="https://static.cloudflareinsights.com/beacon.min.js"
     data-cf-beacon={JSON.stringify({ token: "THE_TOKEN" })}
   ></script>
   ```

4. **Agent:** change the privacy page: it no longer keeps no statistics. Say what is measured, why and by whom.
5. **Agent:** after publishing, open the site and check that the browser console shows no blocked requests.

## When you need consent

In the EU and many other places, ask before storing or reading anything on someone's device, unless the site cannot do what the visitor asked for without it. That covers cookies, `localStorage` and similar tricks.

| Usually fine without asking                            | Ask first                                              |
| ------------------------------------------------------ | ------------------------------------------------------ |
| A shopping cart, staying signed in, a form in progress | Google Analytics and most other analytics with cookies |
| Spreading visitors over servers                        | Ads, ad pixels, following people across sites          |
| Remembering the answer to the consent question         | Social media buttons and embeds that set cookies       |

If you ask, do it properly:

1. Load nothing that needs consent before the visitor says yes. A banner that only informs is not enough.
2. Make saying no as easy as saying yes: same place, same size, one press.
3. Tick nothing in advance. Let people choose per purpose.
4. Without an answer, the answer is no. The site keeps working.
5. Keep a "Cookie settings" link in the footer, so people can change their mind as easily as they agreed.
6. List every cookie on the privacy page: who sets it, what for and how long it stays.

The easiest banner is the one you do not need. Look for a way without cookies first.

## Things that bring cookies along

| You want          | Do this instead                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------- |
| A YouTube video   | Show an image and a link. Load the player only after someone presses play                 |
| A map             | Show an image of the map that links to the map site                                       |
| Fonts from Google | Install the font with `bun add @fontsource-variable/name`, so it comes from your own site |
| Social buttons    | Plain links                                                                               |
| A contact form    | An email link, or the [example form](contact-form.md)                                     |
| Chat              | An email address or phone number                                                          |

## Keep the privacy page true

Change it in the same commit as the thing it describes. It should say who is responsible and how to reach them, what data is handled, why and on what legal ground, who else receives it, how long it is kept, and what rights people have. The example covers a site that only shows pages. A site that collects anything needs more.
