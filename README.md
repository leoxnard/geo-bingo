# 🌍 Geo BingBong

Geo BingBong is a multiplayer geolocation game that brings the fun of Bingo into Google Street View! Players jump into a game, navigate through Street View, and try to find specific categories or locations to complete their Bingo boards or lists. After the hunting phase, players vote on each other's finds, leading to a final podium ranking.

## Features

- **Real-Time Multiplayer:** Built with [Supabase](https://supabase.com) Realtime to instantly sync player states, submissions, and voting.
- **Interactive Street View:** Utilizes the Google Maps JavaScript API and Street View Static API so players can explore and capture the perfect angle of their findings.
- **Daily Challenge:** A single global challenge every day — find a category in Street View as fast as you can and race a worldwide leaderboard. Signed-in players are ranked by time; anonymous players can still play but aren't recorded. After success or forfeit, the answer location is revealed (for challenges with a known viewpoint). A downvote system removes invalid finds once they reach 90 % of completers.
- **Community Presets:** Browse and use community-created game presets, or create your own to share. Each preset includes custom categories with viewpoints, recommended time limits, difficulty, game mode (list/bingo), grid size, optional starting point, boundary restrictions, and advanced settings (hide minimap/map symbols, exclusive mode, AI end-game).
- **Preset Voting:** Upvote your favorite community presets (with automatic model-fallback regenerate option for authors) to help others find the best content. Authors can also edit or delete their own presets.
- **Game Modes:** Choose between classic List mode or Bingo Mode (dynamic 3×3, 4×4, or 5×5 grid sizes).
- **Team Support:** Play Free-for-All or split into teams.
- **Dynamic AI Categories:** Powered by free OpenRouter models, each game generates unique and fun categories with selectable difficulty (easy, default, hard) to keep things fresh.
- **Nearby Place Categories:** Optionally generate categories from real Points of Interest near the game area using the Google Places API, so every game reflects its actual surroundings.
- **Nearby Street View Categories:** AI vision (Gemini free tier, with DeepSeek and free models as fallback) scans random Street View panoramas inside the game area and derives categories directly from what's visible on the streets.
- **AI Submission Verification:** Optionally have AI (Jev, with Gemini as fallback) vision-check captures against their category, automatically ending the round once every tile passes.
- **Map Areas:** Hosts can create allow and disallow regions on the map to guide players to specific areas or landmarks.
- **Custom Settings:** Hosts can customize game duration (up to 60 minutes), category exclusivity (first-finder or shared), win conditions, and more.
- **Snapshot Memory:** Bingo tiles update with the Street View snapshot of your exact camera position, zoom, and angle once you find a category.
- **Blind Voting System:** Players vote anonymously on the validity of other players' submissions.
- **Podium Ceremony:** See who scored the most points with a clean, animated results view.
- **Internationalization:** The UI and AI-generated categories are available in English, German, Spanish, French, and Chinese (Simplified). The language is auto-detected from the browser and can be switched at any time.

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) 16.2 (App Router, webpack)
- **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL, Realtime Channels, pg_cron)
- **AI:** free [OpenRouter](https://openrouter.ai) models for generating categories and translating challenge labels (server-side fallback chain), Jev on OpenRouter for verifying submissions, and the [Gemini API](https://ai.google.dev/gemini) as verification fallback
- **Maps:** `@react-google-maps/api` & Google Maps APIs (JavaScript API, Street View Static API, Places API)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) v4
- **Deployment:** self-hosted via [Coolify](https://coolify.io/) (Docker + Traefik), delivered through a Cloudflare Tunnel
- **Analytics:** self-hosted [Umami](https://umami.is/) — cookieless page views, custom game events, and Core Web Vitals
- **Security:** Postgres Row-Level Security — all writes go through `SECURITY DEFINER` RPCs that validate the caller (`host_id` / `player_id`) and whitelist the columns they may touch.

## Getting Started

### Prerequisites

Make sure you have Node.js installed, as well as a Supabase project and a Google Cloud project with the Maps JavaScript API, Street View Static API, and Places API enabled.

### 1. Clone the repository

```bash
git clone https://github.com/leoxnard/geo-bingo.git
cd geo-bingo
```

### 2. Install dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Variables

Create a `.env.local` file in the root directory and add the following keys. You will need to get these from your Supabase dashboard and Google Cloud console.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Server-side only (no NEXT_PUBLIC_ prefix) — proxied via /api/ai, /api/verify and
# /api/gemini so no key reaches the browser. Restrict the Maps key by HTTP referrer.
#
# OpenRouter: the free key serves all text generation from free models only. Give it
# a $0 credit limit on OpenRouter so it can never spend money. The paid key runs Jev
# for submission verification and DeepSeek as image fallback. Both fall back to OPENROUTER_API_KEY.
OPENROUTER_API_KEY_FREE=your_openrouter_key_with_0_dollar_limit
# OPENROUTER_API_KEY_PAID=your_openrouter_key   # Jev verification
#
# Optional Gemini key (free tier is enough): first model for Street View image
# categories and verification fallback when Jev fails.
# GEMINI_API_KEY=your_gemini_api_key
# GEMINI_API_KEY_PAID=your_paid_tier_key   # verification fallback only

# Optional — used by /api/translate to translate daily challenge category names via
# DeepL as a fallback when AI translation is unavailable.
# DEEPL_API_KEY=your_deepl_api_key

# Optional — which deployment this is: 'production', 'preview' or unset for local
# dev. Unset or 'production' means the site is indexable; anything else sends
# X-Robots-Tag: noindex (see next.config.ts).
# APP_ENV=production

# Optional — self-hosted Umami analytics. SRC and WEBSITE_ID must both be set or
# the tracker never loads, which is the normal state in local development.
# DOMAINS is a comma-separated host allow-list; unset counts every host.
# NEXT_PUBLIC_UMAMI_SRC=https://analytics.example.com/script.js
# NEXT_PUBLIC_UMAMI_WEBSITE_ID=your_umami_website_id
# NEXT_PUBLIC_UMAMI_DOMAINS=example.com

# Optional — gates preview deployments (APP_ENV=preview) behind HTTP basic auth.
# Has no effect in local dev or production.
# BASIC_AUTH_USER=your_preview_username
# BASIC_AUTH_PASSWORD=your_preview_password
```

### 4. Set up the database

**Fresh project:** run the full schema in [`supabase/schema.sql`](supabase/schema.sql) from the Supabase SQL editor. It is the source of truth — it creates the tables, RLS policies, and the `SECURITY DEFINER` functions the client calls via `supabase.rpc(...)`.

The files in [`supabase/migrations/`](supabase/migrations/) are the **incremental** function/policy changes that have already been folded into `schema.sql`; they do **not** contain the `CREATE TABLE` statements, so they can't bootstrap an empty database on their own. Use them only to apply a specific later change to a project that already has the tables.

After any schema change, regenerate the dump with `npm run generate:schema` (requires Docker).

**Daily Challenge admin access:** The daily challenge curation UI at `/admin/daily` is gated to e-mail addresses listed in the `daily_admins` table. The migration seeds it with the project owner's address; add further admins with:

```sql
INSERT INTO daily_admins (email) VALUES ('you@example.com');
```

The daily challenge scheduler runs automatically via pg_cron every day at 00:00 UTC — no manual trigger is needed.

### 5. Run the Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## How to Play

Visit the dedicated [How to Play](/how-to-play) page for a complete walkthrough with screenshots and to browse community-made game configurations.

**Multiplayer quick summary:**

1. **Create or Join a Match:** A host creates a game room, picks a map area (or browses `/community` for community presets), and generates custom categories.
2. **The Hunt:** Players get dropped into Street View. Whenever you spot a category (e.g., "A red car", "A funny sign"), point your camera at it and capture!
3. **Voting:** Once the hunt ends, players review everyone's submissions and vote if they actually captured the prompt.
4. **Results:** The points are tallied, and the winner is crowned!

**Daily Challenge quick summary (`/daily`):**

1. Visit `/daily` to see today's category and the global leaderboard.
2. Jump into Street View and find the category as fast as you can. Your timer starts immediately.
3. Hit **"I found it"** — Gemini verifies the capture. On success your time is posted to the leaderboard.
4. Hit **"Give up"** at any time to forfeit and reveal the answer location.
5. Once you've submitted, you can see other players' finds and downvote invalid ones.

Sign in to be ranked; anonymous players can play but won't appear on the leaderboard.

## License

This project is created for fun. Feel free to fork and build upon it!
