import { defineAction } from '@openuidev/react-lang'
import { z } from 'zod/v4'

/** Copy arbitrary text to the clipboard (handled in Renderer onAction). */
export const CopyTextAction = defineAction({
  name: 'CopyText',
  description: 'Copy the given text to the system clipboard',
  params: z.object({
    text: z.string().describe('Text to copy'),
  }),
})

/** Navigate the host app to a dictionary term. */
export const OpenTermAction = defineAction({
  name: 'OpenTerm',
  description: 'Open a term in the dictionary by entry id',
  params: z.object({
    termId: z.string().describe('Entry id'),
  }),
})

/** Open the credits / sources modal in the host app. */
export const OpenCreditsAction = defineAction({
  name: 'OpenCredits',
  description: 'Open the project sources and licenses dialog',
  params: z.object({}),
})

/** Toggle a radar checklist item (host runs Mutation-equivalent + refresh). */
export const ToggleRadarItemAction = defineAction({
  name: 'ToggleRadarItem',
  description: 'Toggle one blind-spot checklist item by id and persist it',
  params: z.object({
    itemId: z.string().describe('Blind-spot item id'),
  }),
})

export const domainActions = [
  CopyTextAction,
  OpenTermAction,
  OpenCreditsAction,
  ToggleRadarItemAction,
]
