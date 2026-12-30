const PROGRAM_KEY = 'ou_workbench_program_v2'
const STATE_KEY = 'ou_workbench_state_v2'
const PRESET_KEY = 'ou_workbench_preset_v2'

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
