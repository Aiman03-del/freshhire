/**
 * Blog articles for FreshHire. Original, practical advice for freshers —
 * no invented statistics, no copied text. Dates are the publication dates.
 */

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface Article {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO date
  dateLabel: string;
  readMinutes: number;
  sections: ArticleSection[];
}

export const ARTICLES: Article[] = [
  {
    slug: "how-to-write-a-cv-with-no-experience",
    title: "How to Write a CV With No Experience",
    description:
      "No job history does not mean an empty CV. Here is how to fill one page with skills, projects and learning that actually convince a hiring manager.",
    date: "2026-12-07",
    dateLabel: "7 December 2026",
    readMinutes: 6,
    sections: [
      {
        heading: "Start with what you can do, not where you worked",
        paragraphs: [
          "A CV is not a work history. It is a one-page argument that you can do the job. When you have no job history, lead with skills and proof instead of a timeline. Put a short summary at the top — two or three lines about what you are looking for and what you can already do — then a skills section, then projects and learning.",
          "Keep the whole CV to one page. Hiring managers spend seconds on a first pass, and a short, clear CV is easier to remember than a long one padded with filler.",
        ],
      },
      {
        heading: "Use projects as your experience section",
        paragraphs: [
          "If you have built anything — a website, a small app, a design, a class assignment you are proud of — that is your experience. Give each project two or three lines: what it is, what you used to build it, and what it does. Link to it if it is online.",
          "Coursework counts too, but only if you show what you did with it. “Completed a web development course” is forgettable. “Built a responsive portfolio site with React and Next.js during a web development course” tells the reader something real.",
        ],
        bullets: [
          "Name the project and link to it",
          "Say what tools or skills you used",
          "Say what problem it solves or what it does",
        ],
      },
      {
        heading: "Skills: be specific, not vague",
        paragraphs: [
          "“Good communication skills” and “hardworking” appear on almost every fresher CV, so they say nothing about you. Name concrete skills instead: the languages, tools and platforms you can actually use. If you can write basic HTML and CSS, say so. If you have used Excel, Figma, Git or WordPress, list them.",
          "Only list skills you could demonstrate if asked. Claiming a skill you do not have is the fastest way to fail an interview.",
        ],
      },
      {
        heading: "Education: short and honest",
        paragraphs: [
          "List your most recent qualification, the institution, and the year. Grades are optional — include them only if they help you. If you are still studying, say so and give your expected completion date.",
          "Do not leave unexplained gaps. If you spent a year learning, say that. A gap with a reason is normal; a gap with silence invites guessing.",
        ],
      },
      {
        heading: "Tailor it for every application",
        paragraphs: [
          "One generic CV for every job is the biggest mistake freshers make. Read the job description, find the three or four skills it mentions most, and move the matching parts of your CV to the top. You are not rewriting the whole CV — you are reordering it so the relevant parts are seen first.",
          "Before you send it, check the basics: no spelling mistakes, a professional email address, and a phone number you actually answer. Then save it as a PDF so the formatting survives on any computer.",
        ],
      },
    ],
  },
  {
    slug: "how-to-prepare-for-your-first-job-interview",
    title: "How to Prepare for Your First Job Interview",
    description:
      "Your first interview is mostly about preparation, not talent. A simple routine — research, practice, and good questions — covers most of what interviewers look for.",
    date: "2026-12-07",
    dateLabel: "7 December 2026",
    readMinutes: 6,
    sections: [
      {
        heading: "Learn about the company first",
        paragraphs: [
          "Before the interview, spend thirty minutes learning what the company does, who its customers are, and what the role actually involves. Read the job description again, look at the company's website, and note one or two things that genuinely interest you.",
          "Interviewers ask “what do you know about us?” because it shows whether you care about this job or just any job. A short, honest answer beats a memorised paragraph.",
        ],
      },
      {
        heading: "Prepare your two-minute story",
        paragraphs: [
          "“Tell me about yourself” comes up in almost every first interview. Prepare a short answer: what you studied or learned, what you can do, and why you want this role. Two minutes is enough — you are giving an introduction, not your life story.",
          "Practise it out loud, not just in your head. Saying it once or twice beforehand makes it sound natural instead of rehearsed.",
        ],
      },
      {
        heading: "Expect the common questions",
        paragraphs: [
          "First interviews for junior roles usually cover the same ground: why this role, what are your strengths, what are you still learning, and where you see yourself in a year or two. Prepare a real answer for each — one that uses an example from a project, a course, or something you built.",
          "For weaknesses, pick something honest that you are actively working on. “I am still building confidence presenting in English, so I practise by explaining my projects out loud” is a real answer. “I am a perfectionist” is not.",
        ],
      },
      {
        heading: "Prepare questions to ask them",
        paragraphs: [
          "When the interviewer asks “do you have any questions?”, always ask something. It shows you are thinking seriously about the job. Good questions for a fresher: what does a normal day in this role look like, what will I be expected to learn in the first three months, and how will my work be reviewed?",
          "Avoid asking about salary in the first interview unless they raise it. For junior roles, the first interview is about fit — pay is usually discussed later.",
        ],
      },
      {
        heading: "The practical details matter",
        paragraphs: [
          "For an online interview, test your camera, microphone and internet connection the day before, and find a quiet place with decent light. Join five minutes early. For an in-person interview, plan your route in advance and aim to arrive ten minutes early.",
          "Dress one step neater than the everyday office dress code. If you are not sure what that is, a clean shirt and tidy shoes are a safe choice for most workplaces.",
        ],
        bullets: [
          "Charge your laptop or phone the night before",
          "Keep a glass of water nearby",
          "Have your CV and the job description open or printed",
          "Write down the interviewer's name when they introduce themselves",
        ],
      },
      {
        heading: "After the interview",
        paragraphs: [
          "Send a short thank-you message the same day — email is fine. Thank them for their time, mention one thing you enjoyed discussing, and say you look forward to hearing from them. It takes two minutes and most freshers never do it.",
          "If you do not hear back within the time they mentioned, one polite follow-up is reasonable. Then move on and keep applying. A single interview is never the whole plan.",
        ],
      },
    ],
  },
  {
    slug: "remote-jobs-for-freshers-where-to-start",
    title: "Remote Jobs for Freshers: Where to Start",
    description:
      "Remote work is real for beginners, but it is not the same as office work. Here is where fresher-friendly remote jobs actually are, and what to prepare before you apply.",
    date: "2026-12-07",
    dateLabel: "7 December 2026",
    readMinutes: 5,
    sections: [
      {
        heading: "Which remote jobs hire freshers?",
        paragraphs: [
          "Remote roles that regularly hire beginners include customer support, data entry, content writing, social media assistance, virtual assistance, junior web development, and QA testing. These jobs value reliability and clear communication more than years of experience.",
          "What they rarely include is a training programme. Remote employers usually expect you to learn on the job with little hand-holding, so showing that you can work independently matters more than it does for an office role.",
        ],
      },
      {
        heading: "Where to look",
        paragraphs: [
          "Start with boards that list remote work specifically — RemoteOK, Remotive, Arbeitnow and Jobicy all carry junior and entry-level remote roles. FreshHire filters these sources for fresher-friendly listings, so you do not have to wade through senior roles.",
          "General job boards work too, but search with the right words: “junior”, “entry-level”, “intern”, “remote” and “worldwide”. Without those filters, most results will ask for experience you do not have yet.",
        ],
      },
      {
        heading: "What remote employers actually check",
        paragraphs: [
          "Since nobody can see you working, remote employers look for proof that you will show up and communicate. A short, clear application, a reply within a day, and a profile or portfolio that shows real work all count in your favour.",
          "A stable internet connection, a quiet place to work, and a laptop that can handle video calls are practical requirements. You do not need expensive equipment, but you do need to be reachable and responsive during agreed working hours.",
        ],
        bullets: [
          "A working laptop and a stable connection",
          "A quiet place for calls",
          "Clear written English — most remote teams communicate in writing",
          "A way to show your work: a portfolio, GitHub, or sample documents",
        ],
      },
      {
        heading: "Time zones are part of the job",
        paragraphs: [
          "Many remote jobs list a time zone or working hours. Read them carefully before applying. A job that needs you online from 9 to 5 in US time means working through the night in Bangladesh — that is doable for some people and a bad idea for others. Only apply if the hours genuinely work for you.",
          "If the listing says “async” or “flexible hours”, it means most communication happens by message rather than live meetings. That is often the best fit for a fresher in a different time zone.",
        ],
      },
      {
        heading: "Watch out for scams",
        paragraphs: [
          "Remote job scams target freshers because the jobs are attractive and the application is online. The warning signs are always the same: they ask you to pay a fee, buy equipment, or share bank details before you start. A real employer never asks a job seeker for money.",
          "If a listing has no company website, no real contact details, or an offer that sounds far too generous for the work, skip it. Apply through the original posting on a known job board, not through a random message.",
        ],
      },
    ],
  },
  {
    slug: "how-to-apply-when-every-job-asks-for-experience",
    title: "How to Apply When Every Job Asks for Experience",
    description:
      "“2 years of experience required” on a junior job is frustrating — and often negotiable. Here is how to read those listings, and how to apply anyway.",
    date: "2026-12-07",
    dateLabel: "7 December 2026",
    readMinutes: 6,
    sections: [
      {
        heading: "Why junior jobs ask for experience",
        paragraphs: [
          "Most job descriptions are written as a wish list, not a strict checklist. The person who wrote it often copied requirements from an older posting, or listed everything they would like rather than everything they need. That is why the same “junior” role can ask for one year of experience in one place and three in another.",
          "The practical rule: if you meet roughly half of the listed requirements — especially the core skills — the job is worth applying for. The only hard requirements are usually legal ones, like a work permit, or a specific qualification the job legally needs.",
        ],
      },
      {
        heading: "Translate the requirements into skills",
        paragraphs: [
          "Read past the years. “2 years of React experience” really means “can you build and fix things in React without constant supervision?” If you have built two or three real projects in React, you can honestly show that — even if you were never paid for it.",
          "In your application, answer the requirement directly. Link the project, say what you built, and let the work speak. A hiring manager who sees working code cares much less about the number of years on your CV.",
        ],
      },
      {
        heading: "Apply widely, but not blindly",
        paragraphs: [
          "As a fresher, volume helps — but only if each application is real. Sending the same generic CV to a hundred jobs gets fewer replies than sending ten tailored applications. For each job, spend five minutes matching your CV and cover note to what the listing actually asks for.",
          "Keep a simple record of where you applied, when, and what you sent. It stops you applying to the same job twice, and it shows you which kinds of applications get replies.",
        ],
        bullets: [
          "Apply when you meet about half the requirements",
          "Skip only the hard requirements: legal, location, or a mandatory qualification",
          "Tailor the top of your CV to each listing",
          "Track every application in a simple list",
        ],
      },
      {
        heading: "Build experience while you apply",
        paragraphs: [
          "The fastest way to stop being a “no experience” candidate is to make experience. That does not have to mean a job. Freelance micro-tasks, volunteering for a small business or a local organisation, open-source contributions, and personal projects all count — and they give you something concrete to talk about in interviews.",
          "Internships are the most direct route. A three-month internship, even an unpaid one at a small company, gives you a reference, real work to show, and a much stronger CV for the next application.",
        ],
      },
      {
        heading: "What to do when you get no reply",
        paragraphs: [
          "No reply is the normal outcome for a fresher, not a verdict on you. Most listings receive far more applications than the hiring team can answer. If a week passes with no reply, send one short, polite follow-up — then move on.",
          "If you are getting no replies at all after twenty or thirty applications, something in the application needs fixing. Ask someone experienced to look at your CV, check that you are applying for genuinely junior roles, and check whether your applications show real work or only claims.",
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}
