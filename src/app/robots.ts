import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://repoviz.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/design-preview", "/loading-preview", "/graph-demo"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}