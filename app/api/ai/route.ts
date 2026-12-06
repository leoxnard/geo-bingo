import { NextRequest, NextResponse } from 'next/server';

import { AiProvider, ChainEntry, TEXT_CHAIN, VISION_CHAIN } from '@/lib/aiModels';

/*
================================================================================
AI PROXY (Gemini + OpenRouter)
================================================================================
Text generation for the lobby, presets and daily translations. The browser
sends neutral prompt parts ({ text } or { image }); the server picks the model
by walking a chain in lib/aiModels.ts, so the client never chooses a model.
Text requests use only free OpenRouter models; image requests try Gemini's
free tier, then DeepSeek (paid, cheap), then free models. Chain entries whose
key is not configured are skipped.

A model counts as failed (try the next one) on an HTTP error, a timeout, an
empty reply or, when `json` is set, a reply without a parseable JSON object.
Not every free model supports response_format, so JSON is asked for in the
prompt and extracted here; the client receives the bare JSON text.

OPENROUTER_API_KEY_FREE should have a $0 credit limit on OpenRouter. Both
OpenRouter keys fall back to OPENROUTER_API_KEY, Gemini's to GEMINI_API_KEY.
================================================================================
*/

const MAX_BODY_BYTES = 8 * 1024 * 1024; // a few Street View images as base64
// Per model: free models sometimes queue for a long time. Past this, the next
// one in the chain is usually faster than waiting.
const MODEL_TIMEOUT_MS = 20_000;

type Part = { text: string } | { image: { mime: string; data: string } };

function toContent(parts: Part[]) {
    return parts.map((p) => ('text' in p ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: `data:${p.image.mime};base64,${p.image.data}` } }));
}

function isPart(p: unknown): p is Part {
    if (!p || typeof p !== 'object') return false;
    const o = p as Record<string, unknown>;
    if (typeof o.text === 'string') return true;
    const img = o.image as Record<string, unknown> | undefined;
    return !!img && typeof img.mime === 'string' && typeof img.data === 'string';
}

// First {...} or [...] block that parses, ignoring code fences and prose around it.
function extractJson(text: string): string | null {
    const start = text.search(/[[{]/);
    if (start < 0) return null;
    const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    if (end <= start) return null;
    const candidate = text.slice(start, end + 1);
    try {
        JSON.parse(candidate);
        return candidate;
    } catch {
        return null;
    }
}

function keyFor(provider: AiProvider): string | undefined {
    if (provider === 'gemini') return process.env.GEMINI_API_KEY_FREE || process.env.GEMINI_API_KEY;
    if (provider === 'openrouter-paid') return process.env.OPENROUTER_API_KEY_PAID || process.env.OPENROUTER_API_KEY;
    return process.env.OPENROUTER_API_KEY_FREE || process.env.OPENROUTER_API_KEY;
}

// Returns the raw reply text; throws on HTTP errors and timeouts.
async function callModel(entry: ChainEntry, parts: Part[], json: boolean, temperature: number | undefined): Promise<string> {
    const key = keyFor(entry.provider)!;
    const signal = AbortSignal.timeout(MODEL_TIMEOUT_MS);

    if (entry.provider === 'gemini') {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${entry.model}:generateContent`, {
            method: 'POST',
            headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: parts.map((p) => ('text' in p ? { text: p.text } : { inline_data: { mime_type: p.image.mime, data: p.image.data } })) }],
                // Flash-Lite accepts 'minimal', which skips thinking entirely.
                generationConfig: { ...(temperature !== undefined ? { temperature } : {}), ...(json ? { responseMimeType: 'application/json' } : {}), thinkingConfig: { thinkingLevel: 'minimal' } },
            }),
            signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    }

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        // Reasoning off: Nemotron VL spent 7-8k reasoning tokens (~55 s) on one
        // Street View batch, and 3-6 s without it. Models that require
        // reasoning answer 400 and the chain moves on.
        body: JSON.stringify({ model: entry.model, messages: [{ role: 'user', content: toContent(parts) }], reasoning: { enabled: false }, ...(temperature !== undefined ? { temperature } : {}) }),
        signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() ?? '';
}

export async function POST(req: NextRequest) {
    let raw: string;
    try {
        raw = await req.text();
    } catch {
        return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
        return NextResponse.json({ error: 'Payload too large.' }, { status: 413 });
    }

    let body: { parts?: unknown; json?: unknown; temperature?: unknown };
    try {
        body = JSON.parse(raw);
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
    }
    const { parts, json, temperature } = body;
    if (!Array.isArray(parts) || parts.length === 0 || !parts.every(isPart)) {
        return NextResponse.json({ error: 'Missing or invalid parts.' }, { status: 400 });
    }

    const chain = parts.some((p) => 'image' in p) ? VISION_CHAIN : TEXT_CHAIN;
    const usable = chain.filter((e) => keyFor(e.provider));
    if (usable.length === 0) return NextResponse.json({ error: 'AI is not configured.' }, { status: 503 });

    const temp = typeof temperature === 'number' ? temperature : undefined;
    const failures: string[] = [];
    for (const entry of usable) {
        try {
            const text = await callModel(entry, parts, json === true, temp);
            const out = json === true ? extractJson(text) : text;
            if (!out) {
                failures.push(`${entry.model}: ${text ? 'no JSON' : 'empty reply'}`);
                continue;
            }
            return NextResponse.json({ text: out, model: entry.model });
        } catch (err) {
            failures.push(`${entry.model}: ${err instanceof Error ? err.message : 'error'}`);
        }
    }

    console.error('[api/ai] all models failed:', failures.join('; '));
    return NextResponse.json({ error: 'All AI models failed.', failures }, { status: 502 });
}
