import { inspect } from './inspect'
import type { Audit, LinkItem } from './model'

export const tabId = Number(new URLSearchParams(location.hash.slice(1)).get('tab'))
let documentId: string | undefined
export async function scan(): Promise<Audit> {
  if (!Number.isInteger(tabId) || tabId < 1)
    throw Error('Choose a normal webpage and click the DevInspect toolbar icon.')
  const [result] = await chrome.scripting.executeScript({ target: { tabId }, func: inspect as () => Audit })
  if (!result?.result) throw Error('No page available')
  documentId = result.documentId
  return result.result
}
export function eligible(a: Audit) {
  return a.links.filter((l) => l.kind === 'Internal' && l.status === 'Pending').slice(0, 30)
}
// Run only on a user action, with the original document ID and sanitized candidate list.
export async function probe(urls: string[], page: string) {
  if (location.origin + location.pathname !== page) throw Error('Page changed')
  const results: Record<string, { status: LinkItem['status']; note: string; code?: number }> = {}
  const queue = [...new Set(urls)].slice(0, 30)
  async function check() {
    while (queue.length) {
      const src = queue.shift()!
      try {
        const u = new URL(src)
        if (
          u.origin !== location.origin ||
          u.username ||
          u.password ||
          u.search ||
          u.hash ||
          !/^https?:$/.test(u.protocol) ||
          u.href !== src
        )
          continue
        const res = await fetch(src, {
          method: 'HEAD',
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'manual',
          mode: 'same-origin',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(4500),
        })
        const code = res.status
        if (res.type === 'opaqueredirect' || (code >= 300 && code < 400))
          results[src] = { status: 'Redirect', note: 'Redirect not followed' }
        else if (code === 404 || code === 410)
          results[src] = { status: 'Broken', code, note: 'HTTP ' + code }
        else if (res.ok) results[src] = { status: 'OK', note: 'HTTP ' + code, code }
        else results[src] = { status: 'Unknown', note: 'HTTP ' + code + ' · review manually', code }
      } catch {
        results[src] = { status: 'Unknown', note: 'Blocked, timed out or unavailable' }
      }
    }
  }
  await Promise.all([check(), check(), check()])
  return results
}
function target() {
  return documentId ? { tabId, documentIds: [documentId] } : { tabId }
}
export async function verify(a: Audit): Promise<Audit> {
  const urls = eligible(a).map((l) => l.url)
  const [job] = await chrome.scripting.executeScript({ target: target(), func: probe, args: [urls, a.url] })
  if (!job?.result) throw Error('Rescan the page')
  const checks = job.result
  return {
    ...a,
    checkedAt: new Date().toISOString(),
    links: a.links.map((l) => (l.status === 'Pending' && checks[l.url] ? { ...l, ...checks[l.url] } : l)),
  }
}
export async function reveal(selector: string, page: string) {
  const [job] = await chrome.scripting.executeScript({
    target: target(),
    args: [selector, page],
    func: (selector, page) => {
      if (location.origin + location.pathname !== page) return false
      const node = document.querySelector(selector)
      if (!node || !node.getClientRects().length) return false
      node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
      node.animate(
        [
          { outline: '4px solid #009f70', outlineOffset: '4px' },
          { outline: '4px solid #009f70', outlineOffset: '6px', offset: 0.8 },
          { outline: '4px solid transparent', outlineOffset: '6px' },
        ],
        { duration: 3500 },
      )
      return true
    },
  })
  if (!job?.result) throw Error('No longer visible')
  const t = await chrome.tabs.update(tabId, { active: true })
  if (t?.windowId) await chrome.windows.update(t.windowId, { focused: true })
}
