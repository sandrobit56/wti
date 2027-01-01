"use client";
/**
 * File:        components/ErrorPage.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-28
 * Version:     v1.0
 * Description: What a visitor sees when a page fails on the server (for example, the accounts database is
 *              down): what happened, try again, or go home. Shared by every error.tsx.
 */
import Image from "next/image";
import Link from "next/link";
import { useT } from "./Lang";

export function ErrorPage({ retry }: { retry: () => void }) {
  const { t, href } = useT();
  return (
    <div className="notfound error14" role="alert">
      <Image className="notfound__mascot" src="/icons/mascot.svg" alt="" width={140} height={144} />
      <h1>{t("სამზარეულოში რაღაც დაიწვა")}</h1>
      <p>{t("ეს გვერდი ახლა ვერ იტვირთება. სცადე თავიდან ან ცოტა ხანში დაბრუნდი.")}</p>
      <div className="error14__do">
        <button type="button" className="btn9" onClick={retry}>{t("სცადე თავიდან")}</button>
        <Link href={href("/")} className="btn9 btn9--light">{t("მთავარზე")}</Link>
      </div>
    </div>
  );
}
