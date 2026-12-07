"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

const PUBLIC_LINKS = [
  { href: "/", label: "Jobs" },
  { href: "/?type=Internship", label: "Internships" },
  { href: "/post-a-job", label: "Post a job" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

// Shown only after log in — these pages need an account.
const AUTH_LINKS = [
  { href: "/saved", label: "Saved" },
  { href: "/alerts", label: "Job alerts" },
  { href: "/profile", label: "Profile" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const links = user ? [...PUBLIC_LINKS, ...AUTH_LINKS] : PUBLIC_LINKS;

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
          {links.map((l) => (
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

        {!loading &&
          (user ? (
            <>
              <Link
                href="/profile"
                className="header-avatar"
                title={user.email ?? "My profile"}
                onClick={() => setOpen(false)}
              >
                {(user.email ?? "F")[0].toUpperCase()}
              </Link>
              <button
                type="button"
                className="btn btn-outline btn-sm header-cta"
                onClick={() => signOut()}
                title={user.email ?? "Log out"}
              >
                <LogOut size={15} /> Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn btn-primary btn-sm header-cta">
              Log in
            </Link>
          ))}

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
        {links.map((l) => (
          <Link key={l.href + l.label} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        {!loading &&
          (user ? (
            <>
              <Link href="/profile" onClick={() => setOpen(false)}>
                My profile
              </Link>
              <button
                type="button"
                className="mobile-auth-btn"
                onClick={() => {
                  setOpen(false);
                  signOut();
                }}
              >
                <LogOut size={15} /> Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="mobile-login" onClick={() => setOpen(false)}>
              Log in
            </Link>
          ))}
      </div>
    </header>
  );
}
