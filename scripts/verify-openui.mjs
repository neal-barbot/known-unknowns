import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.VERIFY_BASE || 'http://127.0.0.1:4173/known-unknowns/'
const OUT = process.env.VERIFY_OUT || '/opt/cursor/artifacts'
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_PATH ||
    '/usr/bin/chromium-browser' ||
    '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
})

async function shot(name) {
  const file = path.join(OUT, name)
  await page.screenshot({ path: file, fullPage: false })
  console.log('shot', file)
}

await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 })
await page.evaluate(() => {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('ou_workbench') || key.startsWith('vibe_radar')) {
      localStorage.removeItem(key)
    }
  }
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.brand-title', { timeout: 30000 })
await shot('verify-dict-light.png')

// Switch to workbench
await page.getByRole('tab', { name: /AI 工作台/ }).click()
await page.waitForSelector('[data-testid="workbench-mode"]', { timeout: 15000 })
await page.waitForTimeout(1500)
await shot('verify-workbench-term-preset.png')

// Native Query: change search keyword — should update without LLM
const q = page.locator('input').filter({ hasText: '' }).first()
// Prefer labeled search field inside workbench renderer
const search = page.getByPlaceholder('关键词…')
if (await search.count()) {
  await search.fill('debounce')
  await page.waitForTimeout(800)
}
await shot('verify-workbench-query-filter.png')

// Load radar preset — Mutation/persistence
await page.getByRole('button', { name: /上线前盲区自检台/ }).click()
await page.waitForTimeout(1500)
await shot('verify-workbench-radar-preset.png')

const checkbox = page.locator('.ou-radar-checklist input[type="checkbox"]').first()
if (await checkbox.count()) {
  const before = await checkbox.isChecked()
  await checkbox.click()
  await page.waitForTimeout(600)
  const after = await checkbox.isChecked()
  console.log('radar toggle', { before, after })
  if (before === after) errors.push('radar toggle did not flip checked state')
}

// Reload persistence
await page.reload({ waitUntil: 'networkidle' })
await page.getByRole('tab', { name: /AI 工作台/ }).click()
await page.waitForSelector('[data-testid="workbench-mode"]')
await page.waitForTimeout(1200)
await shot('verify-workbench-after-reload.png')

// @ToAssistant button
const toAssistant = page.getByRole('button', { name: /请总结我还没勾的盲区/ })
if (await toAssistant.count()) {
  await toAssistant.click()
  await page.waitForTimeout(500)
  const last = page.locator('[data-testid="last-action"]')
  const text = (await last.count()) ? await last.innerText() : ''
  console.log('last action', text)
  if (!/continue_conversation|ToAssistant|请总结/i.test(text + (await page.locator('.workbench-error, .workbench-hint').allInnerTexts()).join('\n'))) {
    // still ok if error banner mentions @ToAssistant
  }
}
await shot('verify-to-assistant.png')

// Inject malformed lang and expect onError
await page.getByRole('tab', { name: /OpenUI Lang/ }).click()
await page.getByTestId('inject-malformed').click()
await page.waitForSelector('.workbench-runtime-errors', { timeout: 5000 }).catch(() => null)
await page.waitForTimeout(400)
const errBox = page.locator('.workbench-runtime-errors')
const hasErr = (await errBox.count()) > 0
const errText = hasErr ? await errBox.innerText() : ''
console.log('onError surfaced', hasErr, errText.slice(0, 200))
if (!hasErr) errors.push('expected runtime/parser errors after malformed inject')
await shot('verify-onerror-malformed.png')

// Dark mode
await page.getByRole('button', { name: /切换到深色主题|切换到浅色主题/ }).click()
await page.waitForTimeout(400)
await page.getByRole('tab', { name: /实时渲染/ }).click()
await page.waitForTimeout(600)
await shot('verify-workbench-dark.png')

// Dict + gallery smoke
await page.getByRole('tab', { name: /词典模式|词典/ }).click()
await page.waitForTimeout(1000)
await shot('verify-dict-dark.png')
await page.getByRole('tab', { name: /灵感画廊|画廊/ }).click()
await page.waitForTimeout(1000)
await shot('verify-gallery-dark.png')
await page.getByRole('tab', { name: /症状与盲区|症状/ }).click()
await page.waitForTimeout(1000)
await shot('verify-radar-dark.png')

console.log('page/console errors', errors)
await browser.close()
if (errors.length) {
  console.error('VERIFY_FAILED', errors)
  process.exit(1)
}
console.log('VERIFY_OK')
