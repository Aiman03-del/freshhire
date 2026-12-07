"use client";

import Link from "next/link";
import { SOURCES } from "@/lib/jobs";
import { useThemeLanguage } from "@/components/ThemeLanguageProvider";

export default function Footer() {
  const { t } = useThemeLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h3>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span className="brand-mark" aria-hidden="true">
                  <img src="/logo-mark.png" alt="" width={30} height={19} style={{ display: "block" }} />
                </span>
                FreshHire
              </span>
            </h3>
            <p>{t("footerTagline")}</p>
          </div>
          <div>
            <h3>{t("footerExplore")}</h3>
            <ul>
              <li>
                <Link href="/">{t("footerAllJobs")}</Link>
              </li>
              <li>
                <Link href="/?type=Internship">{t("navInternships")}</Link>
              </li>
              <li>
                <Link href="/?type=Remote">{t("footerRemoteJobs")}</Link>
              </li>
              <li>
                <Link href="/about">{t("navAbout")}</Link>
              </li>
              <li>
                <Link href="/blog">{t("navBlog")}</Link>
              </li>
              <li>
                <Link href="/contact">{t("navContact")}</Link>
              </li>
              <li>
                <Link href="/privacy">{t("footerPrivacy")}</Link>
              </li>
              <li>
                <Link href="/terms">{t("footerTerms")}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t("footerSources")}</h3>
            <ul>
              {SOURCES.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 10 }}>{t("footerSourcesNote")}</p>
          </div>
        </div>
        <div className="footer-bottom">
          {t("footerCopyright", { year: new Date().getFullYear() })}
        </div>
      </div>
    </footer>
  );
}
