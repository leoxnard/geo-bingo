/*
================================================================================
SCENERY
================================================================================
The country details of the landing scene: a distant landscape on the horizon,
things beside the road (plants, a roadside sign, an animal that blinks) and
birds crossing the sky. All four countries are rendered; CSS shows only the
group whose data-scene matches html[data-theme] (app/globals.css), so switching
the theme in the options menu changes the scene without a reload or a prop.

Roadside items are HTML-positioned small SVGs, not part of the stretched road
SVG (preserveAspectRatio="none" would distort them). Their x positions are
percentages of the width and their bases sit on the grass verge just below the
horizon, above where the road edge meets them (see the ROAD geometry in
app/page.tsx). Motion is slow and ambient, landing only, and switched off for
prefers-reduced-motion.
================================================================================
*/

import type { ReactNode } from 'react';

type Country = 'de' | 'us' | 'uk' | 'jp';

/* --- Horizon ------------------------------------------------------------- */

// Small fir silhouettes along the German forest ridge, generated once.
const FIR_RIDGE = Array.from({ length: 104 }, (_, i) => {
    const x = i * 14 + ((i * 7) % 5);
    const ridge = 92 + Math.sin(i * 0.35) * 3;
    const h = 10 + ((i * 13) % 7);
    return `M${x - 5} ${ridge + 4}L${x} ${ridge - h}L${x + 5} ${ridge + 4}Z`;
}).join('');

function Turbine({ x, scale = 1 }: { x: number; scale?: number }) {
    const hub = 92 - 52 * scale;
    const blade = 22 * scale;
    return (
        <g fill="#eef0f1">
            <path d={`M${x - 1.6 * scale} 94L${x} ${hub}L${x + 1.6 * scale} 94Z`} />
            <g className="turbine" style={{ transformOrigin: `${x}px ${hub}px` }}>
                {[0, 120, 240].map((a) => (
                    <path key={a} d={`M${x - 1.2} ${hub}L${x} ${hub - blade}L${x + 1.2} ${hub}Z`} transform={`rotate(${a} ${x} ${hub})`} />
                ))}
            </g>
            <circle cx={x} cy={hub} r={1.8 * scale} />
        </g>
    );
}

export function HorizonScenery() {
    return (
        <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-x-0 bottom-0 h-[90px] w-full sm:h-[120px]">
            {/* Germany: hazy hills, a fir forest, wind turbines and a village church. */}
            <g data-scene="de">
                <path d="M0 120V80Q120 62 260 74T540 68T820 76T1100 64T1440 72V120Z" fill="#a9b8b0" />
                <Turbine x={300} />
                <Turbine x={410} scale={0.8} />
                <Turbine x={1090} scale={0.9} />
                <path d="M1190 96V84H1214V96Z M1214 96V78H1222V96Z M1214 78L1218 58L1222 78Z" fill="#8f9a94" />
                <path d={FIR_RIDGE} fill="#4f7553" />
                <path d="M0 120V96Q200 86 420 95T860 91T1240 93T1440 89V120Z" fill="#5c8360" />
            </g>

            {/* USA: red mesas and buttes across a desert plain, a line of telegraph poles. */}
            <g data-scene="us">
                <path d="M0 120V92L70 90L88 66H210L226 90L520 92L540 74H600L612 92L900 94L930 58H1130L1150 92L1440 90V120Z" fill="#dcae8c" />
                <path d="M120 120V100L150 98L162 80H236L250 100L980 102L996 86H1040L1050 102L1440 100V120Z" fill="#c47c55" />
                {[640, 700, 760, 820].map((x) => (
                    <path key={x} d={`M${x} 104V88M${x - 4} 90H${x + 4}`} stroke="#8a6a52" strokeWidth="1.2" />
                ))}
                <path d="M0 120V104Q400 100 720 104T1440 102V120Z" fill="#c9a66b" />
            </g>

            {/* UK: rolling green hills cut into fields by hedgerows, with sheep dots. */}
            <g data-scene="uk">
                <path d="M0 120V84Q180 66 360 82T720 78T1080 84T1440 76V120Z" fill="#9dba8a" />
                <path d="M0 120V96Q240 80 480 94T960 90T1440 92V120Z" fill="#78a75f" />
                <path d="M120 120Q200 100 260 92M480 94Q520 104 560 120M760 93Q840 102 880 120M1100 92Q1160 100 1180 120M0 106Q300 98 520 106T1000 104T1440 106" stroke="#4f7a40" strokeWidth="2.2" fill="none" />
                {[
                    [210, 104],
                    [330, 100],
                    [640, 110],
                    [700, 103],
                    [980, 98],
                    [1240, 108],
                ].map(([x, y]) => (
                    <circle key={x} cx={x} cy={y} r="1.8" fill="#f2f1ec" />
                ))}
            </g>

            {/* Japan: Mount Fuji with its snow cap above wooded hills, a small pagoda. */}
            <g data-scene="jp">
                <path d="M630 120L820 42Q860 30 900 42L1090 120Z" fill="#7486a6" />
                <path d="M795 52L820 42Q860 30 900 42L925 52L910 60L895 53L880 62L862 54L846 63L830 55L812 60Z" fill="#f4f6f8" />
                <path d="M0 120V88Q160 74 320 86T640 90T980 84T1440 86V120Z" fill="#9fb3a8" />
                <path d="M300 100V90H316V100Z M296 90H320L308 84Z M299 84H317L308 78Z M302 78H314L308 72Z M307.4 72V66H308.6V72Z" fill="#6f5f58" />
                <path d="M0 120V98Q260 88 520 97T1040 94T1440 96V120Z" fill="#6e9670" />
            </g>
        </svg>
    );
}

/* --- Birds --------------------------------------------------------------- */

export function Birds() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[10%] h-12 overflow-hidden">
            <div className="bird-flight absolute -left-[120px] top-0">
                <svg viewBox="0 0 90 40" className="h-10 w-[90px]">
                    {[
                        [10, 18],
                        [34, 8],
                        [56, 22],
                    ].map(([x, y]) => (
                        <path key={x} className="bird-flap" d={`M${x} ${y}Q${x + 5} ${y - 6} ${x + 10} ${y}Q${x + 15} ${y - 6} ${x + 20} ${y}`} stroke="#3a3f45" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                    ))}
                </svg>
            </div>
        </div>
    );
}

/* --- Roadside ------------------------------------------------------------ */

const TRUNK = '#5b4030';
const POST = '#8d9399';

// Roadside items are drawn in small units and scaled by --item-scale (set on
// the RoadsideScenery container: smaller on phones, where the verge is narrow).

// One roadside item: x = horizontal centre in %, base = px below the horizon
// where the item stands, w/h = its drawing box (also its viewBox).
function Item({ x, base, w, h, wide = false, children }: { x: number; base: number; w: number; h: number; wide?: boolean; children: ReactNode }) {
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className={`absolute ${wide ? 'hidden sm:block' : ''}`} style={{ left: `${x}%`, top: base, width: `calc(${w}px * var(--item-scale))`, height: `calc(${h}px * var(--item-scale))`, transform: 'translate(-50%, -100%)' }}>
            {children}
        </svg>
    );
}

function Fir({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="13" y="50" width="4" height="10" fill={TRUNK} />
            <path d="M15 0L27 22H3Z M15 12L29 38H1Z M15 26L30 52H0Z" fill="#2f5d3a" />
        </g>
    );
}

function Post({ x, top, bottom }: { x: number; top: number; bottom: number }) {
    return <rect x={x - 1} y={top} width="2" height={bottom - top} fill={POST} />;
}

function Eyes({ cx, cy, gap, r = 1.3, fill = '#111' }: { cx: number; cy: number; gap: number; r?: number; fill?: string }) {
    return (
        <g className="blink" fill={fill}>
            <circle cx={cx - gap / 2} cy={cy} r={r} />
            <circle cx={cx + gap / 2} cy={cy} r={r} />
        </g>
    );
}

const ROADSIDE: Record<Country, ReactNode> = {
    // Germany: fir trees, the blue 130 advisory speed sign, a yellow place-name
    // sign for a village that only exists here, and a Holstein cow.
    de: (
        <>
            <Item x={14} base={70} w={70} h={66}>
                <Fir x={0} y={10} s={0.9} />
                <Fir x={20} y={0} s={1.05} />
                <Fir x={44} y={14} s={0.8} />
            </Item>
            <Item x={27} base={40} w={34} h={48}>
                <Post x={17} top={20} bottom={48} />
                <rect x="4" y="1" width="26" height="24" rx="3" fill="#1d5fae" stroke="#f2f1ec" strokeWidth="1.6" />
                <text x="17" y="17.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#f2f1ec">
                    130
                </text>
            </Item>
            <Item wide x={37} base={14} w={16} h={30}>
                <Fir s={0.5} />
            </Item>
            <Item wide x={64} base={20} w={30} h={18}>
                <ellipse cx="9" cy="12" rx="9" ry="6" fill="#4a7a3e" />
                <ellipse cx="20" cy="10" rx="10" ry="8" fill="#558a46" />
            </Item>
            <Item x={73} base={45} w={66} h={44}>
                <Post x={14} top={20} bottom={44} />
                <Post x={52} top={20} bottom={44} />
                <rect x="2" y="1" width="62" height="22" rx="2.5" fill="#f5b800" stroke="#111" strokeWidth="1.4" />
                <rect x="4.5" y="3.5" width="57" height="17" rx="1.5" fill="none" stroke="#111" strokeWidth="1" />
                <text x="33" y="15.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#111">
                    Bingbong
                </text>
            </Item>
            <Item x={86} base={88} w={60} h={40}>
                <path d="M11 26V39M17 26V39M33 26V39M39 26V39" stroke="#222" strokeWidth="3" />
                <rect x="5" y="10" width="40" height="19" rx="8" fill="#f4f4f0" />
                <path d="M12 12Q20 10 22 18Q18 24 11 20Z M30 20Q36 14 40 20Q38 27 31 26Z" fill="#222" />
                <path d="M6 14Q1 18 3 26" stroke="#222" strokeWidth="1.5" fill="none" />
                <ellipse cx="41" cy="6" rx="4" ry="2" fill="#222" transform="rotate(-20 41 6)" />
                <ellipse cx="57" cy="6" rx="4" ry="2" fill="#222" transform="rotate(20 57 6)" />
                <rect x="41" y="3" width="15" height="18" rx="6" fill="#f4f4f0" />
                <path d="M43 4Q48 2 50 9Q46 12 43 10Z" fill="#222" />
                <ellipse cx="48.5" cy="18" rx="7" ry="4" fill="#e8b4a8" />
                <Eyes cx={48.5} cy={10.5} gap={7} />
            </Item>
        </>
    ),
    // USA: saguaro and barrel cactus, the Route 66 shield, a speed limit sign
    // and a jackrabbit.
    us: (
        <>
            <Item x={14} base={70} w={40} h={70}>
                <path d="M20.5 68V9" stroke="#4c7d45" strokeWidth="9" strokeLinecap="round" />
                <path d="M19 46H10V30M22 38H31V20" stroke="#4c7d45" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M19 12V64M22 12V64" stroke="#3e6a38" strokeWidth="0.8" />
            </Item>
            <Item x={27} base={42} w={38} h={58}>
                <Post x={19} top={36} bottom={58} />
                <path d="M4 6Q4 2 8 2H30Q34 2 34 6V12Q34 30 19 39Q4 30 4 12Z" fill="#f2f1ec" stroke="#111" strokeWidth="1.8" />
                <text x="19" y="11" textAnchor="middle" fontSize="5" fontWeight="800" fill="#111">
                    ROUTE
                </text>
                <text x="19" y="28" textAnchor="middle" fontSize="15" fontWeight="900" fill="#111">
                    66
                </text>
            </Item>
            <Item wide x={37} base={14} w={18} h={16}>
                <ellipse cx="9" cy="10" rx="7" ry="6" fill="#5a8a4a" />
                <circle cx="9" cy="4" r="2" fill="#e8708a" />
            </Item>
            <Item wide x={64} base={20} w={26} h={14}>
                <ellipse cx="13" cy="9" rx="12" ry="5" fill="#8a8f5a" />
                <ellipse cx="9" cy="7" rx="6" ry="4" fill="#9a9f66" />
            </Item>
            <Item x={73} base={45} w={30} h={50}>
                <Post x={15} top={30} bottom={50} />
                <rect x="3" y="1" width="24" height="30" rx="2" fill="#f2f1ec" stroke="#111" strokeWidth="1.4" />
                <text x="15" y="8.5" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#111">
                    SPEED
                </text>
                <text x="15" y="13.5" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#111">
                    LIMIT
                </text>
                <text x="15" y="27" textAnchor="middle" fontSize="12" fontWeight="900" fill="#111">
                    65
                </text>
            </Item>
            <Item x={86} base={88} w={44} h={46}>
                <ellipse cx="18" cy="36" rx="13" ry="9" fill="#b99a72" />
                <circle cx="6" cy="34" r="3.5" fill="#f2f1ec" />
                <path d="M24 44H31M10 44H16" stroke="#9c7f5a" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="29" cy="2" rx="2.6" ry="11" fill="#b99a72" transform="rotate(-8 29 12)" />
                <ellipse cx="36" cy="2" rx="2.6" ry="11" fill="#b99a72" transform="rotate(10 36 12)" />
                <ellipse cx="29" cy="3" rx="1.2" ry="8" fill="#e3b9a8" transform="rotate(-8 29 12)" />
                <ellipse cx="36" cy="3" rx="1.2" ry="8" fill="#e3b9a8" transform="rotate(10 36 12)" />
                <circle cx="32" cy="23" r="8" fill="#b99a72" />
                <circle cx="32" cy="27" r="1.2" fill="#7a5a48" />
                <Eyes cx={32} cy={21.5} gap={6} />
            </Item>
        </>
    ),
    // UK: an oak, the national speed limit sign, hedges, a red telephone box
    // and a black-faced sheep.
    uk: (
        <>
            <Item x={14} base={70} w={56} h={62}>
                <path d="M26 62V36M26 44L18 34M27 40L35 32" stroke={TRUNK} strokeWidth="4" strokeLinecap="round" />
                <circle cx="17" cy="26" r="13" fill="#3f6f3a" />
                <circle cx="37" cy="24" r="14" fill="#3f6f3a" />
                <circle cx="27" cy="14" r="14" fill="#4f8244" />
                <circle cx="22" cy="30" r="10" fill="#4f8244" />
            </Item>
            <Item x={27} base={40} w={28} h={48}>
                <Post x={14} top={24} bottom={48} />
                <circle cx="14" cy="13" r="11.5" fill="#f2f1ec" stroke="#111" strokeWidth="1.4" />
                <path d="M5.5 17.5L18.5 4.5L22.5 8.5L9.5 21.5Z" fill="#111" />
            </Item>
            <Item wide x={37} base={14} w={26} h={12}>
                <rect x="0" y="2" width="26" height="10" rx="5" fill="#3d6b35" />
            </Item>
            <Item wide x={64} base={20} w={36} h={13}>
                <rect x="0" y="2" width="36" height="11" rx="5.5" fill="#3d6b35" />
            </Item>
            <Item x={73} base={46} w={22} h={46}>
                <path d="M2 8Q11 0 20 8V46H2Z" fill="#c8102e" />
                <rect x="4" y="9" width="14" height="3" fill="#111" />
                <rect x="5" y="15" width="12" height="20" fill="#e9eef2" />
                <path d="M9 15V35M13 15V35M5 20H17M5 25H17M5 30H17" stroke="#c8102e" strokeWidth="1" />
            </Item>
            <Item x={86} base={88} w={54} h={40}>
                <path d="M14 28V39M22 28V39M34 28V39M40 28V39" stroke="#222" strokeWidth="2.6" />
                {[
                    [12, 20],
                    [20, 14],
                    [30, 13],
                    [38, 19],
                    [32, 26],
                    [20, 26],
                    [26, 20],
                ].map(([cx, cy]) => (
                    <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="8" fill="#f2f1ec" />
                ))}
                <ellipse cx="40" cy="12" rx="5" ry="2" fill="#2a2a2a" transform="rotate(-25 40 12)" />
                <ellipse cx="53" cy="12" rx="5" ry="2" fill="#2a2a2a" transform="rotate(25 53 12)" />
                <ellipse cx="46.5" cy="16" rx="6" ry="8" fill="#2a2a2a" />
                <Eyes cx={46.5} cy={14} gap={5.5} fill="#f2f1ec" />
            </Item>
        </>
    ),
    // Japan: a cherry tree in blossom, the round 80 speed sign, a black pine,
    // bamboo, a vending machine and a shiba.
    jp: (
        <>
            <Item x={14} base={70} w={60} h={62}>
                <path d="M30 62V38M30 46L18 32M31 42L44 30" stroke={TRUNK} strokeWidth="4" strokeLinecap="round" />
                <circle cx="17" cy="26" r="13" fill="#eaa0b8" />
                <circle cx="43" cy="24" r="13" fill="#eaa0b8" />
                <circle cx="30" cy="14" r="15" fill="#f3b6c8" />
                <circle cx="24" cy="30" r="9" fill="#f3b6c8" />
                <circle cx="38" cy="32" r="8" fill="#f3b6c8" />
            </Item>
            <Item x={27} base={40} w={28} h={48}>
                <Post x={14} top={24} bottom={48} />
                <circle cx="14" cy="13" r="11" fill="#f2f1ec" stroke="#d7261e" strokeWidth="3" />
                <text x="14" y="17" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1d4fa0">
                    80
                </text>
            </Item>
            <Item wide x={37} base={14} w={26} h={26}>
                <path d="M13 26Q11 18 15 10" stroke={TRUNK} strokeWidth="2.4" fill="none" />
                <ellipse cx="9" cy="16" rx="8" ry="3" fill="#2f5a3a" />
                <ellipse cx="17" cy="10" rx="8" ry="3" fill="#2f5a3a" />
                <ellipse cx="13" cy="4" rx="6" ry="2.6" fill="#2f5a3a" />
            </Item>
            <Item wide x={64} base={20} w={24} h={44}>
                <path d="M6 44V4M12 44V0M18 44V6" stroke="#6b9a4a" strokeWidth="2.6" />
                <path d="M4 14H8M10 10H14M16 16H20M4 28H8M10 24H14M16 30H20" stroke="#4f7a38" strokeWidth="1.2" />
                <path d="M12 2Q20 0 22 4M6 6Q0 4 0 9M18 8Q24 8 24 12" stroke="#5f8f40" strokeWidth="2" fill="none" />
            </Item>
            <Item x={73} base={45} w={22} h={40}>
                <rect x="1" y="0" width="20" height="40" rx="2" fill="#d7261e" />
                <rect x="3" y="3" width="16" height="18" fill="#e9eef2" />
                {[0, 1, 2].map((row) => (
                    <g key={row}>
                        {[0, 1, 2, 3].map((col) => (
                            <rect key={col} x={4.5 + col * 3.6} y={5 + row * 5.6} width="2.4" height="4" fill={['#1d4fa0', '#f5b800', '#0f7d55', '#d7261e'][(row + col) % 4]} />
                        ))}
                    </g>
                ))}
                <rect x="4" y="30" width="14" height="5" fill="#2a2a2a" />
            </Item>
            <Item x={86} base={88} w={50} h={40}>
                <path d="M14 30V39M20 30V39M32 30V39M38 30V39" stroke="#d9893f" strokeWidth="3" />
                <rect x="8" y="16" width="34" height="16" rx="8" fill="#d9893f" />
                <circle cx="9" cy="14" r="5" fill="none" stroke="#d9893f" strokeWidth="3" />
                <path d="M30 6L33 0L37 6Z M40 6L44 0L46 6Z" fill="#d9893f" />
                <circle cx="38" cy="13" r="9" fill="#d9893f" />
                <path d="M31 15Q38 24 45 15Q42 21 38 21Q34 21 31 15Z" fill="#f6e7cf" />
                <circle cx="38" cy="16.5" r="1.4" fill="#111" />
                <Eyes cx={38} cy={11.5} gap={6} />
            </Item>
        </>
    ),
};

export function RoadsideScenery() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[120px] [--item-scale:0.95] sm:[--item-scale:1.5]">
            {(Object.keys(ROADSIDE) as Country[]).map((c) => (
                <div key={c} data-scene={c} className="absolute inset-0">
                    {ROADSIDE[c]}
                </div>
            ))}
        </div>
    );
}
