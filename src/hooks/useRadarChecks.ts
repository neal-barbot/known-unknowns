import { useCallback, useMemo, useState } from 'react'

const STORAGE_KEY = 'vibe_radar_checked_v1'

function loadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.map(String) : [])
  } catch {
    return new Set()
  }
}

function saveIds(ids: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]))
}

export function useRadarChecks(total: number) {
  const [checked, setChecked] = useState<Set<string>>(loadIds)

  const toggle = useCallback((id: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      saveIds(next)
      return next
    })
  }, [])

  const progress = useMemo(() => {
    if (!total) return 0
    return Math.round((checked.size / total) * 100)
  }, [checked, total])

  return { checked, toggle, progress, count: checked.size, total }
}
