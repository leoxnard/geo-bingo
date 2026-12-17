/*
================================================================================
GEMINI MODEL CONFIG
================================================================================
Single source of truth for which Gemini models the app will call, strongest
first. Three places used to hardcode this same list independently (the client
fallback order, the server allowlist, and the dev prompt-comparison tool) —
rolling a model meant editing all three and hoping they stayed in sync. Now
there is one place to edit.

GEMINI_MODELS is what the client tries, in order (see geminiClient.ts). The
server's ALLOWED_MODELS (app/api/gemini/route.ts) must stay a superset of this
list or calls 400 — importing it here instead of duplicating the array is what
guarantees that.

GEMINI_PAID_MODELS is the order for the 'paid' tier (AI verification), which is
the only path that actually costs money. A YES/NO check of one image does not
need a big model, so it goes cheapest first: Flash-Lite costs well under half
of Flash per token, and Flash doubles in price on 2027-01-01. It must only
reorder models from GEMINI_MODELS, never add new ones, or the proxy rejects them.

Only the "-latest" aliases are used: Google moves them to the newest Flash /
Flash-Lite release (with two weeks' email notice), so the app never pins a
model that later gets deprecated.
================================================================================
*/

export const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];

export const GEMINI_PAID_MODELS = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
