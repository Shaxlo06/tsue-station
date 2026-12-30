"use client";

import { useEffect, useState, type RefObject } from "react";
import { StartupCardView, type StartupCardData } from "@/components/cards/startup-card";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Locale } from "@/lib/i18n/config";
import { safeExternalUrl } from "@/lib/utils";

/** Live card preview: reads the surrounding (uncontrolled) form on every input event. */
export function StartupPreview({ formRef, locale }: { formRef: RefObject<HTMLFormElement | null>; locale: Locale }) {
  const { t } = useI18n();
  const [data, setData] = useState<StartupCardData>({ name: "…", websiteLabel: "" });

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    let objectUrl: string | null = null;
    let lastFile: File | null = null;
    const read = () => {
      const f = new FormData(form);
      const s = (k: string) => String(f.get(k) ?? "").trim();
      const localized = (k: string) => s(`${k}.${locale}`) || s(`${k}.uz`) || s(`${k}.en`) || s(`${k}.ru`);
      const file = f.get("logo_url__file");
      const picked = file instanceof File && file.size > 0 && file.type.startsWith("image/") ? file : null;
      if (picked?.name !== lastFile?.name || picked?.size !== lastFile?.size) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = picked ? URL.createObjectURL(picked) : null;
        lastFile = picked;
      }
      const category = (form.elements.namedItem("industry_code") as HTMLSelectElement | null)?.selectedOptions[0];
      const saved = s("logo_url");
      const servable = saved.startsWith("/") || saved.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL || "\0");
      setData({
        name: s("name") || "…",
        logo: objectUrl ?? (servable ? saved : null),
        meta: [category?.value ? category.text : null, s("supporting_org")].filter(Boolean).join(" · ") || null,
        text: localized("short_description") || null,
        footer: s("achievements").split("\n").find((x) => x.trim()) || null,
        stage: s("stage") ? t(`stages.${s("stage")}`) : null,
        website: safeExternalUrl(s("website")),
        websiteLabel: t("links.visit"),
      });
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [formRef, locale, t]);

  return (
    <section aria-label={t("admin.startup.preview")} className="rounded-2xl bg-off-white p-5">
      <p className="mb-3 text-sm font-bold">{t("admin.startup.preview")}</p>
      <div className="max-w-[420px]">
        <StartupCardView data={data} />
      </div>
    </section>
  );
}
