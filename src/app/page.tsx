import type { Metadata } from "next";
import { LandingPageClient } from "@/components/LandingPageClient";
import { getSiteUrl, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "Ücretsiz ve ATS Uyumlu CV Oluşturucu",
  description: siteConfig.description,
};

export default function Home() {
  const siteUrl = getSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Resume builder",
    operatingSystem: "Any modern web browser",
    url: siteUrl.toString(),
    description: siteConfig.description,
    inLanguage: ["tr", "en"],
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: [
      "ATS-readable PDF export",
      "Local-first browser storage",
      "Turkish and English interface",
      "Real-time resume preview",
      "Open-source resume templates",
    ],
    codeRepository: siteConfig.githubUrl,
    author: { "@type": "Person", name: "Deniz İlkay", url: "https://github.com/dnzilkay" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <LandingPageClient />
    </>
  );
}
