# Search engines and AI assistants

## Already done

| What                                                                                  | Where                                        |
| ------------------------------------------------------------------------------------- | -------------------------------------------- |
| Title, description, canonical address, sharing tags                                   | `src/layouts/Base.astro`, from `src/site.ts` |
| Structured data about the site and who runs it                                        | `src/pages/index.astro`                      |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt`                                            | `src/pages`, from `src/site.ts`              |
| Bing and others hear about every publish through [IndexNow](https://www.indexnow.org) | `scripts/announce.ts`                        |
| All text is in the HTML, so nothing needs JavaScript to be read                       | Astro                                        |

The key in `indexNow` proves the site is yours. It is public by design.

## Do this once, when the site is online

Agents: Search Console and Bing Webmaster Tools both have an API, and the `TXT` record may be yours to add with the access you have for the domain. If the person already gave you access to any of these, offer to do that part and check the result. If not, guide them. Do not make them set up an API for this: by hand it is a few steps, once.

1. **Google, own domain:** open [Search Console](https://search.google.com/search-console), add a **Domain** property and add the `TXT` record it shows to the domain's DNS. Never remove that record. Then submit `sitemap.xml` under **Sitemaps**.
   **Free `workers.dev` address:** add a **URL prefix** property instead and choose **HTML tag**. Put the part between the quotes after `content=` in `googleVerification` in `src/site.ts`, publish, then verify and submit `sitemap.xml`.
2. **Bing:** open [Bing Webmaster Tools](https://www.bing.com/webmasters) and import the site from Search Console.
3. **Your profiles:** link to the site from GitHub, social profiles and directories, and list those profiles in `sameAs` in `src/site.ts`. Links from real places help more than anything on this page.

The sitemap is enough. Asking Google to index each page is only useful for one that is urgent.

Give it days to weeks, then look at **Pages** in Search Console for anything that was left out and why.

`bun run next` can only see the proof for Google. For the rest, look where you have access, or ask.

## Decide what AI may do

`src/pages/robots.txt.ts` allows everything:

```text
Content-Signal: search=yes, ai-input=yes, ai-train=yes
```

| Signal     | Means                               |
| ---------- | ----------------------------------- |
| `search`   | Show the site in search results     |
| `ai-input` | Use it to answer someone's question |
| `ai-train` | Use it to train models              |

`llms.txt` is a short guide for AI tools that choose to read it. Google says it ignores the file, so it does not help your place in Google. It costs nothing, because it follows `src/site.ts`.

To stay out of training but still be found and quoted, set `ai-train=no`. It is a request, not a lock. Cloudflare's own AI settings can overrule it, so keep them in line with your choice ([Cloudflare](cloudflare.md#settings-for-the-domain)).

## Check it

```bash
curl -s https://mysite.com/robots.txt
curl -s https://mysite.com/llms.txt
curl -s -o /dev/null -w "%{http_code}\n" -A "GPTBot" https://mysite.com/
```

The last one must print `200`. A `403` means a Cloudflare setting turns AI bots away.

# Optional: get found more

## Write pages that get found

- One page per question people really ask. Put that question or topic in the title and the `h1`.
- Answer it in the first two sentences, then explain. Search engines and assistants quote short, complete answers.
- Give facts they can repeat: names, numbers, dates, places, prices, limits. Say what you do not do as well.
- Give every page its own title and description. Google sets no length limit but cuts off what does not fit, so put the important words first.
- Link pages to each other with words that say what is behind the link.
- Do not make pages that only repeat each other with other keywords.
- Compare yourself with others only with claims you checked, and put the date on the page.

## Structured data

It helps search engines understand facts and can give a richer result. Google does not need it for its AI answers, so keep it small and true.

The home page describes an `Organization` and a `WebSite`. Add the type that fits, with facts that are also visible on the page:

| The site is for     | Add                                     |
| ------------------- | --------------------------------------- |
| A shop or practice  | `LocalBusiness`, with address and hours |
| An app or extension | `SoftwareApplication`                   |
| A person            | `Person` in place of `Organization`     |
| Articles            | Nothing. The [blog](blog.md) has it     |

Pass it to `Base` as `data`. Check it with the [Rich Results Test](https://search.google.com/test/rich-results). Never add ratings or reviews that do not exist.
