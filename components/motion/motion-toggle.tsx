"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";

const subscribe = (cb: () => void) => {
  window.addEventListener("ts-motion", cb);
  return () => window.removeEventListener("ts-motion", cb);
};

/** Lets every visitor stop the continuous animations (WCAG 2.2.2). */
export function MotionToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const off = useSyncExternalStore(subscribe, () => localStorage.getItem("ts-motion") === "off", () => false);
  const toggle = () => {
    localStorage.setItem("ts-motion", off ? "on" : "off");
    document.documentElement.dataset.motion = off ? "on" : "off";
    window.dispatchEvent(new Event("ts-motion"));
  };
  const Icon = off ? Play : Pause;
  return (
    <button type="button" onClick={toggle} className={className}>
      <Icon className="h-3 w-3" aria-hidden /> {t(off ? "footer.motionOn" : "footer.motionOff")}
    </button>
  );
}
