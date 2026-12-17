import Link from "next/link";
import { getT } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function Pagination({ page, total, pageSize, basePath, query, locale }: { page: number; total: number; pageSize: number; basePath: string; query: Record<string, string | undefined>; locale: Locale }) {
  const t = getT(locale);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...query, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${basePath}?${q.toString()}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label={t("common.page")} className="mt-12 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={href(page - 1)} className="rounded-full px-4 py-2 text-sm hover:bg-off-white">
          ← {t("common.previous")}
        </Link>
      ) : null}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center">
          {i > 0 && n - nums[i - 1] > 1 ? <span className="px-1 text-muted">…</span> : null}
          <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={cn("grid h-10 w-10 place-items-center rounded-full text-sm", n === page ? "bg-ink text-white" : "hover:bg-off-white")}>
            {n}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} className="rounded-full px-4 py-2 text-sm hover:bg-off-white">
          {t("common.next")} →
        </Link>
      ) : null}
    </nav>
  );
}
