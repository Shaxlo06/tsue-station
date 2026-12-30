import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverArt } from "@/components/cards/cover-art";
import { Badge, Container, DemoBadge } from "@/components/ui/misc";
import { getMentorBySlug } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath, localeNames, isLocale } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const m = await getMentorBySlug(slug);
  return m ? pageMeta(locale, `/mentors/${slug}`, m.full_name, [m.position, m.organization].filter(Boolean).join(", ")) : {};
}

export default async function MentorPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const mentor = await getMentorBySlug(slug);
  if (!mentor) notFound();
  return (
    <Container className="grid gap-12 pt-32 pb-20 md:pt-40 lg:grid-cols-[380px_1fr]">
      <CoverArt src={mentor.photo_url} alt={mentor.full_name} label={mentor.full_name} className="aspect-[4/5] rounded-[32px]" sizes="380px" priority />
      <div>
        <Link href={localePath(locale, "/mentors")} className="text-sm text-muted hover:text-ink">← {t("pages.mentorsTitle")}</Link>
        <h1 className="display-lg mt-6 flex flex-wrap items-center gap-3">{mentor.full_name}{mentor.is_demo ? <DemoBadge /> : null}</h1>
        <p className="mt-4 text-xl text-muted">{[mentor.position, mentor.organization].filter(Boolean).join(" · ")}</p>
        {mentor.expertise?.length ? (
          <div className="mt-8"><h2 className="eyebrow mb-3 text-brand">{t("common.expertise")}</h2><div className="flex flex-wrap gap-2">{mentor.expertise.map((e) => <Badge key={e} tone="brand">{t.has(`industries.${e}`) ? t(`industries.${e}`) : e}</Badge>)}</div></div>
        ) : null}
        {tr(mentor.bio, locale) ? <div className="prose-ts mt-8 text-lg">{tr(mentor.bio, locale).split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div> : null}
        {tr(mentor.experience, locale) ? <div className="mt-8"><h2 className="eyebrow mb-3 text-brand">{t("common.experience")}</h2><p className="text-lg leading-relaxed">{tr(mentor.experience, locale)}</p></div> : null}
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {mentor.languages?.length ? <div className="rounded-xl border border-line p-4"><dt className="text-sm text-muted">{t("common.languages")}</dt><dd className="mt-1 font-medium">{mentor.languages.map((l) => (isLocale(l) ? localeNames[l] : l)).join(", ")}</dd></div> : null}
          {mentor.availability ? <div className="rounded-xl border border-line p-4"><dt className="text-sm text-muted">{t("common.availability")}</dt><dd className="mt-1 font-medium">{mentor.availability}</dd></div> : null}
        </dl>
      </div>
    </Container>
  );
}
