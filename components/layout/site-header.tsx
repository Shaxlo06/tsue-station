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
import { localePath } from "@/lib/i18n/config";

type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

export function SiteHeader({ user }: { user: { name: string; isStaff: boolean } | null }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const L = (p: string) => localePath(locale, p);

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
    { label: t("nav.startups"), href: L("/startups") },
    {
      label: t("nav.programs"),
      href: L("/programs"),
      children: [
        { label: t("nav.allPrograms"), href: L("/programs") },
        { label: t("nav.academy"), href: L("/academy") },
        { label: t("nav.research"), href: L("/research") },
      ],
    },
    { label: t("nav.challenges"), href: L("/competitions") },
    {
      label: t("nav.events"),
      href: L("/events"),
      children: [
        { label: t("nav.events"), href: L("/events") },
        { label: t("nav.news"), href: L("/news") },
      ],
    },
    {
      label: t("nav.about"),
      href: L("/about"),
      children: [
        { label: t("nav.aboutCenter"), href: L("/about") },
        { label: t("nav.mentors"), href: L("/mentors") },
        { label: t("nav.partners"), href: L("/partners") },
        { label: t("nav.investors"), href: L("/investors") },
        { label: t("nav.team"), href: L("/team") },
        { label: t("nav.contact"), href: L("/contact") },
      ],
    },
  ];

  const isActive = (item: NavItem) => [item, ...(item.children ?? [])].some((x) => pathname === x.href || pathname.startsWith(`${x.href}/`));
  const navClass = (item: NavItem) => cn("flex items-center gap-1 py-2 text-sm font-bold uppercase decoration-2 underline-offset-8 hover:underline", isActive(item) && "text-brand underline");

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-accent px-3 py-2 text-brand-deep focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("nav.skip")}
      </a>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-white text-ink">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:h-20 md:px-6">
          <Link href={L("/")} className="shrink-0" aria-label="TSUE STATION">
            <Wordmark />
          </Link>

          <nav ref={navRef} aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-6 xl:gap-9">
              {nav.map((item) => (
                <li key={item.label} className="relative" onMouseEnter={() => item.children && setOpenMenu(item.label)} onMouseLeave={() => item.children && setOpenMenu(null)}>
                  {item.children ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={openMenu === item.label}
                        aria-haspopup="true"
                        onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                        className={navClass(item)}
                      >
                        {item.label}
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", openMenu === item.label && "rotate-180")} aria-hidden />
                      </button>
                      <div className={cn("absolute left-0 top-full pt-2", openMenu === item.label ? "block" : "hidden")}>
                        <ul className="min-w-60 rounded-2xl border border-line bg-white p-2 text-ink">
                          {item.children.map((c) => (
                            <li key={c.href + c.label}>
                              <Link href={c.href} onClick={() => setOpenMenu(null)} className="block rounded-xl px-3 py-2 text-base hover:bg-off-white">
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
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={navClass(item)}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden md:flex" />
            {user ? (
              <>
                {user.isStaff ? (
                  <Link href={L("/admin")} className={"hidden text-sm font-bold uppercase underline-offset-8 hover:underline xl:block"}>
                    {t("nav.admin")}
                  </Link>
                ) : null}
                <Link href={L("/dashboard")} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "hidden sm:inline-flex")}>
                  {t("nav.dashboard")}
                </Link>
              </>
            ) : (
              <Link href={L("/login")} className={"hidden px-2 text-sm font-bold uppercase underline-offset-8 hover:underline sm:block"}>
                {t("nav.login")}
              </Link>
            )}
            <Link href={L("/apply")} className={cn(buttonVariants({ variant: "primary", size: "sm" }), "hidden sm:inline-flex")}>
              {t("nav.apply")}
            </Link>
            <button type="button" className="rounded-full p-2 hover:bg-off-white lg:hidden" aria-label={t("nav.menu")} aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
              <Menu className="h-6 w-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div role="dialog" aria-modal="true" aria-label={t("nav.menu")} className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-brand-deep text-white on-dark lg:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <Wordmark tone="light" />
            <button type="button" className="rounded-full p-2 hover:bg-white/10" aria-label={t("nav.close")} onClick={() => setMobileOpen(false)} autoFocus>
              <X className="h-6 w-6" aria-hidden />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 px-5 pb-10">
            <ul className="divide-y divide-white/10">
              {nav.map((item) => (
                <li key={item.label} className="py-3">
                  <Link href={item.href} onClick={() => setMobileOpen(false)} className="block py-1 font-display text-3xl font-black uppercase">
                    {item.label}
                  </Link>
                  {item.children ? (
                    <ul className="mt-2 grid grid-cols-1 gap-1 pl-1 sm:grid-cols-2">
                      {item.children.map((c) => (
                        <li key={c.href + c.label}>
                          <Link href={c.href} onClick={() => setMobileOpen(false)} className="block py-1 text-white/70 hover:text-accent">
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
              <Link href={L("/apply")} onClick={() => setMobileOpen(false)} className={buttonVariants({ variant: "accent", size: "lg" })}>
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
