# რა ვჭამოთ? (WTI) — rules for Claude Code

@AGENTS.md

## Who and how
- Owner: Sandro Germanishvili (GitHub `sandrobit56`). Answer in **Georgian**.
- Mentor style: radical candor, explain *why* briefly, MVP first, simple over clever, fail fast
  (throw when a precondition is missing), surgical changes, fix root causes.
- Every new or changed code file starts with a header block:
  File, Application (რა ვჭამოთ? (WTI)), Author (Sandro Germanishvili), Date, Version (+ what changed), Description.

## Stack
- Next.js 16 (`cacheComponents: true`) — read `node_modules/next/dist/docs/` before using an API you are unsure of.
- React 19, motion/react, GSAP (ScrollTrigger, SplitText) + Lenis (all motion lives in `components/Motion14.tsx`;
  page scrolls in code go through `lib/scroller.ts`).
- Supabase (server secret is server-only, never `NEXT_PUBLIC_`). Vercel deploys `main` to https://wti-three.vercel.app;
  branches get Preview deploys (no Supabase env there: accounts/critic signup don't work on previews).
- Styles: CSS layers globals → v8 → v9 → v11 → v12 → `app/v14.css` (loaded last, latest blocks at the bottom).

## Commands
- `npx tsc --noEmit` · `npx eslint components app lib proxy.ts` · `npm test` · `npm run build`
- Local prod check: `npm run build && npm start`

## Rules that matter
- **Never merge or push to `main` unless Sandro says so explicitly** ("`<branch>` გადაიტანე main-ში და დაპუშე").
  `main` is the live site. Work on a branch (currently `v14-polish`).
- Commit as Sandro: `git -c user.name="Sandro Germanishvili" -c user.email="sandrobit56@users.noreply.github.com" commit`.
- Never commit secrets or `.env*`. Never type credentials into pages; never create accounts for the user.
- Design source of truth: Figma file `QuVaHjL1USyC3CQgBpkIXZ`, page "v14.2 · საიტი" (412:2); Sandro edits it there.
  Use references' techniques only, never their assets or wording. Photo credits (CC BY/BY-SA) must stay reachable
  (privacy page "წყაროები").
- Respect `prefers-reduced-motion`; never hide content before JS runs.

## Where things are
- Home app: `components/Home.tsx` → `HeroField` (hero), `Paths` (section 2), `PersonaSection` (parade),
  `JoinCritics`/`CriticNotebook` (section 4), `SiteFooter`.
- Rules: `lib/spin.ts`, `lib/table.ts`, `lib/distance.ts`, `lib/places.ts`, `lib/offers.ts`.
- **Start every session with `docs/handoff.md`** (where we are, open decisions, debt). Index: `docs/README.md`
  (Figma IDs, architecture, accounts, admin, data rules, ideas). Update `docs/handoff.md` when a version ships.

## Tools Claude Code needs (set up once)
- **Figma:** connect the Figma MCP server (`claude mcp add` / Figma's Claude Code plugin) to read or edit the design file.
- **Supabase (optional):** `.env.local` with the values from Vercel → Settings → Environment Variables (never commit it).
- **GitHub CLI:** `gh` for deploy statuses (`gh api repos/sandrobit56/wti/commits/<sha>/statuses`).
