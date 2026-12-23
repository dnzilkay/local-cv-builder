# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project intends to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Privacy-contract browser test that fails if synthetic CV content is sent to
  another origin.
- Vercel deployment smoke checks for public routes, metadata, security headers,
  PWA assets, and machine-readable documentation.
- Open-source contribution, security, issue, pull-request, dependency-update,
  and third-party notice documentation.
- README product screenshots generated from the maintained, owner-authorized
  portfolio demo.

### Changed

- End-to-end tests now run as a dedicated GitHub Actions check and preserve
  Playwright diagnostics on failure.
- Third-party licensing notices are separated from the project's MIT license.
- Product documentation now reflects the five-template gallery, achievement
  cards, and the owner-authorized public portfolio data used by the built-in demo.

### Security

- Next.js upgraded from 16.2.12 to 16.4.6 to pick up fixes for critical remote
  code execution advisories.

[Unreleased]: https://github.com/dnzilkay/local-cv-builder/compare/main...HEAD
