/*
================================================================================
AI CLIENT
================================================================================
Browser-side helper for /api/ai (free OpenRouter models). Callers pass prompt
parts and get the reply text back; model choice and fallback happen on the
server (see lib/aiModels.ts), so there is no per-model loop here.
With `json: true` the returned text is already a parseable JSON block.
================================================================================
*/

export type AiPart = { text: string } | { image: { mime: string; data: string } };

export async function generateText(parts: AiPart[], options: { json?: boolean; temperature?: number } = {}): Promise<string> {
    const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parts, ...options }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || typeof data?.text !== 'string') {
        throw new Error(`AI request failed (${res.status}): ${data?.error ?? res.statusText}`);
    }
    return data.text;
}
