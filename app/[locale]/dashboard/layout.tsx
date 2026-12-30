import { AppShell, type NavItem } from "@/components/app/app-shell";
import { requirePageSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { unreadCount } from "@/lib/services/notifications";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/server";
import { adminDb } from "@/lib/db";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale, "/dashboard");
  const [unread, { data: mentorRow }] = await Promise.all([unreadCount(session.id), adminDb().from("mentors").select("id").eq("profile_id", session.id).maybeSingle()]);
  const items: NavItem[] = [
    { href: "/dashboard", label: t("dashboard.overview"), icon: "overview", exact: true },
    { href: "/dashboard/projects", label: t("dashboard.projects"), icon: "projects" },
    { href: "/dashboard/projects/new", label: t("dashboard.newProject"), icon: "new", exact: true },
    { href: "/dashboard/competitions", label: t("nav.challenges"), icon: "competitions" },
    { href: "/dashboard/documents", label: t("dashboard.documents"), icon: "documents" },
    { href: "/dashboard/mentorship", label: t("dashboard.mentorship"), icon: "mentorship" },
  ];
  if (can(session.roles, "evaluations.submit")) items.push({ href: "/dashboard/evaluations", label: t("dashboard.evaluations"), icon: "evaluations" });
  if (can(session.roles, "investor.request")) items.push({ href: "/dashboard/investor", label: t("dashboard.investorSpace"), icon: "investor" });
  if (can(session.roles, "partner.propose")) items.push({ href: "/dashboard/partner", label: t("dashboard.partnerSpace"), icon: "partner" });
  items.push(
    { href: "/dashboard/notifications", label: t("dashboard.notifications"), icon: "notifications", badge: unread },
    { href: "/dashboard/profile", label: t("dashboard.profile"), icon: "profile" },
  );
  if (can(session.roles, "admin.access")) items.push({ href: "/admin", label: t("nav.admin"), icon: "admin" });
  void mentorRow;
  const roleLabel = session.roles.map((r) => t(`roles.${r}`)).join(", ") || t("roles.applicant");
  return (
    <AppShell items={items} title={t("nav.dashboard")} user={{ name: session.profile.full_name ?? "", email: session.email, roleLabel }}>
      {children}
    </AppShell>
  );
}
