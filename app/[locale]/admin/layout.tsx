import { AppShell, type NavItem } from "@/components/app/app-shell";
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
    { href: "/admin/applications", label: m("applications"), icon: "applications", group: g1, exact: true },
    { href: "/admin/applications?category=student", label: m("students"), icon: "students", group: g1 },
    { href: "/admin/applications?category=staff", label: m("staff"), icon: "staff", group: g1 },
    { href: "/admin/applications?category=researcher", label: m("researchers"), icon: "researchers", group: g1 },
    { href: "/admin/applications?category=partner", label: m("partnerProjects"), icon: "partnerProjects", group: g1 },
    { href: "/admin/evaluations", label: m("evaluations"), icon: "evaluations", group: g1 },
    { href: "/admin/r/programs", label: m("programs"), icon: "programs", group: g2 },
    { href: "/admin/mentorship", label: m("mentorship"), icon: "mentorship", group: g2 },
    { href: "/admin/investors", label: m("investors"), icon: "investors", group: g2 },
    { href: "/admin/r/partners", label: m("partners"), icon: "partners", group: g2 },
    { href: "/admin/r/pilots", label: m("pilots"), icon: "pilots", group: g2 },
    { href: "/admin/r/investments", label: m("investments"), icon: "investments", group: g2 },
    { href: "/admin/r/commercialization", label: m("commercialization"), icon: "commercialization", group: g2 },
    { href: "/admin/r/competitions", label: m("competitions"), icon: "competitions", group: g3 },
    { href: "/admin/r/events", label: m("events"), icon: "events", group: g3 },
    { href: "/admin/r/news", label: m("news"), icon: "news", group: g3 },
    { href: "/admin/content", label: m("content"), icon: "content", group: g3 },
    { href: "/admin/users", label: m("users"), icon: "users", group: g4 },
    { href: "/admin/reports", label: m("reports"), icon: "reports", group: g4 },
    { href: "/admin/notifications", label: m("notifications"), icon: "notifications", group: g4 },
    { href: "/admin/integrations", label: m("integrations"), icon: "integrations", group: g4 },
    { href: "/admin/settings", label: m("settings"), icon: "settings", group: g4 },
    { href: "/dashboard", label: t("nav.dashboard"), icon: "profile", group: " " },
  ];
  const roleLabel = session.roles.filter((r) => r !== "applicant").map((r) => t(`roles.${r}`)).join(", ");
  return (
    <AppShell items={items} variant="dark" title={t("admin.title")} user={{ name: session.profile.full_name ?? "", email: session.email, roleLabel }}>
      {children}
    </AppShell>
  );
}
