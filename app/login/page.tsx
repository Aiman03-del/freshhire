import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Log in — FreshHire",
  description: "Log in to FreshHire to save fresher-friendly jobs and get job alerts.",
};

export default function LoginPage() {
  return (
    <div className="container page-narrow">
      <h1>Log in to FreshHire</h1>
      <p className="page-intro">
        Save jobs you like and see them on any device. No fees, no spam — your
        email is only used for your account and job alerts you ask for.
      </p>
      <LoginForm />
    </div>
  );
}
