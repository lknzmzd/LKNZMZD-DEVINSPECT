import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync as read, existsSync } from 'node:fs'
import { unzipSync, strFromU8 } from 'fflate'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  headless: true,
  args: ['--disable-gpu'],
})
const host = 'https://devinspect.example'
const csp = read('site/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)[1]
const ctx = await browser.newContext({ acceptDownloads: true })
const external = [],
  errors = [],
  calls = []
ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(String(e))))
ctx.setDefaultTimeout(9000)
await ctx.route('**/*', async (r) => {
  const u = new URL(r.request().url())
  if (u.protocol === 'file:') return r.continue()
  if (u.origin !== host) {
    external.push(u.origin)
    return r.abort()
  }
  let name = 'site' + u.pathname
  if (name.endsWith('/')) name += 'index.html'
  if (!existsSync(name)) return r.fulfill({ status: 404, body: 'Missing ' + name })
  calls.push(name)
  return r.fulfill({
    path: name,
    headers: { 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' },
  })
})
const p = await ctx.newPage()
const viewWidths = async () => {
  for (const width of [1440, 1060, 911, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 })
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'Overflow at ' + width + ' on ' + p.url(),
    )
  }
  await p.setViewportSize({ width: 1366, height: 840 })
}
try {
  await p.goto(host + '/')
  await p.locator('.choices button').first().waitFor()
  await viewWidths()
  assert.equal(await p.locator('.choices button').count(), 7)
  await p.getByRole('link', { name: 'Preview extracted colors' }).click()
  await p.locator('#content h3').filter({ hasText: 'Colors' }).waitFor()
  assert.equal(await p.locator('.token').count(), 12)
  await p.getByRole('link', { name: 'Docs', exact: true }).click()
  await viewWidths()
  await p.locator('#cloudflare').waitFor()
  const direct = p.waitForEvent('download')
  await p.getByRole('link', { name: 'Download for Chrome' }).click()
  const dl = await direct
  const data = unzipSync(read(await dl.path()))
  const config = JSON.parse(strFromU8(data['manifest.json']))
  assert.equal(config.homepage_url, host + '/')
  assert.equal(config.version, '1.1.0')
  assert.deepEqual(config.permissions, ['activeTab', 'scripting'])
  const original = unzipSync(read('site/DevInspect-Chrome.zip'))
  assert.equal(JSON.parse(strFromU8(original['manifest.json'])).homepage_url, undefined)
  for (const key of Object.keys(original))
    if (key !== 'manifest.json') assert.deepEqual(data[key], original[key])
  console.log('PASS  Hosted installer only changes the homepage, guide and site fit six widths')
  await p.locator('.brand').click()
  await p.getByText('Try live demo').click()
  await p.locator('.hero,.error').waitFor()
  assert.equal(
    await p.locator('.hero').count(),
    1,
    'Hosted demo failed: ' + (await p.locator('body').innerText()),
  )
  const dl2 = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Export report' }).click()
  await p.locator('.pop button').first().click()
  const report = JSON.parse(read(await (await dl2).path(), 'utf8'))
  assert.equal(report.version, '1.1.0')
  await p.locator('button.webLink').click()
  await p.locator('.choices button').first().waitFor()
  const before = calls.length
  const load = async (payload) =>
    p
      .locator('#upload')
      .setInputFiles({
        name: 'from-extension.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(payload)),
      })
  await load({ ...report, version: '1.0.0' })
  await p.getByText('Local report', { exact: true }).waitFor()
  assert.equal(await p.locator('#host').innerText(), 'forma.example')
  report.url = 'https://client.test/secret?key=private'
  report.metadata[0].value = '<img src="https://blocked.test/img" onerror="alert(1)">'
  await load(report)
  await p.getByText('client.test', { exact: true }).waitFor()
  for (const b of await p.locator('.choices button').all()) await b.click()
  await p.locator('.choices button').filter({ hasText: 'Metadata' }).click()
  assert((await p.locator('#content').innerText()).includes('<img src='))
  assert.equal(await p.locator('#content img').count(), 0)
  await load({ version: '1.1.0' })
  await p.getByText(/Unable to open/).waitFor()
  assert.equal(await p.locator('#host').innerText(), 'client.test')
  await p.locator('#reset').click()
  assert.equal(await p.locator('#mode').innerText(), 'Sample report')
  assert.equal(calls.length, before)
  assert.deepEqual(external, [])
  console.log('PASS  Demo, export, 1.0 and 1.1 JSON, safe malformed files, local-only viewer')
  for (const installed of [config, JSON.parse(strFromU8(original['manifest.json']))]) {
    const tab = await ctx.newPage()
    await tab.addInitScript((manifest) => {
      window.chrome = window.chrome || {}
      window.chrome.runtime = {
        getManifest: () => manifest,
        getURL: (p) => 'chrome-extension://example/' + p,
      }
      window.chrome.tabs = { create: ({ url }) => (window.lastDestination = url) }
    }, installed)
    await tab.goto(pathToFileURL(resolve('dist/index.html')).href)
    await tab.getByRole('button', { name: 'Webpage' }).click()
    assert.equal(
      await tab.evaluate(() => window.lastDestination),
      installed.homepage_url || 'chrome-extension://example/web/index.html',
    )
    await tab.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS  Webpage button chooses the installed site or bundled local page')
} finally {
  await browser.close()
}
