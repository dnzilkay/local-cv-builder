import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { Locale } from "@/types/resume";

const repositoryUrl = "https://github.com/dnzilkay/local-cv-builder";

export function AppFooter({ locale = "tr" }: { locale?: Locale }) {
  const text = footerText[locale];

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <div className="footer-intro">
          <div className="footer-brand">
            <BrandLogo />
            <div>
              <strong>Local CV Builder</strong>
              <span>{text.localNote}</span>
            </div>
          </div>
          <p>{text.contactLead}</p>
          <a className="footer-owner" href="https://github.com/dnzilkay" rel="noreferrer" target="_blank">
            {text.contact}: github.com/dnzilkay <span aria-hidden="true">↗</span>
          </a>
        </div>

        <nav className="footer-navigation" aria-label={text.navigationLabel}>
          <div>
            <strong>{text.support}</strong>
            <a href={`${repositoryUrl}/issues/new?template=bug_report.yml`} rel="noreferrer" target="_blank">
              {text.reportBug}<span aria-hidden="true">↗</span>
            </a>
            <a href={`${repositoryUrl}/issues/new?template=feature_request.yml`} rel="noreferrer" target="_blank">
              {text.requestFeature}<span aria-hidden="true">↗</span>
            </a>
            <a href={`${repositoryUrl}/security/advisories/new`} rel="noreferrer" target="_blank">
              {text.reportSecurity}<span aria-hidden="true">↗</span>
            </a>
          </div>
          <div>
            <strong>{text.project}</strong>
            <a href={repositoryUrl} rel="noreferrer" target="_blank">GitHub<span aria-hidden="true">↗</span></a>
            <Link href="/templates">{text.templates}</Link>
            <Link href="/privacy">{text.privacy}</Link>
          </div>
        </nav>
      </div>
      <div className="footer-meta">
        <span>© {new Date().getFullYear()} Local CV Builder</span>
        <span>{text.license}</span>
      </div>
    </footer>
  );
}

const footerText = {
  tr: {
    localNote: "Açık kaynak · yerel öncelikli",
    contactLead: "Bir hata mı buldun, geliştirme fikrin mi var? Doğru kanaldan ilet; birlikte iyileştirelim.",
    contact: "İletişim",
    navigationLabel: "Destek ve proje bağlantıları",
    support: "Destek",
    reportBug: "Hata bildir",
    requestFeature: "Özellik öner",
    reportSecurity: "Güvenlik açığı bildir",
    project: "Proje",
    templates: "Şablonlar",
    privacy: "Gizlilik",
    license: "MIT lisansı ile yayımlanır.",
  },
  en: {
    localNote: "Open source · local first",
    contactLead: "Found a bug or have an idea? Use the right channel and help make the project better.",
    contact: "Contact",
    navigationLabel: "Support and project links",
    support: "Support",
    reportBug: "Report a bug",
    requestFeature: "Request a feature",
    reportSecurity: "Report a vulnerability",
    project: "Project",
    templates: "Templates",
    privacy: "Privacy",
    license: "Released under the MIT license.",
  },
} satisfies Record<Locale, Record<string, string>>;
