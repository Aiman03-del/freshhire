"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import JobCard from "@/components/JobCard";
import { CATEGORIES, locationsOf, type Job, type JobType } from "@/lib/jobs";

const TYPE_PILLS: ("All" | JobType | "Remote")[] = [
  "All",
  "Remote",
  "Internship",
  "Full-time",
  "Part-time",
  "Contract",
  "Freelance",
];

const PAGE_SIZE = 10;

function pageNumbers(current: number, total: number): (number | "\u2026")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, 2, total - 1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "\u2026")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push("\u2026");
    out.push(sorted[i]);
  }
  return out;
}

export default function JobFilters({
  jobs,
  initialType,
  initialQuery,
}: {
  jobs: Job[];
  initialType?: string;
  initialQuery?: string;
}) {
  const validType = (TYPE_PILLS as string[]).includes(initialType ?? "")
    ? (initialType as (typeof TYPE_PILLS)[number])
    : "All";
  const [query, setQuery] = useState(initialQuery ?? "");
  const [type, setType] = useState<(typeof TYPE_PILLS)[number]>(validType);
  const [category, setCategory] = useState("All");
  const [location, setLocation] = useState("All");
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  // 10 jobs per page; page 1 is the latest 10 (jobs arrive newest-first).
  // Picking a category (or any filter) shows that category's jobs, paged.
  const isFiltering =
    query.trim() !== "" || type !== "All" || category !== "All" || location !== "All";
  useEffect(() => {
    setPage(1);
  }, [query, type, category, location]);

  function goToPage(n: number) {
    setPage(n);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const locations = useMemo(() => locationsOf(jobs), [jobs]);
  const categories = useMemo(() => {
    const present = new Set(jobs.map((j) => j.category));
    return [...CATEGORIES].filter((c) => present.has(c));
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (q && !`${j.title} ${j.company} ${j.category}`.toLowerCase().includes(q)) return false;
      if (type === "Remote" && !j.remote) return false;
      if (type !== "All" && type !== "Remote" && j.type !== type) return false;
      if (category !== "All" && j.category !== category) return false;
      if (location !== "All") {
        if (location === "Bangladesh") {
          if (!/bangladesh|dhaka|chattogram|chittagong/i.test(j.location)) return false;
        } else if (location === "Remote — Worldwide") {
          if (!j.remote) return false;
        } else if (!j.location.toLowerCase().includes(location.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [jobs, query, type, category, location]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const end = Math.min(currentPage * PAGE_SIZE, filtered.length);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <div className="search-bar" role="search">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search job title or company…"
          aria-label="Search jobs"
        />
        <button type="button" className="btn btn-primary" aria-label="Search">
          <Search size={18} />
          <span className="search-btn-label">Search</span>
        </button>
      </div>

      <div className="filters" aria-label="Job filters">
        {TYPE_PILLS.map((p) => (
          <button
            key={p}
            type="button"
            className={`pill ${type === p ? "active" : ""}`}
            onClick={() => setType(p)}
            aria-pressed={type === p}
          >
            {p}
          </button>
        ))}
        <select
          className="filter-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by location"
        >
          <option value="All">All locations</option>
          <option value="Remote — Worldwide">Remote — Worldwide</option>
          <option value="Bangladesh">Bangladesh</option>
          {locations
            .filter((l) => !/remote/i.test(l))
            .slice(0, 14)
            .map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
        </select>
      </div>

      <p className="results-line">
        Showing <b>{start === 0 ? 0 : `${start}–${end}`}</b> of{" "}
        <b>{filtered.length}</b> fresher-friendly jobs
        {location === "Bangladesh" && filtered.length === 0
          ? " — no Bangladesh-based jobs in the live feed right now; most listings are remote / worldwide."
          : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h2>No jobs match those filters</h2>
          <p>Try a different search, or clear the category and location filters.</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => {
              setQuery("");
              setType("All");
              setCategory("All");
              setLocation("All");
            }}
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="job-list" ref={listRef}>
            {visible.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Job pages">
              <button
                type="button"
                className="page-btn"
                disabled={currentPage === 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                ← Prev
              </button>
              {pageNumbers(currentPage, totalPages).map((n, i) =>
                n === "\u2026" ? (
                  <span key={`gap-${i}`} className="page-gap">
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    className={`page-btn ${n === currentPage ? "active" : ""}`}
                    aria-current={n === currentPage ? "page" : undefined}
                    onClick={() => goToPage(n)}
                  >
                    {n}
                  </button>
                )
              )}
              <button
                type="button"
                className="page-btn"
                disabled={currentPage === totalPages}
                onClick={() => goToPage(currentPage + 1)}
              >
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
