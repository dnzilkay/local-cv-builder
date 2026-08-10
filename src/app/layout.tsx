import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/PwaRegister";
import { getSiteUrl, siteConfig } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "Local CV Builder — ATS Uyumlu CV Oluşturucu",
    template: "%s | Local CV Builder",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: "Deniz İlkay", url: "https://github.com/dnzilkay" }],
  creator: "Deniz İlkay",
  publisher: siteConfig.name,
  category: "productivity",
  keywords: [...siteConfig.keywords],
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: siteConfig.name,
    title: "Local CV Builder — CV’n öne çıksın, verilerin sende kalsın",
    description: siteConfig.description,
    locale: siteConfig.locale,
    alternateLocale: siteConfig.alternateLocale,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Local CV Builder ürün önizlemesi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Local CV Builder — ATS Uyumlu CV Oluşturucu",
    description: siteConfig.description,
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { address: false, email: false, telephone: false },
  referrer: "strict-origin-when-cross-origin",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#153f34",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
