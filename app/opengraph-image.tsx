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

export const alt = 'GeoBingBong: Multiplayer Street View Bingo';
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
                background: 'linear-gradient(180deg, #a9b8c7 0%, #e3e7ea 100%)',
                color: '#f2f1ec',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 56,
                    padding: '56px 72px',
                    background: '#1d5fae',
                    borderRadius: 28,
                    border: '10px solid #1d5fae',
                    boxShadow: 'inset 0 0 0 6px #f2f1ec, 0 30px 50px -24px rgba(0,0,0,0.5)',
                }}
            >
                <img src={logoSrc} width={240} height={240} alt="" style={{ borderRadius: 52 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div
                        style={{
                            fontSize: 108,
                            fontWeight: 900,
                            letterSpacing: -3,
                        }}
                    >
                        GeoBingBong
                    </div>
                    <div style={{ fontSize: 46, fontWeight: 600 }}>Multiplayer Street View Bingo</div>
                </div>
            </div>
        </div>,
        size,
    );
}
