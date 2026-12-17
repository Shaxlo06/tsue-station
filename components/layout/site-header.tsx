"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Wordmark } from "./wordmark";
import { LanguageSwitcher } from "./language-switcher";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { localePath, stripLocale } from "@/lib/i18n/config";

type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

export function SiteHeader({ user }: { user: { name: string; isStaff: boolean } | null }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const theme = stripLocale(pathname) === "/" ? "dark" : "light";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const L = (p: string) => localePath(locale, p);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
  }, [mobileOpen]);

  const nav: NavItem[] = [
    { label: t("nav.home"), href: L("/") },
    { label: t("nav.startups"), href: L("/startups") },
    {
      label: t("nav.programs"),
      href: L("/programs"),
      children: [
        { label: t("nav.incubation"), href: L("/programs/startup-incubation") },
        { label: t("nav.acceleration"), href: L("/programs/startup-acceleration") },
        { label: t("nav.research"), href: L("/research") },
        { label: t("nav.dual"), href: L("/programs/dual-education-innovation") },
        { label: t("nav.mentorship"), href: L("/mentors") },
        { label: t("nav.investmentReadiness"), href: L("/programs/investment-readiness") },
      ],
    },
    { label: t("nav.events"), href: L("/events"), children: [{ label: t("nav.events"), href: L("/events") }, { label: t("nav.competitions"), href: L("/competitions") }] },
    { label: t("nav.news"), href: L("/news") },
    {
      label: t("nav.about"),
      href: L("/about"),
      children: [
        { label: t("nav.aboutCenter"), href: L("/about") },
        { label: t("nav.team"), href: L("/team") },
        { label: t("nav.mentors"), href: L("/mentors") },
        { label: t("nav.investors"), href: L("/investors") },
        { label: t("nav.partners"), href: L("/partners") },
        { label: t("nav.infrastructure"), href: L("/about#infrastructure") },
      ],
    },
    { label: t("nav.contact"), href: L("/contact") },
  ];

  const solid = scrolled || openMenu !== null;
  const light = theme === "dark" && !solid; // white text over dark hero
  const isActive = (href: string) => (href === L("/") ? pathname === href : pathname.startsWith(href));

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-lime px-3 py-2 text-brand-deep focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("nav.skip")}
      </a>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-300",
          solid ? "bg-white/95 text-ink shadow-[0_1px_0_rgba(21,26,23,0.08)] backdrop-blur" : "bg-transparent",
          light ? "text-white on-dark" : "text-ink",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 md:h-20 md:px-8">
          <Link href={L("/")} className="shrink-0" aria-label="TSUE STATION">
            <Wordmark tone={light ? "light" : "dark"} />
          </Link>

          <nav ref={navRef} aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.label} className="relative" onMouseEnter={() => item.children && setOpenMenu(item.label)} onMouseLeave={() => item.children && setOpenMenu(null)}>
                  {item.children ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={openMenu === item.label}
                        aria-haspopup="true"
                        onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                        className={cn("flex items-center gap-1 rounded-full px-3 py-2 text-[0.9rem] font-medium transition-colors", light ? "hover:bg-white/10" : "hover:bg-ink/5", isActive(item.href) && (light ? "text-lime" : "text-brand"))}
                      >
                        {item.label}
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", openMenu === item.label && "rotate-180")} aria-hidden />
                      </button>
                      <div className={cn("absolute left-0 top-full pt-2", openMenu === item.label ? "block" : "hidden")}>
                        <ul className="min-w-64 rounded-xl border border-line bg-white p-2 text-ink shadow-xl shadow-ink/5">
                          {item.children.map((c) => (
                            <li key={c.href + c.label}>
                              <Link href={c.href} onClick={() => setOpenMenu(null)} className="block rounded-lg px-3 py-2 text-sm hover:bg-soft-green">
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : (
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn("block rounded-full px-3 py-2 text-[0.9rem] font-medium transition-colors", light ? "hover:bg-white/10" : "hover:bg-ink/5", isActive(item.href) && (light ? "text-lime" : "text-brand"))}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher light={light} className="hidden md:flex" />
            {user ? (
              <>
                {user.isStaff ? (
                  <Link href={L("/admin")} className={cn("hidden text-sm font-medium lg:block", light ? "hover:text-lime" : "hover:text-brand")}>
                    {t("nav.admin")}
                  </Link>
                ) : null}
                <Link href={L("/dashboard")} className={cn(buttonVariants({ variant: light ? "outline-light" : "outline", size: "sm" }), "hidden sm:inline-flex")}>
                  {t("nav.dashboard")}
                </Link>
              </>
            ) : (
              <Link href={L("/login")} className={cn("hidden px-2 text-sm font-medium sm:block", light ? "hover:text-lime" : "hover:text-brand")}>
                {t("nav.login")}
              </Link>
            )}
            <Link href={L("/apply")} className={cn(buttonVariants({ variant: light ? "lime" : "primary", size: "sm" }), "hidden sm:inline-flex")}>
              {t("nav.apply")}
            </Link>
            <button type="button" className={cn("rounded-full p-2 xl:hidden", light ? "hover:bg-white/10" : "hover:bg-ink/5")} aria-label={t("nav.menu")} aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
              <Menu className="h-6 w-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div role="dialog" aria-modal="true" aria-label={t("nav.menu")} className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-brand-deep text-white on-dark xl:hidden">
          <div className="flex h-16 items-center justify-between px-5">
            <Wordmark tone="light" />
            <button type="button" className="rounded-full p-2 hover:bg-white/10" aria-label={t("nav.close")} onClick={() => setMobileOpen(false)} autoFocus>
              <X className="h-6 w-6" aria-hidden />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 px-5 pb-10">
            <ul className="divide-y divide-white/10">
              {nav.map((item) => (
                <li key={item.label} className="py-3">
                  <Link href={item.href} onClick={() => setMobileOpen(false)} className="block py-1 text-2xl font-semibold tracking-tight">
                    {item.label}
                  </Link>
                  {item.children ? (
                    <ul className="mt-2 grid grid-cols-1 gap-1 pl-1 sm:grid-cols-2">
                      {item.children.map((c) => (
                        <li key={c.href + c.label}>
                          <Link href={c.href} onClick={() => setMobileOpen(false)} className="block py-1 text-white/70 hover:text-lime">
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3">
              <Link href={L("/apply")} onClick={() => setMobileOpen(false)} className={buttonVariants({ variant: "lime", size: "lg" })}>
                {t("nav.apply")}
              </Link>
              <Link href={user ? L("/dashboard") : L("/login")} onClick={() => setMobileOpen(false)} className={buttonVariants({ variant: "outline-light", size: "lg" })}>
                {user ? t("nav.dashboard") : t("nav.login")}
              </Link>
              <LanguageSwitcher light className="mt-4" />
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}
