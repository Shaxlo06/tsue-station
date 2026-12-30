"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { RocketGlyph } from "./orbits";

/** Lines of a heading rise one after another; the heading gets its plain text back afterwards. */
async function splitIn(el: HTMLElement) {
  try {
    const { gsap, SplitText } = await import("./gsap");
    await document.fonts.ready;
    const split = SplitText.create(el, { type: "lines", mask: "lines", aria: "none" });
    el.setAttribute("data-rv", "in");
    gsap.from(split.lines, { yPercent: 105, rotate: 2.5, transformOrigin: "0 100%", duration: 1, ease: "power4.out", stagger: 0.09, onComplete: () => split.revert() });
  } catch {
    el.setAttribute("data-rv", "in");
  }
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
        for (const svg of e.target.querySelectorAll("svg")) {
          if (e.isIntersecting && !still() && svg.getClientRects().length && !svg.closest("[data-live] .hero-orbits")) svg.unpauseAnimations();
          else svg.pauseAnimations();
        }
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

    // Switching motion off in the footer also stops the SVG orbits.
    const onSwitch = () => document.querySelectorAll<SVGSVGElement>("[data-loop] svg").forEach((s) => (still() || !s.getClientRects().length || s.closest("[data-live] .hero-orbits") ? s.pauseAnimations() : s.unpauseAnimations()));
    window.addEventListener("ts-motion", onSwitch);

    const cleanups: (() => void)[] = [];
    if (window.matchMedia("(pointer: fine)").matches && !reduced) {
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
      window.removeEventListener("ts-motion", onSwitch);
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
