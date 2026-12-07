"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LINKS = [
  { href: "/", label: "Jobs" },
  { href: "/?type=Internship", label: "Internships" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            <img src="/logo-mark.png" alt="" width={34} height={22} style={{ display: "block" }} />
          </span>
          Fresh<em>Hire</em>
        </Link>

        <nav className="main-nav" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href + l.label}
              href={l.href}
              className={pathname === l.href && l.label !== "Internships" ? "active" : ""}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="header-spacer" />

        <Link href="/about" className="btn btn-outline btn-sm header-cta">
          For freshers only
        </Link>

        <button
          type="button"
          className="menu-btn"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`mobile-menu ${open ? "open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href + l.label} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
