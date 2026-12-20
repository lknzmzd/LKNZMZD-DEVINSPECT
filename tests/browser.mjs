import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync as read, writeFileSync as write, mkdtempSync, cpSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
const file = (p) => pathToFileURL(resolve(p)).href
const get = (p) => read(p, 'utf8')
const fixture = get('tests/fixture.html')
const native = process.argv.includes('--native')
const opts = {
  executablePath: process.env.CHROME_PATH || undefined,
  headless: true,
  args: ['--disable-gpu'],
}
const origin = 'https://site.test'
const manifest = JSON.parse(get('dist/manifest.json'))
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting'])
assert(!manifest.host_permissions)
assert(!get('dist/app.js').includes('Independent Design Studio'))
let handler, tab
runInNewContext(get('dist/worker.js'), {
  chrome: {
    action: { onClicked: { addListener: (fn) => (handler = fn) } },
    runtime: { getURL: (n) => 'chrome-extension://demo/' + n },
    tabs: { create: (t) => (tab = t) },
  },
})
handler({ id: 42, windowId: 3 })
assert.equal(tab.openerTabId, 42)
assert.equal(tab.url, 'chrome-extension://demo/index.html#tab=42')
assert.equal(tab.windowId, 3)
const work = mkdtempSync(join(tmpdir(), 'devinspect-test-'))
let browser, ctx
async function download(p, type) {
  await p.getByRole('button', { name: 'Export report' }).click()
  const pending = p.waitForEvent('download')
  await p
    .locator('.pop button')
    .nth(type === 'json' ? 0 : 1)
    .click()
  const dl = await pending
  assert(dl.suggestedFilename().endsWith('.' + type))
  const value = get(await dl.path())
  return type === 'json' ? JSON.parse(value) : value
}
const clickNav = (p, page) => p.locator('nav button').filter({ hasText: page }).click()
const errors = []
async function noOverflow(p) {
  const pos = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
  assert(pos[0] <= pos[1] + 1, 'Page exceeds viewport ' + pos)
}
try {
  if (native) {
    // CI-only copy with one reserved synthetic host so automation can invoke the
    // real scripting API without granting the release permanent host access.
    const unpacked = join(work, 'test-extension')
    cpSync('dist', unpacked, { recursive: true })
    write(
      join(unpacked, 'manifest.json'),
      JSON.stringify({ ...manifest, host_permissions: [origin + '/*'] }),
    )
    ctx = await chromium.launchPersistentContext('', {
      ...opts,
      channel: 'chromium',
      args: [...opts.args, '--disable-extensions-except=' + unpacked, '--load-extension=' + unpacked],
    })
  } else {
    browser = await chromium.launch(opts)
    ctx = await browser.newContext()
  }
  ctx.setDefaultTimeout(7500)
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(String(e))))
  const source = await ctx.newPage(),
    audit = await ctx.newPage(),
    requests = []
  const status = {
    '/ok': 200,
    '/missing': 404,
    '/gone': 410,
    '/denied': 403,
    '/redirect': 302,
    '/method': 405,
    '/server': 500,
  }
  await source.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url())
    if (req.isNavigationRequest() && u.origin === origin && u.pathname === '/guide')
      return route.fulfill({ contentType: 'text/html', body: fixture })
    if (u.pathname === '/favicon.ico') return route.fulfill({ status: 204 })
    requests.push({ url: req.url(), method: req.method(), headers: await req.allHeaders() })
    if (!status[u.pathname] || u.origin !== origin) return route.abort()
    return route.fulfill({
      status: status[u.pathname],
      headers: u.pathname === '/redirect' ? { location: 'https://external.test/redirected' } : {},
    })
  })
  await source.setViewportSize({ width: 1280, height: 800 })
  await source.goto(origin + '/guide?token=SECRET')
  await ctx.addCookies([{ name: 'private', value: 'SECRET', url: origin }])
  if (native) {
    const worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'))
    const tabId = await worker.evaluate(
      async () => (await chrome.tabs.query({ url: 'https://site.test/*' }))[0].id,
    )
    const id = new URL(worker.url()).hostname
    await audit.goto('chrome-extension://' + id + '/index.html#tab=' + tabId)
  } else {
    // Bridge only Chrome's transport. Serialize the actual shipped injection to
    // catch accidental bundle closures. All DOM and fetch logic runs in Chromium.
    await audit.exposeFunction('invokeInSource', async ({ fn, args, target }) => {
      assert.equal(target.tabId, 42)
      if (target.documentIds) assert.deepEqual(target.documentIds, ['fixture'])
      return source.evaluate('(' + fn + ')(...' + JSON.stringify(args) + ')')
    })
    await audit.addInitScript(() => {
      window.chrome = window.chrome || {}
      window.chrome.scripting = {
        executeScript: async ({ func, target, args = [] }) => [
          {
            documentId: 'fixture',
            result: await window.invokeInSource({ fn: func.toString(), args, target }),
          },
        ],
      }
      window.chrome.tabs = { update: async () => ({ windowId: 1 }) }
      window.chrome.windows = { update: async () => {} }
    })
    await audit.goto(file('dist/index.html') + '#tab=42')
  }
  await audit.locator('.hero,.error').waitFor()
  assert.equal(
    await audit.locator('.hero h2').count(),
    1,
    'Inspection failed: ' + (await audit.locator('body').innerText()),
  )
  const report = await download(audit, 'json')
  assert.equal(report.url, origin + '/guide')
  assert.equal(report.sample, false)
  assert(!/SECRET|PASSWORD|FIELD-VALUE|person@example/.test(JSON.stringify(report)))
  assert.equal(requests.length, 0)
  assert.deepEqual(
    report.technologies.map((x) => x.name),
    ['WordPress', 'Next.js', 'React'],
  )
  assert(report.fonts.some((x) => x.family === 'Georgia'))
  assert(report.colors.some((x) => x.value === '#008866'))
  assert(report.layout.queries.length === 2)
  assert.equal(report.layout.width, 1280)
  assert(report.metadata.some((x) => x.key === 'Canonical URL' && x.value === origin + '/guide'))
  for (const id of ['alt', 'contrast', 'heading', 'labels', 'button', 'fragment']) {
    const rule = report.rules.find((r) => r.id === id)
    assert.equal(rule.count, 1, id + ' evidence count')
    assert.equal(await source.locator(rule.examples[0].selector).count(), 1)
  }
  assert.equal(report.rules.find((r) => r.id === 'http').state, 'skipped')
  await audit.locator('.issue').first().click()
  await audit.getByText('Show on page').first().click()
  await audit.getByText('Highlighted in the source tab.').waitFor()
  await audit.bringToFront()
  await audit.keyboard.press('Escape')
  console.log('PASS  Shipped scanner, privacy, evidence selectors, reveal, JSON, toolbar routing')
  await clickNav(audit, 'Links')
  await audit.getByRole('button', { name: 'Check 8 links' }).click()
  await audit.locator('.linkRow').filter({ hasText: 'HTTP 404' }).waitFor()
  const checked = await download(audit, 'json')
  assert.equal(checked.rules.find((r) => r.id === 'http').count, 2)
  assert.equal(requests.length, 8)
  for (const req of requests) {
    assert.equal(new URL(req.url).origin, origin)
    assert.equal(req.method, 'HEAD')
    assert(!req.headers.cookie)
    assert(!req.headers.referer)
  }
  const link = (s) => checked.links.find((l) => l.url === origin + s)
  for (const suffix of ['/denied', '/method', '/server', '/timeout'])
    assert.equal(link(suffix).status, 'Unknown')
  assert.equal(link('/redirect').status, 'Redirect')
  assert.equal(link('/ok').occurrences, 2)
  assert.equal(link('/ok').status, 'OK')
  assert.equal(checked.links.find((l) => l.kind === 'External').status, 'Skipped')
  const csv = await download(audit, 'csv')
  assert(csv.includes('Broken internal links') && csv.includes('HTTP 410'))
  console.log(
    'PASS  Opt-in HEAD, 8 intercepted requests, deduplication, skipped actions, redirects, failures and CSV',
  )
  await source.setViewportSize({ width: 380, height: 844 })
  await audit.getByRole('button', { name: 'Rescan' }).click()
  await clickNav(audit, 'Responsive')
  await audit.getByText('380 × 844', { exact: true }).waitFor()
  const narrow = await download(audit, 'json')
  assert.equal(narrow.layout.contentWidth, 640)
  assert.equal(narrow.measurements.length, 2)
  assert.equal(narrow.rules.find((r) => r.id === 'overflow').state, 'fail')
  assert.equal(narrow.rules.find((r) => r.id === 'http').state, 'skipped')
  await audit.locator('select').selectOption('1440')
  await audit.locator('.plainRow').filter({ hasText: 'min-width' }).getByText('Matches').waitFor()
  await audit.locator('select').selectOption('375')
  await audit.locator('.plainRow').filter({ hasText: 'min-width' }).getByText('Inactive').waitFor()
  console.log('PASS  Responsive overflow, measurements, media query preview and reset after rescan')
  const demo = await ctx.newPage(),
    outgoing = []
  await demo.route('https://**', (route) => {
    outgoing.push(route.request().url())
    return route.abort()
  })
  await demo.goto(file('demo.html'))
  await demo.locator('.hero').waitFor()
  const sample = await download(demo, 'json')
  assert.equal(sample.sample, true)
  assert.equal(sample.summary.findings, 4)
  assert.equal(sample.technologies.length, 6)
  assert.equal(sample.layout.width, 1440)
  await demo.getByText('View all').click()
  await demo.locator('select[aria-label="Severity"]').selectOption('High')
  assert.equal(await demo.locator('.issue').count(), 1)
  await demo.getByRole('searchbox').fill('absent')
  assert.equal(await demo.locator('.issue').count(), 0)
  await clickNav(demo, 'Colors')
  const cssDl = demo.waitForEvent('download')
  await demo.getByText('CSS variables').click()
  assert(get(await (await cssDl).path()).includes('--color-1:'))
  await clickNav(demo, 'Responsive')
  await demo.getByText('390 px', { exact: true }).click()
  await demo.locator('.plainRow').getByText('390 × 844', { exact: true }).waitFor()
  await clickNav(demo, 'Links')
  await demo.getByRole('button', { name: /Check \d+ links/ }).click()
  await demo
    .locator('.linkRow')
    .getByText(/Simulated HTTP 404/)
    .waitFor()
  assert.deepEqual(outgoing, [])
  const pdf = await demo.pdf({ format: 'A4', printBackground: true })
  assert(pdf.length > 12000)
  if (process.env.TEST_PDF) write(process.env.TEST_PDF, pdf)
  console.log(
    'PASS  Standalone demo, local sample rescan, filters, CSS export, PDF rendering, no external requests',
  )
  for (const w of [1440, 1024, 861, 768, 390, 320]) {
    await demo.setViewportSize({ width: w, height: 850 })
    for (const n of [
      'Overview',
      'Findings',
      'Technology',
      'Colors',
      'Typography',
      'Responsive',
      'Accessibility',
      'Metadata',
      'Links',
    ]) {
      if (w <= 860) await demo.getByRole('button', { name: 'Open navigation' }).click()
      await clickNav(demo, n)
      await noOverflow(demo)
    }
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(outgoing, [])
  console.log('PASS  9 views at 6 widths, no horizontal overflow or uncaught errors')
  console.log(
    'Browser:',
    ctx.browser()?.version(),
    native ? 'native Chrome test manifest' : 'Chromium with simulated Chrome transport',
  )
} finally {
  await ctx?.close()
  await browser?.close()
  rmSync(work, { recursive: true, force: true })
}
