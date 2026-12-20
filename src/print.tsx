import { failed, type Report } from './model'
export function PrintReport({ r }: { r: Report }) {
  return (
    <article className="print">
      <div className="printBrand">LKNZMZD &nbsp; / &nbsp; DEVINSPECT &nbsp; • &nbsp; 1.1.0</div>
      <h1>Website audit {r.sample ? '(demo)' : ''}</h1>
      <p>
        <b>{r.url}</b> · {r.scannedAt}
      </p>
      <h2>
        {r.summary.score} / 100 · {r.summary.passed} of {r.summary.evaluated} checks passed ·{' '}
        {r.summary.skipped} skipped
      </h2>
      <p>{r.summary.method}</p>
      <p>
        {r.stats.sampled} of {r.stats.elements} elements sampled · {r.stats.omittedLinks} links omitted ·{' '}
        {r.stats.skippedContrast} complex contrast cases skipped.
      </p>
      <h2>Findings ({r.summary.findings})</h2>
      {failed(r).map((f) => (
        <section key={f.id}>
          <h3>
            {f.severity} · {f.group} · {f.title} ({f.count})
          </h3>
          <p>{f.fix}</p>
          {f.examples.slice(0, 3).map((e, i) => (
            <p key={i}>
              {e.detail} <code>{e.selector}</code>
            </p>
          ))}
        </section>
      ))}
      <h2>Other checks</h2>
      {(['pass', 'skipped'] as const).map((s) => (
        <p key={s}>
          <b>{s === 'pass' ? 'Passed' : 'Skipped'} </b>
          {r.rules
            .filter((x) => x.state === s)
            .map((x) => x.label)
            .join(', ') || '—'}
        </p>
      ))}
      <h2>Technology signals</h2>
      {r.technologies.map((t) => (
        <p key={t.name}>
          <b>{t.name}</b> · {t.evidence}
        </p>
      ))}
      <h2>Colors and typography</h2>
      <p>
        {r.colors.map((c) => (
          <span className="printColor" key={c.value}>
            <i style={{ backgroundColor: c.value }} />
            {c.value} ({c.count}){' '}
          </span>
        ))}
      </p>
      {r.fonts.map((f) => (
        <p key={f.family}>
          <b>{f.family}</b> · {f.sizes.join(', ')} · weights {f.weights.join(', ')}
        </p>
      ))}
      <h2>Measured viewports</h2>
      {r.measurements.map((v) => (
        <p key={v.scannedAt}>
          {v.width} × {v.height} · content width {v.contentWidth} px ·{' '}
          {v.queries.filter((q) => q.matches).length} of {v.queries.length} media queries match ·{' '}
          {v.inaccessible} stylesheets unavailable
        </p>
      ))}
      <h2>Metadata</h2>
      {r.metadata.map((m) => (
        <p key={m.key}>
          <b>{m.key}</b> · {m.value || '—'}
        </p>
      ))}
      <h2>Links ({r.links.length})</h2>
      {r.links.map((l, i) => (
        <p key={i}>
          <b>{l.status}</b> · {l.url} · {l.note}
        </p>
      ))}
      <p>
        DevInspect 1.1.0 · LKNZMZD · Up to three examples per finding in print. Export JSON for all captured
        evidence.
      </p>
    </article>
  )
}
