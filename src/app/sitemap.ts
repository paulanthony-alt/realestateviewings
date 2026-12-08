import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { portfolio } from "@/content/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const pages = ["", "/work", "/process", "/pricing", "/faq", "/about", "/contact", "/privacy", "/terms"];
  return [
    ...pages.map((p) => ({
      url: `${base}${p}`,
      changeFrequency: "monthly" as const,
      priority: p === "" ? 1 : p === "/work" || p === "/pricing" ? 0.8 : 0.5,
    })),
    ...portfolio.map((f) => ({ url: `${base}/work/${f.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
