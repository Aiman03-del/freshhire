"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, Briefcase, LogOut, Menu, Moon, Sun, User, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useThemeLanguage } from "@/components/ThemeLanguageProvider";
import type { StringKey } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";
import { completionPercent } from "@/lib/profileCompletion";

const PUBLIC_LINKS: { href: string; key: StringKey }[] = [
  { href: "/", key: "navJobs" },
  { href: "/?type=Internship", key: "navInternships" },
  { href: "/post-a-job", key: "navPostJob" },
  { href: "/about", key: "navAbout" },
  { href: "/blog", key: "navBlog" },
  { href: "/contact", key: "navContact" },
];

// Shown only after log in — these pages need an account.
const AUTH_LINKS: { href: string; key: StringKey }[] = [
  { href: "/saved", key: "navSaved" },
  { href: "/alerts", key: "navAlerts" },
  { href: "/profile", key: "navProfile" },
];

// Admin account (job approvals live at /admin). Whether the signed-in
// user is the admin is decided server-side via /api/me — the admin email
// must never appear in client JavaScript (L3).

export default function Header() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [percent, setPercent] = useState<number | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const { theme, language, toggleTheme, setLanguage, t } = useThemeLanguage();
  const links = user ? [...PUBLIC_LINKS, ...AUTH_LINKS] : PUBLIC_LINKS;

  // Ask the server whether this user is the admin (see /api/me).
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    getSupabase()
      .auth.getSession()
      .then(({ data }) => {
        const token = data.session?.access_token;
        if (!token) return;
        return fetch("/api/me", { headers: { Authorization: `Bearer ${token}` } });
      })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((json) => setIsAdmin(Boolean(json?.isAdmin)))
      .catch(() => setIsAdmin(false));
  }, [user]);

  // Close the profile menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Profile completion + avatar for the dropdown.
  useEffect(() => {
    if (!user) {
      setPercent(null);
      setAvatarUrl("");
      setDisplayName("");
      return;
    }
    getSupabase()
      .from("profiles")
      .select("avatar_url, display_name, headline, bio, skills, location, cv_url, cv_link")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setPercent(completionPercent(data));
        setAvatarUrl((data?.avatar_url as string) ?? "");
        setDisplayName((data?.display_name as string) ?? "");
      });
  }, [user, pathname]);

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
              key={l.href + l.key}
              href={l.href}
              className={pathname === l.href && l.key !== "navInternships" ? "active" : ""}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>

        <div className="header-spacer" />

        <div className="header-controls">
          <button
            type="button"
            className="header-icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("switchToLight") : t("switchToDark")}
            title={theme === "dark" ? t("switchToLight") : t("switchToDark")}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="lang-toggle" role="group" aria-label={t("languageLabel")}>
            <button
              type="button"
              className={language === "en" ? "active" : ""}
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
            >
              EN
            </button>
            <button
              type="button"
              className={language === "bn" ? "active" : ""}
              aria-pressed={language === "bn"}
              onClick={() => setLanguage("bn")}
            >
              বাং
            </button>
          </div>
        </div>

        {!loading &&
          (user ? (
            <div className="profile-menu" ref={menuRef}>
              <button
                type="button"
                className="profile-menu-btn"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                title={user.email ?? "My account"}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="header-avatar-img" />
                ) : (
                  <span className="header-avatar">
                    {(displayName || user.email || "F")[0].toUpperCase()}
                  </span>
                )}
              </button>
              {menuOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-head">
                    <span className="profile-dropdown-email">{user.email}</span>
                    {percent !== null && (
                      <>
                        <span className="profile-dropdown-bar">
                          <span style={{ width: `${percent}%` }} />
                        </span>
                        <span className="profile-dropdown-percent">
                          {t("profileComplete", { percent })}
                        </span>
                      </>
                    )}
                  </div>
                  <Link href="/profile" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <User size={16} /> {t("myProfile")}
                  </Link>
                  <Link href="/saved" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Bookmark size={16} /> {t("savedJobs")}
                  </Link>
                  <Link href="/alerts" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Bell size={16} /> {t("jobAlerts")}
                  </Link>
                  <Link href="/post-a-job" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Briefcase size={16} /> {t("navPostJob")}
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" role="menuitem" onClick={() => setMenuOpen(false)}>
                      <Briefcase size={16} /> {t("reviewJobs")}
                    </Link>
                  )}
                  <button
                    type="button"
                    className="profile-dropdown-logout"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      signOut();
                    }}
                  >
                    <LogOut size={16} /> {t("logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn btn-primary btn-sm header-cta">
              {t("login")}
            </Link>
          ))}

        <button
          type="button"
          className="menu-btn"
          aria-label={open ? t("closeMenu") : t("openMenu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`mobile-menu ${open ? "open" : ""}`}>
        {links.map((l) => (
          <Link key={l.href + l.key} href={l.href} onClick={() => setOpen(false)}>
            {t(l.key)}
          </Link>
        ))}
        {!loading &&
          (user ? (
            <>
              <Link href="/profile" onClick={() => setOpen(false)}>
                {t("myProfile")}
              </Link>
              <button
                type="button"
                className="mobile-auth-btn"
                onClick={() => {
                  setOpen(false);
                  signOut();
                }}
              >
                <LogOut size={15} /> {t("logout")}
              </button>
            </>
          ) : (
            <Link href="/login" className="mobile-login" onClick={() => setOpen(false)}>
              {t("login")}
            </Link>
          ))}
      </div>
    </header>
  );
}
