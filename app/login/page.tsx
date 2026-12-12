import type { Metadata } from "next";
import { Suspense } from "react";
import { Bell, Bookmark, Briefcase } from "lucide-react";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Log in — FreshHire",
  description: "Log in to FreshHire to save fresher-friendly jobs and get job alerts.",
  robots: { index: false, follow: false },
};

const PERKS = [
  { icon: Bookmark, text: "Save jobs and see them on any device" },
  { icon: Bell, text: "Daily job alerts straight to your inbox" },
  { icon: Briefcase, text: "Apply straight to the real posting" },
];

export default function LoginPage() {
  return (
    <div className="container auth-page">
      <div className="auth-split">
        <aside className="auth-side">
          <div className="auth-side-brand">
            <span className="auth-side-logo">
              <img src="/logo-mark.png" alt="" width={40} height={26} />
            </span>
            <span className="auth-side-name">
              Fresh<em>Hire</em>
            </span>
          </div>
          <h1>Find your first job.</h1>
          <p>
            FreshHire lists only fresher-friendly jobs — junior roles and
            internships, worldwide. No &ldquo;5 years of experience
            required&rdquo;.
          </p>
          <ul className="auth-side-list">
            {PERKS.map((perk) => (
              <li key={perk.text}>
                <perk.icon size={18} />
                {perk.text}
              </li>
            ))}
          </ul>
          <p className="auth-side-foot">Free forever — no fees, no spam.</p>
        </aside>
        <div className="auth-main">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
