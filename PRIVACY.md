# DevInspect privacy and permissions

Version 1.1.0

## What runs

Clicking the toolbar icon opens a report tab and invokes a script on the selected page. DevInspect uses **activeTab** for temporary access to that page and **scripting** to run inspection, link verification and user-requested highlighting. The shipping manifest has no permanent host permissions, background page monitoring, analytics or remote code.

The scanner reads rendered markup, computed styles, public metadata, selected element attributes, link targets and stylesheet conditions. It checks for meaningful labels without recording input field contents. It does not collect keystrokes, passwords, cookies or screenshots. Text and attributes that the page itself publishes in titles, metadata, paths, CSS values or anchors can still include sensitive information.

## Requests

The initial scan does not fetch link targets. On the Links screen, the user can request batches of up to 30 same-origin HEAD checks. Requests omit credentials and referrers and do not follow redirects. They can still be visible to the website, its service worker and the network. The server may log the request and IP address. Only check pages you are authorized to test.

External origins, non-HTTP schemes, credential-bearing URLs, query strings, very long addresses and several common action paths are excluded from network checks. The action-path filter is a heuristic. Avoid sending checks on systems where a request could modify state. External links are inventoried and left unverified.

## Retention and deletion

The extension has no backend, account sync or saved audit history. The report stays in memory in the report tab. Close or refresh it to discard its previous state. Page and link URL fields omit credentials and queries. Anchor names, metadata and path segments can identify a person or contain private material. Review the report before sharing. Downloads and clipboard contents are under your control and must be cleared separately.

The standalone demo uses only an embedded sample document with simulated HTTP responses.

## Webpage and website

The Webpage button opens the extension's local site or the HTTPS homepage set by the installer. It sends no report, query string or scanned page identifier. An HTTPS site visit or download exposes ordinary request metadata to the website host. The site does not use external analytics or upload selected reports. It reads a selected JSON file locally in the active tab.

The hosted installer sets only the homepage address in the downloaded manifest. GitHub, support and LKNZMZD links open their respective websites when clicked. Each destination applies its own privacy policy.
