import { openuiChatLibrary } from '@openuidev/react-ui/genui-lib'
import { domainActions } from './actions'
import { domainFunctions } from './functions'
import { LiveSandbox } from './components/LiveSandbox'
import { PromptBuilder } from './components/PromptBuilder'
import { RadarBoard } from './components/RadarBoard'
import { RadarChecklist } from './components/RadarChecklist'
import { SymptomCard } from './components/SymptomCard'
import { SymptomList } from './components/SymptomList'
import { TermCompareCard } from './components/TermCompareCard'
import { TermPicker } from './components/TermPicker'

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
      { component: SymptomList, slots: [...DOMAIN_SLOTS] },
      { component: RadarChecklist, slots: [...DOMAIN_SLOTS] },
      { component: RadarBoard, slots: [...DOMAIN_SLOTS] },
      { component: PromptBuilder, slots: [...DOMAIN_SLOTS] },
      { component: TermPicker, slots: [...DOMAIN_SLOTS] },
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
      'SymptomList',
      'RadarChecklist',
      'RadarBoard',
      'PromptBuilder',
      'TermPicker',
    ],
    notes: [
      '- Prefer TermCompareCard for bilingual term explainers with 大白话 vs 专业术语.',
      '- LiveSandbox resolves demos via entryId through demo-engine (flagship + generated).',
      '- Bind PromptBuilder.framework to $framework so chips update the prompt with zero LLM calls.',
      '- TermPicker updates $termId from search + popular chips.',
      '- SymptomList renders all Query(list_symptoms).rows.',
      '- RadarBoard renders every get_stage_radar stage with per-stage counts.',
      '- Routine filters use $variables + Query(); local CopyText replaces @ToAssistant dead-ends.',
    ],
  },
]
