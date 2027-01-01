import type { AppMode } from '../types/database'

const MODES: { id: AppMode; label: string; short: string }[] = [
  { id: 'dict', label: '词典模式', short: '词典' },
  { id: 'gallery', label: '灵感画廊', short: '画廊' },
  { id: 'radar', label: '症状与盲区', short: '症状' },
  { id: 'workbench', label: '交互工作台', short: '工作台' },
]

export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: AppMode
  onChange: (mode: AppMode) => void
}) {
  return (
    <div className="mode-switch" role="tablist" aria-label="视图切换">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          role="tab"
          aria-selected={mode === m.id}
          onClick={() => onChange(m.id)}
        >
          <span className="ms-full">{m.label}</span>
          <span className="ms-short">{m.short}</span>
        </button>
      ))}
    </div>
  )
}
