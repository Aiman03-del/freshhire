import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProfileNudge from "@/components/ProfileNudge";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/Toast";
import { ThemeLanguageProvider } from "@/components/ThemeLanguageProvider";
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        {/* Pre-paint theme + language: applies the stored choice (or the
            OS colour preference) before first paint so there is no
            light-mode flash for dark-mode users. The provider in
            components/ThemeLanguageProvider.tsx re-reads the same keys
            on mount and keeps them in sync afterwards. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("freshhire-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}if(t==="dark"){document.documentElement.classList.add("dark");}document.documentElement.style.colorScheme=t;var l=localStorage.getItem("freshhire-language");if(l==="bn"||l==="en"){document.documentElement.lang=l;}}catch(e){}})();`,
          }}
        />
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
            <ThemeLanguageProvider>
              <Header />
              <ProfileNudge />
              <main>{children}</main>
              <Footer />
            </ThemeLanguageProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
