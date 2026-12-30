import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { copyText } from '../lib/copy'

export function CopyButton({
  text,
  label = '复制',
  className = 'btn',
}: {
  text: string
  label?: string
  className?: string
}) {
  const [done, setDone] = useState(false)

  return (
    <button
      type="button"
      className={className}
      disabled={!text}
      onClick={async () => {
        const ok = await copyText(text)
        if (!ok) return
        setDone(true)
        window.setTimeout(() => setDone(false), 1400)
      }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      {done ? '已复制' : label}
    </button>
  )
}
