import Link from "next/link";

export function AppHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="app-header">
      <Link className="brand" href="/">
        <span className="brand-mark">CV</span>
        <span>Local CV Builder</span>
      </Link>
      <nav>
        {!compact && <Link href="/builder">CV’lerim</Link>}
        <a href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">GitHub</a>
      </nav>
    </header>
  );
}
