import { ThemeProvider } from '@openuidev/react-ui'
import { useCallback, useLayoutEffect, useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { CreditsModal } from './components/CreditsModal'
import { DictionaryMode } from './components/dictionary/DictionaryMode'
import { GalleryMode } from './components/gallery/GalleryMode'
import { RadarMode } from './components/radar/RadarMode'
import { WorkbenchMode } from './components/workbench/WorkbenchMode'
import { useDatabase } from './hooks/useDatabase'
import { useTheme } from './hooks/useTheme'
import { setOpenUIHost } from './openui/host'
import type { AppMode } from './types/database'

export default function App() {
  const db = useDatabase()
  const { night, mode: themeMode, toggle } = useTheme()
  const [mode, setMode] = useState<AppMode>('dict')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [galleryFocus, setGalleryFocus] = useState<string | null>(null)
  const [creditsOpen, setCreditsOpen] = useState(false)

  const openGallery = useCallback((id: string) => {
    setGalleryFocus(id)
    setMode('gallery')
  }, [])

  const openDict = useCallback((id: string) => {
    setSelectedId(id)
    setMode('dict')
  }, [])

  const openCredits = useCallback(() => setCreditsOpen(true), [])

  useLayoutEffect(() => {
    if (db.status !== 'ready') return
    setOpenUIHost({
      data: db.data,
      byId: db.byId,
      night,
      handlers: {
        onOpenTerm: openDict,
        onOpenCredits: openCredits,
      },
    })
  }, [db, night, openDict, openCredits])

  if (db.status === 'loading') {
    return <div className="loading-screen">加载术语数据库…</div>
  }
  if (db.status === 'error') {
    return <div className="loading-screen">加载失败：{db.message}</div>
  }

  const { data, entries, byId } = db

  return (
    <ThemeProvider mode={themeMode}>
      <div className="app-shell">
        <AppHeader
          mode={mode}
          onModeChange={(next) => {
            setMode(next)
            if (next !== 'gallery') setGalleryFocus(null)
          }}
          night={night}
          onToggleTheme={toggle}
          onOpenCredits={openCredits}
        />
        <main className="app-main">
          {mode === 'dict' ? (
            <DictionaryMode
              data={data}
              entries={entries}
              byId={byId}
              night={night}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onOpenGallery={openGallery}
              onOpenCredits={openCredits}
            />
          ) : null}
          {mode === 'gallery' ? (
            <GalleryMode
              entries={entries}
              xPrompts={data.xPrompts}
              night={night}
              focusId={galleryFocus}
              onOpenEntry={openDict}
            />
          ) : null}
          {mode === 'radar' ? (
            <RadarMode
              symptoms={data.vibeSymptoms}
              stages={data.vibeStages}
              xPrompts={data.xPrompts}
              byId={byId}
              onOpenEntry={openDict}
            />
          ) : null}
          {mode === 'workbench' ? (
            <WorkbenchMode
              data={data}
              byId={byId}
              night={night}
              onOpenEntry={openDict}
              onOpenCredits={openCredits}
            />
          ) : null}
        </main>
        {creditsOpen ? (
          <CreditsModal
            data={data}
            entryCount={entries.length}
            onClose={() => setCreditsOpen(false)}
          />
        ) : null}
      </div>
    </ThemeProvider>
  )
}
