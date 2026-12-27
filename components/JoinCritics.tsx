"use client";
/**
 * File:        components/JoinCritics.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: speaks English under /en (components/Lang.tsx). v13 polish (2026-12-19): the heading and the notebook tell it; the body line is gone. 3.0 — our v12 heading (Mtavruli bold + body text) restored, centred above a centred notebook. v2.9 — critic notebook object +
 *              a scroll scene, the form button at its end); rows and badge removed. v2.8 — v12 (Figma 334:1761): the question in Mtavruli capitals again, steps as full-width
 *              pink rows, and the coral badge (Figma 356:2849) is the one "გახდი კრიტიკოსი" action. v2.7 — v11 editorial: the question in normal case like every other title (one case
 *              site-wide); Mtavruli dropped. v2.6 — Figma 277:2: the question in Mtavruli capitals (lib/mtavruli), 55px ExtraBold.
 *              v2.5 — network failure no longer leaves the form stuck on "sending"; server codes are
 *              never shown raw; one thank-you for new and already-listed e-mails. v2.4 — the sign-up form opens in a pop-up (Sheet) instead of growing the section. v2.3 — step descriptions removed (icon + name only); the whole block is centred. v2.2 — Figma 211:8: the question is the headline (BPG, coral), serif line, one CTA;
 *              steps on the right; discobolus with sushi; v2.1 — stickers instead of 01/02/03, no kicker; v2.0 — editorial: kicker + title stay on the left (sticky), drop-cap manifesto and
 *              ruled numbered rows on the right, on cream paper; chapter label + how-it-works steps; one-strip title; v1.4 — word-mosaic pomegranate (collage) replaces the flat badge; v1.3 — flat critic badge (logo style, arc lettering) instead of the 3D kit; was v1.1 — "კრიტიკოსი" (not "მსაჯი"), no 3D jury figures, one button style
 * Description: The closing section's one action: "გახდი კრიტიკოსი" (become a critic).
 *              A 3D "critic's kit" (notebook, magnifier, medal, khinkali — reusable later for the
 *              rating system), a short invitation and ONE button. The
 *              button opens a short form in place (name, email, district, one line), with a
 *              consent box linked to /privacy. Same validator as the server (lib/critics.ts).
 *              Honeypot field "website" is hidden from people and screen readers.
 */
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { checkSignup, DISTRICTS, LIMITS } from "@/lib/critics.ts";
import { Sheet } from "./Sheet";
import { CriticNotebook } from "./CriticNotebook";
import { useT } from "./Lang";

const JOIN_Q = "ჭამ, აკვირდები, გული გწყდება ცუდ ხინკალზე";

/** Mkhedruli → Mtavruli (U+10D0–10FA → U+1C90–1CBA). CSS text-transform leaves Georgian alone, so it's done here. */
const mtavruli = (s: string) => s.replace(/[\u10D0-\u10FA]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x0BC0)).toUpperCase();

type Status = { kind: "closed" } | { kind: "open"; error: string | null; field: string | null } | { kind: "sending" } | { kind: "done" } | { kind: "down" };

export function JoinCritics() {
  const { t, href } = useT();
  const [status, setStatus] = useState<Status>({ kind: "closed" });
  const [open, setOpen] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const raw = { name: f.get("name"), email: f.get("email"), district: f.get("district"), loves: f.get("loves"), consent: f.get("consent") === "on", website: f.get("website") };
    const check = checkSignup(raw);
    if (!check.ok) { setStatus({ kind: "open", error: t(check.message), field: check.field }); return; }
    setStatus({ kind: "sending" });
    let res: Response;
    try {
      res = await fetch("/api/critics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(raw) });
    } catch {
      setStatus({ kind: "open", error: t("კავშირი ვერ დამყარდა — შეამოწმე ინტერნეტი და სცადე თავიდან"), field: null });
      return;
    }
    const j: { error?: string; field?: string } = await res.json().catch(() => ({}));
    if (res.ok) setStatus({ kind: "done" });
    else if (res.status === 503) setStatus({ kind: "down" });
    else if (res.status === 429) setStatus({ kind: "open", error: t("ბევრი მცდელობაა — სცადე ერთ წუთში"), field: null });
    // validation errors come back in Georgian with a field; anything else is a code, not a sentence
    else setStatus({ kind: "open", error: j.field ? (j.error ? t(j.error) : null) : t("ვერ გაიგზავნა, სცადე ცოტა ხანში"), field: j.field ?? null });
  }

  const bad = (name: string) => (status.kind === "open" && status.field === name ? true : undefined);

  return (
    <section className="join9 join12 sect" id="join" aria-labelledby="join-title">
      {/* v14: the question is smaller and sits on the notebook's shoulder; the notebook is the object */}
      <div className="join12__head">
        <h2 id="join-title" className="join9__q" aria-label={`${t(JOIN_Q)}?`}><span aria-hidden="true">{mtavruli(t(JOIN_Q))}?</span></h2>
      </div>
      <CriticNotebook done={status.kind === "done"} onJoin={() => { setStatus({ kind: "open", error: null, field: null }); setOpen(true); }} />
      {open && (
        <Sheet className="join-sheet" labelledBy="join-form-title" onClose={() => setOpen(false)}
          top={<div className="fsheet__top"><h2 id="join-form-title">{t("გახდი კრიტიკოსი")}</h2></div>}>
        {(status.kind === "open" || status.kind === "sending") && (
            <form className="join__form" onSubmit={submit} noValidate>
              <label>{t("სახელი")}<input name="name" autoComplete="given-name" maxLength={LIMITS.name} required aria-invalid={bad("name")} /></label>
              <label>{t("ელფოსტა")}<input name="email" type="email" autoComplete="email" maxLength={LIMITS.email} required aria-invalid={bad("email")} /></label>
              <label>{t("უბანი")} <small>{t("(არასავალდებულო)")}</small>
                <select name="district" defaultValue="" aria-invalid={bad("district")}>
                  <option value="">—</option>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{t(d)}</option>)}
                </select>
              </label>
              <label>{t("რა გიყვარს ყველაზე?")} <small>{t("(არასავალდებულო)")}</small><input name="loves" maxLength={LIMITS.loves} placeholder={t("მაგ. ხინკალი, რომელიც არ იღვრება")} aria-invalid={bad("loves")} /></label>
              <input className="join__hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <label className="join__consent">
                <input type="checkbox" name="consent" aria-invalid={bad("consent")} />
                <span>{t("ვეთანხმები, რომ ეს მონაცემები შეინახოთ მხოლოდ კრიტიკოსების შესარჩევად.")} <Link href={href("/privacy#critics")}>{t("დეტალები")}</Link></span>
              </label>
              {status.kind === "open" && status.error && <p className="join__error" role="alert">{status.error}</p>}
              <button className="btn9" type="submit" disabled={status.kind === "sending"}>{status.kind === "sending" ? t("იგზავნება…") : t("გაგზავნა")}</button>
            </form>
          )}

          {status.kind === "done" && (
            <p className="join__done" role="status">{t("მადლობა! როცა პირველ შეფასებას დავგეგმავთ, მოგწერთ.")}</p>
          )}
          {status.kind === "down" && <p className="join__done" role="status">{t("ფორმა ჯერ არ არის ჩართული — ცოტა ხანში დაბრუნდი.")}</p>}
          {status.kind === "done" && <button className="btn9 join-sheet__close" onClick={() => setOpen(false)}>{t("დახურვა")}</button>}
        </Sheet>
      )}
    </section>
  );
}
