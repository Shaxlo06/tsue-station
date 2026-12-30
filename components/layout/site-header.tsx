"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const navClass = "flex items-center gap-1 whitespace-nowrap py-2 text-[13px] font-bold uppercase tracking-[0.045em] transition-colors hover:text-accent";

  // One marker under the navigation: it rests under the current section and slides to whatever is pointed at.
  const mark = useRef<HTMLSpanElement>(null);
  const settle = useCallback((to?: Element | null) => {
    const el = mark.current;
    const target = to ?? el?.parentElement?.querySelector("[data-active=true]");
    if (!el) return;
    if (!(target instanceof HTMLElement)) {
      el.style.opacity = "0";
      return;
    }
    const box = target.getBoundingClientRect();
    el.style.opacity = "1";
    el.style.width = `${box.width}px`;
    el.style.transform = `translateX(${box.left - el.parentElement!.getBoundingClientRect().left}px)`;
  }, []);
  useEffect(() => settle(), [pathname, settle]);
  const close = () => setMobileOpen(false);

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded bg-accent px-3 py-2 text-brand-deep focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("nav.skip")}
      </a>
      <header className="site-header fixed inset-x-0 top-0 z-50 bg-brand text-white on-dark">
        <div className="mx-auto site-bar flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:px-6 lg:h-[68px]">
          <Link href={L("/")} className="shrink-0" aria-label="TSUE STATION">
            <Wordmark tone="light" />
          </Link>

          <nav ref={navRef} aria-label="Main" className="relative hidden xl:block" onPointerLeave={() => settle()} onPointerOver={(e) => settle((e.target as Element).closest("[data-nav]"))} onFocus={(e) => settle(e.target.closest("[data-nav]"))} onBlur={() => settle()}>
            <span ref={mark} role="presentation" className="pointer-events-none absolute bottom-0.5 left-0 h-0.5 rounded-full bg-accent opacity-0 transition-[transform,width,opacity] duration-500 ease-[var(--ease)]" />
            <ul className="relative flex items-center gap-6 2xl:gap-8">
              {nav.map((item) => (
                <li key={item.label} className="relative" onMouseEnter={() => item.children && setOpenMenu(item.label)} onMouseLeave={() => item.children && setOpenMenu(null)}>
                  {item.children ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={openMenu === item.label}
                        aria-haspopup="true"
                        onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                        data-nav=""
                        data-magnetic=""
                        data-active={isActive(item)}
                        className={navClass}
                      >
                        {item.label}
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", openMenu === item.label && "rotate-180")} aria-hidden />
                      </button>
                      <div inert={openMenu !== item.label} className={cn("absolute -left-4 top-full pt-3 transition-[opacity,transform] duration-300 ease-[var(--ease)]", openMenu === item.label ? "opacity-100" : "pointer-events-none -translate-y-2 opacity-0")}>
                        <ul className="min-w-60 rounded-xl bg-white p-1.5 text-ink shadow-[0_24px_48px_-20px_rgb(6_36_81/0.5)]">
                          {item.children.map((c, i) => (
                            <li key={c.href + c.label} style={{ transitionDelay: openMenu === item.label ? `${i * 35}ms` : "0ms" }} className={cn("transition-[opacity,translate] duration-300 ease-[var(--ease)]", openMenu === item.label ? "opacity-100" : "-translate-y-1.5 opacity-0")}>
                              <Link href={c.href} onClick={() => setOpenMenu(null)} className="block rounded-lg px-3 py-2 text-sm font-semibold transition-[background-color,padding,color] duration-200 hover:bg-tint hover:pl-5 hover:text-brand focus-visible:outline-brand">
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
                      data-nav=""
                      data-magnetic=""
                      data-active={isActive(item)}
                      className={navClass}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher light className="hidden md:flex" />
            {user ? (
              <>
                {user.isStaff ? (
                  <Link href={L("/admin")} className="draw hidden whitespace-nowrap py-1.5 text-[13px] font-bold uppercase tracking-[0.045em] 2xl:block">
                    {t("nav.admin")}
                  </Link>
                ) : null}
                <Link href={L("/dashboard")} className={cn(buttonVariants({ variant: "outline-light", size: "sm" }), "hidden sm:inline-flex")}>
                  {t("nav.dashboard")}
                </Link>
              </>
            ) : (
              <Link href={L("/login")} className="draw mx-2 hidden py-1.5 text-[13px] font-bold uppercase tracking-[0.045em] sm:block">
                {t("nav.login")}
              </Link>
            )}
            <Link data-magnetic="" href={L("/apply")} className={cn(buttonVariants({ variant: "white", size: "sm" }), "hidden text-[13px] uppercase tracking-[0.03em] sm:inline-flex")}>
              {t("nav.apply")}
            </Link>
            <button type="button" className="rounded-full p-2 hover:bg-white/10 xl:hidden" aria-label={t("nav.menu")} aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
              <Menu className="h-6 w-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("nav.menu")}
        inert={!mobileOpen}
        className={cn(
          "on-dark fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-brand text-white transition-[clip-path,visibility] duration-500 ease-[var(--ease)] xl:hidden",
          mobileOpen ? "visible [clip-path:inset(0_0_0_0)]" : "invisible [clip-path:inset(0_0_100%_0)]",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <Link href={L("/")} onClick={close} aria-label="TSUE STATION"><Wordmark tone="light" /></Link>
          <button type="button" className="rounded-full p-2 hover:bg-white/10" aria-label={t("nav.close")} onClick={close}>
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        <nav aria-label="Mobile" className="flex flex-1 flex-col px-5 pb-8">
          <ul>
            {nav.map((item, i) => (
              <li
                key={item.label}
                style={{ transitionDelay: mobileOpen ? `${120 + i * 55}ms` : "0ms" }}
                className={cn("border-b border-white/15 py-3.5 transition-[opacity,transform] duration-500 ease-[var(--ease)]", mobileOpen ? "opacity-100" : "translate-y-6 opacity-0")}
              >
                <Link href={item.href} onClick={close} className="block text-[26px] font-bold leading-tight">
                  {item.label}
                </Link>
                {item.children ? (
                  <ul className="mt-2 flex flex-wrap gap-x-5">
                    {item.children.filter((c) => c.href !== item.href).map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} onClick={close} className="block py-1.5 text-[15px] text-white/80 hover:text-accent">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-3 pt-8">
            <Link href={L("/apply")} onClick={close} className={buttonVariants({ variant: "white", size: "lg" })}>
              {t("nav.apply")}
            </Link>
            <Link href={user ? L("/dashboard") : L("/login")} onClick={close} className={buttonVariants({ variant: "outline-light", size: "lg" })}>
              {user ? t("nav.dashboard") : t("nav.login")}
            </Link>
            {user?.isStaff ? <Link href={L("/admin")} onClick={close} className="py-2 text-center text-sm font-bold uppercase">{t("nav.admin")}</Link> : null}
            <LanguageSwitcher light className="mt-2 justify-center text-sm" />
          </div>
        </nav>
      </div>
    </>
  );
}
