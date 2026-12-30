const PROGRAM_KEY = 'ou_workbench_program_v1'
const STATE_KEY = 'ou_workbench_state_v1'
const PRESET_KEY = 'ou_workbench_preset_v1'
const BYOK_KEY = 'ou_byok'
const BASE_KEY = 'ou_base'
const MODEL_KEY = 'ou_model'

export function loadWorkbenchProgram(fallback: string): string {
  try {
    return localStorage.getItem(PROGRAM_KEY) || fallback
  } catch {
    return fallback
  }
}

export function saveWorkbenchProgram(program: string) {
  localStorage.setItem(PROGRAM_KEY, program)
}

export function loadWorkbenchState(): Record<string, unknown> | undefined {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : undefined
  } catch {
    return undefined
  }
}

export function saveWorkbenchState(state: Record<string, unknown>) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
}

export function loadWorkbenchPresetId(fallback: string): string {
  try {
    return localStorage.getItem(PRESET_KEY) || fallback
  } catch {
    return fallback
  }
}

export function saveWorkbenchPresetId(id: string) {
  localStorage.setItem(PRESET_KEY, id)
}

export function loadByokConfig() {
  return {
    apiKey: localStorage.getItem(BYOK_KEY) || '',
    baseUrl: localStorage.getItem(BASE_KEY) || 'https://api.openai.com/v1',
    model: localStorage.getItem(MODEL_KEY) || 'gpt-4o-mini',
  }
}

export function saveByokConfig(cfg: {
  apiKey: string
  baseUrl: string
  model: string
}) {
  localStorage.setItem(BYOK_KEY, cfg.apiKey)
  localStorage.setItem(BASE_KEY, cfg.baseUrl)
  localStorage.setItem(MODEL_KEY, cfg.model)
}
