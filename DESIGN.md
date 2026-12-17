---
name: GeoBingBong
description: Bingo played in Street View, signposted like a German motorway.
colors:
  plate: "#1d5fae"
  plate-deep: "#154a8a"
  accent: "#f5b800"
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
    backgroundColor: "{colors.accent}"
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
    backgroundColor: "{colors.plate-deep}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "56px"
  plate-direction:
    backgroundColor: "{colors.plate}"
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

This road-sign world is the app identity and the default for every new or reworked surface. It replaced the dark glassmorphism identity on every screen.

**Key Characteristics:**
- Flat enamel plates with an inset white line, rounded like real sign corners.
- One accent action per screen; everything else is white on blue.
- The SignArrow is the icon: straight ahead for the main action, diagonal for exits.
- A literal scene: sky above the horizon, road and grass below.

## Colors

Signage colours on a daylight scene; saturated plates, muted landscape.

### Primary
- **Autobahn Blue** (plate): every direction and information plate on the sign surfaces. **Deep Blue** (plate-deep) is the recessed fill of inputs on a blue plate.

### Secondary
- **Sign Yellow** (accent): the one primary action, focus outlines, text selection and the caret. Text on it is Ink.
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
- **Do** keep exactly one accent action per screen.
- **Do** use the SignArrow for direction and actions, rotated rather than redrawn.
- **Do** add every new animation to the `prefers-reduced-motion` blocks in `globals.css`.
- **Do** keep all copy in the i18n files; sign text must survive German and Chinese lengths.

### Don't:
- **Don't** use the indigo-violet-fuchsia gradient, glass panels or `GlassAmbience` on a migrated surface.
- **Don't** add generic icon sets or pictograms to plates.
- **Don't** put gradients, blur or gloss on a plate.
- **Don't** use a native `<select>`; reuse `Selection` from `components/utils/Elements.tsx`.

## App screens (Operate surfaces)

Lobby, Street View, voting, podium, daily, community, account and admin run on the same world, tuned for dense work rather than the scene.

- **Ground:** plain asphalt `#2c2e31` (`--background`), no ambience layer. No sky or perspective road behind working screens.
- **Panels:** the class names are historical. `.glass` is a blue enamel plate (`#1b569f`, 2px reflective white inset line), `.glass-dark` the deeper plate (`#133f78`) for menus, overlays and the Street View HUD, `.glass-inset` the sunk well (`#123a6d`) for inputs and grouped controls. No gradient, blur or gloss.
- **Neutrals:** every `slate-*` step is retuned to road greys in `@theme`, so slate-300 is the secondary-text tone on plates and asphalt; never darker than slate-400 for text.
- **States:** selected or active = inverted plate (`bg-sign-white text-plate`); switches turn white with a blue knob; found / yes = `sign-green`; no / destructive = red-600; open bingo cells = asphalt with a dashed white border.
- **Kit:** reuse `components/utils/Elements.tsx` (`ToggleSwitch`, `ToggleButton`, `MultiToggleButton`, `RangeSlider`, `Selection`, `InfoHint`, `MaskIcon`, ...). Menus and tooltips portal to `document.body`. Feedback stays `.press` (ease-out, no overshoot) and `hover:brightness-*`; no hover translate.

## Country themes

The signage changes with the country picked in the options menu (`lib/theme.ts`, cookie `theme`, rendered as `html[data-theme]` by the root layout so the first paint is right). Components only name roles: `plate`, `plate-deep`, `accent`, `accent-ink`, the `.glass*` materials, `--plate-radius`, `--font-sans` and the `lane-*` road colours. Each theme overrides those tokens (plus Tailwind's `--radius-*`) in `app/globals.css`.

- **Germany `de`** (default): Autobahn blue, white inset line, sign yellow action, Overpass.
- **USA `us`:** Interstate green, rounder corners, warning-sign yellow action, yellow left edge line on the road.
- **UK `uk`:** deep motorway blue, broad white line and tight corners, Figtree lettering, primary-route green action with yellow lettering.
- **Japan `jp`:** expressway green, strongly rounded corners, M PLUS Rounded lettering, red action with white lettering.

Never hardcode a theme colour in a component; add a role token instead. A new country = one CSS block, an entry in `THEMES` and a `theme.<code>` string in all five locales.

Each country also has its own landing scenery (`components/home/Scenery.tsx`): a horizon landscape, verge colour, roadside plants, a roadside sign and an animal that blinks. All four are rendered and `[data-scene]` CSS shows the active one. Ambient motion (drifting clouds, birds, blinking, wind turbines) lives on the landing only; app screens stay still apart from functional feedback.

## Details, motion and sound (polish pass, Dec 2026)

Small authored details that make the road world feel built, not assembled. Each has one job; do not scatter more of them.

- **Gantry** (landing): a truss beam (two chords and a zigzag lattice, `--color-gantry` / `--color-gantry-dark`) on two posts with a shaded flank, base plate and concrete footing. The plate hangs from the beam on two clamps 24px below it and settles once after load (`.plate-swing`, a damped 1.6s swing). The lobby header reuses the same plate-on-clamps idea (`FEATURES.lobbySignHeader`).
- **Lookout** (landing, `sm` and up): a road worker in hi-vis orange sits on the beam with binoculars, legs swinging, and raises the binoculars every 9s. The explorer of the game, kept tiny.
- **Road traffic** (`components/home/RoadTraffic.tsx`, geometry in `roadGeometry.ts`): delineator posts (white, black band; one amber reflector on the right, two round ones on the left) on both verges, and every 14-26s a car that overtakes the viewer and drives to the horizon on the theme's side of the road. Clicking it honks. Items are positioned in HTML by their road point so they keep their proportions.
- **How-to-play route** (`components/how-to-play/`): one continuous road from the horizon strip to a stop line in the footer, delineators, sign posts under the step plates and a scroll-driven car.
- **Podium**: the plates rise with a sheet-metal clunk; the winner reveal drops one burst of tiny sign-plate confetti (`components/podium/SignConfetti.tsx`).

Every one of these animations is listed in the `prefers-reduced-motion` blocks; the car and the confetti are not rendered at all there.

### Sound

All effects are real recordings (CC0 / public domain, sources in `public/sounds/CREDITS.md`), played through `SoundProvider`. Never add synthesized beeps. Buttons get the soft click automatically; a control with its own sound sets `data-sound="none"` (the Street View capture buttons, whose sound is the camera shutter played in `handleSubmit`).
