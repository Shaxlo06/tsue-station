import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Scene } from "@/components/world/scene";
import { Container } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const ORDER = ["student", "researcher", "staff", "partner"] as const;
export type JoinKind = (typeof ORDER)[number];

/** Four ways in. The whole card is one link; its picture (components/world/join.ts) answers to the pointer. */
export function Join({ title, action, ground, cards, words }: { title: string; action: string; ground: string; cards: Record<JoinKind, { title: string; text: string; href: string }>; words: { steps: string[]; cta: string } }) {
  return (
    <section data-cta="" className={cn("overflow-x-clip py-10 md:py-12 lg:py-14", ground)} aria-labelledby="join-title">
      <Container>
        <h2 id="join-title" data-split="" className="display-lg above">{title}</h2>
        <ul className="join">
          {ORDER.map((k, i) => (
            <li key={k} data-reveal="" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <Link href={cards[k].href} data-tilt="" data-kind={k} className="join-card">
                <Scene name={`join-${k}`} sizes="(min-width: 1024px) 24vw, (min-width: 640px) 48vw, 100vw" className="join-art" data-words={JSON.stringify(words)} />
                <span className="join-body">
                  <span className="join-title">{cards[k].title}</span>
                  <span className="join-text">{cards[k].text}</span>
                  <span className="join-go">{action}<ArrowUpRight className="h-5 w-5" aria-hidden /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
