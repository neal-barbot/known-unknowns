import { defineFunction } from '@openuidev/react-lang'
import { z } from 'zod/v4'

/** Format a bilingual term title: "en · zh" or just en. */
export const FormatTermTitle = defineFunction({
  name: 'FormatTermTitle',
  description: 'Build a bilingual display title from English and Chinese names',
  params: z.object({
    en: z.string(),
    zh: z.string().optional(),
    abbr: z.string().optional(),
  }),
  returns: z.string(),
  fn: ({ en, zh, abbr }) => {
    const base =
      zh && zh.toLowerCase() !== en.toLowerCase() ? `${en} · ${zh}` : en
    return abbr ? `${base}（${abbr}）` : base
  },
})

/** Count how many keys in a record are true (e.g. radar checklist progress). */
export const CountChecked = defineFunction({
  name: 'CountChecked',
  description: 'Count boolean-true values in a record of checklist flags',
  params: z.object({
    flags: z.record(z.string(), z.boolean()),
  }),
  returns: z.number(),
  fn: ({ flags }) => Object.values(flags).filter(Boolean).length,
})

export const domainFunctions = [FormatTermTitle, CountChecked]
