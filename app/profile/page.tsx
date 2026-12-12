import type { Metadata } from "next";
import ProfileForm from "@/components/ProfileForm";
import RequireAuth from "@/components/RequireAuth";

export const metadata: Metadata = {
  title: "My profile — FreshHire",
  description: "Set up your FreshHire profile: photo, headline, skills and CV.",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <div className="container page-narrow">
      <h1>My profile</h1>
      <p className="page-intro">
        Set up your profile so employers can see who you are — photo, headline,
        skills and your CV.
      </p>
      <RequireAuth>
        <ProfileForm />
      </RequireAuth>
    </div>
  );
}
