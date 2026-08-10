export const siteConfig = {
  name: "Local CV Builder",
  shortName: "LocalCV",
  description:
    "Hesap açmadan, verilerini cihazında tutarak ATS uyumlu CV hazırla ve PDF olarak indir.",
  englishDescription:
    "Create an ATS-friendly resume without an account, keep your data on your device, and export a polished PDF.",
  githubUrl: "https://github.com/dnzilkay/local-cv-builder",
  locale: "tr_TR",
  alternateLocale: "en_US",
  keywords: [
    "CV hazırlama",
    "ücretsiz CV oluşturucu",
    "ATS uyumlu CV",
    "özgeçmiş hazırlama",
    "resume builder",
    "ATS resume",
    "open source resume builder",
    "local-first",
  ],
} as const;

function withProtocol(value: string) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

export function getSiteUrl() {
  const configuredUrl = process.env.SITE_URL;
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

  if (configuredUrl) return new URL(withProtocol(configuredUrl));
  if (vercelUrl) return new URL(withProtocol(vercelUrl));
  return new URL("http://localhost:3000");
}
