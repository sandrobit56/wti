/**
 * File:        components/admin/ActionForm.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: A <form> bound to an admin Server Action via useActionState, showing
 *              the action's Georgian result line. `confirm` asks before submitting
 *              (deletes). Submit buttons are disabled while the action runs.
 */
"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/app/admin/actions.ts";

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: ReactNode;
  confirm?: string;
  className?: string;
};

export function ActionForm({ action, children, confirm, className }: Props) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form
      action={run}
      className={className}
      onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      <fieldset disabled={pending} className="adm-fs">{children}</fieldset>
      {state && <p className={state.ok ? "adm-ok" : "adm-err"} role="status">{state.message}</p>}
    </form>
  );
}
