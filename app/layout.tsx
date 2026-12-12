import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProfileNudge from "@/components/ProfileNudge";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/Toast";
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
    locale: "en_US",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "FreshHire — Junior Remote Jobs & Internships for Freshers",
    description:
      "Only fresher-friendly jobs: junior remote roles and internships, worldwide.",
    images: [{ url: "/og.png", alt: "FreshHire — Your first job starts here." }],
  },
  robots: { index: true, follow: true },
};

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": SITE_URL + "/#organization",
      name: "FreshHire",
      url: SITE_URL + "/",
      logo: SITE_URL + "/logo.png",
      description:
        "A job board only for freshers: junior remote jobs and internships, worldwide.",
    },
    {
      "@type": "WebSite",
      "@id": SITE_URL + "/#website",
      name: "FreshHire",
      url: SITE_URL + "/",
      inLanguage: "en",
      publisher: { "@id": SITE_URL + "/#organization" },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(SITE_JSON_LD).replace(/</g, "\\u003c"),
          }}
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-C2MLB5KHNW"
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-C2MLB5KHNW');
          `}
        </Script>
      </head>
      <body>
        <AuthProvider>
          <ToastProvider>
            <Header />
            <ProfileNudge />
            <main>{children}</main>
            <Footer />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
