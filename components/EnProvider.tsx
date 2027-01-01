"use client";
/**
 * File:        components/EnProvider.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     v1.0
 * Description: Gives everything under /en the English dictionary. The only file that imports it.
 */
import type { ReactNode } from "react";
import { EN } from "@/lib/en.ts";
import { EN_VARIANTS } from "@/lib/en-variants.ts";
import { DictionaryContext, type Dictionary } from "./Lang";

const DICTIONARY: Dictionary = { text: EN, variants: EN_VARIANTS };

export function EnProvider({ children }: { children: ReactNode }) {
  return <DictionaryContext value={DICTIONARY}>{children}</DictionaryContext>;
}
