import { AppShell, type NavItem } from "@/components/app/app-shell";
import { can, type Permission } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/server";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "admin.access");
  const m = (k: string) => t(`admin.menu.${k}`);
  const g1 = t("admin.groupApplications");
  const g2 = t("admin.groupEcosystem");
  const g3 = t("admin.groupContent");
  const g4 = t("admin.groupSystem");
  const items: NavItem[] = [
    { href: "/admin", label: m("overview"), icon: "overview", exact: true },
    { href: "/admin/r/startups", label: t("nav.startups"), icon: "projects", group: g2 },
    { href: "/admin/r/categories", label: m("categories"), icon: "categories", group: g2 },
    { href: "/admin/r/programs", label: t("nav.programs"), icon: "programs", group: g2 },
    { href: "/admin/r/mentors", label: m("mentors"), icon: "mentors", group: g2 },
    { href: "/admin/r/partners", label: t("nav.partners"), icon: "partners", group: g2 },
    { href: "/admin/r/ecosystem", label: m("ecosystem"), icon: "ecosystem", group: g2 },
    { href: "/admin/investors", label: m("investors"), icon: "investors", group: g2 },
    { href: "/admin/applications", label: m("applications"), icon: "applications", group: g1 },
    { href: "/admin/evaluations", label: m("evaluations"), icon: "evaluations", group: g1 },
    { href: "/admin/mentorship", label: m("mentorship"), icon: "mentorship", group: g1 },
    { href: "/admin/r/pilots", label: m("pilots"), icon: "pilots", group: g1 },
    { href: "/admin/r/investments", label: m("investments"), icon: "investments", group: g1 },
    { href: "/admin/r/commercialization", label: m("commercialization"), icon: "commercialization", group: g1 },
    { href: "/admin/r/competitions", label: m("competitions"), icon: "competitions", group: g3 },
    { href: "/admin/r/events", label: m("events"), icon: "events", group: g3 },
    { href: "/admin/r/news", label: m("news"), icon: "news", group: g3 },
    { href: "/admin/media", label: m("media"), icon: "media", group: g3 },
    { href: "/admin/content", label: m("content"), icon: "content", group: g3 },
    { href: "/admin/users", label: m("users"), icon: "users", group: g4 },
    { href: "/admin/reports", label: m("analytics"), icon: "reports", group: g4 },
    { href: "/admin/notifications", label: m("notifications"), icon: "notifications", group: g4 },
    { href: "/admin/integrations", label: m("integrations"), icon: "integrations", group: g4 },
    { href: "/admin/settings", label: m("settings"), icon: "settings", group: g4 },
    { href: "/admin/audit", label: t("admin.auditLog"), icon: "audit", group: g4 },
    { href: "/dashboard", label: t("nav.dashboard"), icon: "profile", group: " " },
  ];
  const roleLabel = session.roles.filter((r) => r !== "applicant").map((r) => t(`roles.${r}`)).join(", ");
  const allowed: Record<string, Permission> = { "/admin/settings": "settings.manage", "/admin/audit": "audit.view", "/admin/integrations": "integrations.manage" };
  const visibleItems = items.filter((i) => !allowed[i.href] || can(session.roles, allowed[i.href]));
  return (
    <AppShell items={visibleItems} variant="dark" title={t("admin.title")} user={{ name: session.profile.full_name ?? "", email: session.email, roleLabel }}>
      {children}
    </AppShell>
  );
}
