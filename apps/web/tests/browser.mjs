import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, devices, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.TENNIS_BASE_URL ?? 'http://localhost:3000'
const screenshots = process.env.TENNIS_SCREENSHOTS ?? 'test-results'
const apple = process.env.TENNIS_WEBKIT === '1'
const browser = apple ? await webkit.launch() : await chromium.launch({ executablePath: process.env.TENNIS_CHROMIUM || undefined })
try {
  const context = await browser.newContext({
    ...(apple ? devices['iPhone 13'] : { viewport: { width: 390, height: 844 } }),
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await mkdir(screenshots, { recursive: true })
  const go = (path) => page.goto(base + path)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const lesson = '2026-12-12T14:00'
  const promo = '2026-12-11T17:00'

  const routes = [
    ['/', 'home'], ['/allievo', 'allievo'], ['/prenota?slot=2026-12-12T11:30', 'prenota'],
    ['/crediti', 'wallet'], ['/admin', 'admin'], ['/admin/calendario', 'calendario'],
  ]
  for (const width of apple ? [390] : [320, 375, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 })
    for (const [route, name] of routes) {
      await go(route)
      await page.locator('h1').waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflow at ${width}`)
      if (width === 390 || width === 1440) {
        if (!apple) {
          const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
          assert.deepEqual(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), [])
        }
        await page.screenshot({ path: `${screenshots}/${apple ? 'webkit-' : ''}${name}-${width}.png`, fullPage: true })
      }
    }
  }

  await page.setViewportSize({ width: 390, height: 844 })
  if (!apple) {
    await go('/')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Vai al contenuto')
  }
  await go('/admin/calendario')
  await page.getByRole('navigation', { name: 'Area insegnante' }).waitFor()
  await page.getByRole('combobox', { name: /Vista/ }).selectOption('Giorno')
  await page.getByRole('region', { name: 'Timeline giornaliera' }).waitFor()
  await page.getByRole('button', { name: /Aggiungi sabato 12 dicembre alle 14:00/ }).click()
  const dateInput = await page.getByLabel('Giorno', { exact: true }).boundingBox()
  assert.ok(dateInput.x >= 0 && dateInput.x + dateInput.width <= 390)
  await button('Pubblica disponibilità').click()
  await page.getByText('Calendario aggiornato.').waitFor()
  await page.getByRole('button', { name: '14:00 · Disponibilità' }).click()
  await button('Modifica evento o serie').click()
  await page.getByLabel('Inizio').fill('13:30')
  await button('Salva evento').click()
  await page.getByRole('button', { name: '13:30 · Disponibilità' }).waitFor()
  await page.getByRole('button', { name: '13:30 · Disponibilità' }).click()
  await button('Modifica evento o serie').click()
  await page.getByLabel('Inizio').fill('14:00')
  await button('Salva evento').click()
  await page.getByRole('button', { name: '14:00 · Disponibilità' }).waitFor()
  await page.getByRole('combobox', { name: /Vista/ }).selectOption('Settimana')
  await page.getByRole('region', { name: 'Griglia settimanale' }).getByRole('button', { name: '14:00 · Disponibilità' }).waitFor()
  await page.getByRole('combobox', { name: /Vista/ }).selectOption('Mese')
  await page.getByRole('button', { name: /sabato 12 dicembre · 6 eventi/ }).click()
  await page.getByRole('region', { name: 'Timeline giornaliera' }).waitFor()

  await go('/acquista/performance')
  await page.getByRole('navigation', { name: 'Area allievo' }).waitFor()
  await button('Simula acquisto').click()
  await page.getByRole('status').getByText(/Accreditati 300 crediti/).waitFor()
  await go('/crediti')
  await page.getByText('390 crediti', { exact: true }).waitFor()
  await go('/prenota?slot=' + lesson)
  await page.getByRole('navigation', { name: 'Area allievo' }).waitFor()
  await page.getByText('Saldo dopo la prenotazione: 360 crediti.').waitFor()
  await button('Conferma prenotazione').click()
  await page.getByRole('heading', { name: 'Game, Set, Match!' }).waitFor()
  await page.getByRole('navigation', { name: 'Area allievo' }).waitFor()
  const download = page.waitForEvent('download')
  await button('Aggiungi al calendario').click()
  assert.equal((await download).suggestedFilename(), 'lezione-demo.ics')
  await go('/prenota?slot=' + lesson)
  await page.getByRole('alert').getByText(/Slot non più disponibile/).waitFor()
  await go('/admin/lezioni')
  await page.getByRole('listitem').filter({ hasText: /14:00/ }).getByRole('link', { name: 'Dettaglio' }).click()
  await button('Modifica lezione').click()
  await page.getByRole('combobox', { name: /^Azione/ }).selectOption('weather')
  await page.getByLabel('Motivazione').fill('Forza maggiore demo')
  await button('Conferma modifica').click()
  await page.getByText('Lezione aggiornata.', { exact: true }).waitFor()
  await go('/crediti')
  await page.getByText('390 crediti', { exact: true }).waitFor()

  await go('/prenota?slot=' + promo)
  assert.equal(await page.getByRole('radio', { name: /Wallet/ }).count(), 0)
  assert.equal(await page.getByLabel(/Codice promozionale/).count(), 0)
  await page.getByText(/Solo pagamento diretto/).waitFor()
  await button('Simula pagamento e prenota').click()
  await page.getByRole('heading', { name: 'Game, Set, Match!' }).waitFor()
  await go('/admin/lezioni')
  await page.getByRole('listitem').filter({ hasText: /17:00/ }).getByRole('link', { name: 'Dettaglio' }).click()
  await button('Modifica lezione').click()
  await page.getByRole('combobox', { name: /^Azione/ }).selectOption('teacher')
  await page.getByLabel('Motivazione').fill('Annullamento insegnante demo')
  await button('Conferma modifica').click()
  await page.getByRole('link', { name: 'Apri scelta rimborso dell’allievo' }).click()
  await page.getByText(/Wallet · 27,5 crediti/).click()
  await button('Conferma rimborso demo').click()
  await page.getByText('Crediti restituiti al wallet della famiglia.').waitFor()
  await page.reload()
  await page.getByText('Crediti restituiti al wallet della famiglia.').waitFor()
  await go('/crediti')
  await page.getByText('417,5 crediti', { exact: true }).waitFor()

  await go('/a-bordo-campo')
  await button('Quanti crediti mi rimangono?').click()
  await page.getByText(/Crediti disponibili nel wallet famiglia: 417,5/).waitFor()
  await go('/prenota?giorno=2026-12-15')
  await page.getByRole('link', { name: 'Iscriviti alla lista d’attesa' }).click()
  await button('Iscriviti alla lista d’attesa').click()
  await page.getByText('Iscrizione demo registrata.').waitFor()

  await go('/admin/cassa')
  await page.getByRole('navigation', { name: 'Area insegnante' }).waitFor()
  await page.locator('dl div').filter({ has: page.getByText('Incassi lordi', { exact: true }) }).getByText('275,00 €', { exact: true }).waitFor()
  await button('Pacchetti').click()
  await button('Crea pacchetto o offerta privata').click()
  await page.getByLabel('Nome', { exact: true }).fill('Match Point — Prova')
  await page.getByLabel('Prezzo (€)', { exact: true }).fill('750')
  await page.getByLabel('Crediti', { exact: true }).fill('1000')
  await page.getByLabel('Limite totale', { exact: true }).fill('3')
  await button('Salva').click()
  await page.getByText('Pacchetto salvato.').waitFor()
  await button('Promozioni').click()
  await page.getByLabel('Codice', { exact: true }).fill('VALIDO1')
  await page.getByLabel('Sconto (%)', { exact: true }).fill('10')
  await page.getByLabel('Limite totale', { exact: true }).fill('1')
  await button('Salva').click()
  await page.getByText('Codice creato.').waitFor()
  await go('/crediti')
  const limited = page.getByRole('link', { name: 'Scegli Match Point — Prova' })
  const limitedPath = await limited.getAttribute('href')
  await limited.click()
  await page.getByLabel(/Codice promozionale/).fill('VALIDO1')
  await button('Simula acquisto').click()
  await page.getByRole('status').getByText(/Accreditati 1[.]?000 crediti/).waitFor()
  await go(limitedPath)
  await page.getByLabel(/Codice promozionale/).fill('VALIDO1')
  await page.getByRole('status').getByText(/Codice non valido/).waitFor()
  assert.ok(await button('Simula acquisto').isDisabled())
  await page.getByLabel(/Codice promozionale/).fill('')
  await button('Simula acquisto').click()
  await page.getByRole('status').getByText(/Accreditati 1[.]?000 crediti/).waitFor()
  await go(limitedPath)
  await button('Simula acquisto').click()
  await page.getByRole('status').getByText(/Accreditati 1[.]?000 crediti/).waitFor()
  await go(limitedPath)
  await page.getByText(/Offerta esaurita/).waitFor()
  assert.ok(await button('Simula acquisto').isDisabled())

  await go('/famiglia')
  await button('Reset demo').click()
  await button('Conferma reset demo').click()
  await page.getByText('Demo ripristinata.').waitFor()
  await go('/crediti')
  await page.getByText('90 crediti', { exact: true }).waitFor()
  if (!apple) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await page.reload()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await go('/prenota?slot=2026-12-12T11:30')
    await page.getByRole('status').getByText(/Non sei connesso/).waitFor()
    assert.ok(await button('Conferma prenotazione').isDisabled())
  }
  assert.deepEqual(errors, [])
  console.log(`${apple ? 'WebKit iPhone emulation' : 'Chromium responsive + axe'}: calendar, wallet, checkout, refunds, persistence and navigation OK`)
} finally {
  await browser.close()
}
