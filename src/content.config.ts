import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One file per project. A file with a body becomes a case page at /work/<file name>/.
// A file without a body is a card only: it opens `link` instead.
const projects = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            // One sentence: shown under the title on the case page and in link previews.
            summary: z.string(),
            // Which home tabs list the project. A project may sit in both.
            tabs: z.array(z.enum(['game', 'web'])).min(1),
            // Lower comes first within a tab.
            order: z.number(),
            cover: image(),
            coverAlt: z.string(),
            // Wide image at the top of the case page, when the card crop doesn't suit it. Defaults to cover.
            hero: image().optional(),
            // Short labels under the card title, e.g. "Game UI", "PC".
            tags: z.array(z.string()).default([]),
            // External URL, or a path inside this site (e.g. "gamification/silpo-mcp/").
            link: z.string().optional(),
            // Name of the place `link` opens, shown on the card ("Steam", "Behance").
            linkLabel: z.string().optional(),
            meta: z
                .object({
                    role: z.string(),
                    client: z.string(),
                    year: z.string(),
                    platform: z.string(),
                    team: z.string(),
                    timeline: z.string(),
                    tools: z.string(),
                })
                .partial()
                .default({}),
            // Pictures or a YouTube video (its id) that the card opens in a viewer on the home page,
            // for work that needs no page of its own. `link` then becomes the "see the original" link.
            gallery: z.array(z.object({ src: image(), alt: z.string() })).optional(),
            video: z.string().optional(),
            // case: a write-up with numbered chapters. showcase: a short intro, then the live work itself.
            format: z.enum(['case', 'showcase']).default('case'),
            // Overrides the card's corner label ("Case study" or linkLabel).
            badge: z.string().optional(),
            draft: z.boolean().default(false),
        }),
});

export const collections = { projects };
