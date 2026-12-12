import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import PostJobForm from "@/components/PostJobForm";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "Post a job — FreshHire",
  description: "Post a fresher-friendly job on FreshHire. Free — reviewed before it goes live.",
  alternates: { canonical: SITE_URL + "/post-a-job" },
};

export default function PostJobPage() {
  return (
    <div className="container page-narrow">
      <h1>Post a job</h1>
      <p className="page-intro">
        Hiring freshers? Post your junior role or internship here — free.
        Log in with your company account, fill in the job, and it goes live
        once approved.
      </p>
      <RequireAuth>
        <PostJobForm />
      </RequireAuth>
    </div>
  );
}
