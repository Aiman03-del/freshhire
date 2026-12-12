import type { Metadata } from "next";
import SavedJobsList from "@/components/SavedJobsList";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "My saved jobs — FreshHire",
  description: "Jobs you saved on FreshHire.",
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <div className="container page-narrow">
      <h1>My saved jobs</h1>
      <p className="page-intro">
        Jobs you saved while logged in. Apply on the original posting — links
        always go to the source site.
      </p>
      <RequireAuth>
        <SavedJobsList />
      </RequireAuth>
    </div>
  );
}
