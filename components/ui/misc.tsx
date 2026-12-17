import { cn } from "@/lib/utils";

export function Badge({ className, tone = "neutral", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "green" | "lime" | "amber" | "red" | "blue" | "lavender" | "dark" }) {
  const tones = {
    neutral: "bg-off-white text-ink border-line",
    green: "bg-soft-green text-brand border-brand/15",
    lime: "bg-lime text-brand-deep border-transparent",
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
  return <div className={cn("mx-auto w-full max-w-[1320px] px-5 md:px-8", className)} {...props} />;
}

export function SectionHeading({ eyebrow, title, text, action, className, dark }: { eyebrow?: string; title: string; text?: string; action?: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn("mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        {eyebrow ? <p className={cn("eyebrow mb-4", dark ? "text-lime" : "text-brand")}>{eyebrow}</p> : null}
        <h2 className={cn("display-md", dark ? "text-white" : "text-ink")}>{title}</h2>
        {text ? <p className={cn("mt-4 max-w-2xl text-lg leading-relaxed", dark ? "text-white/70" : "text-muted")}>{text}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({ eyebrow, title, text, children }: { eyebrow?: string; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-off-white pt-32 pb-14 md:pt-40 md:pb-20">
      <Container>
        {eyebrow ? <p className="eyebrow mb-5 text-brand">{eyebrow}</p> : null}
        <h1 className="display-lg max-w-4xl">{title}</h1>
        {text ? <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{text}</p> : null}
        {children}
      </Container>
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-line/60", className)} />;
}
