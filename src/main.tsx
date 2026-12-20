import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Globe2,
  LayoutDashboard,
  CircleAlert,
  Layers,
  Palette,
  Type,
  MonitorSmartphone,
  Accessibility,
  Tags,
  Link2,
  CircleHelp,
  ShieldCheck,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  Monitor,
  CircleCheck,
  Info,
  X,
  Menu,
  TriangleAlert,
  Search,
  Copy,
  Crosshair,
  FileJson2,
  Sheet,
  Printer,
  Link2Off,
  LockKeyhole,
  Smartphone,
  Tablet,
  ChevronLeft,
  ScanLine,
  CircleDashed,
  CodeXml,
  AlertCircle,
} from 'lucide-react'
import {
  groups,
  summarize,
  failed,
  type Report,
  type Audit,
  type Group,
  type Rule,
  type Layout,
} from './model'
import { scan, verify, eligible, reveal } from './bridge'
import { scanSample, verifySample } from './sample'
import { save } from './export'
import { StackArt, Score } from './Art'
import { PrintReport } from './print'

const pages = [
  'Overview',
  'Findings',
  'Technology',
  'Colors',
  'Typography',
  'Responsive',
  'Accessibility',
  'Metadata',
  'Links',
] as const
type Page = (typeof pages)[number]
const icons: Record<Page, typeof Layers> = {
  Overview: LayoutDashboard,
  Findings: CircleAlert,
  Technology: Layers,
  Colors: Palette,
  Typography: Type,
  Responsive: MonitorSmartphone,
  Accessibility,
  Metadata: Tags,
  Links: Link2,
}
const fmtTime = (s: string) =>
  new Date(s).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
const size = (v: Layout) => v.width + ' × ' + v.height
const occurrences = (r: Rule) => r.count + ' ' + (r.count === 1 ? 'occurrence' : 'occurrences')
const styleTone = (n: number) => (n >= 80 ? 'green' : n >= 55 ? 'amber' : 'red')
type Go = (p: Page) => void
type Open = (f: Rule) => void
type Notice = (s: string) => void
type Props = { r: Report; go: Go; open: Open }
function Empty({ children, success = false }: { children: ReactNode; success?: boolean }) {
  return (
    <div className="empty">
      {success ? <CircleCheck /> : <Search />}
      {children}
    </div>
  )
}
function Findings({ items, open }: { items: Rule[]; open: Open }) {
  return (
    <div className="issues">
      {items.map((f) => {
        const Icon = f.severity === 'High' ? CircleAlert : f.severity === 'Medium' ? TriangleAlert : Info
        return (
          <button className="issue" key={f.id} onClick={() => open(f)}>
            <span className={'alert ' + f.severity}>
              <Icon size={18} />
            </span>
            <span className="grow">
              <b>{f.title}</b>
              <small>
                {f.group} <i>·</i> {occurrences(f)}
              </small>
            </span>
            <span className={'chip ' + f.severity}>{f.severity}</span>
            <ChevronRight size={16} />
          </button>
        )
      })}
    </div>
  )
}
function Breakdown({ r, go }: { r: Report; go: Go }) {
  return (
    <div className="panel breakdown">
      <div className="panelTitle">
        <h2>Audit breakdown</h2>
        <span className="muted">Checks passed</span>
      </div>
      {groups.map((g) => {
        const list = r.rules.filter((a) => a.group === g && a.state !== 'skipped'),
          passed = list.filter((x) => x.state === 'pass').length
        const pct = (100 * passed) / (list.length || 1),
          Icon = icons[g]
        return (
          <button className="groupRow" key={g} onClick={() => go(g)}>
            <span className="line">
              <Icon size={17} />
              <b className="grow">{g}</b>
              <span>
                {list.length ? (
                  <>
                    <b>{passed}</b> / {list.length}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </span>
            <span className="track">
              <span style={{ width: pct + '%' }} className={styleTone(pct)} />
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Overview({ r, go, open }: { r: Report; go: Go; open: Open }) {
  const found = failed(r),
    broken = r.links.filter((l) => l.status === 'Broken').length
  const stats: [Page, string, number, ReactNode][] = [
    [
      'Technology',
      'Technologies',
      r.technologies.length,
      <span className="mini tech">
        <Layers />
      </span>,
    ],
    [
      'Colors',
      'Colors',
      r.colors.length,
      <span className="swatches">
        {r.colors.slice(0, 5).map((c) => (
          <span key={c.value} style={{ backgroundColor: c.value }} />
        ))}
      </span>,
    ],
    ['Typography', 'Font families', r.fonts.length, <span className="specimen">Aa</span>],
    [
      'Links',
      'Links',
      r.links.length,
      broken ? (
        <span className="chip High">
          <Link2Off size={13} />
          {broken} broken
        </span>
      ) : eligible(r).length ? (
        <span className="chip pass">Check links</span>
      ) : (
        <span className="mini">
          <Link2 />
        </span>
      ),
    ],
  ]
  return (
    <>
      <section className="hero panel">
        <StackArt />
        <Score value={r.summary.score} />
        <div className="heroCopy">
          <span className="done">
            <span />
            Scan complete
          </span>
          <h2 title={r.url}>{new URL(r.url).host}</h2>
          <div className="pageTitle" title={r.title}>
            {r.title || 'Untitled page'}
          </div>
          <div className="meta">
            <span>
              <Clock3 />
              {fmtTime(r.scannedAt)}
            </span>
            <i />
            <span>
              <Monitor />
              {size(r.layout)}
            </span>
          </div>
        </div>
      </section>
      <div className="stats">
        {stats.map(([to, name, n, visual]) => (
          <button className="panel stat" key={to} onClick={() => go(to)}>
            <span className="line">
              {name}
              <ArrowUpRight size={17} />
            </span>
            <span className="line statCount">
              <strong>{n}</strong>
              {visual}
            </span>
          </button>
        ))}
      </div>
      <div className="lower">
        <section className="panel">
          <div className="panelTitle">
            <h2>Top findings</h2>
            {!!found.length && (
              <button className="textBtn" onClick={() => go('Findings')}>
                View all <ArrowRight size={15} />
              </button>
            )}
          </div>
          {found.length ? (
            <Findings items={found.slice(0, 4)} open={open} />
          ) : (
            <Empty success>All evaluated checks passed. Review skipped checks separately.</Empty>
          )}
        </section>
        <Breakdown r={r} go={go} />
      </div>
      <div className="footline">
        <span>
          <ShieldCheck size={15} />
          Processed locally
        </span>
        <span>
          {r.summary.passed} of {r.summary.evaluated} checks passed <i>·</i> {r.summary.skipped} skipped
        </span>
      </div>
    </>
  )
}
function FilterBox({
  query,
  set,
  placeholder,
}: {
  query: string
  set: (s: string) => void
  placeholder: string
}) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function FindingsPage({ r, open }: Props) {
  const [query, set] = useState(''),
    [group, setGroup] = useState('All categories'),
    [severity, setSeverity] = useState('All severities')
  const rows = failed(r).filter(
    (x) =>
      (group === 'All categories' || group === x.group) &&
      (severity === 'All severities' || severity === x.severity) &&
      (x.title + ' ' + x.group + ' ' + x.fix).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <section className="panel block">
      <div className="tools">
        <FilterBox query={query} set={set} placeholder="Search findings" />
        <select aria-label="Category" value={group} onChange={(e) => setGroup(e.target.value)}>
          {['All categories', ...groups].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          {['All severities', 'High', 'Medium', 'Low'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {rows.length ? (
        <Findings items={rows} open={open} />
      ) : (
        <Empty>
          {failed(r).length
            ? 'No matching findings. Try a different filter.'
            : 'No findings in the evaluated checks.'}
        </Empty>
      )}
    </section>
  )
}
function Checks({ r, group, open }: { r: Report; group: Group; open: Open }) {
  const list = r.rules.filter((x) => x.group === group)
  return (
    <section className="panel">
      <div className="panelTitle">
        <h2>{group} checks</h2>
        <span className="muted">{list.filter((f) => f.state === 'pass').length} passed</span>
      </div>
      <Findings items={list.filter((f) => f.state === 'fail')} open={open} />
      {list
        .filter((f) => f.state !== 'fail')
        .map((f) => (
          <div key={f.id} className="plainRow">
            {f.state === 'pass' ? <CircleCheck size={17} className="ok" /> : <CircleDashed size={17} />}
            <span className="grow">{f.label}</span>
            <small>{f.state === 'pass' ? 'Passed' : 'Skipped'}</small>
          </div>
        ))}
    </section>
  )
}
function Technology({ r }: { r: Report }) {
  return (
    <>
      <div className="itemGrid">
        {r.technologies.map((t) => (
          <section className="panel techItem" key={t.name}>
            <span className="mini">
              <CodeXml />
            </span>
            <div>
              <h2>{t.name}</h2>
              <small>{t.category}</small>
            </div>
            <p>{t.evidence}</p>
          </section>
        ))}
      </div>
      {!r.technologies.length && (
        <div className="panel">
          <Empty>No supported technology markers found.</Empty>
        </div>
      )}
      <Note>
        Detection uses page markup and asset paths. A match can come from an unused asset. Confirm the
        results with the site owner.
      </Note>
    </>
  )
}
async function copy(text: string, tell: Notice) {
  try {
    await navigator.clipboard.writeText(text)
    tell('Copied to clipboard')
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    const box = document.querySelector('dialog[open]') || document.body
    box.append(area)
    area.select()
    try {
      tell(
        document.execCommand('copy')
          ? 'Copied to clipboard'
          : 'Copy unavailable. Select the text manually.',
      )
    } catch {
      tell('Clipboard unavailable')
    }
    area.remove()
  }
}
function Design({ r, page, tell }: { r: Report; page: Page; tell: Notice }) {
  const color = page === 'Colors'
  const [query, set] = useState('')
  const colors = r.colors.filter((c) =>
    (c.value + c.roles.join(' ')).toLowerCase().includes(query.toLowerCase()),
  )
  const fonts = r.fonts.filter((c) => c.stack.toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <div className="tools design">
        <FilterBox
          query={query}
          set={set}
          placeholder={color ? 'Search color or role' : 'Search font stack'}
        />
        {color && (
          <button className="btn" disabled={!r.colors.length} onClick={() => save(r, 'css')}>
            <Download />
            CSS variables
          </button>
        )}
      </div>
      {color ? (
        <div className="colorGrid">
          {colors.map((c) => (
            <button
              className="panel color"
              title={'Copy ' + c.value}
              key={c.value}
              onClick={() => copy(c.value, tell)}
            >
              <span className="sampleColor">
                <span style={{ backgroundColor: c.value }} />
              </span>
              <b className="line">
                <code>{c.value}</code>
                <Copy size={15} />
              </b>
              <small>
                {c.roles.join(' · ')} · {c.count} uses
              </small>
            </button>
          ))}
        </div>
      ) : (
        fonts.map((f) => (
          <section className="panel font" key={f.family}>
            <span className="letter" style={{ fontFamily: f.stack }}>
              Aa
            </span>
            <div className="grow">
              <h2>{f.family}</h2>
              <code>{f.stack}</code>
              <p>
                Sizes{' '}
                <b>
                  {f.sizes
                    .slice()
                    .sort((a, b) => parseFloat(a) - parseFloat(b))
                    .join(', ')}
                </b>
              </p>
              <p>
                Weights <b>{f.weights.join(', ')}</b> · {f.count} text elements
              </p>
            </div>
            <button className="iconBtn" aria-label="Copy font stack" onClick={() => copy(f.stack, tell)}>
              <Copy size={18} />
            </button>
          </section>
        ))
      )}
      {!(color ? colors : fonts).length && <Empty>No matching {color ? 'colors' : 'fonts'}.</Empty>}
      <Note>
        {color
          ? 'Counts include visible text, backgrounds and top borders. Select a swatch to copy its computed value.'
          : 'Font stacks come from computed styles. Specimens use fonts available locally and may fall back to a different face.'}{' '}
        {r.stats.visible} visible elements sampled.
      </Note>
    </>
  )
}
function Note({ children }: { children: ReactNode }) {
  return (
    <div className="note">
      <Info size={17} />
      <span>{children}</span>
    </div>
  )
}
function Responsive({ r, open, rescan }: Props & { rescan: (w?: number) => void }) {
  const [width, setWidth] = useState(0),
    frame = useRef<HTMLIFrameElement>(null)
  const [matches, setMatches] = useState<boolean[]>([])
  const l = r.layout
  useEffect(() => {
    const w = frame.current?.contentWindow
    if (width && w) setMatches(l.queries.map((q) => w.matchMedia(q.text).matches))
  }, [width, l])
  return (
    <>
      <section className="panel">
        <div className="panelTitle">
          <h2>Measured viewports</h2>
          <span className="muted">CSS pixels</span>
        </div>
        {r.measurements.map((v) => (
          <div key={size(v)} className="plainRow">
            <Monitor size={18} />
            <b className="grow">{size(v)}</b>
            <span>Content {v.contentWidth} px</span>
            <span className={'chip ' + (v.contentWidth > v.width + 1 ? 'Medium' : 'pass')}>
              {v.contentWidth > v.width + 1 ? 'Overflow' : 'Fits'}
            </span>
          </div>
        ))}
        <div className="pad">
          {DEMO ? (
            <>
              <p>Measure the embedded sample page at a different width.</p>
              <div className="seg">
                {[390, 768, 1440].map((w, i) => {
                  const I = [Smartphone, Tablet, Monitor][i]
                  return (
                    <button
                      key={w}
                      className={'btn ' + (l.width === w ? 'chosen' : '')}
                      onClick={() => rescan(w)}
                    >
                      <I />
                      {w} px
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <p>
              Resize the source window or use its DevTools device toolbar, then click Rescan. The last six
              distinct viewport measurements for this page stay in this report.
            </p>
          )}
        </div>
      </section>
      <section className="panel">
        <div className="panelTitle">
          <h2>CSS media queries</h2>
          <select
            aria-label="Preview width"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          >
            <option value="0">Source viewport</option>
            {[375, 390, 768, 1024, 1440].map((w) => (
              <option key={w} value={w}>
                {w} × 844
              </option>
            ))}
          </select>
        </div>
        <iframe
          ref={frame}
          style={{ width: width || 390, height: 844 }}
          className="offscreen"
          aria-hidden="true"
          tabIndex={-1}
          title="Media query evaluation"
        />
        {l.queries.map((q, i) => (
          <div className="plainRow" key={q.text}>
            <code className="grow">{q.text}</code>
            <small>{(width ? matches[i] : q.matches) ? 'Matches' : 'Inactive'}</small>
          </div>
        ))}
        {!l.queries.length && <div className="pad">No readable width or orientation queries found.</div>}
        <div className="pad muted">
          Presets evaluate conditions in an empty viewport. Only measured viewports test the page itself.{' '}
          {l.inaccessible} stylesheets unavailable. {l.truncated && 'CSS review capped.'}
        </div>
      </section>
      <Checks r={r} group="Responsive" open={open} />
    </>
  )
}
function Links({ r, open, check, busy }: Props & { check: () => void; busy: boolean }) {
  const [status, setStatus] = useState('All statuses'),
    [query, set] = useState(''),
    [limit, more] = useState(50)
  const filtered = r.links.filter(
    (l) =>
      (l.url + ' ' + l.note + ' ' + l.kind).toLowerCase().includes(query.toLowerCase()) &&
      (status === 'All statuses' || l.status === status),
  )
  const n = eligible(r).length
  const priority = ['Broken', 'Unknown', 'Redirect', 'Pending', 'OK', 'Skipped']
  return (
    <>
      <section className="panel pad infoRow">
        <div className="grow">
          <h2>{busy ? 'Checking internal links…' : n ? 'Check internal links' : 'Link coverage'}</h2>
          <p>
            {DEMO
              ? 'The demo simulates HTTP responses locally. '
              : 'Checks use HEAD requests without credentials or redirects. '}
            External sites, action paths and query strings are skipped. Only 404, 410 and missing anchor
            targets count as broken.
          </p>
          <small>
            {r.links.filter((l) => l.status === 'Pending').length} pending ·{' '}
            {r.links.filter((l) => l.status === 'Skipped').length} skipped ·{' '}
            {r.links.filter((l) => l.status === 'Unknown').length} unknown
          </small>
        </div>
        {n > 0 && (
          <button disabled={busy} className="btn primary" onClick={check}>
            <Link2 />
            {busy ? 'Checking…' : 'Check ' + n + ' links'}
          </button>
        )}
      </section>
      <Checks r={r} group="Links" open={open} />
      <section className="panel">
        <div className="tools">
          <FilterBox query={query} set={set} placeholder="Search links" />
          <select aria-label="Link status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All statuses', ...priority].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {filtered
          .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status))
          .slice(0, limit)
          .map((l, i) => (
            <div className="plainRow linkRow" key={i}>
              <div className="grow">
                <code>{l.url}</code>
                <small>
                  {l.kind} · {l.note}
                  {l.occurrences > 1 ? ' · ' + l.occurrences + ' uses' : ''}
                </small>
              </div>
              <span
                className={
                  'chip ' +
                  (l.status === 'OK'
                    ? 'pass'
                    : l.status === 'Broken'
                      ? 'High'
                      : l.status === 'Unknown'
                        ? 'Medium'
                        : '')
                }
              >
                {l.status}
              </span>
            </div>
          ))}
        {!filtered.length && <Empty>No matching links.</Empty>}
        {filtered.length > limit && (
          <div className="pad">
            <button className="btn" onClick={() => more(limit + 50)}>
              Show more links
            </button>
          </div>
        )}
      </section>
    </>
  )
}
function Metadata({ r, open, tell }: Props & { tell: Notice }) {
  return (
    <>
      <Checks r={r} group="Metadata" open={open} />
      <section className="panel">
        <div className="panelTitle">
          <h2>Page metadata</h2>
        </div>
        {r.metadata.map((m) => (
          <div className="metaRow" key={m.key}>
            <b>{m.key}</b>
            <span className={m.value ? '' : 'muted'}>{m.value || 'Not detected'}</span>
            {m.value && (
              <button className="iconBtn" aria-label={'Copy ' + m.key} onClick={() => copy(m.value, tell)}>
                <Copy size={16} />
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  )
}
function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="panelTitle">
          <h2>{title}</h2>
          <button className="iconBtn" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function FindingDetail({
  item,
  r,
  tell,
  close,
}: {
  item: Rule
  r: Report
  tell: Notice
  close: () => void
}) {
  const [status, setStatus] = useState('')
  async function locate(sel: string) {
    try {
      await reveal(sel, r.url)
      setStatus('Highlighted in the source tab.')
    } catch {
      setStatus('The target is no longer available. Rescan the page.')
    }
  }
  return (
    <Modal title={item.title} close={close}>
      <div className="pad">
        <div className="line">
          <span className={'chip ' + item.severity}>{item.severity}</span>
          <span className="muted">
            {item.group} · {occurrences(item)}
          </span>
        </div>
        <h3>Suggested fix</h3>
        <p>{item.fix}</p>
        {!!item.examples.length && <h3>Affected elements</h3>}
        {item.examples.map((e, i) => (
          <div className="example" key={i}>
            <b>{e.detail}</b>
            {e.selector && (
              <>
                <code>{e.selector}</code>
                <div className="seg">
                  <button
                    className="textBtn"
                    onClick={() =>
                      copy(e.selector, (s) => {
                        setStatus(s)
                        tell(s)
                      })
                    }
                  >
                    <Copy />
                    Copy selector
                  </button>
                  {!DEMO && (
                    <button className="textBtn" onClick={() => locate(e.selector)}>
                      <Crosshair />
                      Show on page
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
        <p role="status">{status}</p>
        {item.count > 12 && <small>Showing the first 12 examples.</small>}
      </div>
    </Modal>
  )
}
function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Help & privacy" close={close}>
      <div className="pad help">
        <h3>Run a page audit</h3>
        <p>
          Open a regular HTTP or HTTPS page and click DevInspect in Chrome’s extension menu. Keep the source
          tab open and rescan after changes. Browser settings and restricted pages cannot be inspected.
        </p>
        <h3>Read the score</h3>
        <p>
          The score is the percentage of evaluated rules passed, rounded to the nearest whole number. A rule
          counts once, regardless of severity or the number of examples. Skipped rules do not count. The
          score is a starting point for manual testing.
        </p>
        <h3>Review coverage</h3>
        <p>
          DevInspect samples up to 5,000 elements and 1,000 links from the main document. Hidden content,
          nested frames, shadow trees, custom widgets and complex backgrounds can require manual review.
          Color and font results describe computed styles.
        </p>
        <h3>Control network requests</h3>
        <p>
          Page inspection runs locally. Links can send up to 30 same-origin HEAD requests per batch on your
          command. Requests omit credentials and do not follow redirects. Check only pages you are allowed
          to test.
        </p>
        <h3>Share carefully</h3>
        <p>
          Reports live in this tab. The extension saves no history. Exported titles, metadata, URL paths and
          fragment names may contain private information. Review the report before sharing.
        </p>
        <small>LKNZMZD DevInspect · 1.1.0</small>
      </div>
    </Modal>
  )
}
function openWebpage() {
  if (DEMO) {
    if (location.protocol === 'file:' && !location.pathname.endsWith('/demo/index.html')) {
      window.open('https://github.com/lknzmzd/LKNZMZD-DEVINSPECT', '_blank', 'noopener,noreferrer')
    } else {
      window.location.assign('../index.html')
    }
    return
  }
  const homepage = chrome.runtime.getManifest().homepage_url
  const destination = homepage?.startsWith('https://') ? homepage : chrome.runtime.getURL('web/index.html')
  chrome.tabs.create({ url: destination })
}
function App() {
  const [page, setPage] = useState<Page>('Overview'),
    [base, setBase] = useState<Audit>(),
    [measures, setMeasures] = useState<Layout[]>([])
  const [busy, work] = useState<'scan' | 'links' | null>('scan'),
    [problem, setProblem] = useState(''),
    [mobile, showMenu] = useState(false)
  const [selected, open] = useState<Rule>(),
    [help, setHelp] = useState(false),
    [exporting, setExport] = useState(false)
  const [notice, setNotice] = useState(''),
    timer = useRef(0),
    menu = useRef<HTMLDivElement>(null)
  const tell = (s: string) => {
    setNotice(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 3200)
  }
  function go(p: Page) {
    setPage(p)
    showMenu(false)
    setExport(false)
    window.scrollTo(0, 0)
  }
  async function rescan(w?: number) {
    work('scan')
    setProblem('')
    setExport(false)
    try {
      const data = DEMO ? await scanSample(w || base?.layout.width) : await scan()
      setMeasures((old) =>
        [
          data.layout,
          ...(base?.url === data.url ? old.filter((l) => size(l) !== size(data.layout)) : []),
        ].slice(0, 6),
      )
      setBase(data)
      if (base) tell('Scan complete')
    } catch {
      setProblem(
        DEMO
          ? 'The sample could not load. Download the HTML and open it in Chrome.'
          : 'Open a regular webpage and click the DevInspect toolbar icon again. The source tab may have closed, changed sites or be restricted.',
      )
    } finally {
      work(null)
    }
  }
  async function check() {
    if (!base || busy) return
    work('links')
    try {
      const a = DEMO ? await verifySample(base) : await verify(base)
      setBase(a)
      tell('Link check complete')
    } catch {
      tell('Access changed. Rescan the source page first.')
    } finally {
      work(null)
    }
  }
  useEffect(() => {
    rescan()
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        showMenu(false)
        setExport(false)
      }
    }
    function outside(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) setExport(false)
    }
    window.addEventListener('keydown', keys)
    window.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', keys)
      window.removeEventListener('pointerdown', outside)
    }
  }, [])
  const r = base ? summarize(base, measures) : undefined
  const views = r ? { r, go, open } : null
  function nav(p: Page) {
    const I = icons[p]
    return (
      <button key={p} aria-current={page === p ? 'page' : undefined} onClick={() => go(p)}>
        <I />
        <span className="grow">{p}</span>
        {p === 'Findings' && !!r?.summary.findings && <span className="count">{r.summary.findings}</span>}
      </button>
    )
  }
  const exportRows = [
    ['JSON report', 'Full structured audit', FileJson2],
    ['CSV checklist', 'Checks and examples', Sheet],
    ['Print / Save PDF', 'Formatted report', Printer],
  ] as const
  return (
    <>
      <div className="app">
        {mobile && (
          <button aria-label="Close navigation" className="shade" onClick={() => showMenu(false)} />
        )}
        <aside className={mobile ? 'show' : ''}>
          <button className="brand" onClick={() => go('Overview')}>
            <img src={MARK} alt="" />
            <span>
              <b>DevInspect</b>
              <small>LKNZMZD</small>
            </span>
          </button>
          <nav>
            <h3>Audit</h3>
            {pages.slice(0, 2).map(nav)}
            <h3>Inspect</h3>
            {pages.slice(2).map(nav)}
          </nav>
          <div className="sideEnd">
            <button className="webLink" onClick={openWebpage}>
              <Globe2 />
              Webpage
              <ArrowUpRight />
            </button>
            <button
              onClick={() => {
                setHelp(true)
                showMenu(false)
              }}
            >
              <CircleHelp />
              Help &amp; privacy
            </button>
            <div className="version">
              <span>
                <LockKeyhole />
                Local only
              </span>
              <small>v1.1.0</small>
            </div>
          </div>
        </aside>
        <main>
          <header>
            <button
              className="iconBtn hamburger"
              aria-label="Open navigation"
              onClick={() => showMenu(true)}
            >
              <Menu />
            </button>
            <div className="grow title">
              <h1>{page === 'Overview' ? 'Audit overview' : page}</h1>
              {DEMO && <span className="demo">Demo</span>}
            </div>
            <div className="actions">
              <button className="btn" aria-label="Rescan" disabled={!!busy} onClick={() => rescan()}>
                <RefreshCw className={busy === 'scan' ? 'spin' : ''} />
                <span>Rescan</span>
              </button>
              <div className="export" ref={menu}>
                <button
                  className="btn primary"
                  aria-label="Export report"
                  aria-expanded={exporting}
                  disabled={!r || !!busy}
                  onClick={() => setExport(!exporting)}
                >
                  <Download />
                  <span>Export report</span>
                  <ChevronDown />
                </button>
                {r && exporting && (
                  <div className="pop panel">
                    {exportRows.map(([name, detail, I], i) => (
                      <button
                        key={name}
                        onClick={() => {
                          setExport(false)
                          if (i === 2) window.print()
                          else save(r, i ? 'csv' : 'json')
                        }}
                      >
                        <I />
                        <span>
                          <b>{name}</b>
                          <small>{detail}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </header>
          {problem && (
            <div className="panel error">
              <AlertCircle />
              <h2>Unable to inspect this page</h2>
              <p>{problem}</p>
              {r && <b>Showing the previous scan.</b>}
            </div>
          )}
          {!r && busy && (
            <div className="empty">
              <ScanLine />
              Inspecting page…
            </div>
          )}
          {r && views && (
            <>
              {page !== 'Overview' && (
                <div className="breadcrumb">
                  <button className="textBtn" onClick={() => go('Overview')}>
                    <ChevronLeft />
                    Overview
                  </button>
                  <span> / </span>
                  <span title={r.url}>{new URL(r.url).host}</span>
                </div>
              )}
              {(r.stats.elements > r.stats.sampled ||
                r.stats.omittedLinks > 0 ||
                r.stats.omittedColors > 0 ||
                r.stats.omittedFonts > 0) && (
                <Note>
                  Partial results · {r.stats.sampled} of {r.stats.elements} elements sampled. Omitted{' '}
                  {r.stats.omittedLinks} links, {r.stats.omittedColors} colors and {r.stats.omittedFonts}{' '}
                  font families.
                </Note>
              )}
              {page === 'Overview' && <Overview {...views} />}
              {page === 'Findings' && <FindingsPage {...views} />}
              {page === 'Technology' && <Technology r={r} />}
              {(page === 'Colors' || page === 'Typography') && (
                <Design key={page} r={r} page={page} tell={tell} />
              )}
              {page === 'Responsive' && <Responsive {...views} rescan={rescan} />}
              {page === 'Accessibility' && (
                <>
                  <Checks r={r} group="Accessibility" open={open} />
                  <Note>
                    Contrast estimated on {r.stats.contrast} text elements. {r.stats.skippedContrast}{' '}
                    complex cases skipped. Verify reading order, focus, names, contrast and keyboard
                    interaction manually.
                  </Note>
                </>
              )}
              {page === 'Metadata' && <Metadata {...views} tell={tell} />}
              {page === 'Links' && <Links {...views} busy={busy === 'links'} check={check} />}
              {selected && (
                <FindingDetail r={r} item={selected} tell={tell} close={() => open(undefined)} />
              )}
            </>
          )}
        </main>
        {help && <Help close={() => setHelp(false)} />}
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
      </div>
      {r && <PrintReport r={r} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
