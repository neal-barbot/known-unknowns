import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'night'

function readInitial(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw == null) return false
    return JSON.parse(raw) === true
  } catch {
    return false
  }
}

export function useTheme() {
  const [night, setNight] = useState(readInitial)

  useEffect(() => {
    document.documentElement.classList.toggle('night', night)
    document.documentElement.dataset.theme = night ? 'dark' : 'light'
    localStorage.setItem(STORAGE_KEY, JSON.stringify(night))
  }, [night])

  const toggle = useCallback(() => setNight((v) => !v), [])

  return {
    night,
    mode: (night ? 'dark' : 'light') as 'dark' | 'light',
    toggle,
    setNight,
  }
}
