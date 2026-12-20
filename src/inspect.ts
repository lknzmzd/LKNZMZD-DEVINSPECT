import type { Audit, Group, Severity, Example, Rule, LinkItem, Layout } from './model'

// Self-contained so Chrome can serialize this function into the isolated world.
export function inspect(win?: Window, sampleUrl?: string): Audit {
  const view = win || window,
    location = sampleUrl ? new URL(sampleUrl) : view.location
  const getComputedStyle = view.getComputedStyle.bind(view),
    matchMedia = view.matchMedia.bind(view)
  const { scrollX, devicePixelRatio } = view
  const doc = view.document,
    root = doc.documentElement,
    scannedAt = new Date().toISOString()
  if (!/^https?:$/.test(location.protocol) || !doc.body) throw Error('Unsupported document')
  const cut = (s: string, n = 320) => s.trim().replace(/\s+/g, ' ').slice(0, n)
  const clean = (u: URL) => cut(u.origin + u.pathname, 512)
  const attr = (e: Element, s: string) => e.getAttribute(s)?.trim() || ''
  const has = (q: string) => !!doc.querySelector(q)
  const meta = (key: string) =>
    cut(
      doc.querySelector<HTMLMetaElement>('meta[name="' + key + '" i],meta[property="' + key + '" i]')
        ?.content || '',
      500,
    )
  function address(s: string) {
    try {
      const u = new URL(s, doc.baseURI)
      return s && /^https?:$/.test(u.protocol) ? clean(u) : ''
    } catch {
      return ''
    }
  }
  const rel = (k: string) =>
    address(doc.querySelector<HTMLLinkElement>('link[rel~="' + k + '" i]')?.href || '')
  const title = cut(doc.title),
    description = meta('description'),
    lang = cut(root.lang, 60),
    viewport = meta('viewport')
  const canon = rel('canonical'),
    ogTitle = meta('og:title'),
    ogImage = address(meta('og:image'))
  const metadata = [
    ['Title', title],
    ['Description', description],
    ['Canonical URL', canon],
    ['Language', lang],
    ['Viewport', viewport],
    ['Robots', meta('robots')],
    ['Favicon', rel('icon')],
    ['Open Graph title', ogTitle],
    ['Open Graph description', meta('og:description')],
    ['Open Graph image', ogImage],
    ['Open Graph URL', address(meta('og:url'))],
    ['Open Graph type', meta('og:type')],
    ['X / Twitter card', meta('twitter:card')],
    ['JSON-LD blocks', String(doc.querySelectorAll('script[type="application/ld+json"]').length)],
  ].map(([key, value]) => ({ key, value }))

  const technologies: Audit['technologies'] = []
  const tech = (name: string, category: string, evidence: string) =>
    technologies.push({ name, category, evidence })
  const paths = Array.from(doc.querySelectorAll('script[src],link[href],img[src]'))
    .slice(0, 1500)
    .map((e) => {
      try {
        const u = new URL(attr(e, 'src') || attr(e, 'href'), doc.baseURI)
        return u.hostname + u.pathname.slice(0, 400)
      } catch {
        return ''
      }
    })
    .join('\n')
  const generator = meta('generator')
  if (/wordpress/i.test(generator) || /\/wp-(content|includes)\//i.test(paths))
    tech('WordPress', 'CMS', 'WordPress generator or wp-content assets')
  if (/drupal/i.test(generator) || has('[data-drupal-selector]'))
    tech('Drupal', 'CMS', 'Drupal page marker')
  if (has('[data-wf-site]') || /webflow/i.test(generator))
    tech('Webflow', 'Site builder', 'Webflow page marker')
  if (/cdn\.shopify\.com|\/cdn\/shop\//.test(paths) || has('[id^="shopify-section-"]'))
    tech('Shopify', 'Commerce', 'Shopify assets or sections')
  if (has('[data-framer-name]') || /framerusercontent\.com/.test(paths))
    tech('Framer', 'Site builder', 'Framer element or asset')
  const next = has('#__NEXT_DATA__,#__next') || /\/_next\/static\//.test(paths)
  if (next) tech('Next.js', 'Framework', 'Next.js root or static assets')
  if (next || has('[data-reactroot]') || /\/react(-dom)?([.-][\w.-]+)?\.js\b/.test(paths))
    tech('React', 'UI library', next ? 'Inferred from Next.js' : 'React root or script')
  if (has('#__nuxt') || /\/_nuxt\//.test(paths)) tech('Nuxt', 'Framework', 'Nuxt root or static assets')
  if (has('[data-v-app],#__nuxt') || /\/vue[.\w-]*\.js\b/.test(paths))
    tech('Vue.js', 'UI library', 'Vue mount, Nuxt or script')
  if (has('[ng-version]')) tech('Angular', 'Framework', 'Angular root marker')
  if (has('astro-island') || /\/_astro\//.test(paths))
    tech('Astro', 'Framework', 'Astro component or asset')
  if (/\/jquery[.\d-]*(min\.)?js\b/i.test(paths)) tech('jQuery', 'Library', 'jQuery script path')
  if (/\/bootstrap[.\w-]*\.(css|js)\b/i.test(paths) || has('[data-bs-toggle]'))
    tech('Bootstrap', 'CSS framework', 'Bootstrap asset or toggle')
  if (/tailwind(css)?[.\/-]/i.test(paths) || getComputedStyle(root).getPropertyValue('--tw-ring-color'))
    tech('Tailwind CSS', 'CSS framework', 'Tailwind asset or ring property')
  if (/fonts\.googleapis\.com\//i.test(paths)) tech('Google Fonts', 'Fonts', 'Google Fonts stylesheet')
  if (/googletagmanager\.com\/gtm\.js/.test(paths))
    tech('Google Tag Manager', 'Tag manager', 'Tag Manager script')
  if (/google-analytics\.com\/analytics\.js|googletagmanager\.com\/gtag\/js/.test(paths))
    tech('Google tag', 'Analytics', 'Google tag script')
  if (/plausible\.io\/js\//.test(paths)) tech('Plausible', 'Analytics', 'Plausible script')
  if (/\/gsap[.\w-]*\.js\b/.test(paths)) tech('GSAP', 'Animation', 'GSAP script')
  if (/\/swiper[.\w-]*\.(css|js)\b/.test(paths)) tech('Swiper', 'UI library', 'Swiper asset')

  // Structural selectors avoid exposing identifiers that may contain account data.
  const children = new WeakMap<Element, number>()
  function selector(el: Element) {
    const path: string[] = []
    for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
      if (path.length > 60) return ''
      if (!children.has(e) && e.parentElement) {
        let index = 0
        for (let child = e.parentElement.firstElementChild; child; child = child.nextElementSibling)
          children.set(child, ++index)
      }
      path.unshift(CSS.escape(e.localName) + ':nth-child(' + (children.get(e) || 1) + ')')
    }
    return ['html', ...path].join(' > ')
  }
  type Bucket = { count: number; examples: Example[] }
  const bucket = (): Bucket => ({ count: 0, examples: [] })
  const add = (b: Bucket, e: Element, detail: string) => {
    b.count++
    if (b.examples.length < 12) b.examples.push({ selector: selector(e), detail })
  }
  const alt = bucket(),
    controls = bucket(),
    buttons = bucket(),
    linksNamed = bucket(),
    contrast = bucket(),
    heads = bucket(),
    frame = bucket(),
    tiny = bucket(),
    overflow = bucket(),
    divs = bucket()
  const rules: Rule[] = []
  function rule(
    group: Group,
    id: string,
    severity: Severity,
    label: string,
    title: string,
    fix: string,
    b: Bucket | boolean,
    applicable = true,
  ) {
    const count = typeof b === 'boolean' ? Number(b) : b.count
    rules.push({
      group,
      id,
      severity,
      label,
      title,
      fix,
      count,
      examples: typeof b === 'boolean' ? [] : b.examples,
      state: !applicable ? 'skipped' : count ? 'fail' : 'pass',
    })
  }
  const all = doc.body.getElementsByTagName('*'),
    limit = Math.min(all.length, 5000)
  const colors = new Map<string, Audit['colors'][number]>(),
    fonts = new Map<string, Audit['fonts'][number]>()
  const rgba = (s: string) => (/^rgba?\(/.test(s) ? (s.match(/[\d.]+/g) || []).map(Number) : [])
  const hex = (c: number[]) =>
    '#' +
    c
      .slice(0, 3)
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  function record(s: string, role: string, e: Element) {
    const c = rgba(s)
    if (c[3] === 0) return
    const value = c.length >= 3 && (!c[3] || c[3] === 1) ? hex(c) : s
    if (!value || value.length > 100) return
    const p = colors.get(value) || { value, count: 0, roles: [] as string[], selector: selector(e) }
    p.count++
    if (!p.roles.includes(role)) p.roles.push(role)
    colors.set(value, p)
  }
  function lum(c: number[]) {
    const v = c.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
  }
  function background(el: Element): number[] | null {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (
        s.backgroundImage !== 'none' ||
        s.opacity !== '1' ||
        s.mixBlendMode !== 'normal' ||
        s.filter !== 'none'
      )
        return null
      const bg = rgba(s.backgroundColor)
      if (bg.length < 3) return null
      if (bg[3] === 0) continue
      return bg[3] === undefined || bg[3] === 1 ? bg : null
    }
    return [255, 255, 255]
  }
  function named(e: Element, content = true) {
    return !!(
      attr(e, 'aria-label') ||
      attr(e, 'title') ||
      attr(e, 'aria-labelledby')
        .split(/\s+/)
        .slice(0, 32)
        .some((i) => doc.getElementById(i)?.textContent?.trim()) ||
      (content && (e.textContent?.trim() || e.querySelector('img[alt]:not([alt=""]),svg[aria-label]')))
    )
  }
  let visible = 0,
    measured = 0,
    skippedContrast = 0,
    imgCount = 0,
    fields = 0,
    actions = 0,
    anchors = 0,
    frames = 0,
    level = 0,
    h1 = 0,
    headCount = 0,
    taps = 0
  const width = root.clientWidth,
    height = root.clientHeight,
    contentWidth = Math.max(width, root.scrollWidth)
  const elements: Element[] = [root, doc.body]
  for (let i = 0; i < limit; i++) elements.push(all[i])
  for (const el of elements) {
    if (el.matches('script,style,noscript,template,meta,link,br,source')) continue
    const s = getComputedStyle(el),
      box = el.getBoundingClientRect()
    if (s.visibility !== 'visible' || s.display === 'none' || box.width < 1 || box.height < 1) continue
    visible++
    record(s.backgroundColor, 'Background', el)
    if (parseFloat(s.borderTopWidth) > 0) record(s.borderTopColor, 'Border', el)
    const text =
      Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()) ||
      el.matches('input:not([type="hidden"]),textarea,select')
    if (text) {
      record(s.color, 'Text', el)
      const stack = cut(s.fontFamily, 220),
        family = stack.split(',')[0].replace(/["']/g, '').trim()
      const f = fonts.get(family) || {
        family,
        stack,
        count: 0,
        sizes: [] as string[],
        weights: [] as string[],
        selector: selector(el),
      }
      f.count++
      if (!f.sizes.includes(s.fontSize) && f.sizes.length < 30) f.sizes.push(s.fontSize)
      if (!f.weights.includes(s.fontWeight) && f.weights.length < 20) f.weights.push(s.fontWeight)
      fonts.set(family, f)
    }
    if (
      contentWidth > width + 1 &&
      el !== root &&
      el !== doc.body &&
      box.right + scrollX > width + 1 &&
      !el.parentElement?.closest('[hidden]')
    )
      add(overflow, el, Math.ceil(box.right + scrollX - width) + ' px past the right edge')
    if (el.closest('[aria-hidden="true"],[inert],[hidden]')) continue
    if (text && !el.matches('input,textarea,select,[disabled]')) {
      const fg = rgba(s.color),
        bg = background(el)
      if (fg.length >= 3 && (fg[3] === undefined || fg[3] === 1) && bg && s.textShadow === 'none') {
        measured++
        const x = lum(fg),
          y = lum(bg),
          ratio = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
        const size = parseFloat(s.fontSize),
          min = size >= 24 || (size >= 18.667 && parseInt(s.fontWeight) >= 700) ? 3 : 4.5
        if (ratio < min)
          add(
            contrast,
            el,
            hex(fg) + ' on ' + hex(bg) + ' · ' + ratio.toFixed(2) + ':1 (target ' + min + ':1)',
          )
      } else skippedContrast++
    }
    if (el.matches('img:not([role="presentation"]):not([role="none"])')) {
      imgCount++
      if (!el.hasAttribute('alt') && !named(el, false))
        add(alt, el, 'Image without alt text or an accessible label')
    }
    if (
      el.matches(
        'input:not([type="hidden" i],[type="submit" i],[type="button" i],[type="reset" i],[type="image" i]),textarea,select',
      )
    ) {
      fields++
      if (
        !named(el, false) &&
        !Array.from((el as HTMLInputElement).labels || []).some((l) => l.textContent?.trim())
      )
        add(controls, el, 'No associated label found')
    }
    if (el.matches('button,[role="button"],input[type="button" i],input[type="image" i]')) {
      actions++
      if (!named(el) && !(el.matches('input') && (attr(el, 'value') || attr(el, 'alt'))))
        add(buttons, el, 'No button name found')
    }
    if (el.matches('a[href]')) {
      anchors++
      if (!named(el)) add(linksNamed, el, 'No link name found')
    }
    if (el.matches('iframe')) {
      frames++
      if (!named(el, false)) add(frame, el, 'Frame without a title or label')
    }
    if (el.matches('h1,h2,h3,h4,h5,h6')) {
      const n = Number(el.localName[1])
      headCount++
      if (n === 1) h1++
      if (level && n > level + 1) add(heads, el, 'Heading changed from H' + level + ' to H' + n)
      level = n
    }
    if (
      el.matches('button,a[href],input,select,[role="button"]') &&
      s.display !== 'inline' &&
      !el.matches(':disabled')
    ) {
      taps++
      if (box.width < 24 || box.height < 24)
        add(tiny, el, Math.round(box.width) + ' × ' + Math.round(box.height) + ' px')
    }
    if (el.matches('div[role="button"],span[role="button"]') && (el as HTMLElement).tabIndex < 0)
      add(divs, el, 'Custom button outside the tab order')
  }
  const layout: Layout = {
    width,
    height,
    contentWidth,
    ratio: devicePixelRatio,
    queries: [],
    inaccessible: 0,
    overflow: overflow.examples,
    scannedAt,
    truncated: false,
  }
  const queries = new Set<string>()
  let visits = 0
  function walk(list: CSSRuleList, depth = 0) {
    if (depth > 8) {
      layout.truncated = true
      return
    }
    for (const r of list) {
      if (++visits > 6000 || queries.size >= 100) {
        layout.truncated = true
        return
      }
      if (
        'conditionText' in r &&
        typeof r.conditionText === 'string' &&
        r.type === 4 &&
        /width|orientation|aspect-ratio/.test(r.conditionText) &&
        r.conditionText.length <= 250
      )
        queries.add(r.conditionText)
      if ('cssRules' in r) walk(r.cssRules as CSSRuleList, depth + 1)
    }
  }
  for (const sheet of [...doc.styleSheets, ...doc.adoptedStyleSheets]) {
    try {
      walk(sheet.cssRules)
    } catch {
      layout.inaccessible++
    }
  }
  layout.queries = [...queries].map((text) => ({ text, matches: matchMedia(text).matches }))

  const table = new Map<string, LinkItem>(),
    links = doc.querySelectorAll<HTMLAnchorElement>('a[href],area[href]')
  const missing = bucket(),
    badUrl = bucket()
  let fragments = 0
  for (const a of Array.from(links).slice(0, 1000)) {
    const raw = attr(a, 'href')
    const row: LinkItem = {
      url: 'Invalid URL',
      kind: 'Other',
      selector: '',
      status: 'Skipped',
      note: 'Unsupported scheme',
      occurrences: 1,
    }
    let key = raw
    try {
      const u = new URL(raw, doc.baseURI)
      if (!raw) {
        row.url = 'Empty href'
        row.note = 'No destination'
        add(badUrl, a, row.note)
      } else if (!/^https?:$/.test(u.protocol)) {
        row.url = u.protocol
        key = u.protocol
      } else if (
        u.origin === location.origin &&
        u.pathname === location.pathname &&
        u.search === location.search &&
        u.hash
      ) {
        row.kind = 'Anchor'
        row.url = cut(u.hash, 120)
        key = u.hash
        let id = u.hash.slice(1)
        try {
          id = decodeURIComponent(id)
        } catch {}
        if (id.startsWith('/') || id.startsWith('!') || id.includes(':~:text='))
          row.note = 'Route or text fragment'
        else if (
          doc.getElementById(id) ||
          Array.from(doc.getElementsByName(id)).some((e) => e.localName === 'a') ||
          id.toLowerCase() === 'top'
        ) {
          fragments++
          row.status = 'OK'
          row.note = 'Target found'
        } else {
          fragments++
          row.status = 'Broken'
          row.note = 'No matching target'
          add(missing, a, row.url)
        }
      } else {
        row.url = clean(u)
        key = u.href.split('#')[0]
        if (u.origin !== location.origin) {
          row.kind = 'External'
          row.note = 'Outside this origin'
        } else {
          row.kind = 'Internal'
          let path = u.pathname
          try {
            path = decodeURIComponent(path)
          } catch {}
          if (
            u.search ||
            u.password ||
            u.username ||
            row.url.length >= 512 ||
            /(?:logout|log-out|logoff|sign-?out|delete|remove|unsubscribe|confirm|activate|password|token|checkout|session|reset|revoke|purchase)/i.test(
              path,
            )
          ) {
            row.note = 'Query, credentials, long URL or action path'
          } else if (u.href.split('#')[0] === location.href.split('#')[0]) {
            row.note = 'Current document'
            row.status = 'Skipped'
          } else {
            row.status = 'Pending'
            row.note = 'Ready for HEAD check'
          }
        }
      }
    } catch {
      row.note = 'Malformed URL'
      add(badUrl, a, row.note)
    }
    const item = table.get(key)
    if (item) item.occurrences++
    else {
      row.selector = selector(a)
      table.set(key, row)
    }
  }
  const A = 'Accessibility',
    R = 'Responsive',
    M = 'Metadata',
    L = 'Links'
  rule(
    A,
    'lang',
    'Medium',
    'Document language',
    'Missing document language',
    'Set the lang attribute on the html element to the primary language.',
    !lang,
  )
  rule(
    A,
    'alt',
    'High',
    'Image alternatives',
    'Images missing alt text',
    'Describe meaningful images in alt text. Use alt="" on decorative images.',
    alt,
    imgCount > 0,
  )
  rule(
    A,
    'labels',
    'High',
    'Form labels',
    'Unlabeled form fields',
    'Associate a visible label with each field using for and id, or provide an accessible name.',
    controls,
    fields > 0,
  )
  rule(
    A,
    'button',
    'High',
    'Button names',
    'Buttons without a name',
    'Add descriptive text or an aria-label that explains the action.',
    buttons,
    actions > 0,
  )
  rule(
    A,
    'names',
    'High',
    'Link names',
    'Links without a name',
    'Add text that explains where the link leads, or label its image.',
    linksNamed,
    anchors > 0,
  )
  rule(
    A,
    'contrast',
    'Medium',
    'Text contrast',
    'Low text contrast',
    'Verify the rendered background. Aim for 4.5:1 for normal text and 3:1 for large text.',
    contrast,
    measured > 0,
  )
  rule(
    A,
    'heading',
    'Low',
    'Heading order',
    'Skipped heading levels',
    'Nest headings in order so the document structure is easy to navigate.',
    heads,
    headCount > 1,
  )
  rule(
    A,
    'frames',
    'Medium',
    'Frame labels',
    'Frames without a label',
    'Add a descriptive title to each iframe.',
    frame,
    frames > 0,
  )
  rule(
    A,
    'focus',
    'High',
    'Custom button focus',
    'Custom buttons outside the tab order',
    'Prefer a native button. Test keyboard operation and focus order.',
    divs,
    has('div[role="button"],span[role="button"]'),
  )
  rule(
    R,
    'viewport',
    'High',
    'Viewport configuration',
    'Device width missing from viewport',
    'Include width=device-width in the viewport meta tag.',
    !/width\s*=\s*device-width/i.test(viewport),
  )
  rule(
    R,
    'zoom',
    'Medium',
    'Zoom support',
    'Zoom may be restricted',
    'Allow pinch zoom and avoid restrictive maximum-scale settings.',
    /user-scalable\s*=\s*(no|0)/i.test(viewport) ||
      Number(viewport.match(/maximum-scale\s*=\s*([\d.]+)/i)?.[1] ?? 10) < 2,
    !!viewport,
  )
  rule(
    R,
    'overflow',
    'Medium',
    'Page width',
    'Horizontal page overflow',
    'Check fixed widths, negative margins and unwrapped content. Test at narrow widths.',
    contentWidth > width + 1 ? (overflow.count ? overflow : true) : false,
  )
  rule(
    R,
    'targets',
    'Low',
    'Target size',
    'Small interaction targets',
    'Review targets below 24 × 24 CSS pixels. Check spacing and any applicable exceptions.',
    tiny,
    taps > 0,
  )
  rule(
    M,
    'title',
    'High',
    'Page title',
    'Missing page title',
    'Give the page a short, unique title.',
    !title,
  )
  rule(
    M,
    'description',
    'Medium',
    'Meta description',
    'Missing meta description',
    'Write a concise, page-specific description for search previews.',
    !description,
  )
  rule(
    M,
    'h1',
    'Low',
    'Primary heading',
    h1 ? 'Multiple H1 headings' : 'Missing H1 heading',
    'Review the heading structure and identify the main page topic.',
    h1 !== 1,
  )
  rule(
    M,
    'canonical',
    'Low',
    'Canonical URL',
    'Missing canonical URL',
    'For pages meant to be indexed, specify the preferred URL in a canonical link.',
    !canon,
  )
  rule(
    M,
    'og',
    'Low',
    'Social preview',
    'Incomplete social preview',
    'Provide og:title, og:description and og:image if the page should have a rich link preview.',
    !(ogTitle && meta('og:description') && ogImage),
  )
  rule(
    M,
    'icon',
    'Low',
    'Declared icon',
    'No favicon declared',
    'Add a link element with rel="icon" and a valid icon URL.',
    !has('link[rel~="icon" i][href]'),
  )
  rule(
    L,
    'fragment',
    'Medium',
    'Anchor targets',
    'Broken page anchors',
    'Match each fragment to an existing element id. Check client-side routes manually.',
    missing,
    fragments > 0,
  )
  rule(
    L,
    'address',
    'Low',
    'Link destinations',
    'Empty or invalid link destinations',
    'Supply a valid URL or use a button for actions.',
    badUrl,
    links.length > 0,
  )
  const byUse = (a: { count: number }, b: { count: number }) => b.count - a.count
  return {
    version: '1.1.0',
    sample: !!sampleUrl,
    url: clean(new URL(location.href)),
    title,
    scannedAt,
    layout,
    metadata,
    technologies,
    rules,
    stats: {
      elements: all.length,
      sampled: limit,
      visible,
      contrast: measured,
      skippedContrast,
      omittedLinks: Math.max(0, links.length - 1000),
      omittedColors: Math.max(0, colors.size - 150),
      omittedFonts: Math.max(0, fonts.size - 60),
    },
    links: [...table.values()],
    colors: [...colors.values()].sort(byUse).slice(0, 150),
    fonts: [...fonts.values()].sort(byUse).slice(0, 60),
  }
}
