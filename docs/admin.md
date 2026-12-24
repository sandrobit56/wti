# Admin v1 — არქიტექტურა და გადაწყვეტილებები (v10.16, 2026-12-07)

Author: Sandro Germanishvili

## რა არის
`/admin` — მხოლოდ სანდრო. მიმოხილვა, რეპორტები (new → reviewing → fixed/rejected), კრიტიკოსები, ადგილების შესწორებები
(ამოღება / კატეგორიის შეცვლა + „გამოქვეყნება“), ჟურნალი, ანგარიში (პაროლი), მომხმარებლები (v12a).

## გადაწყვეტილებები და რატომ
- **Supabase Auth, ელფოსტა + პაროლი** (magic link Supabase-ის ფოსტის ლიმიტის გამო ვერ იმუშავა). 5 მცდელობა/წუთი IP-ზე,
  ერთნაირი შეცდომის ტექსტი, პაროლი 12–72. შემდეგი: TOTP.
- **ერთი კარიბჭე: `requireAdmin()`** (`lib/admin/auth.ts`) — `getUser()` + `app_admins`; ყოველ გვერდზე (Suspense-ში) და
  ყოველ Server Action-ში. `proxy.ts` მხოლოდ სესიას აახლებს, წვდომას არ წყვეტს.
- **ბრაუზერი Supabase-ს არ ელაპარაკება** ადმინის ცხრილებზე: RLS on, policy არ აქვს, მონაცემი მხოლოდ სერვერიდან.
- **ყოველი ცვლილება → `admin_audit`** (ვინ, რა, before/after, პერსონალური მონაცემის გარეშე). ჟურნალი ვერ ჩაიწერა →
  ქმედება შეცდომით მთავრდება.
- **ადგილების შესწორებები** ბაზაშია (`venue_corrections`), საიტზე build-ით აისახება: „გამოქვეყნება“ → Vercel deploy hook →
  prebuild `scripts/pull-corrections.mjs` → ტესტები (მოძველებული id ჩაშლის production build-ს, ძველი ვერსია რჩება).
  Preview build-ები რეპოს ასლს იყენებენ (v1.1).
- **კატალოგი** (კერძები/ვერსიები/პერსონები) კოდშია — git-ის ისტორია + ტესტები.
- `cacheComponents: true` → session/cookies მხოლოდ `<Suspense>`-ში; ადმინის მონაცემი არ იკეშება.

## Env (Vercel, Production)
`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `VERCEL_DEPLOY_HOOK_URL`. არცერთი `NEXT_PUBLIC_`.
Supabase Auth → Site URL: https://wti-three.vercel.app.
