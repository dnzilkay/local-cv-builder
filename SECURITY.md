# Security Policy

Local CV Builder processes resume documents in the browser and does not require
an account. Protecting that local-first boundary is a core product promise.

## Supported versions

Security fixes are applied to the latest release and the current `main` branch.
Older releases may not receive backports.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability.

Use GitHub's private vulnerability reporting for this repository:

<https://github.com/dnzilkay/local-cv-builder/security/advisories/new>

Include:

- the affected route, feature, or version;
- clear reproduction steps using synthetic data;
- the expected and observed security boundary;
- impact and any suggested mitigation;
- whether the report may be credited publicly.

Never include a real CV, portrait, contact information, access token, or other
personal data in the report. We aim to acknowledge reports within 72 hours and
provide a status update within 14 days. Please allow time for a coordinated fix
before public disclosure.

## In scope

- resume content leaving the browser unexpectedly;
- unsafe PDF or JSON import behavior;
- script injection or unsafe link handling;
- exposure or corruption of IndexedDB records;
- service-worker cache behavior that crosses privacy boundaries;
- dependency vulnerabilities reachable in the deployed application.

Availability problems in third-party hosting infrastructure and social
engineering reports without a technical product vulnerability are generally
out of scope.

---

## Türkçe

Olası güvenlik açıklarını public issue olarak paylaşmayın. Yukarıdaki GitHub
Security Advisory bağlantısını kullanın ve yalnızca sentetik veriyle yeniden
üretim adımlarını ekleyin. Gerçek CV veya kişisel bilgi göndermeyin.
