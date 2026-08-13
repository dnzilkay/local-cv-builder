<p align="center">
  <img src="public/logo.svg" alt="Local CV Builder" width="300">
</p>

<h1 align="center">Make your resume stand out. Keep your data with you.</h1>

<p align="center">
  An open-source, ATS-friendly resume builder that works without an account<br>
  and without sending resume content to an application document server.
</p>

<p align="center">
  <a href="https://cvbuilder.dnzilkay.com/"><strong>Try the live app</strong></a>
  ·
  <a href="#run-locally">Run locally</a>
  ·
  <a href="README.md">Türkçe</a>
</p>

<p align="center">
  <a href="https://github.com/dnzilkay/local-cv-builder/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/dnzilkay/local-cv-builder/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/dnzilkay/local-cv-builder/actions/workflows/e2e.yml"><img alt="E2E" src="https://github.com/dnzilkay/local-cv-builder/actions/workflows/e2e.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-153f34.svg"></a>
</p>

![Local CV Builder landing page and product preview](docs/images/readme-hero.png)

## Why it is different

- **Local-first.** Resume records stay in IndexedDB. There is no account,
  behavioral analytics, or remote document-processing service.
- **Real text PDFs.** Exported files contain selectable, searchable text,
  clickable links, and an intentional reading order.
- **Measured ATS output.** The app reads the generated PDF text layer back with
  `pdf.js` instead of estimating parseability from editor content.
- **What you see is what you export.** A4/Letter pagination, typography, and
  overflow are measured before download.

![Local CV Builder editor using the project owner's authorized portfolio data](docs/images/readme-editor.png)

## Highlights

- Flexible text, timeline, tag, name-detail, bullet-list, and achievement-card blocks
- Five measured presets: ATS Simple, Modern, Corporate, Professional Grey, and Classic
- Portrait cropping and real image embedding in PDF output
- One/two-column layouts and detailed typography controls
- Measured pagination and fit-to-target assistance
- Turkish and English interface
- Job-specific resume variants
- JSON Resume interoperability and versioned local backups
- Local PDF/JSON resume import
- Installable PWA and offline static application support

![Local CV Builder template gallery](docs/images/readme-templates.png)

## Privacy boundary

```mermaid
flowchart LR
  A["Resume / PDF / JSON"] --> B["Processed in the browser"]
  B --> C["IndexedDB"]
  B --> D["PDF and JSON downloads"]
  B -. "Resume content is not sent" .-> E["Application document server"]
```

The browser downloads application code, fonts, and static assets from the host.
Resume content, imported documents, PDF generation, and ATS verification stay in
the browser. A privacy-contract E2E test verifies on every pull request that a
synthetic resume marker is never sent to another origin.

Read [SECURITY.md](SECURITY.md) and the
[privacy page](https://cvbuilder.dnzilkay.com/privacy) for details.

## Run locally

Requirements: Node.js 24 and npm.

```bash
git clone https://github.com/dnzilkay/local-cv-builder.git
cd local-cv-builder
npm ci
npm run dev
```

Open `http://localhost:3000`. Font assets are generated automatically before
development, tests, and production builds and are not committed.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run build

npx playwright install chromium
npm run test:e2e
```

GitHub Actions provides separate quality and Chromium E2E checks. Failed E2E
runs retain screenshots, videos, traces, and the HTML report. A Vercel deployment
smoke workflow verifies public routes, metadata, security headers, PWA assets,
sitemap, robots, and machine-readable documentation against the deployed URL.

## Deployment

Vercel creates preview deployments for pull requests and a production deployment
from `main`. On another provider, configure `SITE_URL` before the production
build so canonical, sitemap, robots, and social URLs use the correct domain:

```bash
SITE_URL=https://cv.example.com npm run build
npm run start
```

Protected Vercel previews can expose an automation bypass secret to the smoke
workflow through the `VERCEL_AUTOMATION_BYPASS_SECRET` repository secret.

## Architecture

| Layer | Source | Responsibility |
| --- | --- | --- |
| Data model | `src/types/resume.ts` | Blocks, theme, and page-layout types |
| Validation | `src/lib/resume-schema.ts`, `src/lib/migrate.ts` | Zod schema and backward-compatible migration |
| Local data | `src/lib/db.ts`, `src/lib/backup.ts` | IndexedDB, backup, and restore |
| JSON Resume | `src/lib/json-resume.ts` | Standard mapping and lossless extension |
| Templates | `src/lib/templates/presets.ts` | Data-driven presets |
| Layout | `src/lib/layout/` | Atoms, measurement, and pagination |
| PDF | `src/lib/pdf/` | Font embedding, line boxes, and drawing |
| ATS | `src/lib/ats.ts` | PDF text-layer and job-description matching |

Preview and PDF output share the same browser line measurements. Pagination is
kept in pure, DOM-independent functions covered by unit tests.

## Contributing and security

- Contribution guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Private vulnerability reporting: [SECURITY.md](SECURITY.md)
- Change history: [CHANGELOG.md](CHANGELOG.md)
- Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

The built-in product demo may contain public portfolio information published
with the project owner's explicit permission; only tests that directly verify
that demo may use the same data. Use synthetic resume data in other new issues,
tests, fixtures, logs, and contribution screenshots.

## License

Source code is licensed under the [MIT License](LICENSE). Font and PDF.js worker
notices are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
