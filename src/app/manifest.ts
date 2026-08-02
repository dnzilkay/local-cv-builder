import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Local CV Builder",
    short_name: "LocalCV",
    description: "Yerel ve ATS odaklı CV oluşturucu · Local, ATS-focused resume builder.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f1ea",
    theme_color: "#173f35",
    lang: "tr",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
