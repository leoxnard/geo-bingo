/*
================================================================================
AI MODEL CONFIG
================================================================================
Text generation (category ideas, nearby place categories, preset emoji and
daily translations) runs on free OpenRouter models only. The key behind it
(OPENROUTER_API_KEY_FREE) is meant to carry a $0 credit limit, so a model that
stops being free fails instead of costing money, and the chain moves on.

Free models come and go and are often rate-limited upstream (a 429 arrives in
well under a second), so /api/ai walks each list in order until one returns a
usable reply. openrouter/free is always last: it picks a random free model that
supports the request (images, JSON), which keeps the chain alive when every
named model is gone, but its quality and latency vary from call to call.

Picked on 2026-12-06 from https://openrouter.ai/models?q=free by a small
benchmark (German category prompt + Street View image prompt). Left out: Flint
(~40 s per call), Gemma 4 (always 429), Nemotron Nano Omni (English leaks and
invented objects), stealth/tinsel-alpha (blocked in Denmark). Image requests
are the exception to "free only", see VISION_CHAIN.

Submission verification is the one paid path and uses Jev (TypeSafe's decision
model on /api/v1/systemone), which takes the image and returns a probability.
On 43 labelled Street View cases it matched Gemini Flash-Lite's accuracy at
~4x the speed and ~1/6 of the cost. Gemini stays as its fallback.
================================================================================
*/

// Where a chain entry runs and which key pays for it:
// - 'gemini': Gemini API directly (GEMINI_API_KEY_FREE / GEMINI_API_KEY), meant
//   to be a free-tier key, so it costs nothing until its rate limit hits
// - 'openrouter-paid': OpenRouter key with credit (OPENROUTER_API_KEY_PAID)
// - 'openrouter-free': OpenRouter key with a $0 limit (OPENROUTER_API_KEY_FREE)
export type AiProvider = 'gemini' | 'openrouter-paid' | 'openrouter-free';
export type ChainEntry = { provider: AiProvider; model: string };

const free = (model: string): ChainEntry => ({ provider: 'openrouter-free', model });

export const TEXT_CHAIN: ChainEntry[] = ['baidu/ernie-5.5-flash-preview:free', 'nvidia/nemotron-3.5-super-vl:free', 'nvidia/nemotron-3.5-lightning:free', 'openrouter/free'].map(free);

// Only "Nearby Street View" categories send images. Gemini Flash-Lite gives the
// best and most categories and its free tier covers normal use; past its rate
// limit (429 in well under a second) DeepSeek Flash takes over for ~$0.0005 per
// 6-image batch; the free models are the last resort. Benchmark 2026-12-06 on
// real 6-image batches: Gemini 2.1 s, DeepSeek 2.7 s, Nemotron VL 3.2 s,
// Particle 6.9 s with frequent 429s.
export const VISION_CHAIN: ChainEntry[] = [{ provider: 'gemini', model: 'gemini-flash-lite-latest' }, { provider: 'openrouter-paid', model: '~deepseek/deepseek-flash-latest' }, ...['nvidia/nemotron-3.5-super-vl:free', 'particle-ai/particle-1:free', 'openrouter/free'].map(free)];

export const JEV_MODEL = 'typesafe/jev-1.14';

// Jev probability at or above which a submission passes. In the benchmark wrong
// categories scored at most 0.32 and real ones mostly above 0.7.
export const JEV_ACCEPT = 0.5;
