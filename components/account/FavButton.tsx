/**
 * File:        components/account/FavButton.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v1.0 — v12a
 * Description: Heart toggle for a dish or a venue. Signed out → it says so and links to sign-up,
 *              instead of silently doing nothing.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount } from "./AccountProvider";
import { useT } from "../Lang";

export function FavButton({ kind, id, name }: { kind: "dish" | "venue"; id: string; name: string }) {
  const { t } = useT();
  const { state, loaded, isFav, toggleFav } = useAccount();
  const [msg, setMsg] = useState<string | null>(null);
  if (!loaded) return null;
  if (!state) return <Link className="fav9 fav9--out" href="/account/login?mode=signup" aria-label={t("{name} ფავორიტებში — შექმენი ანგარიში", { name })}><Heart /><span>{t("შეინახე")}</span></Link>;
  const on = isFav(kind, id);
  return (
    <span className="fav9__wrap">
      <button type="button" className={on ? "fav9 on" : "fav9"} aria-pressed={on} aria-label={on ? t("{name} ფავორიტებიდან ამოღება", { name }) : t("{name} ფავორიტებში", { name })}
        onClick={async () => { setMsg(await toggleFav(kind, id)); }}>
        <Heart /><span>{on ? t("ფავორიტია") : t("შეინახე")}</span>
      </button>
      {msg && <span className="fav9__msg" role="status">{t(msg)}</span>}
    </span>
  );
}

function Heart() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.4 4.5 6.2 4.1c2.2-.2 4 1 5.8 3 1.8-2 3.6-3.2 5.8-3 3.8.4 5.8 4.3 4.2 7.6C19.5 16.4 12 21 12 21z" /></svg>;
}
