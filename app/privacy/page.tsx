import type { Metadata } from "next";
import { SITE_URL, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy — FreshHire",
  description:
    "FreshHire's privacy policy: what data the site collects (Google Analytics only), what it does not collect, and how to contact us.",
  alternates: { canonical: SITE_URL + "/privacy" },
  openGraph: {
    title: "Privacy Policy — FreshHire",
    description:
      "What data FreshHire collects (Google Analytics only), what it does not collect, and how to contact us.",
    url: SITE_URL + "/privacy",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "FreshHire — Your first job starts here.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy — FreshHire",
    description:
      "What data FreshHire collects (Google Analytics only), what it does not collect, and how to contact us.",
    images: ["/og.png"],
  },
};

export default function PrivacyPage() {
  return (
    <div className="container page">
      <h1>Privacy Policy</h1>
      <p>Last updated: 7 December 2026</p>
      <p>
        FreshHire is a job board that lists fresher-friendly jobs — junior
        roles and internships, worldwide. This policy explains what data the
        site collects and what it does not.
      </p>

      <h2>What we collect</h2>
      <p>
        FreshHire uses Google Analytics to understand how the site is used.
        Google Analytics sets cookies in your browser and records
        information such as the pages you visit, how long you stay, your
        approximate location (country and city), and the device and browser
        you use. This data is aggregated — it is not used to identify you
        personally.
      </p>

      <h2>What we do not collect</h2>
      <ul>
        <li>
          FreshHire has no user accounts, so it never asks for your name,
          email address, password, phone number, or CV.
        </li>
        <li>
          FreshHire has no database of visitors and stores no personal data
          on its own servers.
        </li>
        <li>FreshHire does not sell or share personal data with anyone.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        The only cookies FreshHire sets are Google Analytics cookies. You can
        block or delete cookies in your browser settings; the site will keep
        working, but your visit will not be counted in the analytics.
      </p>

      <h2>Job listings and third-party sites</h2>
      <p>
        Job listings are aggregated from public job boards — Arbeitnow,
        RemoteOK, Jobicy and Remotive — and every listing links to the
        original posting. When you click &ldquo;Apply&rdquo;, you leave
        FreshHire and go to the source site, which has its own privacy
        policy. FreshHire is not responsible for how those sites handle your
        data.
      </p>

      <h2>Contacting us</h2>
      <p>
        If you email us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, we use your
        email address only to reply to you. We do not add it to any list or
        share it with anyone.
      </p>

      <h2>Children</h2>
      <p>
        FreshHire is a job board for people looking for work. It is not
        directed at children under 13, and we do not knowingly collect data
        from children.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If this policy changes, the new version will be posted here with a
        new &ldquo;Last updated&rdquo; date. Questions? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </div>
  );
}
