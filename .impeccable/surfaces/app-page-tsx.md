---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/how-to-play/page.tsx"]
---

# Surface: landing (app/page.tsx) + how-to-play

Mode: Persuade. Audience: a friend group on a call; the host lands here to start a game and send the link, invited friends arrive mostly via /game/<id> links, not here.
Action: type a name, Create game. Secondary: Daily Challenge, Community presets, How to play, join by code.
Constraints: all copy through i18n (5 locales), name easter egg (bad names) and account-locked name stay, OptionsButton stays, server-rendered about paragraph stays for SEO.
Build path: code-led (OpenAI key has no credits; user picked the HTML sketch .impeccable/mocks/decision/model-pick.html).

## Direction contract

THESIS: The landing is a motorway sign gantry over the road: every way into the game is a destination on a sign. It refuses the centred glass card with a gradient button on a blob background.

OWN-WORLD: Asphalt ground (#1b1c1e). Motorway-green sign plates (#0f5c3a) with a white reflective border and rounded sign corners carry all navigation and the form. Sign white text set in Overpass (an open Highway Gothic), heavy and tight. Pegman/sign yellow (#f5b800) is reserved for the one primary action. A blue information plate (#1f4fa3) carries explanatory text. Arrows are authored sign arrows (SVG), the only icons.

STORY: The visitor reads "GeoBingBong — Bingo, but the board is the whole world", sees that a name and one button start a game, and sees the other destinations (Daily, Community, How to play) as exits. They believe it is free, instant and playful, then press Create game.

FIRST VIEWPORT: Desktop: gantry beam with two posts across the top; main green plate (~60% width, left) with the wordmark as the destination at display size, tagline, name field and yellow Create game with a straight-ahead arrow, "Have a code?" disclosure; right column of three stacked exit plates with diagonal arrows. Below the posts, the road with a dashed centre line leads to the blue info plate. Phone: main plate full width first, exits stacked under it, Create game above the fold.

FORM: Highway Sign Gantry, position 1 of the ordered grounded list (the IMPECCABLE'S PICK card; the roll assigned #7, the user chose the pick). seed:d38ff530ebc524fa

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
