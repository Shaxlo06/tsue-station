import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";
import { APPLICANT_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/apply", t("pages.applyTitle"), t("pages.applyText"));
}

export default async function ApplyPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await getSession();
  const { program, category } = await searchParams;
  const selected = APPLICANT_CATEGORIES.find((c) => c === category);
  const target = (c: string) => {
    const q = new URLSearchParams({ category: c, ...(typeof program === "string" ? { program } : {}) }).toString();
    const path = `/dashboard/projects/new?${q}`;
    return session ? localePath(locale, path) : `${localePath(locale, "/login")}?next=${encodeURIComponent(path)}`;
  };
  return (
    <>
      <PageHeader title={t("pages.applyTitle")} text={t("pages.applyText")} />
      <Container className="py-14 md:py-20">
        <h2 className="display-md mb-8">{t("pages.applyChoose")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {(selected ? [selected, ...APPLICANT_CATEGORIES.filter((c) => c !== selected)] : APPLICANT_CATEGORIES).map((c) => (
            <Link key={c} href={target(c)} className={cn("group flex flex-col justify-between rounded-[32px] border bg-white p-8 transition-colors hover:border-brand", c === selected ? "border-brand" : "border-line")}>
              <div>
                <h3 className="text-2xl font-bold">{t(`streams.${c}.title`)}</h3>
                <ul className="mt-4 space-y-1 text-sm text-ink/75">{t.list(`streams.${c}.items`).slice(0, 4).map((i) => <li key={i}>— {i}</li>)}</ul>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 font-medium">{t("nav.apply")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
            </Link>
          ))}
        </div>
        {!session ? (
          <p className="mt-10 text-muted">{t("pages.applyNeedAccount")} <Link href={localePath(locale, "/register")} className={buttonVariants({ variant: "link" })}>{t("auth.registerTitle")}</Link></p>
        ) : null}
        <ol className="mt-14 grid gap-4 md:grid-cols-3">
          {t.list("apply.steps").map((s, i) => <li key={s} className="rounded-2xl border border-line p-5"><span className="font-mono text-xs text-muted">0{i + 1}</span><p className="mt-2 font-medium">{s}</p></li>)}
        </ol>
      </Container>
    </>
  );
}
