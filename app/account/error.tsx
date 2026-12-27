"use client";
/**
 * File:        app/account/error.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-28
 * Version:     v1.0
 * Description: Accounts need the database. When it cannot be reached, the header and footer stay.
 */
import { ErrorPage } from "@/components/ErrorPage";

export default function AccountError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorPage retry={retry} />;
}
