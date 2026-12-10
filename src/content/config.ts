import { defineCollection, z } from 'astro:content';

const wordCardSchema = z.object({
  id: z.string(),
  buryat: z.string(),
  english: z.string(),
  phonetic: z.string(),
  image: z.string(),
  audio: z.string(),
});

const products = defineCollection({
  type: 'data',
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    edition: z.string(),
    eyebrow: z.string(),
    price: z.number(),
    currency: z.string().default('USD'),
    priceFormatted: z.string(),
    priceTodo: z.string().optional(),
    amazonUrl: z.string().url(),
    amazonTodo: z.string().optional(),
    meta: z.object({
      title: z.string(),
      description: z.string(),
      ogImage: z.string(),
    }),
    hero: z.object({
      headline: z.string(),
      description: z.string(),
      primaryCta: z.string(),
      secondaryCta: z.string(),
      boxImage: z.string(),
      boxAlt: z.string(),
    }),
    stats: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
        detail: z.string(),
      })
    ),
    unbox: z.object({
      headline: z.string(),
      description: z.string(),
      scrollPrompt: z.string(),
      stages: z.array(z.string()),
      contents: z.array(
        z.object({
          count: z.string(),
          label: z.string(),
          detail: z.string(),
        })
      ),
    }),
    howToPlay: z.object({
      headline: z.string(),
      description: z.string(),
      steps: z.array(
        z.object({
          number: z.string(),
          title: z.string(),
          detail: z.string(),
        })
      ),
      tryTurnLabel: z.string(),
      audioHint: z.string(),
      cards: z.array(wordCardSchema),
    }),
    gameModes: z.object({
      headline: z.string(),
      description: z.string(),
      modes: z.array(
        z.object({
          number: z.string(),
          name: z.string(),
          tag: z.string(),
          detail: z.string(),
        })
      ),
    }),
    mission: z.object({
      headline: z.string(),
      body: z.string(),
      quote: z.string(),
      author: z.string(),
    }),
    purchase: z.object({
      headline: z.string(),
      description: z.string(),
      addToCartLabel: z.string(),
      amazonLabel: z.string(),
      ageWarning: z.string(),
      highlights: z.array(z.string()),
    }),
    footer: z.object({
      credits: z.string(),
      backToTopLabel: z.string(),
    }),
  }),
});

export const collections = { products };
