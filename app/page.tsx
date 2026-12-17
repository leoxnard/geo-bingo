/*
================================================================================
HOME PAGE  (server component)
================================================================================
Landing page for GeoBingBong: the sign gantry (create / join a game, exits)
plus the road below it, where a white information plate carries the server-rendered
summary paragraph, and the footer. The locale is resolved server-side (cookie →
Accept-Language → default) so the footer copy is already translated in the first
paint. The how-to-play / features content lives on its own indexable page at
/how-to-play, linked from the hero.
================================================================================
*/

import type { Metadata } from 'next';

import HomeInteractive from '@/components/home/HomeInteractive';
import { ROAD } from '@/components/home/roadGeometry';
import RoadTraffic from '@/components/home/RoadTraffic';
import { RoadsideScenery } from '@/components/home/Scenery';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { translate } from '@/lib/i18n/translate';

export const metadata: Metadata = {
    alternates: { canonical: '/' },
};

export default async function Home() {
    const locale = await getServerLocale();

    return (
        <main className="sign-world relative flex min-h-dvh flex-col overflow-hidden bg-road text-sign-white">
            <HomeInteractive />

            {/* The motorway, from the horizon (where the gantry section ends) to the
                bottom of the page. Drawn flat: grass verges, asphalt, solid edge lines
                and dashed lanes that leave the screen at the sides, so the road simply
                carries on under the information plate and the footer. The white
                information plate is the server-rendered summary, so search engines and
                AI assistants get a quotable definition (the gantry is mostly controls). */}
            <section className="relative flex flex-1 flex-col items-center bg-road px-4 pt-[150px] pb-6 sm:pt-[200px]">
                <svg aria-hidden viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[560px] w-full sm:h-[680px]">
                    <defs>
                        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" style={{ stopColor: 'var(--verge-top)' }} />
                            <stop offset="0.35" style={{ stopColor: 'var(--verge-mid)' }} />
                            <stop offset="1" style={{ stopColor: 'var(--verge-bottom)' }} />
                        </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="1000" height="1000" fill="url(#grass)" />
                    <polygon points={ROAD.surface} fill="var(--color-road)" />
                    <rect x="0" y="0" width="1000" height="4" fill="var(--color-horizon-rail)" />
                    {/* Edge and lane colours come from the country theme (US: yellow left edge). */}
                    {ROAD.edges.map((d, i) => (
                        <path key={d} d={d} stroke={i === 0 ? 'var(--color-lane-left)' : 'var(--color-lane-right)'} strokeWidth="5" fill="none" vectorEffect="non-scaling-stroke" />
                    ))}
                    <path d={ROAD.dashes} stroke="var(--color-lane-dash)" strokeWidth="4" fill="none" vectorEffect="non-scaling-stroke" />
                </svg>
                <RoadsideScenery />
                <RoadTraffic />
                <p className="sign-plate relative z-30 max-w-xl bg-sign-white px-7 py-6 text-base leading-relaxed font-medium text-[#111] [--plate-line:#111] [--plate:var(--color-sign-white)]">{translate(locale, 'home.about')}</p>

                <footer className="relative z-30 mt-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 pt-10 text-sm font-semibold text-sign-white">
                    <a href="/impressum" className="underline-offset-4 hover:text-sign-white hover:underline">
                        {translate(locale, 'home.legalNotice')}
                    </a>
                    <span aria-hidden>·</span>
                    <a href="/privacy" className="underline-offset-4 hover:text-sign-white hover:underline">
                        {translate(locale, 'home.privacyPolicy')}
                    </a>
                </footer>
            </section>
        </main>
    );
}
