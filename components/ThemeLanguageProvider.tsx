"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  LANGUAGE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  attrMap,
  phraseMap,
  resultsLineMap,
  STRINGS,
  type Language,
  type StringKey,
  type Theme,
} from "@/lib/i18n";

interface ThemeLanguageState {
  theme: Theme;
  language: Language;
  mounted: boolean;
  toggleTheme: () => void;
  setLanguage: (lang: Language) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

const ThemeLanguageContext = createContext<ThemeLanguageState>({
  theme: "light",
  language: "en",
  mounted: false,
  toggleTheme: () => {},
  setLanguage: () => {},
  t: (key) => STRINGS.en[key],
});

export function useThemeLanguage() {
  return useContext(ThemeLanguageContext);
}

/* ------------------------------------------------------------------ */
/* DOM translation for strings in files this workstream must not      */
/* touch (home hero, JobFilters, JobCard, SaveJobButton, ApplyForm,    */
/* job detail page, 404, login form, toasts). Only whole, exact UI    */
/* strings from lib/i18n.ts are swapped. Anything that could be job   */
/* content is excluded below and is never translated:                 */
/*  - .job-description (full descriptions), .job-meta (location,      */
/*    type, posted time, source), .job-tags (category/tags),           */
/*    .job-salary, .job-company, .detail-company, .company-links,      */
/*    .job-detail h1 and .job-card h2 (job titles), .article-card     */
/*    (blog titles), .profile-dropdown-email (user data).             */
/*  - Inside a .job-card only the "Fresher Friendly" / "Remote"       */
/*    badges are translated; the rest of the card is skipped.         */
/* ------------------------------------------------------------------ */

const EXCLUDED_CLOSEST =
  "script, style, noscript, [data-no-translate], " +
  ".job-description, .job-meta, .job-tags, .job-salary, .job-company, " +
  ".detail-company, .company-links, .article-card, .profile-dropdown-email";

function isTranslatableText(node: Text): boolean {
  const parent = node.parentElement;
  if (!parent) return false;
  if (parent.closest(EXCLUDED_CLOSEST)) return false;
  // Job titles live in .job-card h2 / .job-detail h1 — skip those.
  if (parent.closest(".job-card") && !parent.closest(".badge-fresher, .badge-remote")) return false;
  if (parent.closest(".job-detail") && parent.closest("h1")) return false;
  return true;
}

function translateTextNodes(lang: Language) {
  if (typeof document === "undefined") return;
  const map = phraseMap(lang);
  const resultsMap = resultsLineMap(lang);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const text = node as Text;
      if (!text.nodeValue || !text.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return isTranslatableText(text) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const raw = node.nodeValue ?? "";
    // Fragments that only make sense inside the results line.
    if (node.parentElement?.closest(".results-line")) {
      const frag = resultsMap.get(raw);
      if (frag !== undefined) {
        node.nodeValue = frag;
        continue;
      }
    }
    const trimmed = raw.trim();
    const hit = map.get(trimmed);
    if (hit !== undefined) {
      const leading = raw.slice(0, raw.indexOf(trimmed));
      const trailing = raw.slice(raw.indexOf(trimmed) + trimmed.length);
      node.nodeValue = leading + hit + trailing;
    }
  }
}

function translateAttributes(lang: Language) {
  if (typeof document === "undefined") return;
  const map = attrMap(lang);
  const els = document.querySelectorAll<HTMLElement>("[placeholder], [aria-label]");
  for (const el of els) {
    for (const attr of ["placeholder", "aria-label"] as const) {
      const val = el.getAttribute(attr);
      if (val === null) continue;
      // Never touch labels that embed job content, e.g. "Apply for <title>".
      if (attr === "aria-label" && /^Apply for /.test(val)) continue;
      const hit = map.get(val);
      if (hit !== undefined) el.setAttribute(attr, hit);
    }
  }
}

function applyDomTranslations(lang: Language) {
  translateTextNodes(lang);
  translateAttributes(lang);
}

export function ThemeLanguageProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [language, setLanguageState] = useState<Language>("en");
  const [mounted, setMounted] = useState(false);
  const languageRef = useRef<Language>("en");

  // Read the persisted choice (or the OS preference for theme) once.
  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (storedTheme === "dark" || storedTheme === "light") {
        setTheme(storedTheme);
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
      }
      const storedLang = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (storedLang === "bn" || storedLang === "en") {
        setLanguageState(storedLang);
        languageRef.current = storedLang;
      }
    } catch {
      // localStorage unavailable (private mode) — stay on defaults.
    }
    setMounted(true);
  }, []);

  // Theme: `dark` class on <html> drives every dark: style via CSS
  // variables in globals.css; color-scheme keeps native controls dark.
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore — preference just won't persist this session
    }
  }, [theme, mounted]);

  // Language: <html lang> + persist + translate DOM strings.
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.lang = language === "bn" ? "bn" : "en";
    languageRef.current = language;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore
    }
    applyDomTranslations(language);
  }, [language, mounted]);

  // Re-apply translations when React renders new content (filtering,
  // pagination, modals, toasts, navigation). The pass only rewrites
  // nodes whose exact text is a known UI string, and it only writes
  // when a match is found, so it cannot loop on its own edits.
  useEffect(() => {
    if (!mounted || typeof MutationObserver === "undefined") return;
    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        applyDomTranslations(languageRef.current);
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [mounted]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => {
      let out = STRINGS[language][key] ?? STRINGS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
      }
      return out;
    },
    [language],
  );

  const value = useMemo(
    () => ({ theme, language, mounted, toggleTheme, setLanguage, t }),
    [theme, language, mounted, toggleTheme, setLanguage, t],
  );

  return <ThemeLanguageContext.Provider value={value}>{children}</ThemeLanguageContext.Provider>;
}
