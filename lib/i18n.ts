/**
 * FreshHire i18n + theme strings.
 *
 * Two layers:
 * 1. `STRINGS` — keys used directly by Header / Footer (the only
 *    components this workstream owns). Rendered through React, so they
 *    update instantly when the language changes.
 * 2. `UI_PHRASES` / `ATTR_PHRASES` — exact English UI strings that live
 *    in files this workstream must NOT touch (home hero, JobFilters,
 *    JobCard, SaveJobButton, ApplyForm, job detail page, 404, toasts).
 *    The ThemeLanguageProvider swaps these in the live DOM (see
 *    components/ThemeLanguageProvider.tsx). Only whole, exact UI
 *    strings are ever swapped — job titles, company names, locations,
 *    descriptions, salaries, categories, tags and source names are
 *    NEVER in these lists, so job content is never translated.
 */

export type Language = "en" | "bn";
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "freshhire-theme";
export const LANGUAGE_STORAGE_KEY = "freshhire-language";

export type StringKey =
  | "navJobs"
  | "navInternships"
  | "navPostJob"
  | "navAbout"
  | "navBlog"
  | "navContact"
  | "navSaved"
  | "navAlerts"
  | "navProfile"
  | "login"
  | "logout"
  | "myProfile"
  | "savedJobs"
  | "jobAlerts"
  | "reviewJobs"
  | "profileComplete"
  | "openMenu"
  | "closeMenu"
  | "switchToDark"
  | "switchToLight"
  | "languageLabel"
  | "footerTagline"
  | "footerExplore"
  | "footerSources"
  | "footerSourcesNote"
  | "footerAllJobs"
  | "footerRemoteJobs"
  | "footerPrivacy"
  | "footerTerms"
  | "footerCopyright";

export const STRINGS: Record<Language, Record<StringKey, string>> = {
  en: {
    navJobs: "Jobs",
    navInternships: "Internships",
    navPostJob: "Post a job",
    navAbout: "About",
    navBlog: "Blog",
    navContact: "Contact",
    navSaved: "Saved",
    navAlerts: "Job alerts",
    navProfile: "Profile",
    login: "Log in",
    logout: "Log out",
    myProfile: "My profile",
    savedJobs: "Saved jobs",
    jobAlerts: "Job alerts",
    reviewJobs: "Review jobs",
    profileComplete: "Profile {percent}% complete",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchToDark: "Switch to dark mode",
    switchToLight: "Switch to light mode",
    languageLabel: "Language",
    footerTagline:
      "A job board only for freshers. Junior remote jobs and internships, worldwide — no “5 years of experience required”.",
    footerExplore: "Explore",
    footerSources: "Job sources",
    footerSourcesNote: "Listings link to the original posting. Apply on the source site.",
    footerAllJobs: "All jobs",
    footerRemoteJobs: "Remote jobs",
    footerPrivacy: "Privacy Policy",
    footerTerms: "Terms of Service",
    footerCopyright:
      "© {year} FreshHire — freshhirehub.com. Jobs are aggregated from public job boards and belong to their posters.",
  },
  bn: {
    navJobs: "চাকরি",
    navInternships: "ইন্টার্নশিপ",
    navPostJob: "চাকরি পোস্ট করুন",
    navAbout: "আমাদের সম্পর্কে",
    navBlog: "ব্লগ",
    navContact: "যোগাযোগ",
    navSaved: "সংরক্ষিত",
    navAlerts: "চাকরির সতর্কতা",
    navProfile: "প্রোফাইল",
    login: "লগ ইন",
    logout: "লগ আউট",
    myProfile: "আমার প্রোফাইল",
    savedJobs: "সংরক্ষিত চাকরি",
    jobAlerts: "চাকরির সতর্কতা",
    reviewJobs: "চাকরি পর্যালোচনা",
    profileComplete: "প্রোফাইল {percent}% সম্পূর্ণ",
    openMenu: "মেনু খুলুন",
    closeMenu: "মেনু বন্ধ করুন",
    switchToDark: "ডার্ক মোডে যান",
    switchToLight: "লাইট মোডে যান",
    languageLabel: "ভাষা",
    footerTagline:
      "শুধুমাত্র ফ্রেশারদের জন্য একটি জব বোর্ড। জুনিয়র রিমোট চাকরি ও ইন্টার্নশিপ, বিশ্বব্যাপী — কোনো “৫ বছরের অভিজ্ঞতা প্রয়োজন” নেই।",
    footerExplore: "ঘুরে দেখুন",
    footerSources: "চাকরির উৎস",
    footerSourcesNote: "তালিকাগুলো মূল পোস্টের সাথে লিংক করা আছে। মূল সাইটেই আবেদন করুন।",
    footerAllJobs: "সব চাকরি",
    footerRemoteJobs: "রিমোট চাকরি",
    footerPrivacy: "গোপনীয়তা নীতি",
    footerTerms: "সেবার শর্তাবলি",
    footerCopyright:
      "© {year} FreshHire — freshhirehub.com। চাকরিগুলো পাবলিক জব বোর্ড থেকে সংগ্রহ করা হয়েছে এবং সেগুলো পোস্টকারীদের সম্পত্তি।",
  },
};

/**
 * Exact UI strings (English -> Bangla) swapped in the DOM by the
 * provider. Deliberately NOT included: job titles, company names,
 * locations, job types shown on cards, posted-times ("2d ago"),
 * descriptions, salaries, categories, tags, source names, blog
 * article titles, and any user data (emails, names, CV text).
 * Fragments that only make sense in one place (e.g. the results
 * line) are handled separately in the provider.
 */
export const UI_PHRASES: ReadonlyArray<readonly [string, string]> = [
  // Home hero (app/page.tsx)
  ["Your first job", "আপনার প্রথম চাকরি"],
  ["starts here.", "এখান থেকে শুরু।"],
  [
    "FreshHire lists only fresher-friendly jobs — junior remote roles and internships from around the world. No “5 years of experience required”. If you are just starting out, these jobs are for you.",
    "FreshHire-এ শুধুমাত্র ফ্রেশার-বান্ধব চাকরি আছে — বিশ্বজুড়ে জুনিয়র রিমোট চাকরি ও ইন্টার্নশিপ। কোনো “৫ বছরের অভিজ্ঞতা প্রয়োজন” নেই। আপনি যদি সবে শুরু করে থাকেন, এই চাকরিগুলো আপনার জন্যই।",
  ],
  ["fresher-friendly jobs live now", "টি ফ্রেশার-বান্ধব চাকরি এখন লাইভ"],
  ["Sources:", "উৎস:"],
  ["Updated hourly", "প্রতি ঘণ্টায় হালনাগাদ"],
  [
    "Jobs are aggregated from public job boards (",
    "চাকরিগুলো পাবলিক জব বোর্ড থেকে সংগ্রহ করা হয়েছে (",
  ],
  [
    ") and link to the original posting — you always apply on the source site. FreshHire never charges job seekers.",
    ") এবং মূল পোস্টের লিংক দেওয়া আছে — আপনি সবসময় মূল সাইটেই আবেদন করবেন। FreshHire চাকরিপ্রার্থীদের কাছ থেকে কখনো টাকা নেয় না।",
  ],
  // Search + filters (components/JobFilters.tsx)
  ["Search", "খুঁজুন"],
  ["All", "সবগুলো"],
  ["Remote", "রিমোট"],
  ["Internship", "ইন্টার্নশিপ"],
  ["Full-time", "ফুল-টাইম"],
  ["Part-time", "পার্ট-টাইম"],
  ["Contract", "চুক্তিভিত্তিক"],
  ["Freelance", "ফ্রিল্যান্স"],
  ["All categories", "সব ক্যাটাগরি"],
  ["All locations", "সব লোকেশন"],
  ["Remote — Worldwide", "রিমোট — বিশ্বব্যাপী"],
  ["fresher-friendly jobs", "টি ফ্রেশার-বান্ধব চাকরি"],
  [
    " — no Bangladesh-based jobs in the live feed right now; most listings are remote / worldwide.",
    " — লাইভ ফিডে এখন বাংলাদেশ-ভিত্তিক কোনো চাকরি নেই; বেশিরভাগ তালিকাই রিমোট / বিশ্বব্যাপী।",
  ],
  ["No jobs match those filters", "এই ফিল্টারে কোনো চাকরি মেলেনি"],
  [
    "Try a different search, or clear the category and location filters.",
    "অন্য কিছু খুঁজে দেখুন, অথবা ক্যাটাগরি ও লোকেশন ফিল্টার মুছে ফেলুন।",
  ],
  ["Clear all filters", "সব ফিল্টার মুছুন"],
  ["← Prev", "← আগের"],
  ["Next →", "পরের →"],
  // Job cards / badges (components/JobCard.tsx, app/job/[id]/page.tsx)
  ["Fresher Friendly", "ফ্রেশার বান্ধব"],
  // Save button + toasts (components/SaveJobButton.tsx, Toast)
  ["Save job", "চাকরি সংরক্ষণ করুন"],
  ["Saved", "সংরক্ষিত"],
  ["Job saved.", "চাকরিটি সংরক্ষণ করা হয়েছে।"],
  ["Removed from saved jobs.", "সংরক্ষিত চাকরি থেকে সরানো হয়েছে।"],
  ["Could not save. Try again.", "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"],
  // Job detail page (app/job/[id]/page.tsx)
  ["Back to all jobs", "সব চাকরিতে ফিরুন"],
  ["Browse more jobs", "আরও চাকরি দেখুন"],
  ["About this job", "এই চাকরি সম্পর্কে"],
  ["Share this job", "এই চাকরিটি শেয়ার করুন"],
  ["Share", "শেয়ার করুন"],
  // Easy Apply modal (components/ApplyForm.tsx)
  ["Easy Apply", "সহজ আবেদন"],
  ["Applied ✓", "আবেদন করা হয়েছে ✓"],
  ["Apply for ", "আবেদন করুন: "],
  [
    " — your application goes straight to the employer. No external site.",
    " — আপনার আবেদন সরাসরি নিয়োগকর্তার কাছে যাবে। কোনো বাহ্যিক সাইট নেই।",
  ],
  ["Application sent", "আবেদন পাঠানো হয়েছে"],
  ["Done", "সম্পন্ন"],
  [
    "Log in to apply on FreshHire — it takes a few seconds, and your CV is saved on your profile for the next job too.",
    "FreshHire-এ আবেদন করতে লগ ইন করুন — মাত্র কয়েক সেকেন্ড লাগবে, আর আপনার সিভি পরের চাকরির জন্যও প্রোফাইলে সংরক্ষিত থাকবে।",
  ],
  ["Log in to apply", "আবেদন করতে লগ ইন করুন"],
  ["Email", "ইমেইল"],
  ["CV (PDF)", "সিভি (PDF)"],
  ["Using the CV on your profile. ", "আপনার প্রোফাইলের সিভিটি ব্যবহার করা হচ্ছে। "],
  ["View CV", "সিভি দেখুন"],
  [
    "Upload your CV as a PDF — the employer gets it with your application.",
    "আপনার সিভি PDF হিসেবে আপলোড করুন — নিয়োগকর্তা আবেদনের সাথেই এটি পাবেন।",
  ],
  ["Replace CV", "সিভি পরিবর্তন করুন"],
  ["Choose PDF", "PDF বেছে নিন"],
  ["CV on file", "সিভি সংরক্ষিত আছে"],
  ["No file chosen", "কোনো ফাইল বেছে নেওয়া হয়নি"],
  ["Uploading CV…", "সিভি আপলোড হচ্ছে…"],
  ["Sending…", "পাঠানো হচ্ছে…"],
  ["Submit application", "আবেদন জমা দিন"],
  [
    "One application per job · Your CV goes directly to the employer",
    "প্রতি চাকরিতে একটি আবেদন · আপনার সিভি সরাসরি নিয়োগকর্তার কাছে যায়",
  ],
  ["Application sent — the employer has your CV.", "আবেদন পাঠানো হয়েছে — নিয়োগকর্তা আপনার সিভি পেয়েছেন।"],
  ["Add your CV (PDF).", "আপনার সিভি (PDF) যোগ করুন।"],
  // 404 page (app/not-found.tsx)
  ["This page doesn’t exist", "এই পাতাটি নেই"],
  [
    "The link may be broken, or the page may have been moved. Try searching for a job instead — every listing on FreshHire is fresher-friendly.",
    "লিংকটি ভাঙা হতে পারে, অথবা পাতাটি সরানো হয়ে থাকতে পারে। বরং একটি চাকরি খুঁজে দেখুন — FreshHire-এর প্রতিটি তালিকাই ফ্রেশার-বান্ধব।",
  ],
  ["Browse all jobs", "সব চাকরি দেখুন"],
  ["Read the blog", "ব্লগ পড়ুন"],
  // Login form (components/LoginForm.tsx)
  ["Welcome back", "আবার স্বাগতম"],
  ["Welcome back!", "আবার স্বাগতম!"],
  ["Create your account", "আপনার অ্যাকাউন্ট তৈরি করুন"],
  ["Log in to save jobs and get alerts.", "চাকরি সংরক্ষণ করতে ও সতর্কতা পেতে লগ ইন করুন।"],
  ["Log in", "লগ ইন"],
  ["Create account", "অ্যাকাউন্ট তৈরি করুন"],
  ["Please wait…", "অপেক্ষা করুন…"],
];

/** Fragments that only apply inside the ".results-line" element. */
export const RESULTS_LINE_PHRASES: ReadonlyArray<readonly [string, string]> = [
  ["Showing ", "দেখানো হচ্ছে "],
  [" of ", " এর মধ্যে "],
  [" fresher-friendly jobs", " টি ফ্রেশার-বান্ধব চাকরি"],
];

/** Exact placeholder / aria-label values swapped in the DOM. */
export const ATTR_PHRASES: ReadonlyArray<readonly [string, string]> = [
  ["Search job title or company…", "চাকরির শিরোনাম বা কোম্পানি খুঁজুন…"],
  ["Search junior jobs, e.g. frontend developer", "জুনিয়র চাকরি খুঁজুন, যেমন frontend developer"],
  ["Search jobs", "চাকরি খুঁজুন"],
  ["Search", "খুঁজুন"],
  ["Filter by category", "ক্যাটাগরি অনুযায়ী ফিল্টার করুন"],
  ["Filter by location", "লোকেশন অনুযায়ী ফিল্টার করুন"],
  ["Job filters", "চাকরির ফিল্টার"],
  ["Job pages", "চাকরির পাতাগুলো"],
  ["Share this job", "এই চাকরিটি শেয়ার করুন"],
  ["Share on Facebook", "Facebook-এ শেয়ার করুন"],
  ["Share on X", "X-এ শেয়ার করুন"],
  ["Copy link", "লিংক কপি করুন"],
  ["Close", "বন্ধ করুন"],
];

export function phraseMap(lang: Language): Map<string, string> {
  const map = new Map<string, string>();
  for (const [en, bn] of UI_PHRASES) map.set(lang === "bn" ? en : bn, lang === "bn" ? bn : en);
  return map;
}

export function resultsLineMap(lang: Language): Map<string, string> {
  const map = new Map<string, string>();
  for (const [en, bn] of RESULTS_LINE_PHRASES)
    map.set(lang === "bn" ? en : bn, lang === "bn" ? bn : en);
  return map;
}

export function attrMap(lang: Language): Map<string, string> {
  const map = new Map<string, string>();
  for (const [en, bn] of ATTR_PHRASES) map.set(lang === "bn" ? en : bn, lang === "bn" ? bn : en);
  return map;
}
