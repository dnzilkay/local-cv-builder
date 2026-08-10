import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteConfig.name,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f2eb",
    theme_color: "#153f34",
    lang: "tr",
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "CV’lerim", short_name: "CV’lerim", description: "Bu cihazdaki CV kayıtlarını aç", url: "/resumes" },
      { name: "CV şablonları", short_name: "Şablonlar", description: "CV tasarımlarını önizle", url: "/templates" },
    ],
  };
}
