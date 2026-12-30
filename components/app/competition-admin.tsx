"use client";

import { useState } from "react";
import { AdminForm } from "./admin-forms";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { useI18n } from "@/components/providers/i18n-provider";
import { competitionStatusAction, saveScoresAction } from "@/app/actions/competitions";
import { COMPETITION_STATUSES } from "@/lib/constants";

export function CompetitionStatusForm({ id, status }: { id: string; status: string }) {
  const { t } = useI18n();
  return (
    <AdminForm action={competitionStatusAction.bind(null, id)} className="flex items-center gap-2">
      {({ pending }) => (
        <>
          <Select key={status} name="status" defaultValue={status} aria-label={t("common.status")} className="w-44">{COMPETITION_STATUSES.map((s) => <option key={s} value={s}>{t(`competitionStatus.${s}`)}</option>)}</Select>
          <Button type="submit" size="sm" variant="outline" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}

/** Points of one juror for one entry; switching the juror loads their saved points. */
export function ScoreForm({ applicationId, criteria, jury, scores }: { applicationId: string; criteria: { id: string; name: string; max: number }[]; jury: { id: string; name: string }[]; scores: { jury_id: string; criterion_id: string; points: number }[] }) {
  const { t } = useI18n();
  const [juror, setJuror] = useState(jury[0]?.id ?? "");
  return (
    <AdminForm action={saveScoresAction.bind(null, applicationId)} className="flex flex-wrap items-end gap-3">
      {({ pending, fe }) => (
        <>
          <Field label={t("admin.juror")} htmlFor={`j-${applicationId}`} error={fe("jury_id")}><Select id={`j-${applicationId}`} name="jury_id" value={juror} onChange={(e) => setJuror(e.target.value)}>{jury.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</Select></Field>
          {criteria.map((c) => {
            const id = `s-${applicationId}-${c.id}`;
            return <Field key={`${juror}-${c.id}`} label={`${c.name} (0–${c.max})`} htmlFor={id} error={fe(`c_${c.id}`)}><Input id={id} name={`c_${c.id}`} type="number" min={0} max={c.max} step={0.5} defaultValue={scores.find((s) => s.jury_id === juror && s.criterion_id === c.id)?.points ?? ""} className="w-28" /></Field>;
          })}
          <Button type="submit" size="sm" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}
