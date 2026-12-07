import * as pdfjs from "pdfjs-dist";

// PDF.js worker from CDN (matches the installed pdfjs-dist version).
pdfjs.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

export interface ParsedCv {
  name?: string;
  headline?: string;
  bio?: string;
  skills?: string;
  location?: string;
}

const SECTION_HEADERS = [
  "education",
  "experience",
  "work experience",
  "projects",
  "skills",
  "certifications",
  "languages",
  "references",
  "contact",
  "summary",
  "profile",
  "about",
  "objective",
];

const ROLE_WORDS =
  /(developer|engineer|designer|manager|analyst|intern|student|frontend|front-end|backend|back-end|full[- ]?stack|web|software|ui|ux|data|marketing|accountant|teacher)/i;

function isSectionHeader(line: string): boolean {
  const clean = line.toLowerCase().replace(/[:\s]+$/, "").trim();
  return SECTION_HEADERS.includes(clean);
}

/** Read a CV/resume PDF and pull out profile fields (best effort — the user reviews before saving). */
export async function parseCv(file: File): Promise<ParsedCv> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((it) => ("str" in it ? (it as { str: string }).str : ""))
      .join(" ");
    text += line + "\n";
  }
  return parseCvText(text);
}

export function parseCvText(text: string): ParsedCv {
  const out: ParsedCv = {};
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return out;

  // Name: first line that looks like a person's name (2-4 words, no digits/@).
  for (const line of lines.slice(0, 4)) {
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
    if (line === out.name) continue;
    if (ROLE_WORDS.test(line) && line.length < 80) {
      out.headline = line;
      break;
    }
  }

  // Location: "City, Country" style line.
  for (const line of lines) {
    const m = line.match(
      /\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/
    );
    if (m && line.length < 60 && !/[@\d]/.test(line)) {
      out.location = `${m[1]}, ${m[2]}`;
      break;
    }
  }

  // Skills section: lines after a "Skills" header until the next section.
  const skillIdx = lines.findIndex((l) => /^skills\b/i.test(l));
  if (skillIdx >= 0) {
    const collected: string[] = [];
    for (let i = skillIdx + 1; i < lines.length && collected.length < 4; i++) {
      if (isSectionHeader(lines[i])) break;
      collected.push(lines[i]);
    }
    const skills = collected
      .join(", ")
      .split(/[,•·|/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1 && s.length < 30)
      .slice(0, 15);
    if (skills.length > 0) out.skills = skills.join(", ");
  }

  // Bio: paragraph after a Summary/Profile/About/Objective header.
  const bioIdx = lines.findIndex((l) =>
    /^(summary|profile|about|objective)\b/i.test(l)
  );
  if (bioIdx >= 0) {
    const parts: string[] = [];
    for (let i = bioIdx + 1; i < lines.length; i++) {
      if (isSectionHeader(lines[i])) break;
      parts.push(lines[i]);
      if (parts.join(" ").length > 280) break;
    }
    const bio = parts.join(" ").slice(0, 300).trim();
    if (bio.length > 40) out.bio = bio;
  }

  return out;
}
