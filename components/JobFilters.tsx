"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import JobCard from "@/components/JobCard";
import {
  CATEGORIES,
  locationsOf,
  matchesDatePosted,
  matchesSalary,
  sortJobs,
  type DatePostedFilter,
  type Job,
  type JobSort,
  type JobType,
} from "@/lib/jobs";

const TYPE_PILLS: ("All" | JobType | "Remote")[] = [
  "All",
  "Remote",
  "Internship",
  "Full-time",
  "Part-time",
  "Contract",
  "Freelance",
];

const DATE_OPTIONS: { value: DatePostedFilter; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const MIN_SALARY_OPTIONS = [
  { value: "", label: "Any salary" },
  { value: "20000", label: "Min $20k / year" },
  { value: "30000", label: "Min $30k / year" },
  { value: "40000", label: "Min $40k / year" },
  { value: "50000", label: "Min $50k / year" },
  { value: "60000", label: "Min $60k / year" },
  { value: "80000", label: "Min $80k / year" },
  { value: "100000", label: "Min $100k / year" },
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
  const [datePosted, setDatePosted] = useState<DatePostedFilter>("any");
  const [hasSalaryOnly, setHasSalaryOnly] = useState(false);
  const [minSalary, setMinSalary] = useState("");
  const [sort, setSort] = useState<JobSort>("newest");
  const [tag, setTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  // 10 jobs per page; page 1 is the latest 10 (jobs arrive newest-first).
  // Picking a category (or any filter) shows that category's jobs, paged.
  const isFiltering =
    query.trim() !== "" ||
    type !== "All" ||
    category !== "All" ||
    location !== "All" ||
    datePosted !== "any" ||
    hasSalaryOnly ||
    minSalary !== "" ||
    tag !== null;
  useEffect(() => {
    setPage(1);
  }, [query, type, category, location, datePosted, hasSalaryOnly, minSalary, tag]);

  function goToPage(n: number) {
    setPage(n);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearAllFilters() {
    setQuery("");
    setType("All");
    setCategory("All");
    setLocation("All");
    setDatePosted("any");
    setHasSalaryOnly(false);
    setMinSalary("");
    setSort("newest");
    setTag(null);
  }

  function handleTagClick(t: string) {
    setTag(t);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const locations = useMemo(() => locationsOf(jobs), [jobs]);
  const categories = useMemo(() => {
    const present = new Set(jobs.map((j) => j.category));
    return [...CATEGORIES].filter((c) => present.has(c));
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minSalaryUsd = minSalary === "" ? null : Number(minSalary);
    const matched = jobs.filter((j) => {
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
      if (!matchesDatePosted(j, datePosted)) return false;
      if (!matchesSalary(j, { hasSalaryOnly, minSalaryUsd })) return false;
      if (tag !== null) {
        const wanted = tag.toLowerCase();
        const inTags = j.tags.some((t) => t.toLowerCase() === wanted);
        if (j.category.toLowerCase() !== wanted && !inTags) return false;
      }
      return true;
    });
    return sortJobs(matched, sort);
  }, [jobs, query, type, category, location, datePosted, hasSalaryOnly, minSalary, sort, tag]);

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
        <select
          className="filter-select"
          value={datePosted}
          onChange={(e) => setDatePosted(e.target.value as DatePostedFilter)}
          aria-label="Filter by date posted"
        >
          {DATE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={minSalary}
          onChange={(e) => setMinSalary(e.target.value)}
          aria-label="Filter by minimum salary"
        >
          {MIN_SALARY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`pill ${hasSalaryOnly ? "active" : ""}`}
          onClick={() => setHasSalaryOnly((v) => !v)}
          aria-pressed={hasSalaryOnly}
          title="Only show jobs that list a salary"
        >
          Has salary
        </button>
        <select
          className="filter-select"
          value={sort}
          onChange={(e) => setSort(e.target.value as JobSort)}
          aria-label="Sort jobs"
        >
          <option value="newest">Newest first</option>
          <option value="salary-desc">Salary: high → low</option>
        </select>
      </div>

      {tag !== null && (
        <div className="filters" style={{ marginTop: 8 }} aria-label="Active tag filter">
          <span style={{ fontSize: 14, color: "var(--muted)" }}>Tag:</span>
          <button
            type="button"
            className="pill active"
            onClick={() => setTag(null)}
            title="Remove tag filter"
          >
            {tag} <X size={13} style={{ verticalAlign: "-2px" }} />
          </button>
        </div>
      )}

      <p className="results-line">
        Showing <b>{start === 0 ? 0 : `${start}–${end}`}</b> of{" "}
        <b>{filtered.length}</b> fresher-friendly jobs
        {location === "Bangladesh" && filtered.length === 0
          ? " — no Bangladesh-based jobs in the live feed right now; most listings are remote / worldwide."
          : ""}
        {sort === "salary-desc" && filtered.length > 0
          ? " — sorted by salary, highest first (jobs without salary listed last)."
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
            onClick={clearAllFilters}
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="job-list" ref={listRef}>
            {visible.map((j) => (
              <JobCard key={j.id} job={j} onTagClick={handleTagClick} />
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
