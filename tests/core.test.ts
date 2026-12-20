import { describe, it, expect } from 'vitest'
import { cell, csv } from '../src/export'
import { summarize, failed, type Audit, type Rule, type LinkItem } from '../src/model'

const base = (rules: Partial<Rule>[], links: Partial<LinkItem>[] = []): Audit =>
  ({
    rules: rules.map((x) => ({ examples: [], ...x })),
    links,
    url: 'https://demo.test/',
    scannedAt: '2026-01-01',
  }) as Audit
describe('report semantics', () => {
  it('excludes skipped rules and counts each type once', () => {
    const r = summarize(base([{ state: 'pass' }, { state: 'fail', count: 10 }, { state: 'skipped' }]), [])
    expect(r.summary).toMatchObject({ score: 50, passed: 1, evaluated: 2, findings: 1, skipped: 2 })
  })
  it('sorts high-impact findings first', () => {
    expect(
      failed(
        base([{ state: 'fail', severity: 'Low' }, { state: 'pass' }, { state: 'fail', severity: 'High' }]),
      ).map((x) => x.severity),
    ).toEqual(['High', 'Low'])
  })
  it('never promotes an unknown or redirect to a pass or failure', () => {
    const r = summarize(
      base(
        [],
        [
          { kind: 'Internal', status: 'Unknown' },
          { kind: 'Internal', status: 'Redirect' },
          { kind: 'Anchor', status: 'Broken' },
        ],
      ),
      [],
    )
    expect(r.rules[0].state).toBe('skipped')
  })
  it('includes broken links only once when recalculated', () => {
    const r = summarize(
      base([], [{ kind: 'Internal', status: 'Broken', code: 410, url: 'https://demo.test/gone' }]),
      [],
    )
    expect(r.rules[0].state).toBe('fail')
    expect(summarize(r, []).rules).toHaveLength(1)
    expect(r.rules[0].examples[0].detail).toContain('410')
  })
  it('reports a confirmed pass', () => {
    expect(summarize(base([], [{ kind: 'Internal', status: 'OK' }]), []).summary.score).toBe(100)
  })
})
describe('CSV', () => {
  it.each(['=A1', '+1', '-1', ' @foo', '\t=calc', '\n -1'])('neutralizes %j', (text) => {
    expect(cell(text)).toBe('"\'' + text + '"')
  })
  it('quotes commas and double quotes', () => expect(cell('hi, "yes"')).toBe('"hi, ""yes"""'))
  it('emits an example per row with UTF-8 BOM', () => {
    const r = summarize(
      base([
        {
          state: 'fail',
          examples: [
            { selector: 'h1', detail: 'A' },
            { selector: 'h2', detail: 'B' },
          ],
        },
      ]),
      [],
    )
    expect(csv(r).charCodeAt(0)).toEqual(65279)
    expect(csv(r).split('\r\n')).toHaveLength(4)
  })
})
