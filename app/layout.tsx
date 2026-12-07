import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE_URL } from "@/lib/site";

const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "FreshHire — Your first job starts here.",
};

export const viewport: Viewport = {
  themeColor: "#047857",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
  description:
    "FreshHire lists only fresher-friendly jobs: junior remote jobs and internships worldwide. No '5 years of experience required'. Find your first job.",
  icons: {
    // favicon.ico / apple-touch-icon.png are uploaded to public/ by the
    // site owner (binary files cannot be pushed via the GitHub connector);
    // the links start working as soon as those files land in the repo.
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
    description:
      "Only fresher-friendly jobs: junior remote roles and internships, worldwide. No '5 years of experience required'.",
    url: SITE_URL + "/",
    siteName: "FreshHire",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
    description:
      "Only fresher-friendly jobs: junior remote roles and internships, worldwide.",
    images: ["/og.png"],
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
