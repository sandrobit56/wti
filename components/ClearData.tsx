/**
 * File:        components/ClearData.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-11-18
 * Version:     v1.1 — review fix: the table names and the game's best score were stored as
 *              "wti.…" and survived "delete my data". All keys now use "wti:", and the button
 *              also removes the legacy "wti." keys and sessionStorage.
 * Description: "წაშალე ჩემი მონაცემები" — removes every key this app owns from localStorage and
 *              sessionStorage, so the user can reset everything in one tap.
 */
"use client";

import { useState } from "react";

/** Every key this app writes starts with this. Import it — never hand-write a key. */
export const STORAGE_PREFIX = "wti:";
const LEGACY_PREFIX = "wti.";   // before v10.12

const ours = (k: string) => k.startsWith(STORAGE_PREFIX) || k.startsWith(LEGACY_PREFIX);

export function ClearData() {
  const [done, setDone] = useState<number | null>(null);
  function clear() {
    try {
      let n = 0;
      for (const store of [localStorage, sessionStorage]) {
        const keys = Object.keys(store).filter(ours);
        keys.forEach((k) => store.removeItem(k));
        n += keys.length;
      }
      setDone(n);
    } catch {
      setDone(0); // storage disabled → nothing was stored
    }
  }
  return (
    <p className="privacy__clear">
      <button type="button" className="pill pill--dark" onClick={clear}>წაშალე ჩემი მონაცემები</button>
      {done !== null && <span role="status">{done ? "წაიშალა. ამ ბრაუზერში ჩვენი აღარაფერი ინახება." : "ამ ბრაუზერში ჩვენი არაფერი ინახებოდა."}</span>}
    </p>
  );
}
