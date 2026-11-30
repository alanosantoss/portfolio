# Awwwards Editorial & Motion Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate the portfolio landing page into a cohesive, Awwwards-caliber editorial and kinetic experience using Emil Kowalski's design engineering principles (`review-animations`, `remove-animations`, `find-animation-opportunities`, `choreograph`, `animation-performance`, `apple-design`) and the approved Concept D + Ink Wash system.

**Architecture:** Incremental, non-breaking refinements across boot/backdrop color continuity, GPU-composited card/lightbox motion, sliding spatial tab indicators, and an asymmetric editorial focal opening on Home. Preserves existing TypeScript strict mode, Vite build, Masonry layout, native aspect ratios, and all Playwright/Vitest contracts.

**Tech Stack:** Vanilla TypeScript (strict), Modular CSS with Design Tokens, GSAP (`gsap`, `Flip`, `CustomEase`), Vite, Vitest, Playwright.

**Spec:** Approved Concept D Doop Canvas (`https://doop.design/c/hqGQvfOAB0`, Page 11) and `DESIGN.md`.

## Global Constraints
- Preserve `Ink Wash` palette (`#252525`, `#2C2C2C`, `#545454`, `#A6A6A6`, `#CFCFCF`, `#7D7D7D`) and `#D8C5A3` restrained champagne accent on Welcome Gate.
- Preserve `Plus Jakarta Sans` + `Inter`, native ratios (`9:16`, `16:9`, `4:3`, `3:2`), and the 3 pillars (`Audiovisual`, `Design & Direção Criativa`, `Creative Technology`).
- Never use `any`, `@ts-ignore`, or `transition: all`; animate `transform` and `opacity` only; honor `prefers-reduced-motion` and `@media (hover: hover) and (pointer: fine)`.

## Review Focus
- Boot flash between `#111111`/`#0B0B0B`/`#161616` and `#252525` during intro → Welcome Gate → Gallery reveal.
- Card stagger blocking or delaying visibility of items past index 5 on 18-item gallery.
- Layout thrashing during Lightbox open/close if `left/top/width/height` are animated instead of `transform`.
- Mobile sticky hover or clipped editorial opening on `390×844` viewports.
- Regression on existing `vitest` (33 tests) or `playwright` (9 E2E tests).

---

### Task 1: Unify Boot & Backdrop Chromatic Continuity (`#252525`)

**Files:**
- Modify: `index.html:71`
- Modify: `src/components/welcome-gate.ts:58-63`
- Modify: `src/animations/gallery-reveal.ts:30-32,96-99`

- [ ] **Step 1: Update inline boot background and Welcome Gate backdrop**
  - In `index.html:71`, change `background-color: #111111; color: #ffffff;` to `background-color: #252525; color: #CFCFCF;`.
  - In `src/components/welcome-gate.ts:59`, change `backdrop.style.backgroundColor = "#0B0B0B";` to `backdrop.style.backgroundColor = "#252525";`.
- [ ] **Step 2: Align `gallery-reveal.ts` easing & morph surface**
  - Replace `smoothEase = bezier(0.4, 0, 0.2, 1)` with `bezier(0.23, 1, 0.32, 1)` (`--ease-out`) and update `morphSurface` `background` from `#161616` to `#2C2C2C` with `border: 1px solid #545454`.
- [ ] **Step 3: Verify**
  - Run: `npm run typecheck && npm run build`
  - Expected: 0 errors.

---

### Task 2: Replace Uniform Card Stagger & Add Media-Only Micro-Zoom

**Files:**
- Modify: `src/components/project-card.ts:15`
- Modify: `src/styles/gallery.css`
- Modify: `src/styles/quote-modal.css:15`

- [ ] **Step 1: Cap and de-uniformize card entrance stagger**
  - In `src/components/project-card.ts:15`, cap stagger to the first 6 visible cards with decaying steps (`const delays = [0, 35, 65, 90, 110, 125]; card.style.animationDelay = `${delays[index] ?? 125}ms`;`) so items 7+ enter together without waiting 600ms+.
- [ ] **Step 2: Tighten `fadeUp` & add media-only micro-zoom**
  - In `src/styles/gallery.css`, reduce `fadeUp` from `0.45s` to `240ms var(--ease-out)` starting from `translateY(8px)`.
  - Gate `.masonry-media` hover `transform: scale(1.025)` behind `@media (hover: hover) and (pointer: fine)` with `transition: transform 320ms var(--ease-out)`, keeping `.masonry-caption` completely static.
  - In `src/styles/quote-modal.css:15`, update `transition: opacity 0.24s ease, visibility 0.24s ease` to `200ms var(--ease-out)`.
- [ ] **Step 3: Verify**
  - Run: `npx eslint src tests && npm test`
  - Expected: 0 lint errors, 33/33 unit/integration tests pass.

---

### Task 3: GPU-Composited Lightbox Shared-Element Transition

**Files:**
- Modify: `src/animations/lightbox-transition.ts:96-160`

- [ ] **Step 1: Refactor `animateLightboxOpen` & `animateLightboxClose` to animate `transform` (`translate3d` + `scale`)**
  - Size `#lightbox-shared-surface` to `destRect` (or `cardRect` with `transformOrigin: "top left"`) and animate `transform: translate3d(dx, dy, 0) scale(sx, sy)` + `opacity` instead of mutating `left`, `top`, `width`, `height` every frame.
  - Remove layout properties from `willChange` (use `transform, opacity` only).
- [ ] **Step 2: Verify**
  - Run: `npm run test:e2e`
  - Expected: All 9 Playwright tests pass, including Lightbox open/close.

---

### Task 4: Sliding Spatial Indicator for Header Navigation

**Files:**
- Modify: `src/components/header.ts`
- Modify: `src/styles/header.css`

- [ ] **Step 1: Add GSAP `Flip` or measured `translateX` / `scaleX` indicator on `#category-nav`**
  - Replace static `.nav-btn.is-active::after` jump with a single `.nav-active-indicator` element inside `#category-nav` that slides smoothly (`200ms var(--ease-out)`) to the active button's `offsetLeft` and `offsetWidth` on category change, respecting `prefers-reduced-motion`.
- [ ] **Step 2: Verify**
  - Run: `npm run typecheck && npm run test:e2e`
  - Expected: Typecheck clean; E2E hash & nav tests pass.

---

### Task 5: Asymmetric Editorial Opening Strip on Home & Legacy CSS Cleanup

**Files:**
- Modify: `src/components/gallery.ts`
- Modify: `src/styles/gallery.css`
- Modify: `src/styles/index.css` (remove unused `portfolio-evolution.css` rules if safe — verify no classes used in `case-study.ts` or `before-after.ts`)
- Test: `tests/integration/gallery-and-modals.test.ts`

- [ ] **Step 1: Render compact editorial opening strip on `home` category**
  - When `options.category === "home"`, render a restrained 2-column architectural showcase (`#editorial-opening`) above `#gallery-grid`: left column with Alan Oliveira's 1-line positioning + 3-item clickable highlight index (`01`, `02`, `03`); right column with the featured 16:9 or 9:16 project frame opening directly into the Lightbox.
  - Collapse cleanly to single-column stack on `< 860px` mobile.
- [ ] **Step 2: Full verification**
  - Run: `cmd /c "npx eslint src tests && npm test && npm run build && npm run test:e2e"`
  - Expected: 0 errors, 33/33 unit/integration tests pass, Vite build succeeds, 9/9 Playwright E2E tests pass.
