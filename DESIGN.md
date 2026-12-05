---
name: GeoBingBong
description: Bingo played in Street View, signposted like a German motorway.
colors:
  sign-blue: "#1d5fae"
  sign-blue-deep: "#154a8a"
  sign-yellow: "#f5b800"
  sign-white: "#f2f1ec"
  sign-green: "#0f5c3a"
  sign-green-deep: "#0b4a2f"
  ink: "#111111"
  sky-top: "#a9b8c7"
  sky-horizon: "#e3e7ea"
  road: "#5c5f64"
  grass: "#5d9140"
  gantry: "#8d9399"
typography:
  display:
    fontFamily: "Overpass, Arial, sans-serif"
    fontSize: "5.25rem"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Overpass, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.25
  title:
    fontFamily: "Overpass, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.25
  body:
    fontFamily: "Overpass, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.625
  label:
    fontFamily: "Overpass, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.025em"
rounded:
  sm: "6px"
  md: "8px"
  plate: "14px"
spacing:
  plate-x: "40px"
  plate-y: "36px"
  stack: "20px"
components:
  button-primary:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 28px"
    height: "56px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "48px"
  input-on-plate:
    backgroundColor: "{colors.sign-blue-deep}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "56px"
  plate-direction:
    backgroundColor: "{colors.sign-blue}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.plate}"
    padding: "36px 40px"
  plate-info:
    backgroundColor: "{colors.sign-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
    padding: "24px 28px"
---

# Design System: GeoBingBong

## Overview

**Creative North Star: "The Motorway Gantry"**

The app is signposted like a German Autobahn. Every way into the game is a destination on a sign: the game itself is straight ahead, the other areas are exits. Blue direction plates with a white reflective line hang from a galvanised gantry against an overcast sky; below the horizon a perspective motorway runs through grass and carries the explanatory plates and the footer. The type is Overpass, heavy and tight, read at speed.

This road-sign world is the app identity and the default for every new or reworked surface. It replaced the dark glassmorphism identity. Pages that have not moved yet still follow the Legacy section at the end; do not mix the two on one surface.

**Key Characteristics:**
- Flat enamel plates with an inset white line, rounded like real sign corners.
- One sign-yellow action per screen; everything else is white on blue.
- The SignArrow is the icon: straight ahead for the main action, diagonal for exits.
- A literal scene: sky above the horizon, road and grass below.

## Colors

Signage colours on a daylight scene; saturated plates, muted landscape.

### Primary
- **Autobahn Blue** (sign-blue): every direction and information plate on the sign surfaces. **Deep Blue** (sign-blue-deep) is the recessed fill of inputs on a blue plate.

### Secondary
- **Sign Yellow** (sign-yellow): the one primary action, focus outlines, text selection and the caret. Text on it is Ink.
- **Motorway Green** (sign-green, sign-green-deep): a reserved plate colour (the `.sign-plate` default). Not used by a shipped surface today; available for a second plate class if a screen needs one.

### Neutral
- **Reflective White** (sign-white): plate lines, text on plates, road markings, white information plates.
- **Ink** (ink): text and line on white plates and on yellow.
- **Overcast Sky** (sky-top to sky-horizon): vertical gradient behind the gantry.
- **Road Grey** (road), **Verge Grass** (grass), **Galvanised Steel** (gantry): the landscape and the gantry structure. Grass and the horizon strip (#6f8f8a) are inline values today, not CSS tokens.

### Named Rules
**The One Yellow Rule.** Sign yellow fills exactly one control per screen: the action that starts a game. Secondary actions are white-outline or underlined text.

**The Plate Colour Rule.** Blue plates direct and explain inside the sky; white plates with a black line carry prose on the road. Never set long prose on yellow.

## Typography

**Display / Body Font:** Overpass (with Arial, sans-serif), loaded through `next/font` as `--font-overpass`. Geist Mono only for typed lobby codes.

**Character:** An open Highway Gothic: plain, heavy, legible at distance. One voice for the whole app.

### Hierarchy
- **Display** (900, 2.6rem phone to 5.25rem desktop, 0.9): the destination on the main plate (the wordmark, page titles).
- **Headline** (800-900, 1.875-2.25rem, tight): section plates such as the service board.
- **Title** (800, 1.5rem, 1.25): exit names and step titles.
- **Body** (500, 1rem-1.125rem, 1.625, max 55-60ch): plate prose; at 90% white on blue.
- **Label** (700, 0.875rem, 0.025em, uppercase): form labels and the primary button text only.

### Named Rules
**The Sign Weight Rule.** Plate text is 500 or heavier. Thin weights do not exist on a sign.

## Layout

A single scene stacked vertically: sky section (gantry and main plate, `max-w-6xl`, generous top padding so the plate hangs low), then the road section with plates centred on it, then the footer on the road. The main plate is a two-column grid on desktop (1.5fr / 1fr: straight-ahead content left, exits right, divided by nothing) and stacks on phones with a 2px white rule above the exits. Long pages read as a route: a vertical road with a dashed centre line, plates alternating either side on desktop, the road on the left edge on phones. Plate padding scales 24px to 40px; stacks inside plates use 20-32px gaps.

## Elevation & Depth

Depth comes from the scene, not from material. Plates are flat; one soft drop shadow under each plate hangs it in front of the sky or road.

### Shadow Vocabulary
- **Plate hang** (`0 18px 30px -18px rgba(0,0,0,0.7)`): every `.sign-plate`.
- **Screenshot hang** (`0 18px 30px -16px rgba(0,0,0,0.6)`): framed screenshots on the road.

### Named Rules
**The Flat Enamel Rule.** No gradients, gloss or blur on a plate. The only gradients in this world are the sky and the grass.

## Shapes

Plates have sign corners (14px) and a double inset border: 4px of plate colour, then 3px of line colour (`--plate`, `--plate-line` on `.sign-plate`). Controls on plates use 8px; exit-number boxes and icon tiles use 6px. Lines are solid and thick (2-4px). The road is drawn in true perspective toward one vanishing point; lane dashes grow toward the viewer.

## Components

### Buttons
- **Primary:** sign yellow, Ink text, 900 uppercase, 56px tall, 8px corners, trailing straight-ahead SignArrow. Feedback is `.press` and `hover:brightness-105`.
- **Secondary:** 2px white outline, white text, inverts to white fill with blue text on hover.
- **Text links on plates:** underlined white, hover to yellow.

### Inputs / Fields
- **Style:** deep blue fill, 2px white line at 70%, 8px corners, 56px tall.
- **Focus:** border turns sign yellow; keyboard focus elsewhere is a 3px yellow outline at 3px offset.

### Navigation
- **Exits:** a diagonal SignArrow (45 degrees) beside an exit name (Title) and a one-line destination note. Hover underlines the name and nudges the arrow along its own direction.
- **Back sign:** a small blue plate with a left SignArrow and the app name.

### Exit-Number Box
A 3px white-outlined box (6px corners, 900 weight) carrying a step number, as on a real exit sign. Used for ordered steps.

### SignArrow
`components/home/SignArrow.tsx`: one authored arrow (thick shaft, wide head), rotated per direction, `currentColor`. It is the only icon of the world.

## Do's and Don'ts

### Do:
- **Do** build new and reworked surfaces on `.sign-plate` inside a `.sign-world` root, with the sky/road scene behind them.
- **Do** keep exactly one sign-yellow action per screen.
- **Do** use the SignArrow for direction and actions, rotated rather than redrawn.
- **Do** add every new animation to the `prefers-reduced-motion` blocks in `globals.css`.
- **Do** keep all copy in the i18n files; sign text must survive German and Chinese lengths.

### Don't:
- **Don't** use the indigo-violet-fuchsia gradient, glass panels or `GlassAmbience` on a migrated surface.
- **Don't** add generic icon sets or pictograms to plates.
- **Don't** put gradients, blur or gloss on a plate.
- **Don't** use a native `<select>`; reuse `Selection` from `components/utils/Elements.tsx`.

## Legacy (pages not yet migrated: lobby, Street View, voting, podium, daily, community, account, admin)

These pages still use the previous dark glassmorphism. Keep them consistent with it until each is reworked into the road-sign world; then delete the matching rules here.

- **Canvas:** dark only, slate-900 (#0f172a) body, slate-950 for the deepest shadow. `:root` `--background` still points here.
- **No `backdrop-filter`.** The frost is faked with layered gradients and a 1px top inset highlight: `.glass` (panels), `.glass-dark` (HUD over Street View and maps), `.glass-inset` (tracks, troughs, wells). Render `GlassAmbience` once per page behind content.
- **Accents:** indigo-400/500 for focus, active and checked states; host-controlled actives use an indigo-violet fill, read-only states `bg-white/10`. Amber for at most one standout action; rose-red for destructive. These are local accents of the legacy pages, not the brand.
- **Text:** white / slate-300 labels / slate-400 secondary / slate-500 metadata. Borders translucent white (/10 dividers, /15 panels, /25 coloured buttons).
- **Shape:** rounded-3xl panels, rounded-xl/2xl cards and controls, rounded-full chips. Panels p-4 phone / p-8 desktop.
- **Feedback:** `.press`, `hover:brightness-125`, `.btn-sheen`, `.card-lift`; no hover translate.
- **Kit:** reuse `components/utils/Elements.tsx` (`ToggleSwitch`, `ToggleButton`, `MultiToggleButton`, `RangeSlider`, `Selection`, `InfoHint`, `MaskIcon`, ...). Menus and tooltips over glass portal to `document.body`. Icons: `react-icons/fa` or stroke SVGs; custom glyphs via `MaskIcon`.
