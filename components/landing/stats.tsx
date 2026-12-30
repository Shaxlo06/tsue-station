import { intlLocale, type Locale } from "@/lib/i18n/config";

/** Live figures computed from the database; the note under the row says so to visitors. */
export function Stats({ items, note, locale }: { items: { value: number; label: string }[]; note: string; locale: Locale }) {
  const format = new Intl.NumberFormat(intlLocale[locale]);
  return (
    <section className="border-b border-line" aria-label={note}>
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {items.map((i) => (
            <div key={i.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-muted">{i.label}</dt>
              <dd className="font-display text-5xl font-black leading-none text-brand">{format.format(i.value)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-muted">{note}</p>
      </div>
    </section>
  );
}
