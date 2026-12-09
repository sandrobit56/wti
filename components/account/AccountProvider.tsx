/**
 * File:        components/account/AccountProvider.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: The app's view of the account. Anonymous use is the default and keeps working:
 *              while loading or signed out, `state` is null and every sync call is a no-op.
 *              History and persona are sent only when the user turned personalization on
 *              (the database checks it too). Favourites are optimistic and roll back on error.
 */
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getAccountState, recordDishEvents, savePersona, toggleFavorite, type AccountState } from "@/app/account/actions.ts";

type Kind = "dish" | "venue";
type DishEvent = { slug: string; kind: "pick" | "skip" | "never"; at: number };
type Ctx = {
  state: AccountState;
  loaded: boolean;
  isFav: (kind: Kind, ref: string) => boolean;
  toggleFav: (kind: Kind, ref: string) => Promise<string | null>;   // error sentence or null
  record: (e: DishEvent[]) => void;
  persona: (answers: string[]) => void;
};

const AccountCtx = createContext<Ctx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccountState>(null);
  // anonymous visitors (no Supabase session cookie) skip the round trip entirely; this tree is client-only (ssr: false)
  const [loaded, setLoaded] = useState(() => !document.cookie.split("; ").some((c) => c.startsWith("sb-")));

  useEffect(() => {
    if (loaded) return;
    let alive = true;
    getAccountState()
      .then((s) => { if (alive) setState(s); })
      .catch((e) => console.error("account: state load failed", e))   // the app works without it
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- once per page load

  const favSet = useMemo(() => new Set((state?.favorites ?? []).map((f) => `${f.kind}:${f.ref}`)), [state]);
  const isFav = useCallback((kind: Kind, ref: string) => favSet.has(`${kind}:${ref}`), [favSet]);

  const toggleFav = useCallback(async (kind: Kind, ref: string) => {
    if (!state) return "signed-out";
    const flip = (s: AccountState, on: boolean): AccountState => s && {
      ...s, favorites: on ? [{ kind, ref }, ...s.favorites.filter((f) => !(f.kind === kind && f.ref === ref))] : s.favorites.filter((f) => !(f.kind === kind && f.ref === ref)),
    };
    const was = favSet.has(`${kind}:${ref}`);
    setState((s) => flip(s, !was));
    const r: { ok: boolean; on?: boolean; message?: string } = await toggleFavorite(kind, ref).catch(() => ({ ok: false, message: "კავშირი ვერ დამყარდა" }));
    if (!r.ok) { setState((s) => flip(s, was)); return r.message ?? "ვერ შეინახა"; }
    if (r.on === was) setState((s) => flip(s, r.on ?? was));   // server is the truth
    return null;
  }, [state, favSet]);

  const syncing = Boolean(state?.personalization && !state.user.blocked);
  const record = useCallback((e: DishEvent[]) => {
    if (syncing && e.length) void recordDishEvents(e).catch(() => { /* history is best-effort: the wheel works without it */ });
  }, [syncing]);
  const persona = useCallback((answers: string[]) => {
    if (syncing) void savePersona(answers).catch(() => { /* kept locally anyway */ });
  }, [syncing]);

  const value = useMemo<Ctx>(() => ({ state, loaded, isFav, toggleFav, record, persona }), [state, loaded, isFav, toggleFav, record, persona]);
  return <AccountCtx.Provider value={value}>{children}</AccountCtx.Provider>;
}

export function useAccount(): Ctx {
  const c = useContext(AccountCtx);
  if (!c) throw new Error("useAccount: missing <AccountProvider>");
  return c;
}
