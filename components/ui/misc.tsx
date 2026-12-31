import { cn } from "@/lib/utils";

export function Badge({ className, tone = "neutral", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "brand" | "accent" | "amber" | "red" | "blue" | "lavender" | "dark" }) {
  const tones = {
    neutral: "bg-off-white text-ink border-line",
    brand: "bg-tint text-brand border-brand/15",
    accent: "bg-accent text-brand-deep border-transparent",
    amber: "bg-amber-soft text-[#7a4d00] border-[#f0d9a8]",
    red: "bg-[#fdecea] text-danger border-[#f5c2bc]",
    blue: "bg-sky-soft text-[#1d4f85] border-[#c4dcf3]",
    lavender: "bg-lavender text-[#4b3577] border-[#dccdf3]",
    dark: "bg-brand-deep text-white border-transparent",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)} {...props} />;
}

export function DemoBadge({ label = "DEMO" }: { label?: string }) {
  return (
    <span title="Demo" className="inline-flex items-center rounded-sm bg-amber-soft px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#7a4d00]">
      {label}
    </span>
  );
}

export function EmptyState({ title, text, action, className }: { title: string; text?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-dashed border-line bg-off-white px-6 py-12 text-center", className)}>
      <div className="mx-auto mb-4 h-10 w-10 rounded-full ts-pattern" aria-hidden />
      <p className="font-medium text-ink">{title}</p>
      {text ? <p className="mx-auto mt-1 max-w-md text-sm text-muted">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-line bg-white", className)} {...props} />;
}

export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 md:px-6", className)} {...props} />;
}

export function SectionHeading({ eyebrow, title, text, action, className, dark }: { eyebrow?: string; title: string; text?: string; action?: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn("above mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-7", className)}>
      <div className="max-w-3xl">
        {eyebrow ? <p className={cn("eyebrow mb-4", dark ? "text-accent" : "text-brand")}>{eyebrow}</p> : null}
        <h2 data-split="" className={cn("display-lg", dark ? "text-white" : "text-ink")}>{title}</h2>
        {text ? <p data-reveal="" className={cn("mt-3 max-w-xl text-[15px] leading-relaxed md:text-base", dark ? "text-white/70" : "text-muted")}>{text}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({ eyebrow, title, text, children }: { eyebrow?: string; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <section className="pt-8 pb-5 md:pt-11 md:pb-6">
      <Container>
        {eyebrow ? <p className="eyebrow mb-3 text-brand">{eyebrow}</p> : null}
        <h1 className="display-lg max-w-4xl"><span className="line"><span>{title}</span></span></h1>
        {text ? <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted md:text-base">{text}</p> : null}
        {children}
      </Container>
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-line/60", className)} />;
}
