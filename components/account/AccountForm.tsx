/**
 * File:        components/account/AccountForm.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: A <form> bound to an account Server Action (useActionState). Shows the action's
 *              Georgian result line under the fields; fields are disabled while it runs.
 */
"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/app/account/actions.ts";

type Props = { action: (s: FormState, f: FormData) => Promise<FormState>; children: ReactNode; className?: string };

export function AccountForm({ action, children, className }: Props) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      <fieldset disabled={pending} className="acc-fs">{children}</fieldset>
      {state && <p className={state.ok ? "acc-ok" : "acc-err"} role="status">{state.message}</p>}
    </form>
  );
}
