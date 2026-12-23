# Figma v14.2: ერთი სტილი, კომპონენტები და ეკრანები (2026-12-19)

Author: Sandro Germanishvili. ფაილი: WTI (`QuVaHjL1USyC3CQgBpkIXZ`), გვერდი **„v14.2 · საიტი (2026-12-19)“** (412:2).
სანდრომ ეს გვერდი 2026-12-20-ს თავად შეცვალა (Desktop holder 412:3) — კოდში ეს v14.3-ია (`handoff.md`).

## როგორ აიწყო
- Plugin API-ით (use_figma): რედაქტირებადი ლეიერები, ავტო-ლეიაუთი, ცვლადები.
- ზომები ლოკალური build-იდან (1440 და 390) Playwright-ით გაზომილი.
- html_to_figma და upload_assets ვერ გამოვიყენეთ: სესიის ქსელი `mcp.figma.com`-ს ბლოკავდა.

## ცვლადები და სტილები
- **WTI v14 · Color** (13): pink/50–300, coral `#ff3d5e`, coral/hover `#f2304f`, coral/deep `#d92f4c`, ink `#3b3731`,
  text `#4d473d`, paper `#fffaf2`, porcelain, spine `#4a1527`, white. scope-ები + WEB code syntax (`var(--p-*)`).
- **WTI v14 · Shape** (Desktop / Mobile): radius/pill, radius/frame 22/18, space/gutter 8/6, space/frame-pad,
  size/button 48, size/button-s 36.
- **ტექსტის სტილები v14/\***: Noto Sans Georgian. Display 223, Heading 56/50/48/32, Title 30/20,
  Index (Distance 34 Light, Name 17, Number 13), Label (Button 15/13, Chip 13, Nav 14, Tab 10.5), Body 16/13/12, Notebook 20.

## კომპონენტები (დაფა „Components · v14.2“, 418:2)

| კომპონენტი | ID | ვარიანტები / შენიშვნა |
|---|---|---|
| Button v14 | 418:28 | Primary/Secondary × M/S × Default/Hover/Disabled |
| Icon button v14 | 418:55 | share / reshuffle / dislike × Default/Hover |
| Filter chip v14 | 418:63 | Default / Active / Guests |
| Way switch v14 | 418:74 | Active = Go / Order (კოდში v14.5-დან ტექსტური ტაბებია — Figma განსაახლებელია) |
| Index row v14 | 420:3 | ტექსტის property: Number, Name, Distance, Unit |
| Nav link v14 | 420:15 | Current / Default |
| Me button | 420:16 | — |
| Header Desktop / Mobile | 420:21 / 420:64 | — |
| Tab item / Tab bar | 420:102 / 420:103 | — |
| Frame counter | 420:123 | — |
| Ring dish | 421:104 | — |
| Hero plate | 421:115 | Idle / Picked |
| Dish plate (section 2) | 421:116 | სახელი textPath-ზე |
| Persona statue | 422:81 | — |
| Badge | 422:84 | ტექსტი წრეზე |
| Notebook closed / open | 422:91 / 425:566 | — |
| Footer Desktop / Mobile | 422:103 / 422:104 | — |
| Quiz sheet | 425:541 | — |
| Motion notes | 425:722 | მოძრაობის აღწერა |

v11.2 გვერდიდან: Logo 339:9 და icon/* (home, pin, spark, pen, person-circle, arrow-down).

## ეკრანები
- **Desktop:** Home არჩევის შემდეგ (423:130), Hero საწყისი (424:467), ტესტი 1/7 (425:582), ბლოკნოტი გახსნილი (425:652).
- **Mobile:** Home არჩევის შემდეგ (424:276), Hero საწყისი (424:584).

## დარჩენილი
1. **ფოტოები:** 71 ჩარჩო (`img/dish-*`, `img/persona-*`, `img/sticker-*`). საჭიროა `mcp.figma.com` დაშვება (claude.ai →
   Settings → Capabilities), შემდეგ ატვირთვა Assets ჩარჩოში (416:2) და imageHash-ის კოპირება სახელით.
2. **Popup-ები:** PlaceSheet, ResultModal, კრიტიკოსის ფორმა.
3. **ფონები:** hero-rays / s2-bg ბიტმაპები ხაზებითა და გრადიენტით, halftone წერტილებით არის ჩანაცვლებული.
