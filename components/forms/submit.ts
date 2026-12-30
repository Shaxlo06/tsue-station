import { startTransition, type FormEvent } from "react";

/**
 * Runs a useActionState action without React's automatic form reset. The reset would discard what the user
 * typed whenever validation fails, and would silently put <select>s back to their first-rendered value.
 */
export function submitWithoutReset(action: (form: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(form));
  };
}
