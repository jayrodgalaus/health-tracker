import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

async function onboard(page: import('@playwright/test').Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Track what matters to you.' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Date of birth' }).fill('1990-03-12')
  await page.getByLabel('Height (cm)').fill('170')
  await page.getByLabel(/Initial measured weight/).fill('70')
  await page.getByLabel('Primary goal').selectOption('maintain')
  await page.getByRole('button', { name: 'Create local profile' }).click()
}

test('each Trends card exposes Text/JSON and uses exact visible heading, description and range', async ({ page }) => {
  await onboard(page)
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/trends')
  const filters = page.getByRole('region', { name: 'Trend date filters' })
  await filters.getByRole('button', { name: 'Custom' }).click()
  await filters.getByLabel('From').fill('2026-01-01')
  await filters.getByLabel('Through').fill('2026-01-02')

  const downloadArrows = page.getByRole('button', { name: /^Download .* graph$/ })
  await expect(downloadArrows).toHaveCount(7)

  const card = page.getByRole('region', { name: 'Calories consumed trend' })
  const title = await card.getByRole('heading', { name: 'Calories consumed' }).innerText()
  const description = await card.locator('p').first().innerText()
  const arrow = card.getByRole('button', { name: 'Download Calories consumed graph' })
  await expect(arrow).toBeVisible()
  await arrow.click()
  await expect(arrow).toHaveAttribute('aria-expanded', 'true')
  const menu = card.getByRole('menu', { name: 'Download Calories consumed' })
  await expect(menu.getByRole('menuitem')).toHaveCount(2)
  const [textDownload] = await Promise.all([
    page.waitForEvent('download'),
    menu.getByRole('menuitem', { name: 'Text' }).click()
  ])
  expect(textDownload.suggestedFilename()).toBe(
    'health-tracker-calories-consumed-2026-01-01-to-2026-01-02.txt')
  const txt = await readFile((await textDownload.path())!, 'utf8')
  const lines = txt.trimEnd().split('\n')
  expect(lines[0]).toBe(title)
  expect(lines[1]).toBe(description)
  expect(lines.slice(2)).toEqual([
    '2026-01-01: Not recorded / not assessable',
    '2026-01-02: Not recorded / not assessable'
  ])
  await expect(arrow).toHaveAttribute('aria-expanded', 'false')

  await arrow.click()
  const [jsonDownload] = await Promise.all([
    page.waitForEvent('download'),
    menu.getByRole('menuitem', { name: 'JSON' }).click()
  ])
  expect(jsonDownload.suggestedFilename()).toBe(
    'health-tracker-calories-consumed-2026-01-01-to-2026-01-02.json')
  const data = JSON.parse(await readFile((await jsonDownload.path())!, 'utf8'))
  expect(data.title).toBe(title)
  expect(data.description).toBe(description)
  expect(data.unit).toBe('kcal')
  expect(data.data).toEqual({ '2026-01-01': null, '2026-01-02': null })

  await arrow.click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow).toBeLessThanOrEqual(2)
})

test('weekly activity card exports its displayed calendar-week date range and three coverage fields', async ({ page }) => {
  await onboard(page)
  await page.goto('/trends')
  const filters = page.getByRole('region', { name: 'Trend date filters' })
  await filters.getByRole('button', { name: 'Custom' }).click()
  await filters.getByLabel('From').fill('2026-01-01')
  await filters.getByLabel('Through').fill('2026-01-02')
  const card = page.getByRole('region', { name: 'Weekly recorded activity' })
  const title = await card.getByRole('heading', { name: 'Weekly recorded activity' }).innerText()
  const description = await card.locator('p').first().innerText()
  await card.getByRole('button', { name: 'Download Weekly recorded activity graph' }).click()
  const menu = card.getByRole('menu', { name: 'Download Weekly recorded activity' })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    menu.getByRole('menuitem', { name: 'JSON' }).click()
  ])
  expect(download.suggestedFilename()).toBe(
    'health-tracker-weekly-recorded-activity-2026-01-01-to-2026-01-02.json')
  const result = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(result.title).toBe(title)
  expect(result.description).toBe(description)
  const weeks = Object.keys(result.data)
  expect(weeks).toHaveLength(1)
  expect(weeks[0]).toMatch(/2025-12-29.*2026-01-04/)
  expect(result.data[weeks[0]!]).toMatchObject({
    loggedMinutes: null,
    missingDurationEntries: 0
  })

  await card.getByRole('button', { name: 'Download Weekly recorded activity graph' }).click()
  const [textFile] = await Promise.all([
    page.waitForEvent('download'), menu.getByRole('menuitem', { name: 'Text' }).click()
  ])
  const contents = await readFile((await textFile.path())!, 'utf8')
  expect(contents.startsWith(title + '\n' + description + '\n')).toBe(true)
  expect(contents).toContain('2025-12-29 – 2026-01-04: No activity logged')
})
