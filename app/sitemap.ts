import type { MetadataRoute } from "next";
import { fetchAllJobs } from "@/lib/jobs";
import { ARTICLES } from "@/data/articles";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const jobs = await fetchAllJobs();
  const jobUrls: MetadataRoute.Sitemap = jobs.slice(0, 500).map((j) => ({
    url: `${SITE_URL}/job/${j.id}`,
    lastModified: j.postedAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  const articleUrls: MetadataRoute.Sitemap = ARTICLES.map((a) => ({
    url: `${SITE_URL}/blog/${a.slug}`,
    lastModified: new Date(a.date),
    changeFrequency: "monthly",
    priority: 0.6,
  }));
  return [
    { url: SITE_URL + "/", lastModified: new Date(), changeFrequency: "hourly", priority: 1 },
    { url: SITE_URL + "/about", lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: SITE_URL + "/blog", lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
    ...articleUrls,
    { url: SITE_URL + "/post-a-job", lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: SITE_URL + "/contact", lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: SITE_URL + "/privacy", lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: SITE_URL + "/terms", lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    ...jobUrls,
  ];
}
