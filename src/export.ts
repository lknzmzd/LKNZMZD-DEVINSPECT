import type { Report } from './model'
export function cell(value: string | number) {
  const text = String(value)
  return '"' + (/^[\s\u0000-\u001F]*[+@=\-]/.test(text) ? "'" : '') + text.replace(/"/g, '""') + '"'
}
export function csv(r: Report) {
  const rows: (string | number)[][] = [
    [
      'Page',
      'Scanned (UTC)',
      'Category',
      'Check',
      'Result',
      'Severity',
      'Occurrences',
      'Finding',
      'Evidence',
      'Selector',
      'Recommendation',
    ],
  ]
  for (const item of r.rules) {
    const fail = item.state === 'fail'
    for (const ex of item.examples.length ? item.examples : [null]) {
      rows.push([
        r.url,
        r.scannedAt,
        item.group,
        item.label,
        item.state,
        fail ? item.severity : '',
        item.count,
        fail ? item.title : '',
        ex?.detail || '',
        ex?.selector || '',
        fail ? item.fix : '',
      ])
    }
  }
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
}
export function save(r: Report, format: 'json' | 'csv' | 'css') {
  let data = '',
    type = ''
  if (format === 'json') {
    data = JSON.stringify(r, null, 2)
    type = 'application/json'
  }
  if (format === 'csv') {
    data = csv(r)
    type = 'text/csv'
  }
  if (format === 'css') {
    data =
      ':root {\n' +
      r.colors.map((c, i) => '  --color-' + (i + 1) + ': ' + c.value + ';').join('\n') +
      '\n}\n'
    type = 'text/css'
  }
  const link = document.createElement('a')
  link.download = 'devinspect-' + new URL(r.url).hostname + '-' + r.scannedAt.slice(0, 10) + '.' + format
  link.href = URL.createObjectURL(new Blob([data], { type: type + ';charset=UTF-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
