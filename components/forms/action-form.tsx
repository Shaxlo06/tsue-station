"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitWithoutReset } from "@/components/forms/submit";
import { useI18n } from "@/components/providers/i18n-provider";
import type { ActionResult } from "@/lib/actions";
import { cn } from "@/lib/utils";

type Action = (state: unknown, form: FormData) => Promise<ActionResult<unknown>>;

/** Progressive-enhancement form bound to a server action with translated feedback. */
export function ActionForm({ action, children, className, resetOnSuccess = true, successClassName, compact }: { action: Action; children: (state: { pending: boolean; fieldError: (name: string) => string | undefined }) => React.ReactNode; className?: string; resetOnSuccess?: boolean; successClassName?: string; /** Keeps no empty line for the answer. */ compact?: boolean }) {
  const { t } = useI18n();
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  const fieldError = (name: string) => {
    if (!state || state.ok) return undefined;
    const key = state.fieldErrors?.[name];
    return key ? t(key) : undefined;
  };
  return (
    <form ref={ref} action={formAction} onSubmit={submitWithoutReset(formAction)} className={className} noValidate>
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {children({ pending, fieldError })}
      <div aria-live="polite" className={cn("text-sm", compact ? "[&>p]:mt-3" : "mt-3 min-h-5")}>
        {state?.ok && state.message ? <p className={cn("text-success", successClassName)}>{t(state.message)}</p> : null}
        {state && !state.ok ? <p className="text-danger">{t(state.error)}</p> : null}
      </div>
    </form>
  );
}
