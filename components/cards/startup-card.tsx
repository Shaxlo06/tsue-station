import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { cn, initials } from "@/lib/utils";

export interface StartupCardData {
  name: string;
  href?: string;
  logo?: string | null;
  meta?: string | null;
  text?: string | null;
  footer?: string | null;
  website?: string | null;
  websiteLabel: string;
  /** Development stage, shown as a chip in the bottom row */
  stage?: string | null;
  badge?: string | null;
}

/**
 * Startup card (reference: stationf.co/startups). Pure presentation, so the public pages and the
 * live preview in the admin form render exactly the same markup.
 *
 * The internal link is stretched over the card with ::after; the external link is a sibling placed
 * above it, never nested inside, so it can only open the startup's own website.
 */
export function StartupCardView({ data, className }: { data: StartupCardData; className?: string }) {
  const { name, href, logo, meta, text, footer, website, websiteLabel, stage, badge } = data;
  return (
    <article data-tilt="" className={cn("glow group grid h-full min-h-[204px] grid-cols-[76px_minmax(0,1fr)] gap-4 rounded-2xl border border-line bg-white p-5 hover:shadow-[0_22px_44px_-28px_rgb(0_59_129/0.55)] sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-5", className)}>
      <div className="flex items-center justify-center transition-transform duration-500 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:scale-105">
        {logo ? (
          logo.startsWith("blob:") ? (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL in the admin preview
            <img src={logo} alt="" className="h-auto max-h-24 w-full object-contain" />
          ) : (
            <Image src={logo} alt="" width={216} height={216} className="h-auto max-h-24 w-full object-contain sm:max-h-[88px]" unoptimized={logo.startsWith("/api/")} />
          )
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-xl bg-tint text-xl font-bold text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white" aria-hidden>
            {initials(name) || "—"}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 break-words text-lg font-bold leading-snug text-ink">
            {href ? (
              <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          {badge ? <span className="mt-0.5 shrink-0 rounded-full bg-amber-soft px-2.5 py-0.5 text-xs text-[#7a4d00]">{badge}</span> : null}
        </div>
        {meta ? <p className="mt-0.5 line-clamp-1 text-[13px] font-semibold text-brand-bright">{meta}</p> : null}
        {text ? <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{text}</p> : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3 text-[13px] text-muted">
          {stage ? <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold text-brand">{stage}</span> : null}
          {footer ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
              <span className="line-clamp-1">{footer}</span>
            </span>
          ) : null}
          {website ? (
            <a href={website} target="_blank" rel="noopener noreferrer" className="group/ext relative z-10 inline-flex items-center gap-0.5 font-bold text-brand underline-offset-4 hover:underline">
              {websiteLabel}
              <span className="sr-only"> — {name}</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5" aria-hidden />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
