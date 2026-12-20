import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  PanelRight,
  LockKeyhole,
  Download,
  PlayCircle,
  CircleAlert,
  Link2,
  Palette,
  ChevronRight,
  Menu,
  FileJson,
  ShieldCheck,
  Copy,
  Layers,
  Type,
  MonitorSmartphone,
  Accessibility,
  Tags,
  Github,
} from 'lucide-react'
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate'
const icons = {
  check: CheckCircle2,
  arrow: ArrowRight,
  external: ArrowUpRight,
  panel: PanelRight,
  lock: LockKeyhole,
  download: Download,
  play: PlayCircle,
  alert: CircleAlert,
  link: Link2,
  palette: Palette,
  right: ChevronRight,
  menu: Menu,
  file: FileJson,
  shield: ShieldCheck,
  copy: Copy,
  github: Github,
}
const $ = (s) => document.querySelector(s)
const mount = (element, Icon) =>
  createRoot(element).render(h(Icon, { size: 18, strokeWidth: 1.9, 'aria-hidden': true }))
document.querySelectorAll('[data-icon]').forEach((e) => mount(e, icons[e.dataset.icon]))
const nav = $('nav'),
  menu = $('.menu')
function toggle(open) {
  nav?.classList.toggle('show', open)
  menu?.setAttribute('aria-expanded', String(open))
}
menu?.addEventListener('click', () => toggle(!nav.classList.contains('show')))
nav?.addEventListener('click', () => toggle(false))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggle(false)
})
let timer
function tell(msg) {
  const toast = $('#toast')
  toast.textContent = msg
  toast.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (toast.hidden = true), 4200)
}
$('#copy')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('chrome://extensions')
    tell('Copied. Paste into Chrome’s address bar.')
  } catch {
    tell('Enter chrome://extensions in Chrome’s address bar.')
  }
})
// Only the installer selected by the user receives this origin. There are no external scripts or host grants.
for (const a of document.querySelectorAll('[data-download]')) {
  if (location.protocol === 'chrome-extension:') {
    a.href =
      'https://raw.githubusercontent.com/lknzmzd/LKNZMZD-DEVINSPECT/main/downloads/LKNZMZD-DevInspect-1.1.0-Chrome.zip'
    a.rel = 'noopener noreferrer'
    a.target = '_blank'
  } else if (location.protocol === 'https:') {
    a.addEventListener('click', async (e) => {
      e.preventDefault()
      if (a.ariaBusy === 'true') return
      a.ariaBusy = 'true'
      try {
        const response = await fetch(a.href, {
          credentials: 'omit',
          redirect: 'error',
          referrerPolicy: 'no-referrer',
        })
        if (!response.ok) throw Error('Missing archive')
        const files = unzipSync(new Uint8Array(await response.arrayBuffer()))
        const manifest = JSON.parse(strFromU8(files['manifest.json']))
        if (manifest.name !== 'LKNZMZD DevInspect' || manifest.version !== '1.1.0')
          throw Error('Unexpected release')
        manifest.homepage_url = new URL('./', location.href).href
        files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2))
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([zipSync(files)], { type: 'application/zip' }))
        link.download = a.download
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        tell('Extract the ZIP, then choose Load unpacked in Chrome.')
      } catch {
        tell('Using the standalone ZIP with the bundled webpage.')
        const link = document.createElement('a')
        link.href = a.href
        link.download = a.download
        link.click()
      } finally {
        a.ariaBusy = 'false'
      }
    })
  }
}
const sections = {
  Technology: Layers,
  Colors: Palette,
  Typography: Type,
  Responsive: MonitorSmartphone,
  Accessibility,
  Metadata: Tags,
  Links: Link2,
}
const sample = {
  host: 'forma.example',
  Technology: [
    ['Next.js', 'Framework · Next.js root or static assets'],
    ['React', 'UI library · inferred from Next.js'],
    ['Tailwind CSS', 'CSS framework · ring property'],
    ['Google Fonts', 'Font stylesheet'],
    ['Plausible', 'Analytics script'],
    ['GSAP', 'Animation library'],
  ],
  Colors: [
    '#171C29',
    '#FFFFFF',
    '#89D5AD',
    '#FFB486',
    '#A0A9FC',
    '#AAA9A8',
    '#F4D875',
    '#E6ECF2',
    '#151C30',
    '#FAF9F5',
    '#2C526E',
    '#242536',
  ].map((c, i) => [c, [30, 12, 4, 3, 3, 2, 2, 2, 2, 1, 1, 1][i] + ' uses', c]),
  Typography: [
    ['Inter', '16 px · 400, 500, 700'],
    ['Space Grotesk', '26 px and 84 px · 700'],
    ['DM Mono', '13 px · 400'],
  ],
  Responsive: [
    ['1440 × 900', 'Content width 1440 px · Fits'],
    ['Viewport', 'Device width enabled'],
    ['Zoom', 'No restrictive settings detected'],
    ['Media queries', 'Two of four match at this width'],
  ],
  Accessibility: [
    ['Images missing alt text', 'High · 2 occurrences. Describe each meaningful image.'],
    ['Low text contrast', 'Medium · 2 occurrences. Text is at 2.23:1 against a 4.5:1 target.'],
    ['Document language', 'Passed'],
    ['Form labels', 'Passed'],
    ['Button names', 'Passed'],
    ['Link names', 'Passed'],
    ['Heading order', 'Passed'],
  ],
  Metadata: [
    ['Page title', 'Forma® — Independent Design Studio'],
    ['Language', 'English'],
    ['Canonical URL', 'https://forma.example/'],
    ['Social preview', 'Open Graph image missing'],
  ],
  Links: [
    ['#contact', 'Broken · No matching target'],
    ['#work', 'OK · Target found'],
    ['#studio', 'OK · Target found'],
    ['22 internal links', 'Pending · Run the optional check in the extension.'],
    ['2 other links', 'Skipped · External site and email address'],
  ],
}
let report = sample,
  selected = 'Technology'
function parseReport(data) {
  const arr = (x, max = 1200) => {
    if (!Array.isArray(x) || x.length > max || x.some((v) => !v || typeof v !== 'object')) throw Error()
    return x
  }
  const str = (x) => {
    if (typeof x !== 'string') throw Error()
    return x.slice(0, 512)
  }
  const num = (x) => {
    if (!Number.isFinite(x) || x < 0) throw Error()
    return x
  }
  if (!/^1\.(0|1)\.\d+$/.test(str(data.version))) throw Error()
  const url = new URL(str(data.url))
  if (!/^https?:$/.test(url.protocol)) throw Error()
  const rules = arr(data.rules, 80)
  const checks = (g) =>
    rules
      .filter((r) => r.group === g)
      .map((r) => [
        str(r.label),
        r.state === 'fail'
          ? str(r.title) + ' · ' + num(r.count) + ' affected. ' + str(r.fix)
          : str(r.state),
      ])
  return {
    host: url.host,
    Technology: arr(data.technologies, 100).map((t) => [
      str(t.name),
      str(t.category) + ' · ' + str(t.evidence),
    ]),
    Colors: arr(data.colors, 150).map((c) => [str(c.value), num(c.count) + ' uses', str(c.value)]),
    Typography: arr(data.fonts, 60).map((f) => [str(f.family), str(f.stack)]),
    Responsive: [
      ...arr(data.measurements, 6).map((v) => [
        num(v.width) + ' × ' + num(v.height),
        'Content width ' + num(v.contentWidth) + ' px',
      ]),
      ...checks('Responsive'),
    ],
    Accessibility: checks('Accessibility'),
    Metadata: arr(data.metadata, 80).map((m) => [str(m.key), str(m.value) || 'Missing']),
    Links: arr(data.links, 1000).map((l) => [str(l.url), str(l.status) + ' · ' + str(l.note)]),
  }
}
function node(tag, text) {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  return e
}
function show(section) {
  if (!Object.hasOwn(sections, section)) return
  selected = section
  document
    .querySelectorAll('.choices button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.name === section)))
  $('#host').textContent = report.host
  $('#mode').textContent = report === sample ? 'Sample report' : 'Local report'
  $('#reset').hidden = report === sample
  const list = node('div')
  list.className = 'rows'
  for (const [label, value, color] of report[section]) {
    const row = node('div')
    row.className = 'token'
    if (color && CSS.supports('color', color)) {
      const sw = node('i')
      sw.style.backgroundColor = color
      row.append(sw)
    }
    row.append(node('b', label), node('span', value))
    list.append(row)
  }
  if (!list.children.length) list.append(node('p', 'No results captured in this section.'))
  $('#content').replaceChildren(node('h3', section), list)
}
if ($('.choices')) {
  for (const [name, Icon] of Object.entries(sections)) {
    const b = node('button'),
      icon = node('i')
    b.dataset.name = name
    mount(icon, Icon)
    b.append(icon, document.createTextNode(name))
    b.onclick = () => show(name)
    $('.choices').append(b)
  }
  show(selected)
  for (const a of document.querySelectorAll('[data-preview]')) {
    a.onclick = () => {
      report = sample
      $('#message').textContent = ''
      show(a.dataset.preview)
    }
  }
  $('#open').onclick = () => $('#upload').click()
  $('#reset').onclick = () => {
    report = sample
    $('#message').textContent = ''
    show(selected)
  }
  $('#upload').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      if (file.size > 8 * 1024 * 1024) throw Error()
      report = parseReport(JSON.parse(await file.text()))
      $('#message').textContent = ''
      show(selected)
    } catch {
      $('#message').textContent =
        'Unable to open that file. Choose a DevInspect 1.0 or 1.1 JSON export under 8 MB.'
    }
  }
}
