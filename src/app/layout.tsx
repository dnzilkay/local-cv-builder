import type { Metadata } from "next";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Local CV Builder",
    template: "%s · Local CV Builder",
  },
  description: "Yerel ve ATS odaklı açık kaynak CV oluşturucu · Local, ATS-focused open-source resume builder.",
  applicationName: "Local CV Builder",
  manifest: "/manifest.webmanifest",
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
