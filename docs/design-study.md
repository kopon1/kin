# Design study: family.co

Studied on 2026-11-27 with the Chrome DevTools MCP (live computed styles, `document.getAnimations()`, stylesheet `@keyframes`, sampled inline styles over time). Playwright MCP was not installed, so DevTools MCP did both jobs (see BLOCKERS.md). The reference screenshots in `docs/reference-shots/` are for local comparison only and are gitignored, so none of Family's art ends up in our repo.

Only the **style** is taken from Family. No assets, copy, logo or font files.

## Grid and layout

| Thing | Desktop (1440) | Mobile (393) |
|---|---|---|
| Content max width | **1024px** centered (x 205 to 1229), side padding 1rem | 345px content, 24px side gutters |
| Nav height | 94px, not sticky on the landing page, transparent | same |
| Section rhythm | about 100 to 140px between sections, with a 1px hairline `rgba(0,0,0,.05)` / `#F2F0ED` divider between many sections | about 64 to 80px |
| Bento grid | 3 columns, 319px cards, **34px gap** (205, 558, 910), first card spans 2 rows (533px tall vs 249px) | 1 column |
| Phone trio | 3 columns of 320x321 soft cards, 24px/48px padding, colored icon + label centered below | horizontal / stacked |
| Feature rows | 2 columns, 466px each, image card left and text right, then swapped (text column starts x 763) | stacked |
| Soft grey band | full-bleed `#FBFAF9`, two-column text list (label + paragraph) | single column |

## Type scale (measured)

| Role | Font | Size / line height | Weight | Letter spacing | Color |
|---|---|---|---|---|---|
| Hero h1 | custom "Family" sans | **68 / 74.8** (1.1) | 500 | -1.36px (-2%) | `#343433` |
| Section h2 | same | **44 / 48** (1.09) | 500 | -1.35px (-3%) | `#121212` |
| Mobile hero | same | 44 / 48 | 500 | -1.35px | |
| Mobile h2 | same | 32 / 35 | 500 | -0.69px | |
| Hero sub | Inter | 17 / 26 | 500 | -0.22px | `#474645` |
| Card body | Inter | 15 / 22 | 400 | -0.13px | `rgba(71,70,69,.7)` |
| Card title | Inter | about 17 to 20 | 500 | | `#121212` |
| Small / menu desc | Inter | 14 / 20 | 400 | -0.09px | `#848281` |
| Eyebrow label | Inter | 15 to 16 | 500 | | one accent color per section (blue, green, orange, gold) |
| Checklist row | Inter | 18 | 400 to 500 | | same accent as the eyebrow, check icon in that color |

For Kin: headings in Plus Jakarta Sans 500 to 600 at -2 to -3% tracking. Hero 72 to 80px on desktop (the brief asks for 80; Family uses 68, so 76 is a middle ground), section h2 48 to 56px, mobile hero 44px, mobile h2 32px.

## Color (measured)

- Page `#FFFFFF`, soft card `#FBFAF9` (p3 0.984/0.980/0.976), soft button `#F6F4EF`, dividers `#F2F0ED`.
- Ink `#121212` for h2, `#343433` for hero, body `#474645`, muted `#848281`.
- Primary pill `#171717` with white text.
- Bright icon circles: blue `#018DFF`, green `#34C759`, purple `#9553F9`, red `#EF4444`, yellow `#FFBE4C`, orange `#F97316`.

Our tokens from the brief already match closely. I tuned them: `--bg-soft` to `#F8F7F4` (kept), `--btn-soft` to `#F4F2ED`, `--line` to `#EFEDE9`.

## Buttons and cards

| Element | Spec |
|---|---|
| Nav pill (small) | height 32, padding 0 14, radius 32, 15px/500, `transition: background-color .1s` |
| Hero pill (large) | height **48**, padding 0 24 0 22, radius 32, 17px/500, icon 20px with 8px gap |
| Secondary pill | `#F6F4EF` bg, `#121212` text |
| Press state | `transform .1s, opacity .1s` (scale about 0.97) |
| Bento card | `#FBFAF9`, radius **12px** at 1440 (screens look bigger because of the soft fill), no border, no shadow, padding 0 23 14, illustration on top, title + 2-line body at the bottom |
| Floating UI inside cards | white panel, radius 16 to 24, very soft shadow `0 0 24px rgba(0,0,0,.08 to .15)` |
| "Watch the demo" thumb | 68px row, radius 12, `box-shadow .1s` hover |
| Dropdown menu | white, radius 16, soft shadow, 14px muted description rows with 40px icon tiles |

Kin uses a larger 24 to 28px card radius (from the brief). That is a deliberate step away from Family, which keeps it the same school without being a clone.

## Motion spec

| Element | Trigger | Duration | Delay / stagger | Easing | What changes |
|---|---|---|---|---|---|
| Hero headline words | page load | about 900ms per word | first word at about 650ms, **+90ms per word** | spring / expo-out (decays like `cubic-bezier(.19,1,.22,1)`) | opacity 0 to 1, `translateY(100%)` to 0, `rotateX(-45deg)` to 0, each word in an overflow mask |
| Section reveal | scroll into view | **1000ms** | 60 to 100ms between siblings | `cubic-bezier(0.19, 1, 0.22, 1)` (expo out) | `transform` (rise about 24px) + opacity |
| Hairline divider | scroll into view | about 1000ms | | expo out | `scaleX(0)` to 1 from the right edge, opacity |
| Status timeline step | loop | fill .4s, transform .22s | about 1.2s between steps | ease / expo out | dot fill, check icon pops, row color to blue |
| "Backing up" pill | loop | spinner **1.2s linear** infinite | | linear | ring rotates `rotate(-360deg)`, then the pill swaps to the "done" state |
| Shimmer text | loop | 1.2s linear infinite | | linear | `background-position` 100% to -100% on gradient text (the "Pending" label shimmer) |
| Number ticker | loop | | | | `translateY(0 → 100% → -100% → 0)` roll |
| Testimonial marquee | always | **120s** linear infinite | | linear | `translateX(0 → -50%)` (we will not build testimonials) |
| Emoji carousel | loop | about 0.6s per slide | 2s hold | expo out | row slides one circle left, center circle scales up |
| Buttons | hover / press | bg .1s, transform .1s | | ease | bg darkens slightly, scale .97 on press |
| Nav dropdown | hover | .2s | | ease-out | opacity + translateY 4px |
| Hero illustrations | always | multi-second loops | | Lottie | characters wiggle, items bob; rendered by lottie-web as SVG |
| Phone mockups | in view | video loops | | | screen recordings with tap circles |

Libraries in use: Next.js (pages router), styled-components, Framer Motion (inline `transform` styles on words and sections), lottie-web for the hero and some bento cards, `<video>` for phone mockups. No GSAP.

## The 10 most important things

1. **One narrow column.** Everything sits in a 1024px column with a lot of white around it. The hero illustrations are the only thing that bleeds wider.
2. **Medium weight, tight tracking.** Headings are weight 500 (not bold) with about -2 to -3% letter spacing and line height about 1.1. That is the main "premium" signal.
3. **Soft warm greys, not cool greys.** Cards are `#FBFAF9`, buttons `#F6F4EF`, text `#474645`. Every grey leans slightly warm.
4. **No shadows on cards.** Surfaces are separated by fill alone. Shadows appear only on floating UI *inside* a card (a mini panel or dropdown).
5. **One accent color per section.** Each feature row has an eyebrow, checklist and icons in a single color (blue, green, orange, gold). The rest stays monochrome.
6. **Black pill and cream pill.** Two button styles only, both full pills, 48px in the hero and 32px in the nav.
7. **Cards act out the feature.** Each bento card is a tiny looping demo of the real UI (backing up, status timeline, carousel) instead of an icon.
8. **Expo-out everywhere.** `cubic-bezier(0.19, 1, 0.22, 1)` with about 1s duration for reveals, and 0.1 to 0.2s for micro interactions. Motion is fast to start and settles softly.
9. **Word-by-word hero reveal** with a slight 3D tilt (`rotateX(-45deg)`), staggered about 90ms.
10. **Illustrations are flat confetti clusters.** Two characters per side, surrounded by stars, sparkles, dots and cream backdrop circles, all flat fills with charcoal noodle limbs.

## Applied to Kin

- `--ease-out-expo: cubic-bezier(0.19, 1, 0.22, 1)`, `--dur-reveal: 1s`, `--dur-micro: .12s`.
- Landing container `max-w-[1080px]` (between Family's 1024 and the brief's 1140).
- Bento: 3 columns, 32px gap, radius 28, `#F8F7F4`.
- Hero words: same reveal technique, implemented with GSAP.
- Illustrations: hand-built SVG + GSAP loops instead of Lottie (no Lottie files provided).
