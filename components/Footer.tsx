"use client";

import Link from "next/link";
import { SOURCES } from "@/lib/jobs";

export default function Footer() {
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
            <p>
              A job board only for freshers. Junior remote jobs and internships, worldwide — no “5
              years of experience required”.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <ul>
              <li>
                <Link href="/">All jobs</Link>
              </li>
              <li>
                <Link href="/?type=Internship">Internships</Link>
              </li>
              <li>
                <Link href="/?type=Remote">Remote jobs</Link>
              </li>
              <li>
                <Link href="/about">About</Link>
              </li>
              <li>
                <Link href="/blog">Blog</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/terms">Terms of Service</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>Job sources</h3>
            <ul>
              {SOURCES.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 10 }}>
              Listings link to the original posting. Apply on the source site.
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} FreshHire — freshhirehub.com. Jobs are aggregated from public
          job boards and belong to their posters.
        </div>
      </div>
    </footer>
  );
}
