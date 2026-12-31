# A blog

There are two ways to have one. **Start with posts in the site.** It is free, and for most sites it is all you ever need.

A CMS is a login, a database and a server that someone has to keep up to date. That is worth it when people need to publish without you. If you are the only one who publishes, it gives you more to look after and nothing you did not have.

|                     | [Posts in the site](#posts-in-the-site)               | [EmDash, a CMS](#emdash-a-cms)                                  |
| ------------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| **For**             | You, or a few people who can ask an agent             | Several people who each write in their own editor               |
| **To publish**      | Merge the post. The checks run and the site goes live | Press **Publish**. It is live right away, or at a time you pick |
| **Costs**           | $0                                                    | Count on $5 a month                                             |
| **To look after**   | Nothing extra                                         | Updates, backups and who can sign in                            |
| **Where posts are** | Text files in your repository, with every old version | A database in your Cloudflare account                           |

Choose EmDash when at least one of these is true today, not maybe one day:

- People publish who should not need GitHub or an agent.
- Posts go out many times a day, or at an exact time.
- There will be thousands of posts. The free plan takes up to 20,000 files, and a post is one file plus a few for each image.

Agents: ask who will write and how often, then suggest one. Never set up EmDash without saying what it costs.

# Posts in the site

Each post is one text file. Publishing, changing or removing one is a change to the site like any other.

## Add it (agent)

```bash
cp -R examples/blog/. .
```

This adds a list of posts, a page for each post and an RSS feed. It replaces `src/lib/listed.ts`, so that every post is also in the sitemap, in `llms.txt` and in the tests.

Then add the page to `pages` in `src/site.ts`, with a description that fits the site:

```ts
"/blog": {
  label: "Blog",
  title: `Blog | ${site.name}`,
  description: "What the posts are about, in one sentence.",
},
```

Replace `src/content/blog/first-post.md` with a real post, and run `bun run verify`. Does one person write the blog? Make `author` in `src/pages/blog/[slug].astro` a `Person` with their name.

## Write a post

Make a file in `src/content/blog`. Its name becomes the address: `winter-hours.md` is at `/blog/winter-hours`. Accents work too. Would two files get the same address, such as `Winter Hours.md` and `winter-hours.md`? Then the build stops and names both. It also stops at `404.md` and `index.md`: Cloudflare would show the first for every missing address under `/blog/`, and the second at `/blog/` instead of the list.

```md
---
title: Winter hours
description: When we are open in December and January.
date: 2026-12-01
---

The first sentence answers the question in the title.

## A heading

More text, with [a link](/contact).

![Snow in front of the shop](./winter.jpg)
```

- `title`, `description` and `date` are required. Is one missing or misspelled? Then the build stops and says which.
- `updated: 2026-12-20` shows that a post changed.
- Put a title or description between quotes if it has a colon followed by a space in it.
- Start headings at `##`. The title is already the first one.
- Put images next to the post. They get the right format and sizes by themselves. Say what they show between the `[]`, as [Images](pages.md#alt-text) describes.

Three ways to do it, all without a CMS:

1. **Ask your agent:** "Publish this as a post", with the text.
2. **On GitHub, also on a phone:** open `src/content/blog`, choose **Add file**, and propose the change in a new branch. Merge the pull request when the checks pass.
3. **On your computer:** write the file, look at it with `bun run dev`, and open a pull request.

A post goes live when it is merged, whatever its date says. Not ready yet? Leave the pull request open: that is your draft. To publish later, merge later.

## Change or remove a post

Edit the file or delete it. Earlier versions stay in the history of the repository, which is public if the repository is.

Do not rename a post that is online, because links to it break. If you must, or if you remove one, send visitors on with a line in `public/_redirects`:

```text
/blog/old-name /blog/new-name 301
```

# EmDash, a CMS

[EmDash](https://emdashcms.com) is open source, made by Cloudflare and built on Astro, like this starter. People sign in with a passkey, write in an editor and publish without a new build. It can also schedule posts, take comments and import a WordPress blog.

Give it a project and an address of its own, such as `blog.mysite.com`. EmDash needs a server for every page. Next to the site instead of inside it, the site stays free, has nothing to break into, and stays up when the blog has a problem.

## What it costs

**Count on $5 a month**, the minimum for Cloudflare's [Workers Paid plan](https://developers.cloudflare.com/workers/platform/pricing/). It covers all Workers in the account and far more visitors than most blogs get.

EmDash does start on the free plan, so you can try it there. Do not run a real blog on it:

- The free plan gives each page [10 ms of computing time](https://developers.cloudflare.com/workers/platform/limits/#cpu-time). Cloudflare says that building pages and signing in typically take 10 to 20. Over the limit, the visitor gets an error.
- Plugins that run in a sandbox do not work on the free plan, and importing a WordPress blog is not suited to it.
- The database can go back 7 days. On the paid plan it is 30.

Images are stored in R2, a separate subscription with its own checkout. The first 10 GB are free, and you pay for what goes over.

## Set it up

1. **Person:** in Cloudflare, choose the Workers Paid plan and add R2. Then set a [spending limit](https://developers.cloudflare.com/workers/platform/spend-management/) if you want one. It covers visits and computing time, not storage.
2. **Agent:** make the project next to the site, not inside it. `my-site` is the folder of the site:

   ```bash
   cd ..
   bunx --minimum-release-age=604800 create-emdash@latest my-blog --template cloudflare:blog --pm bun --no-install --yes
   cp my-site/bunfig.toml my-blog/
   cd my-blog
   bun install
   git init -b main
   ```

   The copied `bunfig.toml` keeps the rule that packages must be public for 7 days.

3. **Agent:** in `cloudflare.config.ts`, replace `my-emdash-site` everywhere and `my-emdash-media` with names of your own. Two blogs with the same names would share one database. Then add the address above `entrypoint`. The domain must already be in this Cloudflare account:

   ```ts
   domains: ["blog.mysite.com"],
   workersDev: false,
   ```

   No domain? Leave both lines out and use the `workers.dev` address it prints.

4. **Agent:** give it the look of the site in `src/styles/theme.css`, and its font in `astro.config.mjs`. Look at it with `bun run dev`.
5. **Agent:** ask if it may go online now, and if the person is ready for the next step. Then run `bun run deploy`.
6. **Person, right away:** open `https://blog.mysite.com/_emdash/admin` and make your account. **Whoever opens it first becomes the owner.** Use the final address: a passkey only works on the address where you made it. Leave out the sample content.
7. **Person:** add a second passkey on another device. Without one, losing the first can lock you out.
8. **Agent:** link to the blog. In `src/layouts/Base.astro`, add this after the list of pages in the "Main" menu, and give it the same classes as the other links:

   ```astro
   <a href="https://blog.mysite.com">Blog</a>
   ```

9. **Agent:** store the project in a private repository. Never commit `.env`. Say on the blog's own privacy page what comments and sign-ins keep.
10. **Agent:** submit `https://blog.mysite.com/sitemap.xml`, as [search](search.md) describes.

Others get an invitation from **Users** in the admin. Without an email service, copy the link and send it yourself.

An agent can write there too, through EmDash's [MCP server](https://docs.emdashcms.com/guides/ai-tools/). Ask it for drafts, and publish them yourself.

## Look after it

`bun run next`, `bun run verify` and the checks of this starter do not cover the blog. This does:

- **Every month:** run `bunx --minimum-release-age=604800 upgrade-emdash@latest` and follow the file it writes. Read [updating](https://docs.emdashcms.com/deployment/updating/) first: some updates need a backup.
- **Known problems in packages:** `bun audit` lists them. On December 31, 2026 a new project had 12, and `bun audit fix` could not solve them: EmDash and Cloudflare's tools have to raise those versions. Look again after each update.
- **Backups:** Cloudflare can take the database back up to 30 days, but not the images. For longer, and for images, follow [backups](https://docs.emdashcms.com/guides/backups/).
- **People who leave:** deactivate their account the same day.

## Move from posts in the site

There is no button for it. An agent can read the files in `src/content/blog` and add them with EmDash's [command line](https://docs.emdashcms.com/reference/cli/). Compare a few posts by eye, images included. Then remove the blog from the site and send old links on in `public/_redirects`:

```text
/blog https://blog.mysite.com/ 301
/blog/* https://blog.mysite.com/posts/:splat 301
```
