/**
 * File:        components/ReportButton.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v1.0 — "რამე არასწორია?" link + report form in a Sheet
 * Description: A small link that opens a pop-up where people say WHICH claim is
 *              wrong (allow-listed categories from lib/reports.ts) plus an optional
 *              note. Posts to /api/report. Validated on the client with the same
 *              function the server uses, so errors show before any request.
 *              No name/e-mail is asked. Honeypot field "website" catches bots.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Sheet } from "./Sheet";
import { useT } from "./Lang";
import { CLAIMS, NOTE_MAX, VENUE_CLAIMS, checkReport, type Claim } from "@/lib/reports.ts";

type Props = { dish: string; dishName: string; venue?: { id: string; name: string } };
type Status = { kind: "open"; error: string | null } | { kind: "sending" } | { kind: "done" } | { kind: "down" };

export function ReportButton({ dish, dishName, venue }: Props) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "open", error: null });
  const claims = (venue ? VENUE_CLAIMS : (Object.keys(CLAIMS) as Claim[]).filter((c) => !c.startsWith("venue_")));
  const id = venue ? `report-${venue.id}` : `report-${dish}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const raw = { dish, venue: venue?.id ?? null, claim: f.get("claim"), note: f.get("note"), website: f.get("website") };
    const check = checkReport(raw);
    if (!check.ok) { setStatus({ kind: "open", error: t(check.message) }); return; }
    setStatus({ kind: "sending" });
    let res: Response;
    try {
      res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(raw) });
    } catch {
      setStatus({ kind: "open", error: t("კავშირი ვერ დამყარდა — სცადე თავიდან") });
      return;
    }
    if (res.ok) setStatus({ kind: "done" });
    else if (res.status === 503) setStatus({ kind: "down" });
    else if (res.status === 429) setStatus({ kind: "open", error: t("ბევრი მცდელობაა — სცადე ერთ წუთში") });
    else if (res.status === 400) {
      const j: { error?: string } = await res.json().catch(() => ({}));
      setStatus({ kind: "open", error: t(j.error ?? "ვერ გაიგზავნა") });
    } else setStatus({ kind: "open", error: t("ვერ გაიგზავნა, სცადე ცოტა ხანში") });
  }

  return (
    <>
      <button type="button" className="link report9" onClick={() => { setStatus({ kind: "open", error: null }); setOpen(true); }}>
        {t("რამე არასწორია?")}
      </button>
      {open && (
        <Sheet className="join-sheet" labelledBy={`${id}-title`} onClose={() => setOpen(false)}
          top={<div className="fsheet__top"><h2 id={`${id}-title`}>{t("რა არის არასწორი?")}</h2></div>}>
          {(status.kind === "open" || status.kind === "sending") && (
            <form className="join__form" onSubmit={submit} noValidate>
              <p className="report9__about">{venue ? `${venue.name} · ${dishName}` : dishName}</p>
              <fieldset className="report9__claims">
                <legend className="sr-only">{t("რა არის არასწორი")}</legend>
                {claims.map((c) => (
                  <label key={c} className="report9__claim"><input type="radio" name="claim" value={c} /> {t(CLAIMS[c])}</label>
                ))}
              </fieldset>
              <label>{t("შენიშვნა")} <small>{t("(არასავალდებულო)")}</small>
                <textarea name="note" rows={3} maxLength={NOTE_MAX} placeholder={t("მაგ. რაჭულ ლობიანს ლორი აქვს")} />
              </label>
              <input className="join__hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              {status.kind === "open" && status.error && <p className="join__error" role="alert">{status.error}</p>}
              <button className="btn9" type="submit" disabled={status.kind === "sending"}>{status.kind === "sending" ? t("იგზავნება…") : t("გაგზავნა")}</button>
            </form>
          )}
          {status.kind === "done" && <p className="join__done" role="status">{t("მადლობა! გადავამოწმებთ და გავასწორებთ.")}</p>}
          {status.kind === "down" && <p className="join__done" role="status">{t("შეტყობინებები ჯერ არ არის ჩართული — ცოტა ხანში სცადე.")}</p>}
          {(status.kind === "done" || status.kind === "down") && <button className="btn9 join-sheet__close" onClick={() => setOpen(false)}>{t("დახურვა")}</button>}
        </Sheet>
      )}
    </>
  );
}
