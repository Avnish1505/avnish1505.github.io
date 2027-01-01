import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Build logs: one Markdown file each in src/content/logs. The file name becomes the address.
// Copy src/content/logs/_template.md to start a new one. Files that start with _ are left out.
const logs = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './src/content/logs' }),
  schema: z.object({
    title: z.string(),
    /** The day it was solved or written down in the project. */
    date: z.date(),
    project: z.string(),
    /** One or two sentences for the lists and for search engines. */
    summary: z.string().max(200),
    /** Where a reader can check it. */
    sources: z.array(z.object({ label: z.string(), href: z.url() })).min(1),
  }),
});

export const collections = { logs };
