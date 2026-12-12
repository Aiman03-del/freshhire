import type { Metadata } from "next";
import AlertForm from "@/components/AlertForm";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Job alerts — FreshHire",
  description: "Get an email when new fresher-friendly jobs appear on FreshHire.",
  robots: { index: false, follow: false },
};

export default function AlertsPage() {
  return (
    <div className="container page-narrow">
      <h1>Job alerts</h1>
      <p className="page-intro">
        Get one email a day when new fresher-friendly jobs appear — only the
        ones matching your keywords. Free, and you can turn it off anytime.
      </p>
      <RequireAuth>
        <AlertForm />
      </RequireAuth>
    </div>
  );
}
