import * as pdfjs from "pdfjs-dist";

// pdfjs-dist v6 worker, self-hosted at /public/pdf.worker.min.mjs.
// The previous version loaded the worker from the jsDelivr CDN, but a
// browser that cannot fetch the CDN file (blocked/slow network) fails the
// whole parse with:
//   "Failed to fetch dynamically imported module:
//    https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs"
// — reproduced in headless Chromium, and the exact error behind the live
// "Could not read this CV file" toast (Dec 7 2026). A same-origin worker
// needs no CDN fetch at all: pdfjs creates `new Worker("/pdf.worker…",
// {type:"module"})` directly, and even the fake-worker fallback imports
// the same local file. The CDN URL is kept only as a one-time fallback
// if the local file ever fails to load. Keep the local file in sync with
// package.json (6.5.438): copy node_modules/pdfjs-dist/build/
// pdf.worker.min.mjs to public/pdf.worker.min.mjs on every pdfjs upgrade.
const LOCAL_WORKER_SRC = "/pdf.worker.min.mjs";
const CDN_WORKER_SRC =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = LOCAL_WORKER_SRC;

export interface ParsedCv {
  name?: string;
  email?: string;
  headline?: string;
  bio?: string;
  skills?: string;
  location?: string;
}

type TextContent = Awaited<
  ReturnType<
    import("pdfjs-dist").PDFPageProxy["getTextContent"]
  >
>;

// Section headers, compared against a line with all whitespace removed
// and upper-cased ("TECH STACK" and "T E C H S TA C K" both become
// "TECHSTACK"). Resumes love letter-spaced caps for headings.
const SECTION_HEADERS = new Set([
  "EDUCATION",
  "EXPERIENCE",
  "WORKEXPERIENCE",
  "PROJECTS",
  "FEATUREDPROJECTS",
  "SKILLS",
  "TECHSTACK",
  "TECHNICALSKILLS",
  "CERTIFICATIONS",
  "CERTIFICATION",
  "LANGUAGES",
  "LANGUAGE",
  "REFERENCES",
  "REFERENCE",
  "CONTACT",
  "SUMMARY",
  "PROFESSIONALSUMMARY",
  "PROFILE",
  "ABOUT",
  "OBJECTIVE",
  "TRAINING",
  "TRAINING&EDUCATION",
  "EDUCATION&TRAINING",
  "AWARDS",
  "HOBBIES",
  "INTERESTS",
]);

const SKILLS_HEADERS = new Set([
  "SKILLS",
  "TECHSTACK",
  "TECHNICALSKILLS",
]);

const ROLE_WORDS =
  /(developer|engineer|designer|manager|analyst|intern|student|frontend|front-end|backend|back-end|full[- ]?stack|web|software|ui|ux|data|marketing|accountant|teacher)/i;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

// Words a letter-spaced heading/title can be rebuilt from, e.g.
// "F U L L - S TA C K D E V E L O P E R" -> "FULL-STACK DEVELOPER".
// Longest match wins at each position, so FULLSTACK beats FULL.
const TITLE_WORDS = [
  "PROFESSIONAL",
  "CERTIFICATIONS",
  "CERTIFICATION",
  "EXPERIENCE",
  "REFERENCES",
  "REFERENCE",
  "EDUCATION",
  "TECHNICAL",
  "TECHNOLOGY",
  "DEVELOPER",
  "ENGINEER",
  "DESIGNER",
  "FEATURED",
  "FREELANCE",
  "FREELANCER",
  "LANGUAGES",
  "LANGUAGE",
  "FULLSTACK",
  "PROJECTS",
  "TRAINING",
  "SUMMARY",
  "PROFILE",
  "MANAGER",
  "ANALYST",
  "STUDENT",
  "PROJECT",
  "SENIOR",
  "JUNIOR",
  "FRONTEND",
  "BACKEND",
  "SOFTWARE",
  "OBJECTIVE",
  "PRINCIPAL",
  "ACCOUNTANT",
  "MARKETING",
  "TEACHER",
  "INTERN",
  "MOBILE",
  "SKILLS",
  "ABOUT",
  "LEAD",
  "FULL",
  "STACK",
  "FRONT",
  "BACK",
  "DATA",
  "SKILL",
  "END",
  "WEB",
  "UI",
  "UX",
];

// Words that keep their acronym capitalisation when title-casing.
const KEEP_UPPER = new Set(["UI", "UX", "API", "IT", "HR", "CEO", "CTO"]);

/** Greedy longest-match segmentation of an all-caps chunk, or null. */
function segmentAlphaChunk(chunk: string): string[] | null {
  const words: string[] = [];
  let rest = chunk;
  while (rest.length > 0) {
    let matched: string | null = null;
    for (const w of TITLE_WORDS) {
      if (rest.startsWith(w) && (!matched || w.length > matched.length)) {
        matched = w;
      }
    }
    if (!matched) return null;
    words.push(matched);
    rest = rest.slice(matched.length);
  }
  return words;
}

function displayWord(word: string): string {
  if (word === "FULLSTACK") return "FULL-STACK";
  if (word === "FRONTEND") return "FRONT-END";
  if (word === "BACKEND") return "BACK-END";
  return word;
}

/**
 * Rebuild a letter-spaced line ("T E C H S TA C K" -> "TECH STACK").
 * Returns the original line when it is not letter-spaced or cannot be
 * rebuilt safely (e.g. a spaced-out name, which has no dictionary words).
 */
function despaceLine(line: string): string {
  const tokens = line.split(/\s+/);
  const singles = tokens.filter((t) => /^[A-Za-z]$/.test(t));
  if (singles.length < 3 || singles.length / tokens.length < 0.4) {
    return line;
  }
  const squashed = line.replace(/\s+/g, "");
  const parts = squashed.split(/([^A-Za-z]+)/);
  const rebuilt: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (/^[A-Za-z]+$/.test(part)) {
      const words = segmentAlphaChunk(part.toUpperCase());
      if (!words) return line;
      rebuilt.push(words.map(displayWord).join(" "));
    } else {
      rebuilt.push(part);
    }
  }
  let out = "";
  for (const part of rebuilt) {
    if (part === "-") out += "-";
    else if (out === "" || out.endsWith("-")) out += part;
    else out += " " + part;
  }
  return out || line;
}

function titleCase(line: string): string {
  const cased = line
    .toLowerCase()
    .replace(/(^|[\s\-/])([a-z])/g, (_, sep: string, ch: string) =>
      sep + ch.toUpperCase(),
    );
  return cased
    .split(" ")
    .map((w) => (KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : w))
    .join(" ");
}

interface NormLine {
  /** Display form: whitespace collapsed, letter-spacing rebuilt. */
  text: string;
  /** Upper-case, whitespace removed — for header matching. */
  flat: string;
}

function normalizeLines(text: string): NormLine[] {
  return text
    .split(/\n+/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0)
    .map((l) => {
      const display = despaceLine(l);
      return {
        text: display,
        flat: display.toUpperCase().replace(/[^A-Z0-9&]/g, ""),
      };
    });
}

function isSectionHeader(flat: string): boolean {
  if (SECTION_HEADERS.has(flat)) return true;
  for (const h of SECTION_HEADERS) {
    if (flat.startsWith(h) && flat.length > h.length) return true;
  }
  return false;
}

/**
 * Rebuild the text of one page from pdf.js text items. Items carry
 * hasEOL at real line breaks — the old code ignored it and joined the
 * whole page into one giant "line", so every line-based rule below
 * (name, headline, skills, bio) silently matched nothing. If a PDF
 * never marks end-of-line, fall back to grouping items by their
 * y position instead.
 */
function extractPageText(content: TextContent): string {
  let out = "";
  let sawEol = false;
  for (const item of content.items) {
    if (!("str" in item)) continue;
    out += item.str;
    if (item.hasEOL) {
      out += "\n";
      sawEol = true;
    } else {
      out += " ";
    }
  }
  if (!sawEol && content.items.length > 1) {
    const rows = new Map<number, string[]>();
    for (const item of content.items) {
      if (!("str" in item) || !item.str) continue;
      const y =
        "transform" in item && Array.isArray(item.transform)
          ? Math.round(item.transform[5] as number)
          : 0;
      const row = rows.get(y) ?? [];
      row.push(item.str);
      rows.set(y, row);
    }
    // PDF y grows upwards, so top of page first.
    out = [...rows.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, parts]) => parts.join(" "))
      .join("\n");
  }
  return out;
}

/** Read a CV/resume PDF and pull out profile fields (best effort — the user reviews before saving). */
export async function parseCv(file: File): Promise<ParsedCv> {
  const buf = await file.arrayBuffer();
  const data = new Uint8Array(buf);
  try {
    return await runParse(data);
  } catch (err) {
    // Local worker failed (e.g. the file is missing from the deploy) —
    // retry once with the CDN worker before giving up.
    if (pdfjs.GlobalWorkerOptions.workerSrc !== CDN_WORKER_SRC) {
      pdfjs.GlobalWorkerOptions.workerSrc = CDN_WORKER_SRC;
      try {
        return await runParse(data);
      } catch (retryErr) {
        pdfjs.GlobalWorkerOptions.workerSrc = LOCAL_WORKER_SRC;
        throw retryErr;
      }
    }
    throw err;
  }
}

async function runParse(data: Uint8Array): Promise<ParsedCv> {
  const task = pdfjs.getDocument({ data });
  try {
    const pdf = await task.promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      text += extractPageText(await page.getTextContent()) + "\n";
    }
    return parseCvText(text);
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

export function parseCvText(text: string): ParsedCv {
  const out: ParsedCv = {};
  const lines = normalizeLines(text);
  if (lines.length === 0) return out;
  const plain = lines.map((l) => l.text);

  // Email: first address anywhere in the file.
  for (const line of plain) {
    const m = line.match(EMAIL_RE);
    if (m) {
      out.email = m[0];
      break;
    }
  }

  // Name: first line that looks like a person's name (2-4 words, no digits/@).
  for (const line of plain.slice(0, 4)) {
    if (line.includes(":")) continue;
    const words = line.split(" ");
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      !/[@\d]|www\.|http/i.test(line) &&
      words.every((w) => /^[A-Z][a-z'’.-]*$/.test(w))
    ) {
      out.name = line;
      break;
    }
  }

  // Headline: first line mentioning a role, other than the name line.
  for (const line of lines.slice(0, 8)) {
    if (line.text === out.name) continue;
    if (isSectionHeader(line.flat)) continue;
    if (ROLE_WORDS.test(line.text) && line.text.length < 80) {
      // Letter-spaced titles come back ALL-CAPS; title-case them.
      out.headline =
        line.text === line.text.toUpperCase() &&
        /[A-Z]/.test(line.text)
          ? titleCase(line.text)
          : line.text;
      break;
    }
  }

  // Location: "Location: Bangladesh" label first (stop before the next
  // label/keyword, e.g. "Open to: ..."), then "City, Country" fallback.
  for (const line of plain) {
    const m = line.match(/location\s*:\s*([A-Za-z][A-Za-z .,'-]*)/i);
    if (m) {
      let loc = m[1].trim().replace(/\s+$/, "");
      loc = loc
        .replace(
          /\s+(open|to|remote|work|freelance|portfolio|linkedin|github|email|phone|website|available)\b.*$/i,
          "",
        )
        .trim();
      if (loc.length > 0 && loc.length <= 40 && /^[A-Z]/.test(loc)) {
        out.location = loc;
        break;
      }
    }
  }
  if (!out.location) {
    for (const line of plain) {
      // Strip any email first: "jane@x.com | Austin, Texas" still holds
      // a usable "City, Country" after the address.
      const noEmail = line.replace(EMAIL_RE, "").trim();
      const m = noEmail.match(
        /\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/,
      );
      if (m && noEmail.length < 60 && !/[@\d]/.test(noEmail)) {
        out.location = `${m[1]}, ${m[2]}`;
        break;
      }
    }
  }

  // Skills section: lines after a "Skills" / "Tech Stack" header until
  // the next section. "Frontend: Next.js, ..." labels are stripped, and
  // the "Languages:" segment is skipped (languages are not skills).
  const skillIdx = lines.findIndex(
    (l) =>
      SKILLS_HEADERS.has(l.flat) ||
      l.flat.startsWith("SKILLS") ||
      l.flat.startsWith("TECHSTACK"),
  );
  if (skillIdx >= 0) {
    const collected: string[] = [];
    for (
      let i = skillIdx + 1;
      i < lines.length && collected.length < 6;
      i++
    ) {
      if (isSectionHeader(lines[i].flat)) break;
      collected.push(lines[i].text);
    }
    const skills: string[] = [];
    for (const line of collected) {
      for (const segment of line.split("|")) {
        let seg = segment.trim();
        const colon = seg.indexOf(":");
        if (colon > 0) {
          const label = seg.slice(0, colon).trim().toLowerCase();
          if (label === "languages" || label === "language") continue;
          if (label.length <= 25) seg = seg.slice(colon + 1).trim();
        }
        for (const part of seg.split(/[,•·/]+/)) {
          const s = part.trim();
          if (
            s.length > 1 &&
            s.length < 30 &&
            !/[@]|https?:|www\./i.test(s) &&
            !/^(and|etc\.?)$/i.test(s)
          ) {
            skills.push(s);
          }
        }
      }
    }
    if (skills.length > 0) out.skills = skills.slice(0, 15).join(", ");
  }

  // Bio: paragraph after a Summary/Profile/About/Objective header.
  // "PROFESSIONAL SUMMARY" also counts (flat ends with SUMMARY).
  const bioIdx = lines.findIndex(
    (l) =>
      l.flat.endsWith("SUMMARY") ||
      l.flat === "PROFILE" ||
      l.flat === "ABOUT" ||
      l.flat === "OBJECTIVE",
  );
  if (bioIdx >= 0) {
    const parts: string[] = [];
    for (let i = bioIdx + 1; i < lines.length; i++) {
      if (isSectionHeader(lines[i].flat)) break;
      parts.push(lines[i].text);
      if (parts.join(" ").length > 280) break;
    }
    let bio = parts.join(" ").trim();
    if (bio.length > 300) {
      const cut = bio.lastIndexOf(" ", 300);
      bio = (cut > 200 ? bio.slice(0, cut) : bio.slice(0, 300)).trim();
    }
    if (bio.length > 40) out.bio = bio;
  }

  return out;
}
