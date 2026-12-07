import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
  description:
    "FreshHire lists only fresher-friendly jobs: junior remote jobs and internships worldwide. No '5 years of experience required'. Find your first job.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
    description:
      "Only fresher-friendly jobs: junior remote roles and internships, worldwide. No '5 years of experience required'.",
    url: SITE_URL + "/",
    siteName: "FreshHire",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
    description:
      "Only fresher-friendly jobs: junior remote roles and internships, worldwide.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
