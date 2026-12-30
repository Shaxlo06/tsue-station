"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Instant search and filtering. The form still works as a plain GET form without JavaScript; with it, every change
 * updates the address, and the server returns the matching startups.
 */
export function DirectoryFilters({ base, query, chips, advanced, children }: { base: string; query: Record<string, string>; chips: { value: string; label: string }[]; advanced: React.ReactNode; children: React.ReactNode }) {
  const { t } = useI18n();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef(0);
  const [pending, start] = useTransition();
  const current = new URLSearchParams(query).toString();

  const read = () => new URLSearchParams([...new FormData(form.current!).entries()].filter(([k, v]) => v && !(k === "sort" && v === "featured")) as [string, string][]).toString();
  const apply = (delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const next = read();
      start(() => router.replace(next ? `${base}?${next}` : base, { scroll: false }));
    }, delay);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Back / forward and "reset" change the address from outside: bring the fields in line, but never while typing.
  useEffect(() => {
    const el = form.current;
    if (!el || el.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement && document.activeElement.type !== "radio") return;
    const q = new URLSearchParams(current);
    for (const f of el.elements) {
      if (f instanceof HTMLInputElement && f.type === "radio") f.checked = f.value === (q.get(f.name) ?? "");
      else if ((f instanceof HTMLInputElement || f instanceof HTMLSelectElement) && f.name) f.value = q.get(f.name) ?? (f.name === "sort" ? "featured" : "");
    }
  }, [current]);

  return (
    <>
      <form ref={form} method="get" action={base} role="search" onSubmit={(e) => { e.preventDefault(); apply(0); }} onChange={(e) => apply((e.target as HTMLElement).matches("input:not([type=radio])") ? 280 : 0)}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-0 top-1/2 h-7 w-7 -translate-y-1/2 text-brand" aria-hidden />
          <label htmlFor="f-q" className="sr-only">{t("common.search")}</label>
          <input id="f-q" name="q" type="search" defaultValue={query.q ?? ""} placeholder={t("common.searchPlaceholder")} autoComplete="off" className="h-16 w-full border-b-2 border-ink bg-transparent pl-11 text-xl outline-none transition-colors placeholder:text-muted focus:border-brand md:text-2xl" />
        </div>
        <fieldset className="mt-6 min-w-0">
          <legend className="sr-only">{t("pages.industry")}</legend>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0">
            {[{ value: "", label: t("common.all") }, ...chips].map((c) => (
              <label key={c.value} className="relative shrink-0 cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-bold transition-colors duration-300 hover:border-brand has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-bright">
                <input type="radio" name="industry" value={c.value} defaultChecked={(query.industry ?? "") === c.value} className="sr-only" />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        {advanced}
      </form>
      <div className={cn("transition-opacity duration-300", pending && "opacity-40")} aria-busy={pending}>{children}</div>
    </>
  );
}
