# Signature intro → single-column layout

Date: 2026-12-15
Status: approved in conversation, pending spec review

## Goal

Make the homepage feel powerful and personal while keeping its whimsy. The name logo
draws itself on the silk as a big moment, then settles into a calm, single-column
page modelled on `example_layout.png` (not committed). Layout direction "C":
silk is the intro's stage, the reading page is quiet and dark.

## Decisions

| Topic | Decision | Why |
|---|---|---|
| Intro | Loader unchanged → logo draws centered on silk → shrinks/glides into header | Keeps the jaw-drop moment, hands off to the calm layout |
| Move technique | framer-motion layout animation (FLIP) between a "stage" slot and the header slot | Responsive for free; survives resizes; no hand-measured rects |
| Background | Silk fades to `#171717` as the logo settles, then unmounts | Calm reading page; stops the WebGL render loop (~60% of site JS) once unused |
| Page width | Single column, `max-w-[640px]`, centered; full width with `px-6` on mobile | "Mobile-central" — desktop is a roomy phone layout |
| Header | Small logo (~300px, accent), 2-line bio in grey, GitHub · Email links inline (accent) | User picked option C (links inline, no contact footer) |
| Today section | Omitted | No settled content; add one line later (e.g. internship) if wanted |
| Projects | Stacked: name ↗, one-line description (grey), preview image full column width, rounded | User picked "stacked with image" |
| Type | Sentence case, regular PP Neue Montreal, grey secondary text | Matches the example's quiet tone |
| Dropped | Year/stack line, `ScrollCue`, full-screen work section styling, `masonboulier.webp` preload | Minimalism; dead code after the change |
| Kept | Loader, Navbar (incl. accent easter egg), palette, fonts, hover-to-redraw logo | — |

## Intro sequence and states

A single client component, `Intro` (in `src/components/Intro.tsx`), owns a phase:

- `drawing` — silk visible full-screen (fixed layer). Logo rendered large in a
  centered stage slot. Page content rendered but `opacity: 0` and non-interactive.
  Body scroll locked.
- `settled` — logo rendered in the header slot (same `layoutId`), framer animates
  the move (~0.9s, ease-in-out). Silk layer animates `opacity → 0` (~0.9s), then
  unmounts on completion. Page content fades/rises in (~0.6s, slight stagger).
  Scroll unlocked.

Transitions:

- `drawing → settled` ~0.3s after `SignatureLogo` reports its draw finished
  (`onDrawn` callback).
- **Skip:** any `wheel`, `touchmove`, `pointerdown` or `keydown` during `drawing`
  jumps straight to `settled`. The logo snaps its draw to complete (fill on) and
  then performs the move, so skipping is still smooth, not a cut.
- **Reduced motion:** start in `settled` with no move animation and no silk.

Scroll lock: `overflow: hidden` on `<html>` during `drawing`; restored on `settled`
and on unmount. `Loader` already forces scroll to the top.

## Components

- `SignatureLogo` (existing) — gains `onDrawn?: () => void` (fired once when the intro
  draw completes) and `skip?: boolean` (render fully drawn immediately). Hover/tap
  replay stays, but only once settled. Takes sizing via `className`.
- `Intro` (new) — the phase machine above; renders silk layer, stage/header logo
  slot with shared `layoutId`, and wraps the page content for the fade-in.
- `Hero` → becomes the header block: logo slot, bio, inline links. Lives inside the
  column.
- `Projects` — rewritten to the stacked list; keeps `id="work"` (Navbar uses it) and
  the existing project data minus `year`/`stack`.
- `SilkBackground` — used as a fixed full-screen layer controlled by `Intro`
  (visibility prop already exists via IntersectionObserver; unmounting handles stop).
- `page.tsx` — Loader, Navbar, then `Intro` wrapping the column (Hero + Projects).
- Delete `ScrollCue.tsx`; remove the `masonboulier.webp` preload in `layout.tsx`.
  Leave `public/masonboulier.webp` on disk.

## Styling

- Column: `mx-auto w-full max-w-[640px] px-6`, top padding ~`pt-36 md:pt-40` so the
  header clears the floating navbar, generous section gaps (~`mt-24 md:mt-32`).
- Text: primary `text-white`, secondary `text-white/55`, body `text-base md:text-lg`,
  regular weight, sentence case. Section headings ("Projects") primary, regular.
- Links: accent color with `transition-colors duration-500` so the easter egg still
  applies. Project names gain a subtle underline/↗ shift on hover.
- Images: `rounded-xl`, `next/image` with `sizes="(max-width: 688px) 100vw, 640px"`.

## Error handling / edge cases

- Draw never reports finished (e.g. tab backgrounded): a fallback timer moves to
  `settled` after the known intro duration + 1s.
- Resize during the move: handled by the layout animation.
- JS disabled / SSR: the server renders the `drawing` state; content hidden until
  hydration is acceptable for this site (it is already client-animated).

## Verification

- `tsc --noEmit` and `npm run build` pass (ESLint is currently broken by
  typescript-eslint not supporting TS 7; out of scope).
- Headless Chrome screenshots: mid-draw, settled desktop (1440×900), settled mobile,
  reduced-motion.
- Manual: the move's feel, skip-on-scroll/tap, hover redraw, accent easter egg,
  in `npm run dev` (user to judge motion feel).
