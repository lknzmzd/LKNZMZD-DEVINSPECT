export const groups = ['Accessibility', 'Responsive', 'Metadata', 'Links'] as const
export type Group = (typeof groups)[number]
export type Severity = 'High' | 'Medium' | 'Low'
export interface Example {
  selector: string
  detail: string
}
export interface Rule {
  id: string
  group: Group
  severity: Severity
  title: string
  fix: string
  count: number
  examples: Example[]
  state: 'pass' | 'fail' | 'skipped'
  label: string
}
export interface LinkItem {
  url: string
  selector: string
  occurrences: number
  kind: 'Anchor' | 'Internal' | 'External' | 'Other'
  status: 'OK' | 'Broken' | 'Pending' | 'Skipped' | 'Unknown' | 'Redirect'
  note: string
  code?: number
}
export interface Layout {
  width: number
  height: number
  contentWidth: number
  ratio: number
  queries: { text: string; matches: boolean }[]
  inaccessible: number
  truncated: boolean
  overflow: Example[]
  scannedAt: string
}
export interface Audit {
  version: '1.1.0'
  sample: boolean
  url: string
  title: string
  scannedAt: string
  stats: {
    elements: number
    sampled: number
    visible: number
    contrast: number
    skippedContrast: number
    omittedLinks: number
    omittedColors: number
    omittedFonts: number
  }
  technologies: { name: string; category: string; evidence: string }[]
  colors: { value: string; count: number; roles: string[]; selector: string }[]
  fonts: {
    family: string
    stack: string
    sizes: string[]
    weights: string[]
    count: number
    selector: string
  }[]
  layout: Layout
  metadata: { key: string; value: string }[]
  links: LinkItem[]
  rules: Rule[]
  checkedAt?: string
}
export interface Report extends Audit {
  measurements: Layout[]
  summary: {
    score: number
    passed: number
    evaluated: number
    findings: number
    skipped: number
    method: string
  }
}
export function summarize(a: Audit, measurements: Layout[]): Report {
  const rules = a.rules.filter((r) => r.id !== 'http')
  const broken = a.links.filter((l) => l.kind === 'Internal' && l.status === 'Broken')
  const valid = a.links.filter((l) => l.kind === 'Internal' && l.status === 'OK')
  rules.push({
    id: 'http',
    group: 'Links',
    severity: 'High',
    title: 'Broken internal links',
    label: 'Internal HTTP status',
    state: broken.length ? 'fail' : valid.length ? 'pass' : 'skipped',
    count: broken.length,
    fix: 'Update or remove the link. Verify the destination in a browser since some servers handle HEAD and GET differently.',
    examples: broken
      .slice(0, 12)
      .map((l) => ({ selector: l.selector, detail: l.url + ' · HTTP ' + l.code })),
  })
  const evaluated = rules.filter((r) => r.state !== 'skipped').length
  const passed = rules.filter((r) => r.state === 'pass').length
  return {
    ...a,
    rules,
    measurements,
    summary: {
      score: Math.round((100 * passed) / Math.max(1, evaluated)),
      passed,
      evaluated,
      findings: evaluated - passed,
      skipped: rules.length - evaluated,
      method:
        'Percent of evaluated rules passed on the latest scan. Each rule counts once. Unknown or skipped links are excluded from HTTP results. Use these results to guide manual review.',
    },
  }
}
export const failed = (a: Audit) =>
  a.rules
    .filter((r) => r.state === 'fail')
    .sort(
      (a, b) =>
        ['High', 'Medium', 'Low'].indexOf(a.severity) - ['High', 'Medium', 'Low'].indexOf(b.severity),
    )
