import { PageTitle } from "@/components/app/app-shell";
import { ApplicationWizard } from "@/components/forms/application-wizard";
import { EMPTY_APPLICATION } from "@/lib/validations/application";
import { requirePageSession } from "@/lib/auth/session";
import { wizardOptions } from "@/lib/services/wizard-data";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { APPLICANT_CATEGORIES } from "@/lib/constants";

export default async function NewProject({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale, "/dashboard/projects/new");
  const q = await searchParams;
  const { programs, maxMb } = await wizardOptions(locale);
  const program = sp(q.program);
  const category = sp(q.category);
  const p = session.profile;
  const initial = {
    ...EMPTY_APPLICATION,
    applicant_category: (APPLICANT_CATEGORIES as readonly string[]).includes(category ?? "") ? (category as never) : ((p.applicant_category ?? "") as never),
    full_name: p.full_name ?? "",
    email: p.email ?? session.email,
    phone: p.phone ?? "",
    organization: p.organization_name ?? "",
    faculty: p.faculty ?? "",
    department: p.department ?? "",
    position: p.position ?? "",
    program_id: programs.some((x) => x.id === program) ? program! : "",
  };
  return (
    <>
      <PageTitle title={t("pages.applyTitle")} text={t("dashboard.newProjectText")} />
      <ApplicationWizard initial={initial} applicationId={null} programs={programs} documents={[]} maxMb={maxMb} />
    </>
  );
}
