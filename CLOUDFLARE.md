# Deploy DevInspect 1.1 on Cloudflare

This repository contains the Chrome extension and its static companion site. Only the generated `site/` directory is public web output. It includes the installer, documentation, sample audit, local JSON viewer and third-party notices. The project needs no runtime API keys, database, external fonts or report upload endpoint.

## Option A · Workers Builds with GitHub

Use this option to let Cloudflare deploy the site whenever you push to the production branch.

1. Open [Workers & Pages](https://dash.cloudflare.com/). Select **Create application**, then **GitHub**. Authorize the Cloudflare GitHub app for the DevInspect repository. If the Worker already exists, go to **Settings → Builds → Connect** on that Worker instead.
2. Select [lknzmzd/LKNZMZD-DEVINSPECT](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT) and apply these settings.
3. Choose **Save and Deploy**. Open the production URL from the deployment results. Complete the checklist below before distributing the installer.

| Setting | Value |
| --- | --- |
| Worker name | `lknzmzd-devinspect` as specified in `wrangler.jsonc` |
| Production branch | `main` |
| Root directory | Repository root |
| Node.js | 24 via `.node-version` or build variable `NODE_VERSION=24` |
| Install | Automatic npm installation using the lockfile |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Public directory | `site/` from `assets.directory` |

## Option B · GitHub Actions

Use this in place of Workers Builds. Avoid running two automatic deployment methods for the same Worker.

In [repository Actions secrets](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT/settings/secrets/actions), configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Use a Cloudflare token scoped to the intended account with the necessary Workers deployment permissions. Do not commit credentials or paste them into reports.

The deployment workflow tests the build and deploys a static Worker on a push to main when both secrets are present. For an existing commit, start **Deploy DevInspect** via [Actions](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT/actions). A missing-credentials notice or a skipped deployment step means there is no production deployment from that run. Use the actual URL in the successful deploy log.

If the GitHub app cannot install workflows, use Option A directly. The templates in `automation/` can also be copied into `.github/workflows/` by a maintainer. Only files under `.github/workflows/` can run on GitHub.

## Option C · Cloudflare Pages

- **Git integration.** Choose **Workers & Pages → Create application → Continue to Pages → Import an existing Git repository**. Use the same repository and branch, framework preset **None**, repository root, build command `npm run build`, output `site` and Node 24.
- **Direct Upload.** For a separate direct-upload project, use the [Cloudflare ZIP](https://github.com/lknzmzd/LKNZMZD-DEVINSPECT/raw/main/downloads/LKNZMZD-DevInspect-1.1.0-Cloudflare.zip) in Pages drag and drop. Its root contains `index.html`. This option does not sync from GitHub. Cloudflare requires a new Pages project to switch from Direct Upload to Git integration.

## Local validation and CLI deployment

Run in the repository root with Node 24. The dry run validates the deployment bundle without publishing.

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:web
npx wrangler deploy --dry-run
```

For a manual production deployment, sign in through the Cloudflare CLI, verify the account and run `npx wrangler deploy`. The output contains the production URL. A CLI-only deployment does not connect a Git provider.

## How the Webpage button works

- The standalone Chrome ZIP contains a local copy of the site. Its Webpage button opens that copy without making a network request.
- An HTTPS installation from the website sets the package's `homepage_url` to the public site root in the browser. The rest of the extension files stay unchanged. No extra Chrome permissions are requested. The Webpage button opens that address in a new tab.
- The website receives no inspected address or audit automatically. Users can select **Open report** and read a JSON export entirely within that tab. The viewer supports 1.0 and 1.1 exports up to 8 MB.
- Install from the permanent production host. A preview hostname will be stored if downloaded from a preview. After a hostname change, download from the new host, extract over the old folder and reload the extension.
- The direct ZIP remains available if dynamic packaging is blocked. It uses the local website fallback.

## Custom domain and rollback

After the first successful deployment, optionally add a subdomain you control, for example `devinspect.lknzmzd.com`. In Workers select **Settings → Domains & Routes → Add → Custom Domain**. For Pages use **Custom domains → Set up a custom domain**. Review existing DNS records and wait for an active certificate before sharing the URL. No custom domain or DNS change is required for the default deployment.

To roll back, restore the previous working deployment from the Cloudflare deployment history. Revert the corresponding Git commit before the next automatic build. Republish the known-good extension archive if its contents changed.

## Production checks

- The root loads over HTTPS. The guide, privacy section, sample and download links work on phone and desktop.
- Select **Try live demo**, export JSON and use **Webpage → Open report**. Confirm that the report opens without a network upload.
- Extract the downloaded ZIP and confirm `manifest.json` is at its root. Verify that `homepage_url` matches the production site.
- Load unpacked in desktop Chrome, inspect a regular page and select **Webpage**. Check that the opened URL contains no page address or report data.
- Confirm that a missing path returns a 404 and the installer is served as a ZIP.

## Official documentation

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Workers static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Workers on GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) · [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
