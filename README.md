# LKNZMZD DevInspect 1.1.0

A Chrome Manifest V3 extension for auditing one web page at a time. Click the toolbar action to open a full report in a new tab. No sign-in, API key or backend is needed.

## Website and downloads

[Chrome ZIP](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT/raw/main/downloads/LKNZMZD-DevInspect-1.1.0-Chrome.zip) · [Cloudflare ZIP](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT/raw/main/downloads/LKNZMZD-DevInspect-1.1.0-Cloudflare.zip) · [Cloudflare setup](CLOUDFLARE.md) · [Privacy](PRIVACY.md)

Select **Webpage** in the extension sidebar for the interactive demo, documentation, GitHub, support and a local viewer for exported JSON reports. The standalone ZIP opens the bundled website. An installer downloaded through the HTTPS website links back to that specific host. No inspected page address or audit data goes to the site automatically.

To publish from GitHub, connect the repository to Cloudflare Workers Builds with Worker name `lknzmzd-devinspect`, branch `main`, build `npm run build` and deploy `npx wrangler deploy`. The static output is `site/`. See the [deployment guide](CLOUDFLARE.md) for Pages, GitHub Actions, custom domains and rollback.

## Install the Chrome build

1. Extract the Chrome ZIP to a permanent folder. Leave the files together.
2. Open `chrome://extensions` in desktop Chrome 120 or later and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.
4. Pin **LKNZMZD DevInspect** in Chrome’s extensions menu.
5. Open an HTTP or HTTPS page you have permission to inspect. Click DevInspect and keep the original page open while reviewing the report.

If the button cannot inspect a page, use a regular web page. Chrome settings, the Chrome Web Store, internal viewers and some managed pages restrict extensions. If the source tab closes or changes origin, click the toolbar action again on the intended page.

## Read the report

- **Overview** shows the percentage of evaluated rules passed, the inspected host, the viewport and an inventory. Each rule counts once, regardless of severity or repetition. Skipped rules are excluded. The score is a screening indicator with no certification status.
- **Findings** supports text search, category and severity filters. Open a finding to read its proposed fix. Copy a selector or use **Show on page** to scroll to the element and highlight it temporarily. The target can move when the page changes.
- **Technology** lists observable framework, CMS, stylesheet, analytics and library markers. React can be inferred from Next.js. Markers can be stale. Server versions and vulnerabilities are outside the scope of this tool.
- **Colors** counts visible text colors, backgrounds and top borders. Select a swatch to copy its computed value. **CSS variables** exports the palette.
- **Typography** groups computed font families, fallback stacks, weights and sizes. Actual rendered glyphs can come from fallbacks.
- **Responsive** compares content width and viewport width. Resize the source window or set a viewport in the Chrome DevTools device toolbar, then click **Rescan** in the report. Up to six distinct measurements for the same displayed path are retained in that tab. Query presets use an empty viewport to evaluate CSS conditions. They do not load a duplicate of the target page.
- **Accessibility** screens for common text, name, label, focus, heading and image issues. Contrast estimates use solid backgrounds. Test assistive technology, keyboard behavior, image meaning and complex visual backgrounds manually.
- **Metadata** shows the document title, description, canonical URL, language, viewport, robots, favicon, social tags and number of JSON-LD blocks.
- **Links** checks current-page fragment targets locally. **Check links** checks up to 30 eligible same-origin URLs per click with anonymous HEAD requests, three at a time, with a 4.5 second timeout per URL. Click again for another batch. Only HTTP 404 and 410 are classified as broken by the network check. Redirects, unknown responses and skipped destinations remain separate. Verify results in context. A server may return a different status for GET. Rescanning clears old HTTP results.

The HTML demo runs the same scanner on an embedded fictional page at `forma.example`. It offers three viewport widths. Its HTTP responses are simulated, and it cannot inspect your other tabs.

## Export and share

Choose **Export report** at the top right.

| Format | Contents |
| --- | --- |
| JSON | Complete captured report, including link statuses, media queries, raw check results and examples |
| CSV | UTF-8 checklist with rows for evaluated and skipped rules, evidence and recommended changes. An affected rule may span multiple example rows. |
| Print / Save PDF | Formatted report with up to three examples per finding. Choose Save as PDF in Chrome’s print dialog. |

JSON and CSV use UTC timestamps. Results reflect the most recent scan. Only the viewport history spans multiple scans. The report stays in memory until its tab reloads or closes. Check [PRIVACY.md](PRIVACY.md) before sharing.

## Scope and limits

The main document is sampled up to 5,000 body descendants, 1,000 link elements, 1,500 asset references, 150 distinct colors, 60 font families, 100 relevant media conditions and 6,000 CSS rules. Up to 12 examples are retained for each check. Technology and CSS results depend on accessible markup and stylesheets. Nested frames, shadow roots, fully dynamic states and cross-origin stylesheets need separate review. Empty or decorative alt text may require a human decision. The tool does not crawl a domain.

## Develop

Use Node.js 24 and npm. The TypeScript and React client bundles locally with esbuild. Vitest and Playwright cover the data model and browser behavior.

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run e2e
npm run test:web
npm run e2e -- --native
npm run package
```

- Load `dist/` in Chrome during development and click **Reload** in the extensions manager after a rebuild.
- `demo.html` is a standalone preview. The release packaging script produces a Chrome ZIP with the manifest at its root, a Cloudflare ZIP, a source ZIP and the demo under `release/`.
- `src/inspect.ts` and the injected functions in `src/bridge.ts` must stay self-contained. Chrome serializes their source into an isolated world.
- `src/model.ts` defines the JSON schema and scoring. `src/export.ts` handles downloads. `src/print.tsx` contains the printable report.
- Third-party notices ship in the unpacked extension and in the standalone demo. The icon is provided in SVG and pre-rendered PNG sizes.

See [VALIDATION.md](VALIDATION.md) for what the tests exercise and the remaining manual checks.

The `web/` directory holds the site source. The build outputs an offline copy under `dist/web/` and a hosted copy under `site/`. Run `npm run package` when publishing a release to update both archives under `downloads/`. Workflow templates under `automation/` run only if installed in `.github/workflows/`.
