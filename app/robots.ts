import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // "/app" alone would also block "/apps" (rules match by prefix), so the
      // teacher web app is listed as its exact path plus everything under it.
      disallow: ["/account", "/app$", "/app/"],
    },
    sitemap: "https://www.khuncool.com/sitemap.xml",
  };
}
