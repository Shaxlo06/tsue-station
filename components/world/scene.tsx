import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The place of a 3D picture in the page. It holds a still of the same scene (public/scenes) that is there for everybody at
 * once; world.ts finds the element by its name and lets the canvas take over where WebGL can run.
 */
export function Scene({ name, sizes, still = `/scenes/${name}.webp`, className, children, ...data }: { name: string; sizes: string; still?: string | null; className?: string; children?: React.ReactNode; "data-value"?: number; "data-items"?: string; "data-words"?: string }) {
  return (
    <div data-scene={name} className={cn("scene relative", className)} {...data}>
      {still ? <Image src={still} alt="" fill sizes={sizes} className="scene-still object-contain" /> : null}
      <canvas className="absolute inset-0 h-full w-full" aria-hidden />
      {children}
    </div>
  );
}
