import type { Metadata } from "next";
import JobFilters from "@/components/JobFilters";
import { fetchAllJobs, SOURCES } from "@/lib/jobs";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300; // home job list refreshes at most 5 min after a new job appears

export const metadata: Metadata = {
  title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
  description:
    "FreshHire lists only fresher-friendly jobs: junior remote jobs and internships worldwide. No '5 years of experience required'. Find your first job.",
  alternates: { canonical: SITE_URL + "/" },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams?: { type?: string; q?: string };
}) {
  const jobs = await fetchAllJobs();
  const sources = SOURCES.map((s) => s.name).join(", ");

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>
            Your first job <span>starts here.</span>
          </h1>
          <p>
            FreshHire lists only fresher-friendly jobs — junior remote roles and
            internships from around the world. No &ldquo;5 years of experience
            required&rdquo;. If you are just starting out, these jobs are for you.
          </p>
          <div className="hero-stats">
            <span>
              <b>{jobs.length}</b> fresher-friendly jobs live now
            </span>
            <span>
              Sources: {sources}
            </span>
            <span>Updated every 5 minutes</span>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 24 }}>
        <JobFilters
          jobs={jobs}
          initialType={searchParams?.type}
          initialQuery={searchParams?.q}
        />
        <p className="source-note" style={{ paddingBottom: 32 }}>
          Jobs are aggregated from public job boards ({sources}) and link to the
          original posting — you always apply on the source site. FreshHire never
          charges job seekers.
        </p>
      </div>
    </>
  );
}
