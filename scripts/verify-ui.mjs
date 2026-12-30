import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.KU_BASE || 'http://127.0.0.1:4173/known-unknowns/'
const OUT = process.env.KU_OUT || '/opt/cursor/artifacts'
fs.mkdirSync(OUT, { recursive: true })

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]

const MODES = [
  { id: 'dict', label: '词典' },
  { id: 'gallery', label: '画廊' },
  { id: 'radar', label: '症状' },
  { id: 'workbench', label: '工作台' },
]

function collectPageErrors(page, bucket) {
  page.on('pageerror', (err) => bucket.pageErrors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text())
  })
}

async function setTheme(page, night) {
  await page.evaluate((isNight) => {
    document.documentElement.classList.toggle('night', isNight)
    document.documentElement.dataset.theme = isNight ? 'dark' : 'light'
    localStorage.setItem('night', JSON.stringify(isNight))
  }, night)
}

async function goMode(page, label) {
  const tab = page.locator('.mode-switch button', { hasText: label }).first()
  await tab.click()
  await page.waitForTimeout(400)
}

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, fullPage: false })
  return file
}

async function measureDictList(page) {
  return page.evaluate(() => {
    const list = document.querySelector('.entry-list')
    if (!list) return { height: 0 }
    const rect = list.getBoundingClientRect()
    return { height: Math.round(rect.height) }
  })
}

async function checkGalleryBadges(page) {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll('.g-card')]
    let overlap = 0
    for (const card of cards.slice(0, 24)) {
      const badge = card.querySelector('.g-badge')
      const media = card.querySelector('.g-media')
      if (!badge || !media) continue
      const br = badge.getBoundingClientRect()
      const mr = media.getBoundingClientRect()
      // Badge should sit in body, not overlapping media center
      if (br.top < mr.bottom - 8 && br.bottom > mr.top + 8 && br.left >= mr.left && br.right <= mr.right) {
        // still inside media box → overlap defect
        overlap++
      }
    }
    return { cards: cards.length, overlap }
  })
}

async function openFirstGalleryCard(page) {
  const card = page.locator('.g-card').first()
  await card.click()
  await page.waitForSelector('.lightbox-shell', { timeout: 5000 })
}

async function checkRawIds(page) {
  return page.evaluate(() => {
    const chips = [...document.querySelectorAll('.chip, .ou-chip-row .chip')]
    const raw = chips
      .map((c) => c.textContent?.trim() || '')
      .filter((t) => /^[a-z0-9]{8,}$/.test(t))
    return raw.slice(0, 20)
  })
}

async function checkDuplicates(page, text) {
  return page.evaluate((needle) => {
    const body = document.body.innerText || ''
    let count = 0
    let idx = 0
    while (true) {
      const found = body.indexOf(needle, idx)
      if (found < 0) break
      count++
      idx = found + needle.length
    }
    return count
  }, text)
}

async function run() {
  const browser = await chromium.launch({ headless: true })
  const report = {
    ok: true,
    failures: [],
    shots: [],
    consoleErrors: [],
    pageErrors: [],
  }

  for (const vp of VIEWPORTS) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      })
      const page = await context.newPage()
      const bucket = { consoleErrors: [], pageErrors: [] }
      collectPageErrors(page, bucket)

      await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForSelector('.entry-list, .dict-layout', { timeout: 30000 })
      await setTheme(page, theme === 'dark')
      await page.waitForTimeout(300)

      // Dictionary
      await goMode(page, vp.name === 'mobile' ? '词典' : '词典模式')
      if (vp.name === 'mobile') {
        const h = await measureDictList(page)
        if (h.height < 120) {
          report.ok = false
          report.failures.push(`${vp.name}/${theme}: entry-list height ${h.height}px < 120`)
        }
      }
      const sourcesCount = await checkDuplicates(page, '资料来源与许可')
      // One in entry detail is OK; duplicate means >= 2 in reader (toolbar aside)
      if (sourcesCount > 2) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: sources heading appears ${sourcesCount} times`)
      }
      const byokVisible = await page.locator('text=BYOK').count()
      const apiKeyVisible = await page.locator('text=API Key').count()
      if (byokVisible + apiKeyVisible > 0) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: BYOK/API Key still visible in dictionary`)
      }
      const rawDict = await checkRawIds(page)
      if (rawDict.length) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: raw ids in dict chips: ${rawDict.join(', ')}`)
      }
      report.shots.push(await shot(page, `dict-${vp.name}-${theme}`))

      // Gallery
      await goMode(page, vp.name === 'mobile' ? '画廊' : '灵感画廊')
      await page.waitForSelector('.g-card', { timeout: 15000 })
      await page.waitForTimeout(800)
      const badge = await checkGalleryBadges(page)
      if (badge.overlap > 0) {
        report.ok = false
        report.failures.push(
          `${vp.name}/${theme}: ${badge.overlap} gallery badges still overlap media`,
        )
      }
      report.shots.push(await shot(page, `gallery-${vp.name}-${theme}`))

      // Lightbox
      await openFirstGalleryCard(page)
      if (vp.name === 'mobile') {
        const segment = await page.locator('.lightbox-segment').count()
        if (!segment) {
          report.ok = false
          report.failures.push(`${vp.name}/${theme}: missing lightbox segment switcher`)
        }
        const squashed = await page.evaluate(() => {
          const btns = [...document.querySelectorAll('.lightbox-head .btn')]
          return btns.some((b) => {
            const r = b.getBoundingClientRect()
            return r.width < 40 || b.clientHeight > 40
          })
        })
        if (squashed) {
          report.ok = false
          report.failures.push(`${vp.name}/${theme}: lightbox head buttons squashed`)
        }
      }
      report.shots.push(await shot(page, `lightbox-${vp.name}-${theme}`))
      await page.locator('.lightbox-close, .lightbox [aria-label="关闭"]').first().click()
      await page.waitForTimeout(200)

      // Radar
      await goMode(page, vp.name === 'mobile' ? '症状' : '症状与盲区')
      await page.waitForSelector('.symptom-grid, .radar-tabs', { timeout: 10000 })
      await page.waitForTimeout(500)
      const copyBtns = await page.locator('button:has-text("复制修复提示词")').count()
      // Each symptom has one copy button inside card; if duplicates, roughly 2x
      const symptoms = await page.locator('.ou-symptom-card, .symptom-card-host').count()
      if (symptoms > 0 && copyBtns > symptoms * 1.5) {
        report.ok = false
        report.failures.push(
          `${vp.name}/${theme}: duplicate copy buttons (${copyBtns} for ${symptoms} cards)`,
        )
      }
      const rawRadar = await checkRawIds(page)
      if (rawRadar.length) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: raw ids in radar: ${rawRadar.join(', ')}`)
      }
      report.shots.push(await shot(page, `radar-${vp.name}-${theme}`))

      // Radar map tab
      await page.locator('.radar-tabs button', { hasText: '盲区雷达' }).click()
      await page.waitForTimeout(400)
      const stages = await page.locator('.stage-card').count()
      if (stages < 6) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: radar stages ${stages} < 6`)
      }
      report.shots.push(await shot(page, `radar-map-${vp.name}-${theme}`))

      // Workbench
      await goMode(page, vp.name === 'mobile' ? '工作台' : '交互工作台')
      await page.waitForSelector('[data-testid="workbench-mode"]', { timeout: 10000 })
      await page.waitForTimeout(800)
      const byokWb =
        (await page.locator('.workbench-byok').count()) +
        (await page.getByText('API Key', { exact: false }).count()) +
        (await page.getByText('Base URL', { exact: false }).count())
      if (byokWb > 0) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: workbench still shows BYOK UI`)
      }
      const parserErr = await page.locator('text=null-required').count()
      if (parserErr > 0) {
        report.ok = false
        report.failures.push(`${vp.name}/${theme}: parser null-required visible`)
      }
      report.shots.push(await shot(page, `workbench-${vp.name}-${theme}`))

      // Switch presets
      for (const title of ['症状诊断台', '盲区自检台']) {
        const preset = page.locator(
          vp.name === 'mobile' ? '.workbench-mobile-presets .chip' : '.workbench-preset',
          { hasText: title },
        )
        if (await preset.count()) {
          await preset.first().click()
          await page.waitForTimeout(900)
        }
      }
      const symptomCards = await page.locator('.ou-symptom-card').count()
      // After switching to symptom desk then radar - check radar board stages if on radar
      await page
        .locator(
          vp.name === 'mobile' ? '.workbench-mobile-presets .chip' : '.workbench-preset',
          { hasText: '盲区自检' },
        )
        .first()
        .click()
      await page.waitForTimeout(1000)
      const boardStages = await page.locator('.ou-radar-board .stage-card, .ou-radar-checklist').count()
      if (boardStages < 6) {
        report.ok = false
        report.failures.push(
          `${vp.name}/${theme}: workbench radar stages ${boardStages} < 6`,
        )
      }
      report.shots.push(await shot(page, `workbench-radar-${vp.name}-${theme}`))

      await page
        .locator(
          vp.name === 'mobile' ? '.workbench-mobile-presets .chip' : '.workbench-preset',
          { hasText: '症状诊断' },
        )
        .first()
        .click()
      await page.waitForTimeout(1000)
      const listCount = await page.locator('.ou-symptom-list .ou-symptom-card').count()
      if (listCount < 5) {
        report.ok = false
        report.failures.push(
          `${vp.name}/${theme}: symptom list only ${listCount} cards (expected many)`,
        )
      }
      report.shots.push(await shot(page, `workbench-symptoms-${vp.name}-${theme}`))

      report.consoleErrors.push(
        ...bucket.consoleErrors.map((e) => `${vp.name}/${theme}: ${e}`),
      )
      report.pageErrors.push(...bucket.pageErrors.map((e) => `${vp.name}/${theme}: ${e}`))

      await context.close()
    }
  }

  // Dark-mode sandbox live sync check (desktop)
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    const bucket = { consoleErrors: [], pageErrors: [] }
    collectPageErrors(page, bucket)
    await page.goto(BASE, { waitUntil: 'networkidle' })
    await page.waitForSelector('.dict-layout')
    await setTheme(page, false)
    await goMode(page, '词典模式')
    await page.waitForTimeout(600)
    const before = await page.locator('.sandbox-col iframe').first().getAttribute('srcdoc')
    await page.locator('.header-actions button[aria-label*="主题"]').click()
    await page.waitForTimeout(500)
    const after = await page.locator('.sandbox-col iframe').first().getAttribute('srcdoc')
    if (before && after && before === after) {
      // night class in srcdoc should change
      const beforeNight = (before || '').includes('class="night"') || (before || '').includes("class='night'")
      const afterNight = (after || '').includes('class="night"') || (after || '').includes("class='night'")
      if (beforeNight === afterNight) {
        report.ok = false
        report.failures.push('LiveSandbox did not update srcdoc after theme toggle')
      }
    }
    report.consoleErrors.push(...bucket.consoleErrors.map((e) => `theme-sync: ${e}`))
    report.pageErrors.push(...bucket.pageErrors.map((e) => `theme-sync: ${e}`))
    await context.close()
  }

  if (report.consoleErrors.length || report.pageErrors.length) {
    report.ok = false
  }

  const summaryPath = path.join(OUT, 'verify-report.json')
  fs.writeFileSync(summaryPath, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
  await browser.close()
  process.exit(report.ok ? 0 : 1)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
