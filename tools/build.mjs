import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as put, mkdirSync, cpSync, rmSync } from 'node:fs'
const html = read('src/index.html', 'utf8')
const font = read('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
const css = read('src/style.css', 'utf8')
const mark = 'data:image/png;base64,' + read('public/icons/128.png').toString('base64')
const notices = ['react', 'react-dom', 'scheduler', '@fontsource-variable/inter', 'lucide-react']
  .map((p) => p + '\n' + read('node_modules/' + p + '/LICENSE', 'utf8'))
  .join('\n\n')
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
cpSync('public', 'dist', { recursive: true })
put('dist/NOTICE.txt', notices)
put('dist/inter.woff2', font)
put('dist/style.css', css)
put('dist/index.html', html)
for (const demo of [false, true]) {
  const bundle = await build({
    entryPoints: ['src/main.tsx'],
    plugins: demo
      ? []
      : [
          {
            name: 'omit-sample',
            setup(build) {
              build.onResolve({ filter: /^\.\/sample$/ }, () => ({ path: 'sample', namespace: 'empty' }))
              build.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({
                contents: 'export const scanSample=undefined, verifySample=undefined;',
              }))
            },
          },
        ],
    bundle: true,
    format: 'iife',
    jsx: 'automatic',
    write: false,
    minify: true,
    target: 'chrome120',
    define: { 'process.env.NODE_ENV': '"production"', DEMO: String(demo), MARK: JSON.stringify(mark) },
    legalComments: 'inline',
  })
  const js = bundle.outputFiles[0].text
  if (!demo) put('dist/app.js', js)
  else
    put(
      'demo.html',
      html
        .replace(
          '<link rel="stylesheet" href="style.css">',
          () =>
            '<style>' +
            css.replaceAll('inter.woff2', 'data:font/woff2;base64,' + font.toString('base64')) +
            '</style>',
        )
        .replace(
          '<script src="app.js"></script>',
          () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
        )
        .replace('</body>', () => '<!-- ' + notices.replaceAll('--', '- -') + ' --></body>')
        .replace('icons/32.png', mark),
    )
}

// A complete local copy keeps the Webpage button usable without a live deployment.
const hub = 'dist/web'
mkdirSync(hub + '/demo', { recursive: true })
for (const name of ['index.html', 'web.css', 'guide.html']) cpSync('web/' + name, hub + '/' + name)
cpSync('public/icons/128.png', hub + '/mark.png')
put(hub + '/inter.woff2', font)
put(
  hub + '/demo/index.html',
  html
    .replace('icons/32.png', '../mark.png')
    .replace('style.css', './style.css')
    .replace('app.js', './app.js'),
)
put(hub + '/demo/style.css', css.replaceAll('inter.woff2', '../inter.woff2'))
const demoBundle = await build({
  entryPoints: ['src/main.tsx'],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  target: 'chrome120',
  define: { 'process.env.NODE_ENV': '"production"', DEMO: 'true', MARK: JSON.stringify(mark) },
})
put(hub + '/demo/app.js', demoBundle.outputFiles[0].text)
await build({
  entryPoints: ['web/site.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'chrome120',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: hub + '/web.js',
})
const license = notices + '\n\nfflate\n' + read('node_modules/fflate/LICENSE', 'utf8')
put('dist/NOTICE.txt', license)
rmSync('site', { recursive: true, force: true })
cpSync(hub, 'site', { recursive: true })
put('site/NOTICE.txt', license)
for (const name of ['404.html', '_headers', 'robots.txt', 'sitemap.xml']) cpSync('web/' + name, 'site/' + name)
const { zipSync } = await import('fflate')
const { readdirSync } = await import('node:fs')
const files = {}
for (const name of readdirSync('dist', { recursive: true, withFileTypes: true }).filter((x) =>
  x.isFile(),
)) {
  const file = (name.parentPath + '/' + name.name).replaceAll('\\', '/')
  const key = file.split('dist/').at(-1)
  files[key] = [new Uint8Array(read(file)), { mtime: new Date(2020, 0, 1) }]
}
put('site/DevInspect-Chrome.zip', zipSync(files, { level: 9 }))
