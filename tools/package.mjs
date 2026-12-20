import { zipSync, unzipSync } from 'fflate'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'

const config = JSON.parse(readFileSync('package.json'))
const manifest = JSON.parse(readFileSync('dist/manifest.json'))
assert.equal(manifest.version, config.version)
assert.equal(manifest.manifest_version, 3)
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting'])
assert(!manifest.host_permissions)
const base = 'release/LKNZMZD-DevInspect-' + config.version + '-'
mkdirSync('release', { recursive: true })
const paths = []
function pack(suffix, dir, files, prefix = '') {
  const items = Object.create(null)
  function add(name) {
    const file = join(dir, name)
    if (statSync(file).isDirectory()) {
      for (const child of readdirSync(file).sort()) add(name + '/' + child)
    } else {
      items[prefix + name] = [new Uint8Array(readFileSync(file)), { mtime: new Date(2020, 0, 1) }]
    }
  }
  for (const name of files) add(name)
  const data = zipSync(items, { level: 9 })
  const unpacked = unzipSync(data)
  assert.deepEqual(Object.keys(unpacked), Object.keys(items))
  for (const [key, [contents]] of Object.entries(items)) assert.deepEqual(contents, unpacked[key])
  const file = base + suffix + '.zip'
  writeFileSync(file, data)
  paths.push(file)
}
copyFileSync('site/DevInspect-Chrome.zip', base + 'Chrome.zip')
paths.push(base + 'Chrome.zip')
pack('Cloudflare', 'site', readdirSync('site').sort())
mkdirSync('downloads', { recursive: true })
for (const path of paths) copyFileSync(path, path.replace('release/', 'downloads/'))
pack(
  'Source',
  '.',
  [
    'README.md',
    'PRIVACY.md',
    'VALIDATION.md',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    '.gitignore',
    '.prettierrc',
    'src',
    'public',
    'tools',
    'tests',
    'web',
    'wrangler.jsonc',
    'CLOUDFLARE.md',
    '.node-version',
    'automation',
    ...((await import('node:fs')).existsSync('.github/workflows') ? ['.github/workflows'] : []),
  ],
  'LKNZMZD-DEVINSPECT/',
)
copyFileSync('demo.html', base + 'Demo.html')
paths.push(base + 'Demo.html')
for (const p of paths) console.log(createHash('sha256').update(readFileSync(p)).digest('hex'), p)
