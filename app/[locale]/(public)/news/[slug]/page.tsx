import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverArt } from "@/components/cards/cover-art";
import { Container, DemoBadge } from "@/components/ui/misc";
import { getNewsBySlug } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const n = await getNewsBySlug(slug);
  return n ? pageMeta(locale, `/news/${slug}`, tr(n.title, locale), tr(n.excerpt, locale)) : {};
}

export default async function NewsArticle({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const item = await getNewsBySlug(slug);
  if (!item) notFound();
  const title = tr(item.title, locale);
  return (
    <article>
      <Container className="max-w-4xl pt-10 md:pt-14">
        <Link href={localePath(locale, "/news")} className="text-sm text-muted hover:text-ink">← {t("pages.newsTitle")}</Link>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted"><time dateTime={item.published_at ?? undefined}>{formatDate(item.published_at, locale)}</time>{item.category ? `· ${item.category}` : ""}{item.is_demo ? <DemoBadge /> : null}</p>
        <h1 className="display-lg mt-4">{title}</h1>
        {tr(item.excerpt, locale) ? <p className="mt-6 text-xl text-muted">{tr(item.excerpt, locale)}</p> : null}
      </Container>
      <Container className="max-w-5xl py-10"><CoverArt src={item.cover_url} alt={title} label={title} className="aspect-[16/9] rounded-[32px]" sizes="1000px" priority /></Container>
      <Container className="max-w-3xl pb-20">
        {item.is_demo ? <p className="mb-8 rounded-lg bg-amber-soft px-4 py-3 text-sm text-[#7a4d00]">{t("common.demoNotice")}</p> : null}
        <div className="prose-ts text-lg">{tr(item.body, locale).split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>
      </Container>
    </article>
  );
}
