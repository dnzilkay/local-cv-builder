import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { Locale } from "@/types/resume";

export function AppHeader({
  compact = false,
  locale = "tr",
  onLocaleChange,
}: {
  compact?: boolean;
  locale?: Locale;
  onLocaleChange?: (locale: Locale) => void;
}) {
  return (
    <header className="app-header">
      <Link className="brand" href="/">
        <BrandLogo />
        <span className="brand-name">Local <span>CV Builder</span></span>
      </Link>
      <nav aria-label={locale === "tr" ? "Ana gezinme" : "Main navigation"}>
        {!compact && <Link className="header-templates" href="/templates">{locale === "tr" ? "Şablonlar" : "Templates"}</Link>}
        {!compact && <Link href="/resumes">{locale === "tr" ? "CV’lerim" : "My resumes"}</Link>}
        <a className="header-github" href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">GitHub<span className="sr-only"> ({locale === "tr" ? "yeni sekmede açılır" : "opens in a new tab"})</span></a>
        {onLocaleChange && (
          <div className="header-locale-toggle" role="group" aria-label={locale === "tr" ? "Dil seçimi" : "Language selection"}>
            {(["tr", "en"] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={locale === item ? "active" : ""}
                aria-pressed={locale === item}
                onClick={() => onLocaleChange(item)}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
