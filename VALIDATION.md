# Validation

The automated tests use a synthetic website. They do not contact production websites.

## Checks run for this build

- TypeScript validation and a production bundle for the extension and the standalone demo.
- 13 Vitest tests covering scoring, excluded checks, HTTP findings, sorting, CSV encoding and formula protection.
- Playwright in headless Chromium 141 with a simulated Chrome extension transport. The actual bundled functions were serialized and executed against a separate rendered fixture. The tests exercise selector lookup, evidence, labels, contrast, overflow, two measured widths, CSS media evaluation, technology signals and data minimization.
- Eight intercepted same-origin HEAD requests covering success, redirects, 403, 404, 405, 410, a server error and an aborted request. Checks include omission of cookies and referrers, deduplication and skipping query strings, external sites and action paths.
- Browser downloads of JSON, CSV and palette CSS, print rendering to A4 PDF, demo filtering, simulated link results and all nine views at widths of 320, 390, 768, 861, 1024 and 1440 pixels.

## Website verification in 1.1

The website suite serves the built files through intercepted HTTPS requests with the configured Content Security Policy. It checks the guide and landing page at six widths, compares installer contents, exercises both Webpage button destinations, tests version 1.0 and 1.1 reports, rejects an invalid file, and confirms that viewing a report causes no network traffic. Wrangler dry run validates the public directory. These tests are separate from verifying a production URL.

## Native integration and manual verification

The build environment blocked a socket required by desktop Chrome at startup. The native integration test and manual toolbar permission flow remain unverified here.

Run `npm run e2e -- --native` on a machine with Playwright Chromium installed. That test loads a temporary copy with a single test host permission for `https://site.test/*` to exercise real extension APIs without a toolbar gesture. It uses intercepted responses. The release archive contains no host permissions. The included GitHub Actions workflow runs both browser modes on a push or pull request.

Before publishing, check the unchanged release ZIP in a fresh desktop Chrome profile.

1. Load it unpacked and confirm that the icon opens a report on a normal web page you control.
2. Verify that only the chosen page is inspected and that Chrome’s restricted pages show the recovery message.
3. Open an element finding and choose **Show on page**. Verify the scroll and temporary outline.
4. Resize the source viewport and rescan. Confirm that the comparison and current findings update.
5. On a test server with known URLs, compare the Links results with the server log. Verify that no HEAD request occurs before you start the check.
6. Save each export, inspect the PDF and confirm that the report contains only the intended data. Close the source tab and confirm that a rescan fails gracefully.
