#!/usr/bin/env node
/**
 * Re-extract the embedded JSON database from legacy/index.html into
 * public/data/database.json so daily content updates stay easy to sync.
 *
 * Usage: npm run sync:data
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const legacyPath = resolve(root, 'legacy/index.html')
const outPath = resolve(root, 'public/data/database.json')

const html = readFileSync(legacyPath, 'utf8')
const match = html.match(
  /<script id="database" type="application\/json">([\s\S]*?)<\/script>/,
)
if (!match) {
  console.error('Could not find <script id="database"> in legacy/index.html')
  process.exit(1)
}

const data = JSON.parse(match[1])
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(data), 'utf8')

const counts = {
  entries: data.entries?.length ?? 0,
  liveDemo: data.entries?.filter((e) => e.liveDemo)?.length ?? 0,
  xPrompts: data.xPrompts?.length ?? 0,
  vibeSymptoms: data.vibeSymptoms?.length ?? 0,
  vibeStages: data.vibeStages?.length ?? 0,
  stageItems: (data.vibeStages ?? []).reduce(
    (n, s) => n + (s.items?.length ?? 0),
    0,
  ),
}
console.log('Synced', outPath)
console.log(counts)
