import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { checkAddresses } from "@/lib/post-addresses";

const blog = defineCollection({
  loader: checkAddresses(glob({ pattern: "*.md", base: "./src/content/blog" })),
  schema: z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.date(),
    updated: z.date().optional(),
  }),
});

export const collections = { blog };
