import Link from "next/link";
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
        <span className="brand-mark">CV</span>
        <span className="brand-name"><span className="brand-local">Local </span>CV Builder</span>
      </Link>
      <nav>
        <Link href="/templates">{locale === "tr" ? "Şablonlar" : "Templates"}</Link>
        {!compact && <Link href="/builder">{locale === "tr" ? "CV’lerim" : "My resumes"}</Link>}
        <a className="header-github" href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">GitHub</a>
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
