# FreshHire

A job board **only for freshers** — junior remote jobs and internships,
worldwide. No “5 years of experience required”.

## What it is

- Home page with live fresher-friendly jobs, search and filters (Remote,
  Internship, job type, category, location incl. Bangladesh)
- Job detail pages with the full description and an Apply button linking to
  the **original posting**
- About + Contact pages, sitemap, robots.txt, per-page SEO

## Where the jobs come from

Real listings only — aggregated hourly from free public job APIs:

- [Arbeitnow](https://www.arbeitnow.com/api/job-board-api)
- [RemoteOK](https://remoteok.com/api)
- [Jobicy](https://jobicy.com/api/v2/remote-jobs)
- [Remotive](https://remotive.com/api/remote-jobs)

A job is listed only if it signals junior / intern / entry-level / graduate /
trainee — and it is dropped if it asks for senior level or 3+ years of
experience. Nothing is invented: titles, companies, salaries and apply links
all come from the sources.

## Run it

```bash
npm install
npm run dev
```

## Deploy

Next.js 14 (App Router) on Vercel. The live site is
https://freshhirehub.vercel.app/ — the custom domain freshhirehub.com is
reserved for later.
