'use client';

/*
================================================================================
HOME — INTERACTIVE HERO
================================================================================
The interactive top of the landing page, built as a motorway sign gantry: the
main green plate holds the name field and Create game (the only yellow element),
the exit plates lead to Daily, Community and How to play. Join-by-code is folded
behind "Have a code?" because invites normally arrive as links. Split out of
app/page.tsx so the page itself can stay a server component. The full how-to-play
/ features content lives on its own server-rendered route at /how-to-play.
================================================================================
*/

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useAccountName } from '@/components/community/useAccountName';
import { Birds, HorizonScenery } from '@/components/home/Scenery';
import { track } from '@/lib/analytics';
import { FEATURES } from '@/lib/featureFlags';
import { useT } from '@/lib/i18n/I18nProvider';
import OptionsButton from '@/lib/settings/OptionsButton';

import SignArrow from './SignArrow';
import { adjectives, badAdjectives, animals } from '../../lib/names';

export default function HomeInteractive() {
    const { t } = useT();
    const [lobbyId, setLobbyId] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('geoBingoLastLobbyId') || '';
        }
        return '';
    });
    const [showBadNames, setShowBadNames] = useState(false);
    const [codeOpen, setCodeOpen] = useState(false);
    const router = useRouter();
    const [playerName, setPlayerName] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('geoBingoPlayerName') || '';
        }
        return '';
    });

    // When signed in, the account username is authoritative: it fills the field,
    // the field can't be edited here (rename lives in account settings), and a
    // linked Twitch account locks it entirely. Guests keep the free-text name.
    const account = useAccountName();
    const nameLocked = account.name !== null;
    // When locked, the field shows the account name (derived, not stored in the
    // free-text state) so it always reflects the current account / Twitch handle.
    const nameValue = nameLocked ? account.name! : playerName;

    const handleSaveName = () => {
        if (nameLocked) {
            localStorage.setItem('geoBingoPlayerName', account.name!);
            return;
        }
        const finalName = playerName.trim() || `${showBadNames ? badAdjectives[Math.floor(Math.random() * badAdjectives.length)] : adjectives[Math.floor(Math.random() * adjectives.length)]}${animals[Math.floor(Math.random() * animals.length)]}`;
        localStorage.setItem('geoBingoPlayerName', finalName);
    };

    const createGame = () => {
        handleSaveName();
        track('game_created');
        const id = Math.random().toString(36).substring(2, 8);
        router.push(`/game/${id}`);
    };

    const joinGame = (e: React.FormEvent) => {
        e.preventDefault();
        const normalized = lobbyId.trim().toLowerCase();
        if (normalized !== '') {
            handleSaveName();
            track('game_joined');
            router.push(`/game/${normalized}`);
        }
    };

    const nameLabel = nameLocked ? (
        <label htmlFor="player-name" className="mb-2 block text-sm font-bold tracking-wide text-sign-white/85 uppercase">
            {t('home.yourName')}
        </label>
    ) : (
        <button type="button" className="mb-2 block text-sm font-bold tracking-wide text-sign-white/85 uppercase transition-colors hover:text-accent" onClick={() => setShowBadNames(!showBadNames)}>
            {showBadNames ? t('home.yourBadassName') : t('home.yourName')}
        </button>
    );

    return (
        <section id="play" className="relative z-10 bg-gradient-to-b from-sky-top to-sky-horizon">
            {/* Dark gear: the default slate-400 disappears against the light sky. */}
            <OptionsButton className="absolute top-3 right-3 z-[1000] [&>div>button]:text-[#2b2e33]" />

            {/* Overcast sky: a few soft cloud banks drifting very slowly, low contrast. */}
            <svg aria-hidden viewBox="0 0 1440 600" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
                <defs>
                    <filter id="cloud-soft" x="-20%" y="-50%" width="140%" height="200%">
                        <feGaussianBlur stdDeviation="18" />
                    </filter>
                </defs>
                <g filter="url(#cloud-soft)" fill="#f4f6f8" className="cloud-drift">
                    <ellipse cx="180" cy="120" rx="190" ry="38" opacity="0.7" />
                    <ellipse cx="300" cy="150" rx="150" ry="30" opacity="0.55" />
                    <ellipse cx="1150" cy="90" rx="230" ry="42" opacity="0.65" />
                    <ellipse cx="1300" cy="130" rx="140" ry="28" opacity="0.5" />
                    <ellipse cx="760" cy="420" rx="320" ry="34" opacity="0.5" />
                    <ellipse cx="200" cy="470" rx="260" ry="30" opacity="0.45" />
                </g>
            </svg>
            <Birds />
            <HorizonScenery />

            {/* Gantry over the motorway: galvanised beam and posts behind one blue
                direction sign. The section ends at the horizon; the posts reach past it
                and stand on the road shoulders drawn in app/page.tsx. */}
            <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-10 sm:pt-28 sm:pb-24 lg:pt-36">
                {/* Post feet sit at the depth where the road edge (drawn in app/page.tsx)
                    is just inside them, so they stand on the grass beside the road. */}
                <div aria-hidden className="absolute inset-x-[3%] top-[56px] h-3 bg-gantry sm:inset-x-[9%] sm:top-[36%] sm:h-5" />
                <div aria-hidden className="absolute top-[56px] -bottom-[140px] left-[3%] w-3 bg-gantry sm:top-[36%] sm:-bottom-[134px] sm:left-[9%] sm:w-4" />
                <div aria-hidden className="absolute top-[56px] right-[3%] -bottom-[140px] w-3 bg-gantry sm:top-[36%] sm:right-[9%] sm:-bottom-[134px] sm:w-4" />

                <div className="sign-plate relative z-10 grid gap-8 bg-plate px-6 pt-7 pb-7 [--plate:var(--color-plate)] sm:px-10 sm:pt-9 sm:pb-9 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
                    {/* Phone: the beam runs above the plate, so the plate hangs from it. */}
                    <div aria-hidden className="absolute -top-[17px] left-[18%] h-[17px] w-2.5 bg-gantry sm:hidden" />
                    <div aria-hidden className="absolute -top-[17px] right-[18%] h-[17px] w-2.5 bg-gantry sm:hidden" />

                    {/* Straight ahead: the game itself. */}
                    <div className="min-w-0">
                        <h1 className="text-[2.6rem] leading-[0.9] font-black tracking-[-0.02em] sm:text-7xl lg:text-[5.25rem]">GeoBingBong</h1>
                        <p className="mt-3 max-w-[26ch] text-xl leading-snug font-semibold text-balance sm:text-2xl">{t('home.slogan')}</p>

                        <div className="mt-7 sm:mt-8">
                            {nameLabel}
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input id="player-name" type="text" readOnly={nameLocked} placeholder={t('home.namePlaceholder')} className={`h-14 w-full min-w-0 rounded-lg border-2 border-sign-white/70 bg-plate-deep px-4 text-lg font-semibold text-sign-white placeholder:text-sign-white/70 focus:border-accent focus:outline-none sm:flex-1 ${nameLocked ? 'cursor-not-allowed opacity-80' : ''}`} value={nameValue} onChange={(e) => setPlayerName(e.target.value)} />
                                <button type="button" onClick={createGame} className="press inline-flex h-14 items-center justify-center gap-3 rounded-lg bg-accent px-7 text-xl font-black tracking-wide text-accent-ink uppercase hover:brightness-105">
                                    {t('home.createGame')}
                                    <SignArrow className="h-6 w-6" />
                                </button>
                            </div>
                            {nameLocked && (
                                <p className="mt-2 text-sm text-sign-white/85">
                                    {account.twitchLocked ? t('home.nameManagedTwitch') : t('home.nameManagedAccount')}{' '}
                                    <Link href="/account" className="font-semibold text-sign-white underline underline-offset-4 hover:text-accent">
                                        {t('home.manageInAccount')}
                                    </Link>
                                </p>
                            )}
                        </div>

                        {/* Joining by code is the rare path (invites arrive as links), so it
                            stays folded away until asked for. */}
                        {codeOpen ? (
                            <form onSubmit={joinGame} className="mt-5 flex flex-col gap-3 sm:flex-row">
                                <input type="text" autoFocus placeholder={t('home.lobbyIdPlaceholder')} className="h-12 w-full min-w-0 rounded-lg border-2 border-sign-white/70 bg-plate-deep px-4 font-mono text-lg tracking-widest text-sign-white placeholder:font-sans placeholder:tracking-normal placeholder:text-sign-white/70 focus:border-accent focus:outline-none sm:flex-1" value={lobbyId} onChange={(e) => setLobbyId(e.target.value)} />
                                <button type="submit" className="press h-12 rounded-lg border-2 border-sign-white px-6 font-extrabold tracking-wide text-sign-white uppercase hover:bg-sign-white hover:text-plate">
                                    {t('home.joinGame')}
                                </button>
                            </form>
                        ) : (
                            <button type="button" onClick={() => setCodeOpen(true)} className="mt-5 text-base font-semibold text-sign-white underline underline-offset-4 hover:text-accent">
                                {t('home.haveCode')}
                            </button>
                        )}
                    </div>

                    {/* Exits: the other destinations, listed like towns on the sign. */}
                    <nav className="flex flex-col justify-center gap-5 border-t-2 border-sign-white/60 pt-6 lg:border-t-0 lg:pt-0">
                        {FEATURES.dailyChallenge && <SignExit href="/daily" title={t('home.exitDaily')} sub={t('home.exitDailySub')} />}
                        <SignExit href="/community" title={t('home.community')} sub={t('home.exitCommunitySub')} />
                        <SignExit href="/how-to-play" title={t('home.howToPlay')} sub={t('home.exitHowToSub')} />
                    </nav>
                </div>
            </div>
        </section>
    );
}

function SignExit({ href, title, sub }: { href: string; title: string; sub: string }) {
    return (
        <Link href={href} className="group flex items-center gap-4 rounded-md">
            <SignArrow rotate={45} className="h-9 w-9 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            <span>
                <span className="block text-2xl leading-tight font-extrabold underline-offset-4 group-hover:underline">{title}</span>
                <span className="mt-0.5 block text-base font-medium text-balance text-sign-white/85">{sub}</span>
            </span>
        </Link>
    );
}
