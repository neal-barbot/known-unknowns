import { openuiChatLibrary } from '@openuidev/react-ui/genui-lib'
import { domainActions } from './actions'
import { domainFunctions } from './functions'
import { LiveSandbox } from './components/LiveSandbox'
import { PromptBuilder } from './components/PromptBuilder'
import { RadarChecklist } from './components/RadarChecklist'
import { SymptomCard } from './components/SymptomCard'
import { TermCompareCard } from './components/TermCompareCard'

const DOMAIN_SLOTS = ['Card.children', 'SectionItem.content'] as const

/**
 * Module-scoped derived library — never recreate inside React render.
 * Extends openuiChatLibrary with domain components for 探索已知的未知.
 */
export const knownUnknownsLibrary = openuiChatLibrary.extend({
  components: {
    add: [
      { component: TermCompareCard, slots: [...DOMAIN_SLOTS] },
      { component: LiveSandbox, slots: [...DOMAIN_SLOTS] },
      { component: SymptomCard, slots: [...DOMAIN_SLOTS] },
      { component: RadarChecklist, slots: [...DOMAIN_SLOTS] },
      { component: PromptBuilder, slots: [...DOMAIN_SLOTS] },
    ],
  },
  functions: { add: domainFunctions },
  actions: { add: domainActions },
})

export const domainComponentGroups = [
  {
    name: 'Known Unknowns Domain',
    components: [
      'TermCompareCard',
      'LiveSandbox',
      'SymptomCard',
      'RadarChecklist',
      'PromptBuilder',
    ],
    notes: [
      '- Prefer TermCompareCard for bilingual term explainers with 大白话 vs 专业术语.',
      '- LiveSandbox resolves demos via entryId through demo-engine (flagship + generated).',
      '- Bind PromptBuilder.framework to $framework so Select/chips update the prompt with zero LLM calls.',
      '- RadarChecklist pairs with Query("get_stage_radar") + Mutation("toggle_radar_item") or @ToggleRadarItem.',
      '- Routine filters use $variables + Query(); call the LLM only for new synthesis.',
    ],
  },
]
