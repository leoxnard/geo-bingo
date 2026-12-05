'use client';

/*
================================================================================
DAILY CHALLENGE — HUB
================================================================================
The landing screen behind the home "Play Daily Challenge" button. Road-sign
world: the selected day's category (today by default) is one big blue sign plate
with the yellow Play action, below it the last 7 days as a row of small plates
(the selected day is the inverted white one), then that day's global leaderboard.
Signed-in players get a streak tag + lifetime stats; logged-out players get the
sign-in plate (they can still play, just not rank).
================================================================================
*/

import { useEffect, useMemo, useState } from 'react';

import Link from 'next/link';
import { MdCheck, MdEmojiEvents, MdFlag, MdLocalFireDepartment, MdReplay, MdVisibility } from 'react-icons/md';

import AuthGate from '@/components/community/AuthGate';
import { useUser } from '@/components/community/useUser';
import SignArrow from '@/components/home/SignArrow';
import type { DailyRecentChallenge } from '@/components/utils/types';
import { formatDuration, getRecentDailyChallenges, resolveDailyCategory, todayUtc } from '@/lib/daily';
import { useT } from '@/lib/i18n/I18nProvider';
import OptionsButton from '@/lib/settings/OptionsButton';

import DailyLeaderboard from './DailyLeaderboard';
import DailyStats from './DailyStats';

const atUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);

// Formatted in the UI locale (not the runtime default) so the server-rendered
// HTML and the client hydration produce the same strings.
const weekdayShort = (iso: string, locale: string) => atUtc(iso).toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' });
const monthDay = (iso: string, locale: string) => atUtc(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Played status for a recent day, used for tile colour + spotlight badge.
type DayStatus = 'won' | 'done' | 'forfeit' | 'open';
const statusOf = (r: DailyRecentChallenge): DayStatus => {
    if (r.my_time != null) return r.top_time != null && r.my_time <= r.top_time ? 'won' : 'done';
    if (r.my_forfeited) return 'forfeit';
    return 'open';
};

// Current streak: consecutive most-recent days completed. An unplayed *today*
// doesn't break it (you can still play); any earlier gap does.
const streakOf = (rows: DailyRecentChallenge[], todayStr: string) => {
    const desc = [...rows].sort((a, b) => (a.challenge_date < b.challenge_date ? 1 : -1));
    let streak = 0;
    for (let i = 0; i < desc.length; i++) {
        const played = desc[i].my_time != null;
        if (i === 0 && desc[i].challenge_date === todayStr && !played) continue;
        if (played) streak++;
        else break;
    }
    return streak;
};

interface Props {
    // Anonymous snapshot fetched by the server page, so the first HTML already
    // shows today's category (crawlers and no-JS readers see real content).
    // Refetched on mount with the user's session for streaks and own times.
    initialRecent?: DailyRecentChallenge[] | null;
}

export default function DailyHub({ initialRecent = null }: Props) {
    const { t, locale } = useT();
    const { user } = useUser();
    const todayStr = useMemo(() => todayUtc(), []);
    const [recent, setRecent] = useState<DailyRecentChallenge[] | null>(initialRecent);
    const [selected, setSelected] = useState<string>(todayStr);

    useEffect(() => {
        let alive = true;
        getRecentDailyChallenges()
            .then((rows) => alive && setRecent(rows))
            .catch(() => alive && setRecent([]));
        return () => {
            alive = false;
        };
    }, [user]);

    const week = useMemo(() => (recent ? [...recent].sort((a, b) => (a.challenge_date < b.challenge_date ? -1 : 1)) : []), [recent]);
    const day = recent?.find((r) => r.challenge_date === selected) ?? null;
    const isToday = selected === todayStr;
    const streak = recent && user ? streakOf(recent, todayStr) : 0;

    return (
        <main className="sign-world relative min-h-dvh overflow-hidden bg-slate-950 px-4 py-8 text-sign-white">
            <OptionsButton />
            <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-5">
                <Link href="/" className="sign-plate press inline-flex w-fit items-center gap-2 bg-sign-blue px-4 py-2.5 text-base font-bold [--plate:var(--color-sign-blue)] hover:brightness-110">
                    <SignArrow rotate={-90} className="h-5 w-5" /> {t('daily.backHome')}
                </Link>

                {/* Hero plate: the selected day (today by default) */}
                {recent === null ? <div className="glass h-52 animate-pulse rounded-xl" /> : <Spotlight day={day} isToday={isToday} selected={selected} streak={streak} />}

                {/* Last 7 days as small plates */}
                {week.length > 0 && (
                    <div className="flex gap-1.5 p-1 sm:gap-2">
                        {week.map((r) => (
                            <DayTile key={r.id} r={r} todayStr={todayStr} selected={selected} onSelect={setSelected} />
                        ))}
                    </div>
                )}

                {/* Leaderboard for the selected day */}
                <div className="glass rounded-xl p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-[-0.02em]">
                            <MdEmojiEvents size={22} aria-hidden /> {t('daily.leaderboard')}
                        </h2>
                        <span className="text-sm font-bold text-sign-white/85">{isToday ? t('daily.today') : monthDay(selected, locale)}</span>
                    </div>
                    <DailyLeaderboard date={selected} />
                </div>

                {/* Stats or sign-in plate */}
                {user ? (
                    <div className="flex flex-col gap-3">
                        <h2 className="text-xl font-extrabold tracking-[-0.02em]">{t('daily.yourStats')}</h2>
                        <DailyStats refreshKey={recent ? 1 : 0} />
                    </div>
                ) : (
                    <AuthGate title={t('daily.signInToRank')} description={t('daily.signInPrompt')}>
                        <p className="text-sm text-sign-white">{t('community.signedIn')}</p>
                    </AuthGate>
                )}
            </div>
        </main>
    );
}

function Spotlight({ day, isToday, selected, streak }: { day: DailyRecentChallenge | null; isToday: boolean; selected: string; streak: number }) {
    const { t, locale } = useT();
    const dateTag = isToday ? t('daily.today') : `${weekdayShort(selected, locale)}, ${monthDay(selected, locale)}`;

    return (
        <section className="sign-plate bg-sign-blue px-6 py-7 [--plate:var(--color-sign-blue)] sm:px-9 sm:py-9">
            <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-2">
                    {/* Route-number box, like the exit number on an exit sign. */}
                    <span className="inline-flex items-center rounded-md border-[3px] border-sign-white px-2.5 py-0.5 text-sm font-black">
                        {t('daily.title')} · {dateTag}
                    </span>
                    {streak >= 2 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sign-white px-2.5 py-1 text-sm font-black text-sign-blue">
                            <MdLocalFireDepartment size={16} aria-hidden /> {t('daily.streak', { count: streak })}
                        </span>
                    )}
                </div>

                {day ? (
                    <>
                        <div>
                            <h1 className="text-5xl leading-[0.95] font-black tracking-[-0.02em] break-words sm:text-7xl">{resolveDailyCategory(day, locale)}</h1>
                            <p className="mt-3 text-base font-medium text-sign-white/85 sm:text-lg">{t('daily.find')}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {day.players > 0 && <MetaChip>{t('daily.players', { count: day.players })}</MetaChip>}
                            {day.top_time != null && (
                                <MetaChip>
                                    <MdEmojiEvents size={14} aria-hidden /> {t('daily.best')} {formatDuration(day.top_time)}
                                </MetaChip>
                            )}
                            <YourBadge day={day} />
                        </div>

                        <CtaButton day={day} isToday={isToday} />
                    </>
                ) : (
                    <>
                        <h1 className="text-3xl leading-tight font-black tracking-[-0.02em] sm:text-4xl">{t('daily.subtitle')}</h1>
                        <p className="text-base text-sign-white/85">{t('daily.noChallenge')}</p>
                    </>
                )}
            </div>
        </section>
    );
}

function CtaButton({ day, isToday }: { day: DailyRecentChallenge; isToday: boolean }) {
    const { t } = useT();
    const status = statusOf(day);
    const href = isToday ? '/daily/today' : `/daily/${day.challenge_date}`;
    const isPlayable = status === 'open';
    const label = status === 'won' || status === 'done' ? t('daily.viewResult') : status === 'forfeit' ? t('daily.replay') : t('daily.play');

    // Yellow is the one primary action: playing. Looking at a finished day is secondary.
    const style = isPlayable || status === 'forfeit' ? 'bg-sign-yellow text-[#111] hover:brightness-105' : 'border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue';

    return (
        <Link href={href} className={`press inline-flex w-full items-center justify-center gap-3 rounded-lg px-5 py-3.5 text-base font-black tracking-wide uppercase sm:w-fit sm:px-7 sm:text-lg ${style}`}>
            {label} {isPlayable ? <SignArrow className="h-6 w-6" /> : status === 'forfeit' ? <MdReplay size={22} aria-hidden /> : <MdVisibility size={22} aria-hidden />}
        </Link>
    );
}

function YourBadge({ day }: { day: DailyRecentChallenge }) {
    const { t } = useT();
    const status = statusOf(day);
    if (status === 'won') {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-sign-white px-2.5 py-1 text-sm font-bold text-sign-blue">
                <MdEmojiEvents size={15} aria-hidden /> {t('daily.you')} {formatDuration(day.my_time!)}
            </span>
        );
    }
    if (status === 'done') {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-sign-green px-2.5 py-1 text-sm font-bold text-sign-white">
                <MdCheck size={15} aria-hidden /> {t('daily.you')} {formatDuration(day.my_time!)}
            </span>
        );
    }
    if (status === 'forfeit') {
        return (
            <span className="glass-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-bold text-sign-white">
                <MdFlag size={15} aria-hidden /> {t('daily.gaveUp')}
            </span>
        );
    }
    return null;
}

function MetaChip({ children }: { children: React.ReactNode }) {
    return <span className="glass-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-bold text-sign-white">{children}</span>;
}

function DayTile({ r, todayStr, selected, onSelect }: { r: DailyRecentChallenge; todayStr: string; selected: string; onSelect: (d: string) => void }) {
    const { locale } = useT();
    const isToday = r.challenge_date === todayStr;
    const isSel = selected === r.challenge_date;
    const status = statusOf(r);

    // Selected = inverted white plate (today by default); today stays marked by a
    // white outline once another day is selected.
    const look = isSel ? 'bg-sign-white text-sign-blue' : `glass text-sign-white hover:brightness-110 ${isToday ? 'ring-2 ring-sign-white' : ''}`;

    return (
        <button type="button" onClick={() => onSelect(r.challenge_date)} aria-pressed={isSel} className={`press flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2.5 ${look}`}>
            <span className="text-xs font-bold uppercase">{weekdayShort(r.challenge_date, locale)}</span>
            <span className="text-xl leading-none font-black">{atUtc(r.challenge_date).getUTCDate()}</span>
            <StatusDot status={status} />
        </button>
    );
}

// Icons inherit the tile's colour, so they stay readable on both the blue and the inverted plate.
function StatusDot({ status }: { status: DayStatus }) {
    if (status === 'won') return <MdEmojiEvents size={16} aria-hidden />;
    if (status === 'done') return <MdCheck size={16} aria-hidden />;
    if (status === 'forfeit') return <MdFlag size={16} aria-hidden />;
    return <span className="h-2 w-2 rounded-full bg-current opacity-50" />;
}
