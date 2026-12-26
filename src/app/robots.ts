import type { MetadataRoute } from "next";
import { absoluteUrl, indexableSite } from "@/lib/seo/public-seo";
import { privatePathRoots } from "@/lib/seo/private-paths.mjs";

export default function robots(): MetadataRoute.Robots {
  if (!indexableSite()) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: privatePathRoots.flatMap(path => ["/" + path + "$", "/" + path + "/"]) }, sitemap: absoluteUrl("/sitemap.xml") };
}
