import type { ToolSpec } from '@openuidev/react-lang'

const termSummary = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    en: { type: 'string' },
    zh: { type: 'string' },
    cat: { type: 'string' },
    brief: { type: 'string' },
    abbr: { type: 'string' },
  },
}

const termDetail = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    en: { type: 'string' },
    zh: { type: 'string' },
    cat: { type: 'string' },
    abbr: { type: 'string' },
    brief: { type: 'string' },
    detail: { type: 'string' },
    example: { type: 'string' },
    contrast: { type: 'string' },
    code: { type: 'string' },
    related: { type: 'array', items: { type: 'string' } },
    src: { type: 'array', items: { type: 'string' } },
    effectCompare: {
      type: 'object',
      properties: {
        plainAsk: { type: 'string' },
        plainResult: { type: 'string' },
        proAsk: { type: 'string' },
        proResult: { type: 'string' },
      },
    },
    sources: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          license: { type: 'string' },
          url: { type: 'string' },
        },
      },
    },
  },
}

/** Typed ToolSpec list matching the local toolProvider. */
export const domainToolSpecs: ToolSpec[] = [
  {
    name: 'search_terms',
    description:
      'Search and filter dictionary terms by keyword, category, group, topic, or source. Returns a compact rows list.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword (English / Chinese / alias)' },
        category: { type: 'string', description: 'Exact category name or empty for all' },
        group: { type: 'number', description: '0 AI / 1 软件开发 / 2 半导体; omit for all' },
        sourceId: { type: 'string', description: 'Source id filter' },
        topicSection: { type: 'string', description: 'Topic section name' },
        topicName: { type: 'string', description: 'Topic name within section' },
        limit: { type: 'number', description: 'Max rows (default 40)' },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        rows: { type: 'array', items: termSummary },
        total: { type: 'number' },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_term',
    description: 'Load one dictionary term with compare fields, related ids, and source attributions.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Entry id' },
      },
      required: ['id'],
    },
    outputSchema: termDetail,
    annotations: { readOnlyHint: true },
  },
  {
    name: 'list_symptoms',
    description: 'List Vibe Coding symptoms, optionally filtered by category or keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string' },
        query: { type: 'string' },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              cat: { type: 'string' },
              symptom: { type: 'string' },
              why: { type: 'string' },
              fixPrompt: { type: 'string' },
              terms: { type: 'array', items: { type: 'string' } },
              keywords: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_stage_radar',
    description:
      'Return one vibe stage (or all stages) with blind-spot items and checked flags from localStorage.',
    inputSchema: {
      type: 'object',
      properties: {
        stageId: { type: 'string', description: 'Stage id; omit for all stages' },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        stages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              no: { type: 'number' },
              title: { type: 'string' },
              when: { type: 'string' },
              auditPrompt: { type: 'string' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    pitfall: { type: 'string' },
                    terms: { type: 'array', items: { type: 'string' } },
                    checked: { type: 'boolean' },
                  },
                },
              },
            },
          },
        },
        checkedCount: { type: 'number' },
        totalCount: { type: 'number' },
        progress: { type: 'number' },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'list_gallery',
    description: 'List gallery demos; featured=true returns the 34 hand-crafted liveDemo entries.',
    inputSchema: {
      type: 'object',
      properties: {
        featured: { type: 'boolean' },
        query: { type: 'string' },
        limit: { type: 'number' },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              en: { type: 'string' },
              zh: { type: 'string' },
              cat: { type: 'string' },
              featured: { type: 'boolean' },
              brief: { type: 'string' },
            },
          },
        },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'list_x_prompts',
    description: 'List curated X / Twitter prompt cards.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              category: { type: 'string' },
              takeaway: { type: 'string' },
              prompt: { type: 'string' },
              url: { type: 'string' },
            },
          },
        },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'toggle_radar_item',
    description: 'Toggle a blind-spot checklist item and persist to localStorage.',
    inputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string' },
      },
      required: ['itemId'],
    },
    outputSchema: {
      type: 'object',
      properties: {
        itemId: { type: 'string' },
        checked: { type: 'boolean' },
        checkedCount: { type: 'number' },
        totalCount: { type: 'number' },
        progress: { type: 'number' },
      },
    },
    annotations: { destructiveHint: false },
  },
  {
    name: 'reset_radar',
    description: 'Clear all blind-spot checklist checks from localStorage.',
    inputSchema: { type: 'object', properties: {} },
    outputSchema: {
      type: 'object',
      properties: {
        checkedCount: { type: 'number' },
        totalCount: { type: 'number' },
        progress: { type: 'number' },
      },
    },
    annotations: { destructiveHint: true },
  },
]
