"use client";
/**
 * File:        components/Lang.tsx
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     v1.0
 * Description: Which language a page speaks. Georgian is the default and needs no provider: t()
 *              returns its key. Under /en, components/EnProvider.tsx supplies the dictionary, so
 *              Georgian visitors never download the English texts.
 */
import { createContext, useContext } from "react";
import type { Variant } from "@/lib/variants.ts";

export type Lang = "ka" | "en";
export type Dictionary = { text: Record<string, string>; variants: Record<string, Record<string, readonly [string, string]>> };

export const DictionaryContext = createContext<Dictionary | null>(null);

type Vars = Record<string, string | number>;
const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k])) : s);

export function useT() {
  const dict = useContext(DictionaryContext);
  const lang: Lang = dict ? "en" : "ka";
  /** The Georgian text, or its English version. A missing one breaks development and falls back to Georgian on the live site. */
  const t = (ka: string, vars?: Vars): string => {
    if (!dict) return fill(ka, vars);
    const en = dict.text[ka];
    // "15–35 ₾" or an outside error message has no Georgian in it: nothing to translate
    if (en === undefined && /[ა-ჿ]/.test(ka) && process.env.NODE_ENV !== "production") throw new Error(`lib/en.ts has no English for "${ka}"`);
    return fill(en ?? ka, vars);
  };
  const variant = (v: Variant): readonly [name: string, desc: string] =>
    dict?.variants[v.type]?.[v.slug.slice(v.type.length + 1)] ?? [v.name, v.desc];
  /** The same page in the current language: "/privacy" → "/en/privacy". */
  const href = (path: `/${string}`) => (dict ? (path === "/" ? "/en" : `/en${path}`) : path);
  const logo = dict ? "/logo-en.svg" : "/logo.svg";   // the name in the logo is drawn, so it has its own file
  return { lang, t, variant, href, logo };
}
