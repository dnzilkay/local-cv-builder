# Contributing to Local CV Builder

Thank you for helping improve a local-first, privacy-respecting resume builder.
Small fixes, tests, accessibility improvements, translations, documentation,
and new template proposals are all welcome.

## Before you start

- Search existing issues before opening a new one.
- Use synthetic resume data in new issues, tests, fixtures, logs, screenshots,
  and pull requests. The maintained product demo may include public portfolio
  information published with the project owner's explicit permission. Only
  tests that directly verify that demo may assert the same data; do not reuse it
  in unrelated fixtures or scenarios.
- For vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a
  public issue.
- Keep changes focused. Large product or schema changes should start with an
  issue so the migration and backward-compatibility impact can be discussed.

## Local setup

Local CV Builder uses Node.js 24 and npm.

```bash
npm ci
npm run dev
```

The font build runs automatically before development, tests, and production
builds. Generated font files are intentionally not committed.

Install Chromium before running the browser suite:

```bash
npx playwright install chromium
npm run test:e2e
```

## Quality checks

Run these before submitting a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

When changing layout, pagination, fonts, templates, PDF output, import, or data
migrations, include a regression test. Compare rendered PDF pages and extracted
text rather than relying on raw PDF byte hashes.

## Pull requests

1. Create a focused branch from the latest `main`.
2. Explain the user-visible behavior and any data-model or privacy impact.
3. Add screenshots for visible changes using synthetic data. Owner-authorized
   demo content is limited to the maintained product demo and its official
   product screenshots.
4. Update documentation and `CHANGELOG.md` when appropriate.
5. Keep generated files, local environment files, and test artifacts out of the
   commit.

By contributing, you agree that your contribution is licensed under the
project's [MIT License](LICENSE).

---

## Türkçe kısa not

Yeni katkı, issue, test, fixture, log ve ekran görüntülerinde yalnızca sentetik
CV verisi kullanın. Proje sahibinin açıkça izin verdiği yerleşik ürün demosu bu
kuralın dar kapsamlı istisnasıdır; yalnızca demoyu doğrudan doğrulayan testler
aynı veriyi kullanabilir. PR açmadan önce typecheck, lint, unit test, build ve E2E
kontrollerini çalıştırın. Güvenlik açıklarını public issue yerine
[SECURITY.md](SECURITY.md) içindeki özel bildirim kanalından iletin.
