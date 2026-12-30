import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/blog" }),
  schema: z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.date(),
    updated: z.date().optional(),
  }),
});

export const collections = { blog };
