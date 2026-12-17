"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { investmentRequestAction, proposalAction } from "@/app/actions/dashboard";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Input } from "@/components/ui/form";

export function InvestorRequest({ projectId }: { projectId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"introduction" | "meeting" | "investment_interest">("introduction");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  if (!open) return <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>{t("dashboard.requestIntro")}</Button>;
  return (
    <div className="mt-3 space-y-2">
      <label className="sr-only" htmlFor={`rt-${projectId}`}>{t("common.category")}</label>
      <Select id={`rt-${projectId}`} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
        {(["introduction", "meeting", "investment_interest"] as const).map((r) => <option key={r} value={r}>{t(`dashboard.req_${r}`)}</option>)}
      </Select>
      <label className="sr-only" htmlFor={`rm-${projectId}`}>{t("forms.message")}</label>
      <Textarea id={`rm-${projectId}`} rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("forms.message")} maxLength={2000} />
      <Button type="button" size="sm" disabled={pending} onClick={() => start(async () => { const r = await investmentRequestAction({ projectId, type, message: message || undefined }); if (!r.ok) return void toast.error(t(r.error)); toast.success(t("dashboard.requestSent")); setOpen(false); router.refresh(); })}>{t("common.send")}</Button>
    </div>
  );
}

export function ProposalForm() {
  const { t } = useI18n();
  return (
    <ActionForm action={proposalAction} className="space-y-3" resetOnSuccess>
      {({ pending }) => (
        <>
          <Field label={t("dashboard.proposalTitle")} htmlFor="pp-title" required><Input id="pp-title" name="title" required minLength={3} /></Field>
          <Field label={t("common.category")} htmlFor="pp-type"><Select id="pp-type" name="type">{(["challenge", "joint", "pilot", "dual_education"] as const).map((x) => <option key={x} value={x}>{t(`dashboard.proposal_${x}`)}</option>)}</Select></Field>
          <Field label={t("forms.message")} htmlFor="pp-desc" required><Textarea id="pp-desc" name="description" rows={4} required minLength={10} /></Field>
          <Button type="submit" disabled={pending}>{t("common.send")}</Button>
        </>
      )}
    </ActionForm>
  );
}
