/*
================================================================================
SIGN CONFETTI
================================================================================
The one celebration on the podium: when the winner is revealed, a single burst
of tiny enamel sign plates (plate blue, sign white, accent, motorway green)
tumbles down over the podium and is gone. Each piece is a small rounded plate
with the reflective inset line, so even the confetti belongs to the road-sign
world. Pure CSS animation with per-piece custom properties; positions come from
a seeded generator so server and client agree. Hidden entirely under
prefers-reduced-motion (app/globals.css).
================================================================================
*/

const COLOURS = ['var(--color-plate)', 'var(--color-sign-white)', 'var(--color-accent)', 'var(--color-sign-green)'];
const PIECES = 34;

// Small deterministic PRNG (mulberry32) so the burst looks random but renders
// identically on every pass.
function seeded(seed: number) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const BURST = (() => {
    const rand = seeded(7);
    return Array.from({ length: PIECES }, (_, i) => ({
        left: 8 + rand() * 84,
        delay: rand() * 0.45,
        duration: 2.2 + rand() * 1.3,
        drift: (rand() - 0.5) * 160,
        spin: (rand() > 0.5 ? 1 : -1) * (360 + rand() * 540),
        w: 10 + rand() * 8,
        colour: COLOURS[i % COLOURS.length],
    }));
})();

export default function SignConfetti() {
    return (
        <div aria-hidden className="sign-confetti pointer-events-none absolute inset-x-0 -top-24 bottom-0 z-40 overflow-hidden">
            {BURST.map((p, i) => (
                <span
                    key={i}
                    className="sign-confetti-piece absolute top-0 rounded-[3px]"
                    style={
                        {
                            left: `${p.left}%`,
                            width: p.w,
                            height: p.w * 0.62,
                            background: p.colour,
                            boxShadow: `inset 0 0 0 1.5px ${p.colour === 'var(--color-sign-white)' ? 'var(--color-plate)' : 'var(--color-sign-white)'}`,
                            animationDelay: `${p.delay}s`,
                            animationDuration: `${p.duration}s`,
                            '--drift': `${p.drift}px`,
                            '--spin': `${p.spin}deg`,
                        } as React.CSSProperties
                    }
                />
            ))}
        </div>
    );
}
