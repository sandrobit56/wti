"use client";
/**
 * File:        app/error.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-28
 * Version:     v1.0
 * Description: Any page that fails. /account has its own, so its header stays.
 */
import { ErrorPage } from "@/components/ErrorPage";

export default function RootError({ retry }: { error: unknown; retry: () => void }) {
  return <main className="container"><ErrorPage retry={retry} /></main>;
}
