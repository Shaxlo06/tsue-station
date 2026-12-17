import { notFound } from "next/navigation";
import { ResourceFormPage } from "@/lib/admin/form-page";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function EditResource({ params }: PageProps<{ resource: string; id: string }>) {
  const locale = await resolveLocale(params);
  const { resource, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  return <ResourceFormPage locale={locale} resource={resource} id={id} />;
}
