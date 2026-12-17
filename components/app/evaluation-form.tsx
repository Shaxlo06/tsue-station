"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { saveEvaluationAction } from "@/app/actions/dashboard";

type Criterion = { id: string; name: string; max_points: number };

export function EvaluationForm({ evaluationId, criteria, initial, locked }: { evaluationId: string; criteria: Criterion[]; initial: { conflict: boolean; conflictNote: string; recommendation: string; comment: string; scores: Record<string, number> }; locked: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [conflict, setConflict] = useState(initial.conflict);
  const [note, setNote] = useState(initial.conflictNote);
  const [rec, setRec] = useState(initial.recommendation);
  const [comment, setComment] = useState(initial.comment);
  const [scores, setScores] = useState<Record<string, number>>(initial.scores);
  const max = criteria.reduce((s, c) => s + c.max_points, 0);
  const raw = criteria.reduce((s, c) => s + Math.min(c.max_points, scores[c.id] ?? 0), 0);
  const total = useMemo(() => (max ? Math.round((raw / max) * 1000) / 10 : 0), [raw, max]);

  const save = (submit: boolean) =>
    start(async () => {
      const r = await saveEvaluationAction(
        evaluationId,
        {
          conflict_of_interest: conflict,
          conflict_note: note || undefined,
          recommendation: (rec || undefined) as "approve" | "revise" | "reject" | undefined,
          comment: comment || undefined,
          scores: conflict ? [] : criteria.map((c) => ({ criterion_id: c.id, score: scores[c.id] ?? 0 })),
        },
        submit,
      );
      if (!r.ok) return void toast.error(t(r.error));
      toast.success(t(submit ? "dashboard.evaluationSubmitted" : "apply.draftSaved"));
      router.refresh();
    });

  return (
    <fieldset disabled={locked || pending} className="space-y-6">
      {locked ? <p className="rounded-lg bg-soft-green p-3 text-sm">{t("dashboard.evaluationLocked")}</p> : null}
      <label className="flex items-start gap-3 rounded-xl border border-line p-4 text-sm">
        <Checkbox checked={conflict} onChange={(e) => setConflict(e.target.checked)} className="mt-0.5" />
        <span><span className="font-medium">{t("dashboard.conflict")}</span><span className="block text-muted">{t("dashboard.conflictHelp")}</span></span>
      </label>
      {conflict ? (
        <Field label={t("dashboard.conflictNote")} htmlFor="e-note"><Textarea id="e-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      ) : (
        <div className="divide-y divide-line rounded-xl border border-line">
          {criteria.map((c) => (
            <div key={c.id} className="grid items-center gap-3 p-4 sm:grid-cols-[1fr_220px_70px]">
              <label htmlFor={`s-${c.id}`} className="text-sm font-medium">{c.name}</label>
              <input id={`s-${c.id}`} type="range" min={0} max={c.max_points} step={1} value={scores[c.id] ?? 0} onChange={(e) => setScores((s) => ({ ...s, [c.id]: Number(e.target.value) }))} className="accent-[#103d2e]" />
              <span className="text-right font-mono text-sm">{scores[c.id] ?? 0} / {c.max_points}</span>
            </div>
          ))}
          <div className="flex items-center justify-between bg-off-white p-4"><span className="font-semibold">{t("common.score")}</span><span className="font-[family-name:var(--font-display)] text-2xl font-semibold" aria-live="polite">{total} / 100</span></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
        <Field label={t("dashboard.recommendation")} htmlFor="e-rec"><Select id="e-rec" value={rec} onChange={(e) => setRec(e.target.value)}><option value="">—</option>{["approve", "revise", "reject"].map((r) => <option key={r} value={r}>{t(`dashboard.rec_${r}`)}</option>)}</Select></Field>
        <Field label={t("common.comment")} htmlFor="e-comment"><Textarea id="e-comment" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={5000} /></Field>
      </div>
      {!locked ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => save(false)}>{t("dashboard.saveEvaluation")}</Button>
          <Button type="button" onClick={() => save(true)}>{t("dashboard.submitEvaluation")}</Button>
        </div>
      ) : null}
    </fieldset>
  );
}
