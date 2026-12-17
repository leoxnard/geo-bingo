'use client';

/*
================================================================================
ROAD TRAFFIC  (landing motorway)
================================================================================
The things that stand or move on the landing road, placed with the same
perspective as the asphalt (roadGeometry.ts):

  - Delineator posts on both verges, the white posts with a black band that line
    every German road. Static and deterministic, so they render on the server
    pass too.
  - Now and then a car overtakes the viewer and drives off towards the horizon.
    It keeps to the theme's side of the road (left in the UK and Japan). Clicking
    it honks; the only hidden interaction on the page.

Why HTML and not the road SVG: the road SVG stretches with preserveAspectRatio
"none", which would squash anything with real proportions. Here every item is
positioned by its road point (x as a % of the width, y as a fraction of the road
height in --road-h) and sized by the lane width at that depth, so it stays in
proportion at every viewport. The car is moved by writing styles from a
requestAnimationFrame loop that only runs while a car is on the road; no React
render per frame. Under prefers-reduced-motion no car is ever sent.
================================================================================
*/

import { useCallback, useEffect, useRef, useState } from 'react';

import { useSounds } from '@/lib/sound/SoundProvider';

import { EDGE, LANE, depthToY, roadX, spread } from './roadGeometry';

// Lane width in % of the section width at screen depth y.
const laneWidthPct = (y: number) => (LANE * spread(y) * 2) / 10;

const POSTS = (() => {
    const out: { x: number; y: number; w: number; side: -1 | 1 }[] = [];
    for (let depth = 14; depth < 120; depth += 20) {
        const y = depthToY(depth);
        for (const side of [-1, 1] as const) {
            const x = roadX(y, side * (EDGE + 6)) / 10;
            if (x < 1 || x > 99) continue;
            out.push({ x, y, w: Math.max(0.18, laneWidthPct(y) * 0.045), side });
        }
    }
    return out;
})();

const CAR_COLOURS = ['#f2f1ec', '#b9bec4', '#1f3f6b', '#a8322d', '#2f3236', '#d6a21e'];
const DRIVE_MS = 8500;
const START_DEPTH = 5;
const END_DEPTH = 260;

function Delineator({ side }: { side: -1 | 1 }) {
    // Right-hand posts carry one tall reflector, left-hand posts two round ones.
    return (
        <svg viewBox="0 0 10 80" className="block h-full w-full" preserveAspectRatio="none">
            <rect x="0" y="0" width="10" height="80" rx="1.5" fill="#f2f1ec" />
            <path d="M0 9 L10 4 L10 20 L0 25 Z" fill="#1b1c1e" />
            {side === 1 ? (
                <rect x="3" y="8" width="4" height="12" rx="0.8" fill="#f0a020" />
            ) : (
                <g fill="#e8e8e8" stroke="#9aa0a6" strokeWidth="0.6">
                    <circle cx="5" cy="9" r="2" />
                    <circle cx="5" cy="16" r="2" />
                </g>
            )}
        </svg>
    );
}

export default function RoadTraffic() {
    const carRef = useRef<HTMLButtonElement>(null);
    const [car, setCar] = useState<{ colour: string; lane: number; id: number } | null>(null);
    const { play } = useSounds();

    // Send a car every 14-26 s, the first a few seconds after load.
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let timer: ReturnType<typeof setTimeout>;
        let id = 0;
        const send = (delay: number) => {
            timer = setTimeout(() => {
                if (!document.hidden) {
                    const leftHand = ['uk', 'jp'].includes(document.documentElement.dataset.theme ?? '');
                    // Lane centres sit between the dashes (at ±LANE): mostly the slow
                    // and middle lanes, now and then the fast one.
                    const lanes = [0, 2 * LANE, 2 * LANE, -2 * LANE].map((l) => (leftHand ? -l : l));
                    setCar({ colour: CAR_COLOURS[Math.floor(Math.random() * CAR_COLOURS.length)], lane: lanes[Math.floor(Math.random() * lanes.length)], id: ++id });
                }
                send(14000 + Math.random() * 12000);
            }, delay);
        };
        send(3500);
        return () => clearTimeout(timer);
    }, []);

    // Drive the current car from just behind the viewer to the horizon.
    useEffect(() => {
        if (!car) return;
        const el = carRef.current;
        if (!el) return;
        const start = performance.now();
        let frame = 0;
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / DRIVE_MS);
            const depth = START_DEPTH + (END_DEPTH - START_DEPTH) * t;
            const y = depthToY(depth);
            el.style.left = `${roadX(y, car.lane) / 10}%`;
            el.style.top = `calc(var(--road-h) * ${y / 1000})`;
            el.style.width = `${laneWidthPct(y) * 0.72}%`;
            // Fade in as it clears the plate, fade into the haze at the horizon.
            el.style.opacity = String(Math.min(1, t * 12, (1 - t) * 6));
            if (t < 1) frame = requestAnimationFrame(step);
            else setCar(null);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [car]);

    const honk = useCallback(() => {
        play('horn');
        const el = carRef.current;
        if (!el) return;
        el.classList.remove('car-honk');
        void el.offsetWidth; // restart the hop animation
        el.classList.add('car-honk');
    }, [play]);

    return (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-(--road-h) overflow-hidden [--road-h:560px] sm:[--road-h:680px]">
            {POSTS.map((p) => (
                <div key={`${p.side}-${p.y}`} aria-hidden className="absolute" style={{ left: `${p.x}%`, top: `calc(var(--road-h) * ${p.y / 1000})`, width: `${p.w}%`, aspectRatio: '1 / 8', transform: 'translate(-50%, -100%)' }}>
                    <Delineator side={p.side} />
                </div>
            ))}
            {car && (
                <button key={car.id} ref={carRef} type="button" tabIndex={-1} aria-hidden onClick={honk} data-sound="none" className="road-car pointer-events-auto absolute cursor-pointer opacity-0" style={{ aspectRatio: '100 / 62', transform: 'translate(-50%, -100%)' }}>
                    <CarRear colour={car.colour} />
                </button>
            )}
        </div>
    );
}

// A small hatchback seen from behind: flat paint, dark rear window, tail lights,
// a white number plate and the tyres peeking out underneath.
function CarRear({ colour }: { colour: string }) {
    return (
        <svg viewBox="0 0 100 62" className="block h-full w-full overflow-visible">
            <ellipse cx="50" cy="60" rx="50" ry="3.5" fill="#000" opacity="0.22" />
            <rect x="9" y="47" width="15" height="13" rx="3" fill="#1b1c1e" />
            <rect x="76" y="47" width="15" height="13" rx="3" fill="#1b1c1e" />
            <path d="M22 6 Q24 1 30 1 H70 Q76 1 78 6 L86 26 H14 Z" fill={colour} />
            <path d="M26 7 Q27 4 31 4 H69 Q73 4 74 7 L80 23 H20 Z" fill="#1b1c1e" opacity="0.85" />
            <rect x="4" y="24" width="92" height="28" rx="7" fill={colour} />
            <rect x="4" y="24" width="92" height="28" rx="7" fill="#000" opacity="0.08" />
            <rect x="8" y="29" width="17" height="7" rx="2" className="car-light" fill="#c4281f" />
            <rect x="75" y="29" width="17" height="7" rx="2" className="car-light" fill="#c4281f" />
            <rect x="38" y="38" width="24" height="8" rx="1.5" fill="#f2f1ec" stroke="#1b1c1e" strokeWidth="0.8" />
            <rect x="38" y="38" width="3.5" height="8" rx="1" fill="#1d4fa3" />
            <rect x="4" y="47" width="92" height="5" rx="2" fill="#000" opacity="0.18" />
        </svg>
    );
}
