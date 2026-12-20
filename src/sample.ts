import { inspect } from './inspect'
import { eligible } from './bridge'
import type { Audit } from './model'

// Synthetic, static demonstration document. All references are inert and no requests are needed.
const fixture = `<!DOCTYPE html><html lang="en"><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<base href="https://forma.example/">
<title>Forma® — Independent Design Studio</title>
<meta name="description" content="Forma is an independent design studio working across visual identity, digital products and spatial design.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Forma® — Independent Design Studio"><meta property="og:type" content="website">
<meta property="og:description" content="An independent design studio in Copenhagen.">
<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index, follow">
<link rel="canonical" href="https://forma.example/"><link rel="icon" href="data:,">
<link rel="alternate" href="https://fonts.googleapis.com/css2">
<script type="application/json" src="/_next/static/chunk.js"></script>
<script type="application/json" src="/assets/gsap.min.js"></script>
<script type="application/json" src="https://plausible.io/js/script.js"></script>
<style>
:root{--tw-ring-color:#3b82f6}body{margin:0;color:#171c29;background:#faf9f5;font:16px Inter,sans-serif}
header,footer,main{padding:48px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
a{color:inherit;text-decoration:none;margin:5px;display:inline-block;padding:8px 14px}
article{min-height:180px;padding:24px;border-radius:20px;background:#a0a9fc}
article:nth-child(3n){background:#89d5ad}article:nth-child(3n+1){background:#ffb486}
article:nth-child(5n){background:#f4d875}h1,h2{font-family:"Space Grotesk",sans-serif}
h1{font-size:64px}h2{font-size:26px}small{font:13px "DM Mono",monospace;color:#aaa9a8}
strong{color:#2c526e}footer{background:#242536;color:#fff}
button,input{padding:14px;background:#e6ecf2;color:#151c30;border:0;font:500 16px Inter,sans-serif}
@media (max-width: 640px){main{grid-template-columns:1fr}}
@media (min-width: 641px) and (max-width: 1023px){main{grid-template-columns:repeat(2,1fr)}}
@media (min-width: 1024px){header{padding:64px}}
@media (min-width: 1280px){h1{font-size:84px}}
</style></head>
<body><div id="__next"><header>
<a href="#work">Projects</a><a href="#studio">Studio</a><a href="#contact">Contact</a>
<h1>Forma</h1><p><strong>Creative direction and digital design</strong></p><small>Copenhagen · Est. 2016</small>
</header><main id="work">${['Vertex', 'Arch', 'Alba', 'Origo', 'Rise', 'Noma', 'Knot', 'Scope', 'Wave', 'Grid', 'Nest', 'Line'].map((name, i) => `<article><h2>${name}</h2><img ${i > 1 ? 'alt=""' : ''} src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" width="60" height="40"><a href="/work/${name.toLowerCase()}">View project</a></article>`).join('')}</main>
<section id="studio"><h2>Studio</h2><small>Our newsletter</small>
<label>Email <input type="email"></label><button>Subscribe</button></section>
<footer>${['About', 'Journal', 'Careers', 'Press', 'Events', 'Services', 'Legal', 'Privacy', 'Terms', 'Archive'].map((n) => `<a href="/${n.toLowerCase()}">${n}</a>`).join('')}
<a href="https://social.example/forma">Social</a><a href="mailto:hello@forma.example">Email</a></footer>
</div></body></html>`
export async function scanSample(width = 1440): Promise<Audit> {
  const f = document.createElement('iframe')
  f.setAttribute('sandbox', 'allow-same-origin')
  f.style.cssText =
    'position:fixed;left:-6000px;top:0;border:none;pointer-events:none;opacity:0;width:' +
    width +
    'px;height:' +
    (width === 1440 ? 900 : 844) +
    'px'
  f.setAttribute('aria-hidden', 'true')
  const ready = new Promise<void>((resolve) => {
    f.onload = () => resolve()
  })
  f.srcdoc = fixture
  document.body.appendChild(f)
  try {
    await ready
    return inspect(f.contentWindow!, 'https://forma.example/')
  } finally {
    f.remove()
  }
}
export async function verifySample(a: Audit): Promise<Audit> {
  const list = eligible(a)
  return {
    ...a,
    checkedAt: new Date().toISOString(),
    links: a.links.map((l) => {
      if (!list.includes(l)) return l
      const code = l.url.endsWith('/archive') ? 404 : l.url.endsWith('/press') ? 403 : 200
      return {
        ...l,
        code,
        note: 'Simulated HTTP ' + code,
        status: code === 404 ? 'Broken' : code === 200 ? 'OK' : 'Unknown',
      }
    }),
  }
}
