import { Info, Moon, Sun } from 'lucide-react'
import type { AppMode } from '../types/database'
import { ModeSwitch } from './ModeSwitch'

export function AppHeader({
  mode,
  onModeChange,
  night,
  onToggleTheme,
  onOpenCredits,
}: {
  mode: AppMode
  onModeChange: (mode: AppMode) => void
  night: boolean
  onToggleTheme: () => void
  onOpenCredits: () => void
}) {
  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-title">探索已知的未知</div>
        <div className="brand-sub">软件开发与 AI 术语词典</div>
      </div>
      <ModeSwitch mode={mode} onChange={onModeChange} />
      <div className="header-actions">
        <button
          type="button"
          className="icon-btn"
          aria-label="资料来源与许可"
          onClick={onOpenCredits}
        >
          <Info size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={night ? '切换到浅色主题' : '切换到深色主题'}
          aria-pressed={night}
          onClick={onToggleTheme}
        >
          {night ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  )
}
