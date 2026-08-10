import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const updatedAt = new Date();

  return [
    { url: new URL("/", siteUrl).toString(), lastModified: updatedAt, changeFrequency: "weekly", priority: 1 },
    { url: new URL("/templates", siteUrl).toString(), lastModified: updatedAt, changeFrequency: "monthly", priority: 0.8 },
    { url: new URL("/privacy", siteUrl).toString(), lastModified: updatedAt, changeFrequency: "yearly", priority: 0.4 },
  ];
}
