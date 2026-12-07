/**
 * FreshHire job data layer.
 *
 * Jobs come ONLY from free, no-key public job APIs, fetched live from this
 * server at request time (revalidated every 5 minutes). Nothing is invented:
 * every listing keeps its original title, company and apply link.
 *
 * Sources (all verified live):
 *  - Arbeitnow  — https://www.arbeitnow.com/api/job-board-api
 *  - RemoteOK   — https://remoteok.com/api
 *  - Jobicy     — https://jobicy.com/api/v2/remote-jobs (cursor pagination)
 *  - Remotive   — https://remotive.com/api/remote-jobs
 *  - The Muse  — https://www.themuse.com/api/public/jobs (free, no key;
 *    500 req/hour anonymous; server-side level=Entry Level filter)
 *  - Himalayas — https://himalayas.app/jobs/api (free, no key; remote jobs)
 *
 * Date honesty: a job whose source gives no posted date keeps
 * postedAtUnknown = true and is NEVER treated as fresh — it is excluded
 * from date filters, never expires (it cannot be proven old), sorts last,
 * and the card shows "Date not listed". postedAt still carries a string
 * (the fetch time) only so sitemap / JSON-LD / alert code that expects a
 * string keeps working; nothing date-sensitive reads it without checking
 * postedAtUnknown first.
 *
 * Expiry: jobs with a known posted date older than MAX_JOB_AGE_DAYS
 * (60 days) are dropped from the feed entirely.
 *
 * Salary: salaryMinUsd / salaryMaxUsd are the annualized USD equivalent
 * of a job's pay when it can be derived, else null. Display strings
 * (job.salary) are untouched; only the numeric fields drive the salary
 * filter and salary sort. Non-USD/EUR/GBP pay is left null rather than
 * converted at a guessed rate.
 *
 * A job is "fresher-friendly" only if it signals junior / intern /
 * entry-level / graduate / trainee in its title, level, or description —
 * and it is dropped if it asks for senior level or 3+ years of experience.
 */

export type JobType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Internship"
  | "Freelance";

export interface Job {
  id: string;
  source:
    | "Arbeitnow"
    | "RemoteOK"
    | "Jobicy"
    | "Remotive"
    | "The Muse"
    | "Himalayas"
    | "FreshHire";
  title: string;
  company: string;
  location: string;
  remote: boolean;
  type: JobType;
  category: string;
  salary: string | null;
  /** Annualized USD pay when it can be derived from the source, else null. */
  salaryMinUsd: number | null;
  salaryMaxUsd: number | null;
  postedAt: string; // ISO date when known; fetch time when unknown (see header)
  /** True when the source gave no posted date — never fake freshness. */
  postedAtUnknown: boolean;
  url: string; // original apply link
  descriptionHtml: string;
  excerpt: string;
  tags: string[];
  /** Employer-posted jobs only: the company's public links. */
  companyLinks?: { website?: string | null; github?: string | null; linkedin?: string | null };
}

export const SOURCES = [
  { name: "Arbeitnow", url: "https://www.arbeitnow.com" },
  { name: "RemoteOK", url: "https://remoteok.com" },
  { name: "Jobicy", url: "https://jobicy.com" },
  { name: "Remotive", url: "https://remotive.com" },
  { name: "The Muse", url: "https://www.themuse.com" },
  { name: "Himalayas", url: "https://himalayas.app" },
] as const;

/** Jobs with a known posted date older than this are dropped from the feed. */
export const MAX_JOB_AGE_DAYS = 60;

export const CATEGORIES = [
  "Software Development",
  "Design",
  "Marketing",
  "Data & Analytics",
  "Customer Support",
  "Sales",
  "Writing",
  "Finance",
  "People & HR",
  "Product",
  "Other",
] as const;

const FRESH_TITLE =
  /\b(junior|intern|internship|entry[- ]?level|graduate|trainee|associate|apprentice|fresher|beginner|jr\.?)\b/i;
const STRONG_FRESH = /^(junior|intern|entry|graduate|trainee|apprentice)\b/i;
const SENIOR_TITLE =
  /\b(senior|staff|lead|principal|head of|manager|director|architect|vp|chief|sr\.?)\b/i;
const FRESH_DESCRIPTION =
  /(no experience|without experience|entry[- ]level|0[- ]?1 year|fresh graduate|career starter|first job|no prior experience)/i;
const SENIOR_REQUIREMENT =
  /(minimum|at least|require[sd]?|must have|need)[^.]{0,80}?([3-9]|10)\+?\s*years?/i;

function isFresherFriendly(title: string, level: string, description: string): boolean {
  const t = title || "";
  const strong = STRONG_FRESH.test(t.trim());
  const fresh =
    FRESH_TITLE.test(t) ||
    /^(entry|junior|intern)/i.test(level || "") ||
    FRESH_DESCRIPTION.test(description || "");
  if (!fresh) return false;
  if (SENIOR_TITLE.test(t) && !strong) return false;
  if (SENIOR_REQUIREMENT.test(description || "")) return false;
  return true;
}

function mapCategory(text: string): string {
  const s = (text || "").toLowerCase();
  if (/design|ux|ui|graphic|figma/.test(s)) return "Design";
  if (/data|analyst|analytics|machine learning|ai\b/.test(s)) return "Data & Analytics";
  if (/marketing|seo|social media|content|growth/.test(s)) return "Marketing";
  if (/support|customer|help ?desk|success/.test(s)) return "Customer Support";
  if (/sales|business development|account executive/.test(s)) return "Sales";
  if (/writer|writing|copywriter|editor/.test(s)) return "Writing";
  if (/financ|account|bookkeep/.test(s)) return "Finance";
  if (/recruit|people|human resources|\bhr\b/.test(s)) return "People & HR";
  if (/product/.test(s)) return "Product";
  if (/dev|engineer|software|programmer|frontend|backend|full[- ]?stack|mobile|web/.test(s))
    return "Software Development";
  return "Other";
}

function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String).slice(0, 8);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw.replace(/'/g, '"'));
      if (Array.isArray(parsed)) return parsed.map(String).slice(0, 8);
    } catch {
      // fall through
    }
    return raw
      .replace(/[\[\]']/g, "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

function decodeHtmlEntities(s: string): string {
  let out = s || "";
  for (let i = 0; i < 3; i++) {
    const prev = out;
    out = out
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
        const c = parseInt(h, 16);
        return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : "";
      })
      .replace(/&#(\d+);/g, (_, d) => {
        const c = parseInt(d, 10);
        return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : "";
      })
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");
    if (out === prev) break;
  }
  return out;
}

export function stripHtml(html: string): string {
  // Decode FIRST, then strip tags: an encoded "&lt;img ...&gt;" must be
  // treated as a tag and removed, never decoded into live markup later.
  return decodeHtmlEntities(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Escape plain text for safe insertion into HTML. */
export function escapeHtmlText(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** True only for http(s) URLs — rejects javascript:, data:, mailto:, etc. */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "em", "b", "i", "u", "ul", "ol", "li",
  "a", "h2", "h3", "h4", "blockquote", "code", "pre", "span",
]);

/**
 * Allowlist sanitizer for description HTML from job boards.
 * Decodes entities first (so "&lt;img ...&gt;" becomes a tag and is then
 * removed), keeps only safe tags, drops every attribute except a validated
 * http(s)/mailto/# href on <a> — so all on* handlers, quoted, single-quoted
 * or unquoted, are gone along with the attributes. Text is re-escaped, so
 * running it twice changes nothing.
 */
export function sanitizeHtml(html: string): string {
  // Drop script/style blocks with their content — the code inside must
  // never survive as page text.
  const decoded = decodeHtmlEntities(html || "").replace(
    /<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ""
  );
  let out = "";
  const re = /(<[^>]*>)|([^<]+)|(<)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(decoded)) !== null) {
    if (m[2] !== undefined) {
      out += escapeHtmlText(m[2]);
      continue;
    }
    if (m[3] !== undefined) {
      // A lone "<" with no tag after it — keep it as escaped text.
      out += "&lt;";
      continue;
    }
    const tag = m[1];
    const nameMatch = /^<\/?([a-zA-Z][a-zA-Z0-9]*)/.exec(tag);
    if (!nameMatch) {
      // Not a real tag ("< 3", "< b and c >") — keep it as escaped text.
      out += escapeHtmlText(tag);
      continue;
    }
    const name = nameMatch[1].toLowerCase();
    if (!ALLOWED_TAGS.has(name)) continue; // drops img/svg/video/script/...
    if (/^<\s*\//.test(tag)) {
      out += `</${name}>`;
      continue;
    }
    if (name === "a") {
      const hrefMatch = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
      const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "") : "";
      const safe =
        /^https?:\/\//i.test(href) || href.startsWith("mailto:") || href.startsWith("#");
      out += safe && href ? `<a href="${escapeHtmlText(href)}">` : "<a>";
      continue;
    }
    out += name === "br" ? "<br>" : `<${name}>`;
  }
  return out;
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (!then) return "";
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return days === 1 ? "Yesterday" : `${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

/** True when the job has a known posted date and it is older than the limit. */
export function isExpired(job: Job, now = Date.now()): boolean {
  if (job.postedAtUnknown) return false; // cannot be proven old — keep it
  const then = new Date(job.postedAt).getTime();
  if (!then) return false;
  return now - then > MAX_JOB_AGE_DAYS * 24 * 3600 * 1000;
}

export type DatePostedFilter = "any" | "today" | "7d" | "30d";

/**
 * Date filter. Windows are rolling 24h multiples from now ("Today" = last
 * 24h). Jobs with an unknown posted date are EXCLUDED whenever a date
 * filter is active — they must never pose as fresh.
 */
export function matchesDatePosted(
  job: Job,
  filter: DatePostedFilter,
  now = Date.now()
): boolean {
  if (filter === "any") return true;
  if (job.postedAtUnknown) return false;
  const then = new Date(job.postedAt).getTime();
  if (!then) return false;
  const ageMs = now - then;
  if (ageMs < 0) return false; // future-dated data is not trusted either
  if (filter === "today") return ageMs <= 24 * 3600 * 1000;
  if (filter === "7d") return ageMs <= 7 * 24 * 3600 * 1000;
  return ageMs <= 30 * 24 * 3600 * 1000;
}

/** The single salary figure a job is ranked/filtered on: its max, else min. */
export function jobSalaryValue(job: Job): number | null {
  return job.salaryMaxUsd ?? job.salaryMinUsd ?? null;
}

/** "Has salary" = a numeric USD figure could be derived from the source. */
export function hasSalary(job: Job): boolean {
  return jobSalaryValue(job) !== null;
}

/**
 * Salary filter. minSalaryUsd: the job passes when its top-of-range pay
 * reaches the threshold (a "$40k–$60k" job passes a $50k minimum). Jobs
 * with no numeric salary fail only when a salary filter is actually set.
 */
export function matchesSalary(
  job: Job,
  opts: { hasSalaryOnly: boolean; minSalaryUsd: number | null }
): boolean {
  const value = jobSalaryValue(job);
  if (opts.hasSalaryOnly && value === null) return false;
  if (opts.minSalaryUsd !== null && (value === null || value < opts.minSalaryUsd)) return false;
  return true;
}

export type JobSort = "newest" | "salary-desc";

/** Newest first; unknown-date jobs always sort last (never fake-fresh). */
export function compareNewest(a: Job, b: Job): number {
  if (a.postedAtUnknown && b.postedAtUnknown) return 0;
  if (a.postedAtUnknown) return 1;
  if (b.postedAtUnknown) return -1;
  return +new Date(b.postedAt) - +new Date(a.postedAt);
}

export function sortJobs(jobs: Job[], sort: JobSort): Job[] {
  const out = [...jobs];
  if (sort === "salary-desc") {
    // Highest pay first; no-salary jobs last, newest-first within each group.
    out.sort((a, b) => {
      const va = jobSalaryValue(a);
      const vb = jobSalaryValue(b);
      if (va === null && vb === null) return compareNewest(a, b);
      if (va === null) return 1;
      if (vb === null) return -1;
      if (vb !== va) return vb - va;
      return compareNewest(a, b);
    });
    return out;
  }
  out.sort(compareNewest);
  return out;
}

// ---------------------------------------------------------------------------
// Salary parsing — display strings stay untouched; only these numeric
// fields drive the salary filter and salary sort.
// ---------------------------------------------------------------------------

/** Approximate conversion rates used for salary comparison (2026). */
const USD_PER = { USD: 1, EUR: 1.08, GBP: 1.27 } as const;

/** Normalize a numeric amount + pay period to an annual USD figure. */
export function annualizeSalary(
  amount: number | null | undefined,
  period: string | undefined,
  currency: string | undefined
): number | null {
  if (!amount || amount <= 0) return null;
  const cur = (currency || "USD").toUpperCase();
  const rate = (USD_PER as Record<string, number>)[cur];
  if (rate === undefined) return null; // unknown currency — never guess
  const p = (period || "yearly").toLowerCase();
  let yearly = amount;
  if (/month/.test(p)) yearly = amount * 12;
  else if (/week/.test(p)) yearly = amount * 52;
  else if (/day/.test(p)) yearly = amount * 260;
  else if (/hour/.test(p)) yearly = amount * 2080;
  return Math.round(yearly * rate);
}

/**
 * Parse a free-text salary ("$50,000 – $70,000 / year", "From €40k / month",
 * "£30k", "$25 / hour") into annualized USD min/max. Returns nulls when
 * nothing parseable is found or the currency cannot be converted.
 * Rules: "k" = ×1,000; ranges take the first two numbers; a period word
 * (month/week/day/hour) annualizes the figures; USD/EUR/GBP only.
 */
export function parseSalaryString(
  text: string | null | undefined
): { min: number | null; max: number | null } {
  const none = { min: null, max: null };
  if (!text) return none;
  const s = text.replace(/,/g, "");
  // No currency marker at all (e.g. "50000" or "৳40,000") means the
  // currency is unknown — never assume USD for an unmarked figure.
  let currency: string | null = null;
  if (/\$/.test(s) || /USD/i.test(s)) currency = "USD";
  else if (/€/.test(s) || /EUR/i.test(s)) currency = "EUR";
  else if (/£/.test(s) || /GBP/i.test(s)) currency = "GBP";
  if (!currency) return none;
  const period = /month/i.test(s)
    ? "monthly"
    : /week/i.test(s)
      ? "weekly"
      : /day/i.test(s)
        ? "daily"
        : /hour/i.test(s)
          ? "hourly"
          : "yearly";
  // Numbers with an optional "k" suffix. A number counts only if it carries
  // its own currency symbol ("$80k", "€40k") or follows an already-accepted
  // number as the top of a range ("$50,000 – 70,000"). This keeps stray
  // figures such as "401k" (a retirement plan, not pay) out of the salary.
  const nums: number[] = [];
  let firstWasK = false;
  const re = /([$€£])?\s*(\d+(?:\.\d+)?)\s*(k)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    if (!m[1] && nums.length === 0) continue;
    // A bare "401k" (retirement plan) is not pay: a "k" figure without its
    // own currency symbol counts only as the top of a "$50k – 70k" range.
    if (m[3] && !m[1] && !(nums.length === 1 && firstWasK)) continue;
    let n = parseFloat(m[2]);
    if (m[3]) n *= 1000;
    if (nums.length === 0) firstWasK = Boolean(m[3]);
    nums.push(n);
    if (nums.length >= 2) break;
  }
  if (nums.length === 0) return none;
  // Annualize first, then drop implausible figures: an hourly "$25" is
  // real pay ($52,000/yr) but a stray "2" is not, so the plausibility cut
  // applies to the annualized figure, never the raw number.
  const annualized = nums
    .map((n) => annualizeSalary(n, period, currency))
    .filter((n): n is number => n !== null && n >= 1000);
  if (annualized.length === 0) return none;
  const min = annualized[0];
  let max = annualized.length > 1 ? annualized[1] : null;
  if (max !== null && max < min) max = null; // stray figure, not a range top
  return { min, max };
}

function normalizeType(raw: string | string[] | undefined, title: string): JobType {
  const s = (Array.isArray(raw) ? raw.join(" ") : raw || "").toLowerCase();
  const t = title.toLowerCase();
  if (/intern/.test(s) || /intern/.test(t)) return "Internship";
  if (/part[- ]?time/.test(s)) return "Part-time";
  if (/contract/.test(s)) return "Contract";
  if (/freelance/.test(s)) return "Freelance";
  return "Full-time";
}

function money(n: number | undefined, currency = "USD"): string {
  if (!n) return "";
  const sym = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency + " ";
  return `${sym}${Math.round(n).toLocaleString("en-US")}`;
}

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "FreshHire/1.0 (job board)", ...headers },
      signal: ctrl.signal,
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function fromArbeitnow(data: unknown): Job[] {
  const rows = ((data as { data?: unknown[] })?.data ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const remote = String(r.remote ?? "").toLowerCase() === "true";
    const url = String(r.url ?? "");
    if (!url) continue;
    out.push({
      id: `arbeitnow-${String(r.slug ?? title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80)}`,
      source: "Arbeitnow",
      title,
      company: String(r.company_name ?? "Unknown company"),
      location: remote ? "Remote" : String(r.location ?? "Not specified"),
      remote,
      type: normalizeType(parseTags(r.job_types).join(" "), title),
      category: mapCategory(`${title} ${parseTags(r.tags).join(" ")}`),
      salary: null,
      salaryMinUsd: null,
      salaryMaxUsd: null,
      postedAt: r.created_at
        ? new Date(Number(r.created_at) * 1000).toISOString()
        : new Date().toISOString(),
      postedAtUnknown: !r.created_at,
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.tags),
    });
  }
  return out;
}

function fromRemoteOK(data: unknown): Job[] {
  const rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    if (!r.id || !r.position) continue; // skips the legal-notice first item
    const title = String(r.position ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const url = String(r.apply_url ?? r.url ?? "");
    if (!url) continue;
    const min = typeof r.salary_min === "number" ? r.salary_min : 0;
    const max = typeof r.salary_max === "number" ? r.salary_max : 0;
    const salary = min && max ? `${money(min)} – ${money(max)} / year` : min ? `From ${money(min)} / year` : null;
    out.push({
      id: `remoteok-${String(r.id)}`,
      source: "RemoteOK",
      title,
      company: String(r.company ?? "Unknown company"),
      location: String(r.location ?? "Remote"),
      remote: true,
      type: normalizeType(undefined, title),
      category: mapCategory(`${title} ${(Array.isArray(r.tags) ? r.tags.join(" ") : "")}`),
      salary,
      salaryMinUsd: min ? annualizeSalary(min, "yearly", "USD") : null,
      salaryMaxUsd: max ? annualizeSalary(max, "yearly", "USD") : null,
      postedAt: r.date ? new Date(String(r.date)).toISOString() : new Date().toISOString(),
      postedAtUnknown: !r.date,
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: Array.isArray(r.tags) ? (r.tags as string[]).slice(0, 8) : [],
    });
  }
  return out;
}

function fromJobicy(data: unknown): Job[] {
  const rows = ((data as { jobs?: unknown[] })?.jobs ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.jobTitle ?? "");
    const description = stripHtml(String(r.jobDescription ?? r.jobExcerpt ?? ""));
    if (!isFresherFriendly(title, String(r.jobLevel ?? ""), description)) continue;
    const url = String(r.url ?? "");
    if (!url) continue;
    const sMin = typeof r.salaryMin === "number" ? r.salaryMin : undefined;
    const sMax = typeof r.salaryMax === "number" ? r.salaryMax : undefined;
    const cur = String(r.salaryCurrency ?? "USD");
    const period = String(r.salaryPeriod ?? "yearly");
    const salary =
      sMin && sMax
        ? `${money(sMin, cur)} – ${money(sMax, cur)} / ${period === "yearly" ? "year" : period}`
        : sMin
          ? `From ${money(sMin, cur)} / ${period === "yearly" ? "year" : period}`
          : null;
    out.push({
      id: `jobicy-${String(r.id)}`,
      source: "Jobicy",
      title,
      company: String(r.companyName ?? "Unknown company"),
      location: String(r.jobGeo ?? "Remote"),
      remote: true,
      type: normalizeType(parseTags(r.jobType).join(" "), title),
      category: mapCategory(`${title} ${parseTags(r.jobIndustry).join(" ")}`),
      salary,
      salaryMinUsd: annualizeSalary(sMin, period, cur),
      salaryMaxUsd: annualizeSalary(sMax, period, cur),
      postedAt: r.pubDate ? new Date(String(r.pubDate)).toISOString() : new Date().toISOString(),
      postedAtUnknown: !r.pubDate,
      url,
      descriptionHtml: sanitizeHtml(String(r.jobDescription ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.jobIndustry),
    });
  }
  return out;
}

function fromRemotive(data: unknown): Job[] {
  const rows = ((data as { jobs?: unknown[] })?.jobs ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const url = String(r.url ?? "");
    if (!url) continue;
    const parsedSalary = parseSalaryString(typeof r.salary === "string" ? r.salary : null);
    out.push({
      id: `remotive-${String(r.id)}`,
      source: "Remotive",
      title,
      company: String(r.company_name ?? "Unknown company"),
      location: String(r.candidate_required_location ?? "Remote"),
      remote: true,
      type: normalizeType(String(r.job_type ?? ""), title),
      category: mapCategory(`${title} ${String(r.category ?? "")}`),
      salary: typeof r.salary === "string" && r.salary ? r.salary : null,
      salaryMinUsd: parsedSalary.min,
      salaryMaxUsd: parsedSalary.max,
      postedAt: r.publication_date
        ? new Date(String(r.publication_date)).toISOString()
        : new Date().toISOString(),
      postedAtUnknown: !r.publication_date,
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.tags),
    });
  }
  return out;
}

export function fromTheMuse(data: unknown): Job[] {
  // Shape: { results: [{ id, name, company: {name}, locations: [{name}],
  //   levels: [{name}], categories: [{name}], tags: [{name}],
  //   publication_date, refs: { landing_page }, contents }] }
  const rows = ((data as { results?: unknown[] })?.results ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.name ?? "");
    const description = stripHtml(String(r.contents ?? ""));
    // The request already filters server-side to level=Entry Level, so the
    // level is the fresher signal; still drop anything demanding 3+ years.
    if (SENIOR_REQUIREMENT.test(description || "")) continue;
    if (!isFresherFriendly(title, "", description)) {
      // Trust the Entry Level tag when the title/description carry no
      // fresher keyword at all (e.g. plain "Software Engineer").
      const levels = Array.isArray(r.levels)
        ? (r.levels as Record<string, unknown>[]).map((l) => String(l.name ?? ""))
        : [];
      if (!levels.some((l) => /entry/i.test(l))) continue;
    }
    const landing =
      (r.refs as { landing_page?: unknown } | undefined)?.landing_page;
    const url = typeof landing === "string" && landing ? landing : String(r.id ? `https://www.themuse.com/jobs/${r.id}` : "");
    if (!url) continue;
    const locations = Array.isArray(r.locations)
      ? (r.locations as Record<string, unknown>[]).map((l) => String(l.name ?? "")).filter(Boolean)
      : [];
    const remote = locations.some((l) => /remote|flexible|anywhere/i.test(l));
    const tagNames = [
      ...(Array.isArray(r.tags)
        ? (r.tags as Record<string, unknown>[]).map((t) => String(t.name ?? "")).filter(Boolean)
        : []),
      ...(Array.isArray(r.categories)
        ? (r.categories as Record<string, unknown>[]).map((c) => String(c.name ?? "")).filter(Boolean)
        : []),
    ].slice(0, 8);
    const pub = typeof r.publication_date === "string" && r.publication_date ? r.publication_date : null;
    out.push({
      id: `themuse-${String(r.id)}`,
      source: "The Muse",
      title,
      company: String((r.company as { name?: unknown } | undefined)?.name ?? "Unknown company"),
      location: locations[0] ?? "Not specified",
      remote,
      type: normalizeType(undefined, title),
      category: mapCategory(`${title} ${tagNames.join(" ")}`),
      salary: null, // The Muse API exposes no salary fields
      salaryMinUsd: null,
      salaryMaxUsd: null,
      postedAt: pub ? new Date(pub).toISOString() : new Date().toISOString(),
      postedAtUnknown: !pub,
      url,
      descriptionHtml: sanitizeHtml(String(r.contents ?? "")),
      excerpt: description.slice(0, 180),
      tags: tagNames,
    });
  }
  return out;
}

export function fromHimalayas(data: unknown): Job[] {
  // Shape: { jobs: [{ title, excerpt, companyName, companySlug,
  //   employmentType, minSalary, maxSalary, salaryPeriod, currency,
  //   seniority: ["Entry-level"|"Junior"|...], locationRestrictions,
  //   categories, parentCategories, description, pubDate (unix s),
  //   applicationLink, guid }] }
  const rows = ((data as { jobs?: unknown[] })?.jobs ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const description = stripHtml(String(r.description ?? r.excerpt ?? ""));
    const seniority = Array.isArray(r.seniority) ? (r.seniority as string[]) : [];
    const freshSeniority = seniority.some((s) => /entry|junior|intern/i.test(s));
    const seniorOnly =
      seniority.length > 0 && seniority.every((s) => /mid|senior|executive|lead/i.test(s));
    if (seniorOnly) continue;
    if (!freshSeniority && !isFresherFriendly(title, "", description)) continue;
    if (SENIOR_TITLE.test(title) && !STRONG_FRESH.test(title.trim())) continue;
    if (SENIOR_REQUIREMENT.test(description || "")) continue;
    const url = String(r.applicationLink ?? r.guid ?? "");
    if (!url) continue;
    const locations = Array.isArray(r.locationRestrictions)
      ? (r.locationRestrictions as string[]).filter(Boolean)
      : [];
    const pub = typeof r.pubDate === "number" ? r.pubDate : null;
    const cur = typeof r.currency === "string" ? r.currency : "USD";
    const period = typeof r.salaryPeriod === "string" ? r.salaryPeriod : "annual";
    const minSal = typeof r.minSalary === "number" ? r.minSalary : null;
    const maxSal = typeof r.maxSalary === "number" ? r.maxSalary : null;
    const salary =
      minSal && maxSal
        ? `${money(minSal, cur)} – ${money(maxSal, cur)} / ${/month/i.test(period) ? "month" : /hour/i.test(period) ? "hour" : "year"}`
        : minSal
          ? `From ${money(minSal, cur)} / ${/month/i.test(period) ? "month" : /hour/i.test(period) ? "hour" : "year"}`
          : null;
    const tags = [
      ...(Array.isArray(r.parentCategories) ? (r.parentCategories as string[]) : []),
      ...(Array.isArray(r.categories) ? (r.categories as string[]).slice(0, 5) : []),
    ]
      .map((t) => String(t).replace(/-/g, " ").trim())
      .filter(Boolean)
      .slice(0, 8);
    out.push({
      id: `himalayas-${String(r.guid ?? r.applicationLink ?? title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80)}`,
      source: "Himalayas",
      title,
      company: String(r.companyName ?? "Unknown company"),
      location: locations[0] ?? "Remote",
      remote: locations.length === 0 || /remote|worldwide|anywhere/i.test(locations.join(" ")),
      type: normalizeType(String(r.employmentType ?? ""), title),
      category: mapCategory(
        `${title} ${(Array.isArray(r.parentCategories) ? (r.parentCategories as string[]).join(" ") : "")}`
      ),
      salary,
      salaryMinUsd: annualizeSalary(minSal, period, cur),
      salaryMaxUsd: annualizeSalary(maxSal, period, cur),
      postedAt: pub ? new Date(pub * 1000).toISOString() : new Date().toISOString(),
      postedAtUnknown: !pub,
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags,
    });
  }
  return out;
}

function cleanUrl(u: string): string {
  try {
    const parsed = new URL(u);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "").toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
}

/** Fetch + normalize + filter + dedupe all sources. Cached 1h by Next.js fetch. */
export async function fetchAllJobs(): Promise<Job[]> {
  const [arbeitnow, remoteok, remotive, jobicyP1, jobicyP2, jobicyP3, jobicyP4, museP0, museP1, museP2, museP3, museP4, himalayasP1] =
    await Promise.allSettled([
      fetchJson("https://www.arbeitnow.com/api/job-board-api"),
      fetchJson("https://remoteok.com/api"),
      fetchJson("https://remotive.com/api/remote-jobs"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&geo=worldwide"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&industry=software-development"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&industry=design"),
      // The Muse: server-side Entry Level filter, 20 jobs per page.
      fetchJson("https://www.themuse.com/api/public/jobs?page=0&level=Entry%20Level"),
      fetchJson("https://www.themuse.com/api/public/jobs?page=1&level=Entry%20Level"),
      fetchJson("https://www.themuse.com/api/public/jobs?page=2&level=Entry%20Level"),
      fetchJson("https://www.themuse.com/api/public/jobs?page=3&level=Entry%20Level"),
      fetchJson("https://www.themuse.com/api/public/jobs?page=4&level=Entry%20Level"),
      // Himalayas caps at 20 jobs per call; extra pages come via cursor below.
      fetchJson("https://himalayas.app/jobs/api?limit=20"),
    ]);

  // Jobicy pagination via cursor (first page already fetched above as P1;
  // extra pages add coverage — fetched lazily only if the first page worked)
  const jobicyPages: unknown[] = [];
  if (jobicyP1.status === "fulfilled" && jobicyP1.value) {
    jobicyPages.push(jobicyP1.value);
    let cursor = (jobicyP1.value as { nextCursor?: string }).nextCursor;
    for (let i = 0; i < 3 && cursor; i++) {
      const page = await fetchJson(
        `https://jobicy.com/api/v2/remote-jobs?count=50&cursor=${encodeURIComponent(cursor)}`
      );
      if (!page) break;
      jobicyPages.push(page);
      cursor = (page as { nextCursor?: string }).nextCursor;
    }
  }

  const jobs: Job[] = [];
  if (arbeitnow.status === "fulfilled" && arbeitnow.value) jobs.push(...fromArbeitnow(arbeitnow.value));
  if (remoteok.status === "fulfilled" && remoteok.value) jobs.push(...fromRemoteOK(remoteok.value));
  if (remotive.status === "fulfilled" && remotive.value) jobs.push(...fromRemotive(remotive.value));
  for (const p of jobicyPages) jobs.push(...fromJobicy(p));
  // The geo/industry variants are extra coverage; their rows are deduped below.
  for (const extra of [jobicyP2, jobicyP3, jobicyP4]) {
    if (extra.status === "fulfilled" && extra.value) jobs.push(...fromJobicy(extra.value));
  }
  for (const extra of [museP0, museP1, museP2, museP3, museP4]) {
    if (extra.status === "fulfilled" && extra.value) jobs.push(...fromTheMuse(extra.value));
  }
  // Himalayas cursor pagination (first page already fetched above as P1;
  // up to 3 more pages add coverage — fetched lazily only if P1 worked).
  const himalayasPages: unknown[] = [];
  if (himalayasP1.status === "fulfilled" && himalayasP1.value) {
    himalayasPages.push(himalayasP1.value);
    let cursor = (himalayasP1.value as { nextCursor?: string }).nextCursor;
    for (let i = 0; i < 3 && cursor; i++) {
      const page = await fetchJson(
        `https://himalayas.app/jobs/api?limit=20&cursor=${encodeURIComponent(cursor)}`
      );
      if (!page) break;
      himalayasPages.push(page);
      cursor = (page as { nextCursor?: string }).nextCursor;
    }
  }
  for (const p of himalayasPages) jobs.push(...fromHimalayas(p));

  // Dedupe by apply URL, then by title+company.
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const unique = jobs.filter((j) => {
    const u = cleanUrl(j.url);
    const t = `${j.title.toLowerCase()}|${j.company.toLowerCase()}`;
    if (seenUrl.has(u) || seenTitle.has(t)) return false;
    seenUrl.add(u);
    seenTitle.add(t);
    return true;
  }).filter((j) => !isExpired(j)); // drop jobs with a known date older than 60 days

  unique.sort(compareNewest);

  // Employer-posted jobs (approved by the admin) live in Supabase.
  try {
    const { fetchPostedJobs } = await import("./postedJobs");
    const posted = await fetchPostedJobs();
    for (const j of posted) {
      if (!seenUrl.has(cleanUrl(j.url)) && !seenTitle.has(`${j.title.toLowerCase()}|${j.company.toLowerCase()}`)) {
        unique.push(j);
      }
    }
    unique.sort(compareNewest);
  } catch {
    // posted jobs are a bonus — the API feed still works without them
  }

  return unique.filter((j) => !isExpired(j));
}

export async function getJobById(id: string): Promise<Job | null> {
  if (id.startsWith("posted-")) {
    try {
      const { getPostedJobById } = await import("./postedJobs");
      return await getPostedJobById(id.slice("posted-".length));
    } catch {
      return null;
    }
  }
  const jobs = await fetchAllJobs();
  return jobs.find((j) => j.id === id) ?? null;
}

/** Distinct locations present in the live feed (for the country filter). */
export function locationsOf(jobs: Job[]): string[] {
  const set = new Set<string>();
  for (const j of jobs) {
    const loc = (j.location || "").split(",")[0].trim();
    if (loc) set.add(loc);
  }
  return [...set].sort();
}
