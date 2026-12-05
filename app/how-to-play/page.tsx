/*
================================================================================
HOW TO PLAY  (server component, /how-to-play)
================================================================================
A standalone, fully server-rendered page explaining the game. Linked from the
landing page and the lobby. No 'use client': ships zero JS and gives crawlers
real, structured prose (semantic <h1>/<h2>/<h3>) on its own indexable URL.

Road-sign world, read as a route seen from above: the title is a direction sign
in the sky, then a road runs down the page through grass and each step of a
round is an exit sign beside it (the exit number is the step number), with its
screenshot on the other side of the road. The features are one blue service
board, like the ones listing what a rest area offers. The page ends on the
road with a sign back to the start of a game.
================================================================================
*/

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MdCalendarToday, MdCardGiftcard, MdFlag, MdGridOn, MdGroups, MdLabel, MdThumbUp, MdVerified } from 'react-icons/md';

import SignArrow from '@/components/home/SignArrow';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { Locale } from '@/lib/i18n/locales';
import { translate } from '@/lib/i18n/translate';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translate(locale, 'landing.howTitle'),
        description: translate(locale, 'meta.howDescription'),
        alternates: { canonical: '/how-to-play' },
    };
}

/** SCREENSHOT SLOT. Renders a step screenshot, sized by the parent (16:10-ish). */
function Screenshot({ label, source }: { label: string; source: string }) {
    return <Image src={source} alt={label} width={3456} height={2166} className="h-auto w-full rounded-md border-4 border-sign-white shadow-[0_18px_30px_-16px_rgba(0,0,0,0.6)]" />;
}

export default async function HowToPlayPage() {
    const locale: Locale = await getServerLocale();
    const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

    const steps = [
        { title: t('landing.step1Title'), text: t('landing.step1Text'), source: '/images/how-to-play/step-1.jpeg' },
        { title: t('landing.step2Title'), text: t('landing.step2Text'), source: '/images/how-to-play/step-2.jpeg' },
        { title: t('landing.step3Title'), text: t('landing.step3Text'), source: '/images/how-to-play/step-3.jpeg' },
        { title: t('landing.step4Title'), text: t('landing.step4Text'), source: '/images/how-to-play/step-4.jpeg' },
    ];

    const features = [
        { icon: MdGroups, title: t('landing.feature1Title'), text: t('landing.feature1Text') },
        { icon: MdGridOn, title: t('landing.feature2Title'), text: t('landing.feature2Text') },
        { icon: MdFlag, title: t('landing.feature3Title'), text: t('landing.feature3Text') },
        { icon: MdLabel, title: t('landing.feature4Title'), text: t('landing.feature4Text') },
        { icon: MdVerified, title: t('landing.feature5Title'), text: t('landing.feature5Text') },
        { icon: MdCardGiftcard, title: t('landing.feature6Title'), text: t('landing.feature6Text') },
        { icon: MdThumbUp, title: t('community.title'), text: t('community.subtitle') },
        { icon: MdCalendarToday, title: t('landing.featureDailyTitle'), text: t('landing.featureDailyText') },
    ];

    return (
        <main className="sign-world relative min-h-dvh overflow-hidden bg-grass text-sign-white">
            {/* SKY: back sign and the title as a direction sign. */}
            <section className="bg-gradient-to-b from-sky-top to-sky-horizon px-4 pt-5 pb-14 sm:px-8 sm:pb-20">
                <Link href="/" className="sign-plate press inline-flex items-center gap-2 bg-sign-blue px-4 py-2.5 text-base font-bold [--plate:var(--color-sign-blue)] hover:brightness-110">
                    <SignArrow rotate={-90} className="h-5 w-5" /> GeoBingBong
                </Link>
                <div className="sign-plate mx-auto mt-8 max-w-3xl bg-sign-blue px-7 py-8 [--plate:var(--color-sign-blue)] sm:mt-12 sm:px-12 sm:py-11">
                    <h1 className="text-4xl leading-none font-black tracking-[-0.02em] sm:text-6xl">{t('landing.howTitle')}</h1>
                    <p className="mt-5 max-w-[60ch] text-base leading-relaxed font-medium sm:text-lg">{t('landing.aboutText')}</p>
                </div>
            </section>

            {/* ROUTE: a road seen from above, an exit sign per step beside it. On
                phones the road runs down the left edge, on desktop down the middle. */}
            <section className="relative border-t-4 border-horizon-rail px-4 py-14 sm:px-8 sm:py-20">
                <div aria-hidden className="absolute top-0 bottom-0 left-4 w-12 border-x-4 border-sign-white bg-road md:left-1/2 md:w-28 md:-translate-x-1/2">
                    <div className="road-line absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2 md:w-2" />
                </div>
                <ol className="relative mx-auto flex max-w-6xl flex-col gap-14 pl-16 md:gap-24 md:pl-0">
                    {steps.map((step, i) => (
                        <li key={i} className={`flex flex-col gap-5 md:items-center md:gap-36 ${i % 2 === 1 ? 'md:flex-row-reverse' : 'md:flex-row'}`}>
                            <div className="sign-plate bg-sign-blue px-6 py-6 [--plate:var(--color-sign-blue)] md:flex-1 sm:px-8 sm:py-7">
                                <div className="flex items-center gap-3">
                                    {/* Exit-number box: the step number, as on a real exit sign. */}
                                    <span className="inline-flex h-9 min-w-11 items-center justify-center rounded-md border-[3px] border-sign-white px-2 text-xl font-black">{i + 1}</span>
                                    {/* Exit arrows point away from the road: left of it on desktop for even
                                        steps, and always right of it on phones. */}
                                    <SignArrow rotate={45} className={`h-7 w-7 ${i % 2 === 0 ? 'md:-rotate-90' : ''}`} />
                                </div>
                                <h2 className="mt-4 text-2xl leading-tight font-extrabold sm:text-3xl">{step.title}</h2>
                                <p className="mt-3 max-w-[55ch] text-base leading-relaxed text-sign-white/90">{step.text}</p>
                            </div>
                            <div className="md:flex-1">
                                <Screenshot label={step.title} source={step.source} />
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            {/* SERVICE BOARD: what the game offers, listed like rest-area services. */}
            <section className="relative px-4 pb-14 sm:px-8 sm:pb-20">
                <div className="sign-plate relative mx-auto max-w-5xl bg-sign-blue px-6 py-8 [--plate:var(--color-sign-blue)] sm:px-10 sm:py-10">
                    <h2 className="text-3xl leading-none font-black sm:text-4xl">{t('landing.featuresTitle')}</h2>
                    <ul className="mt-8 grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-2">
                        {features.map((feature, i) => {
                            const Icon = feature.icon;
                            return (
                                <li key={i} className="flex gap-4">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-sign-white text-sign-blue">
                                        <Icon size={26} aria-hidden />
                                    </span>
                                    <div>
                                        <h3 className="text-lg leading-tight font-extrabold">{feature.title}</h3>
                                        <span className="mt-1 block text-base leading-relaxed text-sign-white/90">{feature.text}</span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </section>

            {/* END OF THE ROUTE: back on the road, one sign to start a game. */}
            <section className="relative border-t-4 border-sign-white bg-road px-4 py-16 text-center sm:px-8">
                <p className="mx-auto max-w-xl text-lg font-semibold">{t('home.tagline')}</p>
                <Link href="/#play" className="press mt-6 inline-flex items-center gap-3 rounded-lg bg-sign-yellow px-8 py-4 text-xl font-black tracking-wide text-[#111] uppercase hover:brightness-105">
                    {t('home.createGame')} <SignArrow className="h-6 w-6" />
                </Link>
            </section>
        </main>
    );
}
