# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Friend groups playing together while on a call (Discord, voice chat) or at a party. One person hosts: they open a lobby, pick an area and categories, and send a link. The others join from that link, often on a phone, usually without an account. Secondary: people who come back for the single-player Daily Challenge.

## Product Purpose

GeoBingBong is a real-time multiplayer scavenger hunt inside Google Street View. Players hunt for categories like "a red car" or "a funny sign" anywhere in a chosen area, capture their finds, then vote on each other's submissions; a podium closes the round. Success means a group gets from "send the link" to playing in under a minute and wants another round.

## Positioning

- Free and in the browser: a link is enough, no signup and no paywall for normal play.
- AI-generated categories (Gemini), in five languages, so every round has a fresh board.
- A worldwide Daily Challenge (one category per day, stopwatch race, leaderboard) and community presets that anyone can play.

The open-source "GeoBingo" owns the category name in search; GeoBingBong does not claim to have invented the format.

## Operating Context

- Played while talking: players hunt in their own Street View and react on the call.
- The host configures alone; the other players wait in the lobby until the host starts.
- Invites travel as links in chat apps; a 6-character code also works.
- Daily Challenge is solo and quick, done on any device.

## Capabilities and Constraints

- Phases: lobby → Street View hunt → voting → podium. Team mode, game modes, voting modes (yes/no, scale, mixed), time limits, map areas from drawn or OSM boundary polygons.
- Optional accounts (Twitch OAuth / email) only for presets, the daily leaderboard, profiles, friends and invites.
- Five UI locales (en, de, es, fr, zh), German is the default; every user-facing string is translated.
- Google Maps / Street View is billed per map load, so the design must not add extra map instances.
- Street View imagery is Google's: it can be shown in the app but not used freely as static marketing art.

## Brand Commitments

- Name: **GeoBingBong** (one word). Some current copy still says "Geo BingBong" and should move to the one-word form.
- The app icon from commit c81a772 stays as favicon / app icon.
- Voice: playful and casual, party-game tone, never formal.

## Evidence on Hand

- Real gameplay screenshots exist in `public/` (how-to-play images).
- No testimonials, user counts, press or reviews exist. Do not invent any.

## Product Principles

1. Link to playing in under a minute: the joining friend should never need to understand settings.
2. The finds are the content: what players spot in the world is the fun, so show it.
3. Free and accountless by default; accounts only add things, never gate play.
4. Every language is first-class.
