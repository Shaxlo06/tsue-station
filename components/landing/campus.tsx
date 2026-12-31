import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Scene } from "@/components/world/scene";

export type CampusArea = { key: string; title: string; text: string; href: string };

/**
 * The ecosystem as a miniature campus. The list is the content; the 3D picture shows what happens in each place. The area
 * the aircraft flies over, or the one that is pointed at in the list, rises in the picture (visit() in world.ts).
 */
export function Campus({ title, text, link, label, areas }: { title: string; text: string; link: { href: string; label: string }; label: string; areas: CampusArea[] }) {
  return (
    <div data-campus="" className="grid items-center gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <div className="above lg:self-end">
        <h2 data-split="type" className="display-lg">{title}</h2>
        <p data-split="" className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted md:text-base">{text}</p>
        <Link href={link.href} className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand">
          <span className="draw">{link.label}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
      <Scene name="campus" sizes="(min-width: 1024px) 60vw, 100vw" className="-mx-4 aspect-[1.42] sm:mx-0 lg:row-span-2 lg:-mr-6 xl:-mr-12">
        <span data-pin="" className="campus-pin" aria-hidden />
      </Scene>
      <ul aria-label={label} className="above grid grid-cols-2 gap-x-5 lg:self-start">
        {areas.map((a) => (
          <li key={a.key} className="border-t border-line">
            <Link href={a.href} data-area={a.key} data-title={a.title} className="campus-link">
              <span className="block text-[15px] font-semibold text-ink">{a.title}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-muted">{a.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
