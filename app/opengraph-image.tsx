/*
================================================================================
OPEN GRAPH IMAGE  (/opengraph-image, 1200×630)
================================================================================
The large share card shown when a link to the site (or an invite link into a
game room) is pasted into WhatsApp, Discord, iMessage, X … Rendered once at
build time with next/og; the file convention makes Next emit og:image and
twitter:image for every route below app/ automatically.

Text stays language-neutral ("Street View Bingo") on purpose: link-preview
bots send no locale cookie, so a localized card would be a coin flip.
Colors follow DESIGN.md: slate canvas, indigo → violet → fuchsia accents.
================================================================================
*/

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

export const alt = 'Geo BingBong: Multiplayer Street View Bingo';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
    const logo = await readFile(join(process.cwd(), 'public/logo.png'));
    const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 64,
                background: 'radial-gradient(circle at 20% 20%, #312e81 0%, transparent 55%), radial-gradient(circle at 85% 85%, #701a75 0%, transparent 50%), #0f172a',
                color: 'white',
            }}
        >
            <img src={logoSrc} width={280} height={280} alt="" style={{ borderRadius: 64 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                    style={{
                        fontSize: 108,
                        fontWeight: 800,
                        letterSpacing: -4,
                        backgroundImage: 'linear-gradient(90deg, #a5b4fc, #c4b5fd, #f0abfc)',
                        backgroundClip: 'text',
                        color: 'transparent',
                    }}
                >
                    Geo BingBong
                </div>
                <div style={{ fontSize: 48, color: '#cbd5e1' }}>Multiplayer Street View Bingo</div>
            </div>
        </div>,
        size,
    );
}
