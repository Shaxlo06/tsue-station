import { ResourceFormPage } from "@/lib/admin/form-page";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export default async function NewResource({ params, searchParams }: PageProps<{ resource: string }>) {
  const locale = await resolveLocale(params);
  const { resource } = await params;
  const competition = sp((await searchParams).competition);
  return <ResourceFormPage locale={locale} resource={resource} id={null} initial={competition && /^[0-9a-f-]{36}$/i.test(competition) ? { competition_id: competition } : undefined} />;
}
