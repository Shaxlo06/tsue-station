import { ResourceFormPage } from "@/lib/admin/form-page";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function NewResource({ params }: PageProps<{ resource: string }>) {
  const locale = await resolveLocale(params);
  const { resource } = await params;
  return <ResourceFormPage locale={locale} resource={resource} id={null} />;
}
