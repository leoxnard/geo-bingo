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

            {/* Gantry over the motorway: a galvanised truss beam on two posts, the
                blue direction sign hanging from it on clamps. The section ends at the
                horizon; the posts reach past it and stand on concrete footings beside
                the road drawn in app/page.tsx. The beam sits a fixed 24px above the
                plate at every breakpoint so the clamps always meet it. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-[3%] top-[54px] h-[18px] sm:inset-x-[9%] sm:top-[66px] sm:h-[22px] lg:top-[94px] lg:h-[26px]">
                <GantryTruss />
                <Lookout />
            </div>
            <GantryPost side="left" />
            <GantryPost side="right" />

            <div className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-10 sm:pt-28 sm:pb-24 lg:pt-36">
                <div className="sign-plate plate-swing relative z-10 grid gap-8 bg-plate px-6 pt-7 pb-7 [--plate:var(--color-plate)] sm:px-10 sm:pt-9 sm:pb-9 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
                    <Clamp className="left-[14%]" />
                    <Clamp className="right-[14%]" />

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

// The beam: two chords with a zigzag of diagonals between them, as on a real
// sign gantry. Drawn in a stretched viewBox with non-scaling strokes, so the
// lines keep their weight at every width and only the lattice angle flexes.
const TRUSS_BAYS = 36;
const TRUSS_PATH = Array.from({ length: TRUSS_BAYS }, (_, i) => {
    const x0 = (i * 1000) / TRUSS_BAYS;
    const x1 = ((i + 0.5) * 1000) / TRUSS_BAYS;
    const x2 = ((i + 1) * 1000) / TRUSS_BAYS;
    return `M${x0} 20L${x1} 0L${x2} 20`;
}).join('');

function GantryTruss() {
    return (
        <svg viewBox="0 0 1000 20" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path d={TRUSS_PATH} stroke="var(--color-gantry-dark)" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="1.5" x2="1000" y2="1.5" stroke="var(--color-gantry)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="18.5" x2="1000" y2="18.5" stroke="var(--color-gantry)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
        </svg>
    );
}

// One post of the gantry: a galvanised column with a shaded flank, a base plate
// and a concrete footing at the verge.
function GantryPost({ side }: { side: 'left' | 'right' }) {
    const pos = side === 'left' ? 'left-[3%] sm:left-[9%]' : 'right-[3%] sm:right-[9%]';
    return (
        <div aria-hidden className={`pointer-events-none absolute top-[54px] -bottom-[140px] w-3 sm:top-[66px] sm:-bottom-[134px] sm:w-4 lg:top-[94px] ${pos}`}>
            <div className="absolute inset-0 bg-gantry" />
            <div className={`absolute inset-y-0 w-1/3 bg-gantry-dark ${side === 'left' ? 'right-0' : 'left-0'}`} />
            <div className="absolute -inset-x-1 bottom-2 h-1.5 bg-gantry-dark" />
            <div className="absolute -inset-x-2 -bottom-1 h-3 rounded-[2px] bg-[#b9b6ae]" />
        </div>
    );
}

// The clamp that hangs the plate from the beam: a strap with two bolts.
function Clamp({ className }: { className: string }) {
    return (
        <div aria-hidden className={`absolute -top-[26px] flex h-[30px] w-3 flex-col items-center justify-start gap-[5px] bg-gantry pt-1 sm:w-3.5 ${className}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-gantry-dark" />
            <span className="h-1.5 w-1.5 rounded-full bg-gantry-dark" />
        </div>
    );
}

// A road-maintenance lookout sits on the beam with binoculars, legs dangling,
// scanning the horizon: the explorer this game is about. Desktop only, so the
// phone gantry stays clean. Every few seconds the binoculars come up.
function Lookout() {
    return (
        <svg viewBox="0 0 40 52" className="lookout absolute right-[16%] bottom-[calc(100%-6px)] hidden h-[52px] w-10 overflow-visible sm:block">
            <g className="lookout-legs">
                <rect x="15" y="40" width="4.5" height="15" rx="2" fill="#2d3b52" />
                <rect x="21.5" y="40" width="4.5" height="15" rx="2" fill="#2d3b52" />
                <rect x="14" y="53" width="6.5" height="3.5" rx="1.5" fill="#1b1c1e" />
                <rect x="21" y="53" width="6.5" height="3.5" rx="1.5" fill="#1b1c1e" />
            </g>
            <path d="M12 24 Q12 18 20 18 Q28 18 28 24 L29 42 H11 Z" fill="#f07c1e" />
            <rect x="11.5" y="30" width="17" height="2.4" fill="#f2f1ec" />
            <rect x="11.5" y="35" width="17" height="2.4" fill="#f2f1ec" />
            <circle cx="20" cy="11.5" r="6" fill="#e9b98f" />
            <path d="M13.5 10.5 Q14 3.5 20 3.5 Q26 3.5 26.5 10.5 Z" fill="#f2f1ec" />
            <rect x="12" y="9.5" width="16" height="2" rx="1" fill="#f2f1ec" />
            <g className="lookout-arms">
                <path d="M12.5 22 Q8 26 13 30 L18 27" stroke="#f07c1e" strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d="M27.5 22 Q32 26 27 30 L22 27" stroke="#f07c1e" strokeWidth="4" strokeLinecap="round" fill="none" />
                <g className="lookout-glasses">
                    <rect x="14.5" y="24.5" width="5" height="5.5" rx="1.5" fill="#1b1c1e" />
                    <rect x="20.5" y="24.5" width="5" height="5.5" rx="1.5" fill="#1b1c1e" />
                </g>
            </g>
        </svg>
    );
}
