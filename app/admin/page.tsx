import type { Metadata } from "next";
import AdminJobs from "@/components/AdminJobs";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Review jobs — FreshHire admin",
  description: "Approve or reject employer-posted jobs.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="container page-narrow">
      <h1>Review jobs</h1>
      <p className="page-intro">
        Employer-posted jobs waiting for your approval. Approved jobs go live
        on FreshHire immediately.
      </p>
      <RequireAuth>
        <AdminJobs />
      </RequireAuth>
    </div>
  );
}
