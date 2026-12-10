import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.TENNIS_BASE_URL ?? 'http://localhost:3000'
const screenshots = process.env.TENNIS_SCREENSHOTS ?? 'test-results'
const browser = await chromium.launch({ executablePath: process.env.TENNIS_CHROMIUM || undefined })
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const pages = [['/', 'home'], ['/allievo', 'allievo'], ['/prenota?slot=2026-12-12T11:30', 'prenota']]
  await mkdir(screenshots, { recursive: true })
  for (const width of [320, 375, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 })
    for (const [route, name] of pages) {
      await page.goto(base + route)
      await page.locator('h1').waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflow at ${width}`)
      if (width === 390 || width === 1440) {
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        assert.deepEqual(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), [])
        await page.screenshot({ path: `${screenshots}/${name}-${width}.png`, fullPage: true })
      }
    }
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Vai al contenuto')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'Area allievo demo' }).first().click()
  await page.getByRole('heading', { name: 'Ciao, Marco.' }).waitFor()
  await page.getByRole('link', { name: 'Prenota una lezione' }).click()
  assert.equal(await page.getByRole('radio', { name: '10:00 · Occupato' }).isDisabled(), true)
  const day = page.getByRole('radio', { name: 'sabato 12 dicembre' })
  await day.focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('radio', { name: 'domenica 13 dicembre', checked: true }).waitFor()
  await page.getByText('Sab', { exact: true }).click()
  await page.getByRole('radio', { name: 'sabato 12 dicembre', checked: true }).waitFor()
  await page.getByText('11:30 · 60 min').click()
  await page.getByRole('button', { name: /Allievo/ }).click()
  await page.getByRole('radio', { name: 'Giulia' }).check()
  await page.getByRole('button', { name: 'Conferma prenotazione' }).dblclick()
  await page.getByRole('heading', { name: 'Game, Set, Match!' }).waitFor()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Aggiungi al calendario' }).click()
  assert.equal((await download).suggestedFilename(), 'lezione-demo.ics')
  await page.goto(base + '/prenota?slot=2026-12-12T11:30')
  await page.getByText('Slot non più disponibile. Scegli un altro orario.').waitFor()
  await page.goto(base + '/score')
  await page.getByRole('link', { name: /11:30 · Giulia/ }).waitFor()
  assert.equal(await page.getByRole('link', { name: /11:30 · Giulia/ }).count(), 1)
  await page.goto(base + '/crediti')
  await page.getByText('2 / 5', { exact: true }).waitFor()

  await page.goto(base + '/a-bordo-campo')
  await page.getByRole('button', { name: 'Quante ore mi rimangono?' }).click()
  await page.getByText('Ore disponibili nel portafoglio famiglia: 2.').waitFor()
  assert.equal(await page.getByRole('textbox').count(), 0)
  await page.getByRole('button', { name: 'Torna al menu' }).click()
  await page.getByRole('link', { name: 'Qual è la prima disponibilità?' }).click()
  assert.match(page.url(), /slot=2026-12-11T15:00/)
  await page.getByRole('radio', { name: 'martedì 15 dicembre' }).focus()
  await page.keyboard.press('Space')
  await page.getByRole('link', { name: 'Iscriviti alla lista d’attesa' }).click()
  await page.getByRole('button', { name: 'Iscriviti alla lista d’attesa' }).click()
  await page.getByText('Iscrizione demo registrata.').waitFor()

  await page.goto(base + '/famiglia')
  await page.getByRole('button', { name: 'Reset demo' }).click()
  await page.getByRole('button', { name: 'Conferma reset demo' }).click()
  await page.getByRole('status').getByText('Demo ripristinata.').waitFor()
  await page.goto(base + '/crediti')
  await page.getByText('3 / 5', { exact: true }).waitFor()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.goto(base + '/prenota?slot=2026-12-12T11:30')
  await page.getByRole('status').getByText(/Non sei connesso/).waitFor()
  assert.ok(await page.getByRole('button', { name: 'Conferma prenotazione' }).isDisabled())
  assert.deepEqual(errors, [])
  console.log('Responsive, axe, keyboard, booking, calendar, assistant, waitlist, reset and offline: OK')
} finally {
  await browser.close()
}
