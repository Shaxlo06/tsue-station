"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { RocketGlyph } from "./rocket-glyph";

/**
 * How a heading appears; the heading gets its plain text back afterwards.
 *   data-split=""       lines rise out of a mask        data-split="type"   typed letter by letter, once per visit
 *   data-split="flip"   letters turn up like a board     data-split="focus"  words light up one after another
 */
async function splitIn(el: HTMLElement) {
  try {
    const { gsap, SplitText } = await import("./gsap");
    await document.fonts.ready;
    const kind = el.dataset.split || "lines", once = `ts-typed:${el.textContent}`;
    if (kind === "type" && sessionStorage.getItem(once)) return el.setAttribute("data-rv", "in");
    const split = SplitText.create(el, { type: kind === "lines" ? "lines" : kind === "focus" ? "words" : "words,chars", mask: kind === "lines" ? "lines" : undefined, aria: "none" });
    el.setAttribute("data-rv", "in");
    const onComplete = () => split.revert();
    if (kind === "type") {
      sessionStorage.setItem(once, "1");
      gsap.fromTo(split.chars, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: Math.min(0.034, 1.7 / split.chars.length), onComplete });
    } else if (kind === "flip") {
      gsap.from(split.chars, { yPercent: 60, rotateX: -95, transformPerspective: 500, transformOrigin: "50% 100%", autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.018, onComplete });
    } else if (kind === "focus") {
      gsap.from(split.words, { opacity: 0.16, letterSpacing: "0.03em", duration: 0.6, ease: "power2.out", stagger: 0.09, onComplete });
    } else {
      gsap.from(split.lines, { yPercent: 105, duration: 0.9, ease: "power4.out", stagger: 0.08, onComplete });
    }
  } catch {
    el.setAttribute("data-rv", "in");
  }
}

/** The mouse wheel glides instead of stepping (Lenis, loaded after the page). Touch, keyboard and trackpad inertia stay native. */
function smoothWheel(still: () => boolean) {
  let lenis: import("lenis").default | null = null;
  let frame = 0, gone = false;
  const start = async () => {
    if (gone || lenis || still()) return;
    const { default: Lenis } = await import("lenis");
    if (gone || lenis || still()) return;
    const made = (lenis = new Lenis({ lerp: 0.115, anchors: true, allowNestedScroll: true }));
    const run = (now: number) => {
      made.raf(now);
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    lenis?.destroy();
    lenis = null;
  };
  const timer = window.setTimeout(() => void start(), 1200);
  const onSwitch = () => (still() ? stop() : void start());
  window.addEventListener("ts-motion", onSwitch);
  return () => {
    gone = true;
    window.clearTimeout(timer);
    window.removeEventListener("ts-motion", onSwitch);
    stop();
  };
}

/** A thin ring trails the cursor and opens over everything that can be clicked. The real cursor stays. */
function cursorRing(still: () => boolean) {
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  document.body.append(ring);
  let x = 0, y = 0, tx = 0, ty = 0, frame = 0;
  const step = () => {
    x += (tx - x) * 0.2;
    y += (ty - y) * 0.2;
    ring.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(step) : 0;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || still()) return void (ring.dataset.on = "");
    if (!ring.dataset.on) [x, y] = [e.clientX, e.clientY];
    [tx, ty] = [e.clientX, e.clientY];
    const target = e.target instanceof Element ? e.target : null;
    ring.dataset.on = target?.closest("input, textarea, select") ? "" : target?.closest("a, button, label") ? "open" : "ring";
    frame ||= requestAnimationFrame(step);
  };
  const leave = () => (ring.dataset.on = "");
  document.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    ring.remove();
  };
}

/**
 * The script behind the site-wide motion (see "motion" in globals.css). It marks elements and sets CSS variables;
 * it never hides anything that is on screen when the page loads, so content does not depend on it.
 */
export function MotionController() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const first = useRef(true);

  useEffect(() => {
    const root = document.documentElement;
    if (localStorage.getItem("ts-motion") === "off") root.dataset.motion = "off";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = () => reduced || root.dataset.motion === "off";

    const reveal = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        reveal.unobserve(e.target);
        if (e.target instanceof HTMLElement && e.target.hasAttribute("data-split") && !still()) void splitIn(e.target);
        else e.target.setAttribute("data-rv", "in");
      }
    }, { rootMargin: "0px 0px -8% 0px" });

    const loops = new IntersectionObserver((entries) => {
      for (const e of entries) {
        e.target.toggleAttribute("data-offscreen", !e.isIntersecting);
      }
    }, { rootMargin: "80px" });

    const seen = new WeakSet<Element>();
    const scan = () => {
      for (const el of document.querySelectorAll("[data-reveal], [data-split]")) {
        if (seen.has(el)) continue;
        seen.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight || still()) continue;
        el.setAttribute("data-rv", "wait");
        reveal.observe(el);
      }
      for (const el of document.querySelectorAll("[data-loop]")) {
        if (seen.has(el)) continue;
        seen.add(el);
        loops.observe(el);
      }
    };
    scan();
    let queued = 0;
    const changes = new MutationObserver(() => {
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    // Compact header once the page has moved
    const onScroll = () => root.toggleAttribute("data-scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    changes.observe(document.body, { childList: true, subtree: true });

    const cleanups: (() => void)[] = [];
    if (window.matchMedia("(pointer: fine)").matches && !reduced) {
      cleanups.push(smoothWheel(still), cursorRing(still));
      let frame = 0;
      let last: PointerEvent | null = null;
      let active: HTMLElement | null = null;
      const release = () => {
        if (!active) return;
        active.style.translate = "";
        active.style.removeProperty("--rx");
        active.style.removeProperty("--ry");
        active = null;
      };
      const apply = () => {
        frame = 0;
        const target = last?.target;
        if (!last || !(target instanceof Element) || still()) return release();
        const el = target.closest<HTMLElement>("[data-magnetic], [data-tilt]");
        if (el !== active) release();
        if (el) {
          active = el;
          const r = el.getBoundingClientRect();
          const x = (last.clientX - r.left) / r.width - 0.5;
          const y = (last.clientY - r.top) / r.height - 0.5;
          if (el.hasAttribute("data-magnetic")) el.style.translate = `${(x * 12).toFixed(1)}px ${(y * 10).toFixed(1)}px`;
          else {
            el.style.setProperty("--mx", `${(x * 100 + 50).toFixed(1)}%`);
            el.style.setProperty("--my", `${(y * 100 + 50).toFixed(1)}%`);
            el.style.setProperty("--rx", `${(-y * 4).toFixed(2)}deg`);
            el.style.setProperty("--ry", `${(x * 4).toFixed(2)}deg`);
          }
        }
      };
      const onMove = (e: PointerEvent) => {
        last = e;
        frame ||= requestAnimationFrame(apply);
      };
      document.addEventListener("pointermove", onMove, { passive: true });
      cleanups.push(() => {
        document.removeEventListener("pointermove", onMove);
        cancelAnimationFrame(frame);
      });
    }

    // Thin progress line while the next page loads.
    let timer = 0;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented && !(e.target instanceof Element && e.target.closest("a"))) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin) return;
      if (a.pathname === location.pathname && a.search === location.search) return;
      root.dataset.navigating = "";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete root.dataset.navigating, 8000);
    };
    document.addEventListener("click", onClick);

    return () => {
      reveal.disconnect();
      loops.disconnect();
      changes.disconnect();
      cancelAnimationFrame(queued);
      window.clearTimeout(timer);
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      cleanups.forEach((f) => f());
    };
  }, []);

  useEffect(() => {
    delete document.documentElement.dataset.navigating;
  }, [pathname, search]);

  // Page transition: the new page settles into place. Skipped on the first load.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (document.documentElement.dataset.motion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.getElementById("main")?.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(0.2, 0.7, 0.1, 1)" });
  }, [pathname]);

  return <div className="nav-progress" aria-hidden><svg viewBox="-36 -14 62 28"><RocketGlyph /></svg></div>;
}
