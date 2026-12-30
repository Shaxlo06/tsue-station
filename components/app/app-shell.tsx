"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3, Bell, BookOpen, Briefcase, Building2, CalendarDays, ClipboardCheck, Coins, FileText, FlaskConical, FolderKanban, GraduationCap, Handshake, Inbox,
  LayoutDashboard, LogOut, Mail, Orbit, Menu, Newspaper, Plug, PlusCircle, Images, Rocket, ScrollText, Settings, Tags, Shield, Sparkles, Trophy, User, UserCog, Users, X, Layers, Megaphone, type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Wordmark } from "@/components/layout/wordmark";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { signOut } from "@/app/actions/auth";
import { localePath, stripLocale } from "@/lib/i18n/config";
import { cn, initials } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard, projects: FolderKanban, new: PlusCircle, documents: FileText, mentorship: GraduationCap, evaluations: ClipboardCheck, notifications: Bell,
  profile: User, investor: Coins, partner: Handshake, admin: Shield, applications: Inbox, students: GraduationCap, staff: Briefcase, researchers: FlaskConical,
  partnerProjects: Handshake, programs: Layers, investors: Coins, partners: Building2, ecosystem: Orbit, pilots: Rocket, investments: Coins, commercialization: Sparkles, competitions: Trophy,
  events: CalendarDays, news: Newspaper, users: UserCog, reports: BarChart3, content: BookOpen, integrations: Plug, settings: Settings, mentors: Users, messages: Mail, broadcast: Megaphone, categories: Tags, media: Images, audit: ScrollText,
};

export type NavItem = { href: string; label: string; icon: string; badge?: number; group?: string; exact?: boolean };

export function AppShell({ items, user, title, children, variant = "light" }: { items: NavItem[]; user: { name: string; email: string; roleLabel: string }; title: string; children: React.ReactNode; variant?: "light" | "dark" }) {
  const { t, locale } = useI18n();
  const pathname = stripLocale(usePathname() ?? "/");
  // The mobile menu is tied to the path it was opened on, so navigating closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);
  const dark = variant === "dark";

  const matches = (item: NavItem) => {
    const [path, query] = item.href.split("?");
    if (query) return false;
    return item.exact ? pathname === path : pathname === path || pathname.startsWith(path + "/");
  };
  // Only the most specific matching item is active (e.g. "New application" over "My projects").
  const activeHref = items.filter(matches).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (item: NavItem) => item.href === activeHref;

  const nav = (
    <nav aria-label={title} className="flex-1 overflow-y-auto px-3 py-4">
      {items.map((item, i) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const active = isActive(item);
        const showGroup = item.group && item.group !== items[i - 1]?.group;
        return (
          <div key={item.href + item.label}>
            {showGroup ? <p className={cn("mt-5 mb-1 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em]", dark ? "text-white/40" : "text-muted")}>{item.group}</p> : null}
            <Link
              href={localePath(locale, item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                dark ? (active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white") : active ? "bg-tint font-medium text-brand" : "text-ink/75 hover:bg-off-white hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge ? <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-brand-deep">{item.badge}</span> : null}
            </Link>
          </div>
        );
      })}
    </nav>
  );

  const footer = (
    <div className={cn("border-t p-4", dark ? "border-white/10" : "border-line")}>
      <div className="flex items-center gap-3">
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold", dark ? "bg-accent text-brand-deep" : "bg-brand text-white")}>{initials(user.name || user.email)}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm font-medium", dark && "text-white")}>{user.name || user.email}</p>
          <p className={cn("truncate text-xs", dark ? "text-white/50" : "text-muted")}>{user.roleLabel}</p>
        </div>
        <form action={signOut}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className={cn("rounded-md p-2", dark ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-muted hover:bg-off-white hover:text-ink")} aria-label={t("nav.logout")} title={t("nav.logout")}>
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className={cn("min-h-screen", dark ? "bg-off-white" : "bg-off-white")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2">{t("nav.skip")}</a>
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r lg:flex", dark ? "on-dark border-white/10 bg-brand-deep" : "border-line bg-white")}>
        <div className="flex h-16 items-center px-6">
          <Link href={localePath(locale, "/")}><Wordmark tone={dark ? "light" : "dark"} /></Link>
        </div>
        {nav}
        {footer}
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:ml-64 lg:px-8">
        <div className="flex items-center gap-3">
          <button type="button" className="rounded-md p-2 lg:hidden" onClick={() => setOpen(true)} aria-label={t("nav.menu")} aria-expanded={open}>
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <p className="text-sm font-semibold">{title}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href={localePath(locale, "/")} className="hidden rounded-full border border-line px-3 py-1.5 text-xs hover:bg-off-white sm:inline-block">{t("nav.home")} ↗</Link>
        </div>
      </header>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={title}>
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className={cn("absolute inset-y-0 left-0 flex w-72 flex-col", dark ? "on-dark bg-brand-deep" : "bg-white")}>
            <div className="flex h-16 items-center justify-between px-5">
              <Wordmark tone={dark ? "light" : "dark"} />
              <button type="button" onClick={() => setOpen(false)} className={cn("rounded-md p-2", dark && "text-white")} aria-label={t("common.close")}><X className="h-5 w-5" aria-hidden /></button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      ) : null}
      <main id="main" className="px-4 py-8 lg:ml-64 lg:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

export function PageTitle({ title, text, actions }: { title: string; text?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {text ? <p className="mt-1 text-muted">{text}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
