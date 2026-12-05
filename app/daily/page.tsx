/*
================================================================================
DAILY CHALLENGE PAGE  (server shell)
================================================================================
The hub behind the home "Play Daily Challenge" button: today's challenge, the
global leaderboard, the last 7 days, and (signed in) lifetime stats. The
interactive part lives in the DailyHub client component; the server fetches
the last days anonymously so the first HTML already names today's category.
================================================================================
*/

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import DailyHub from '@/components/daily/DailyHub';
import type { DailyRecentChallenge } from '@/components/utils/types';
import { getRecentDailyChallenges } from '@/lib/daily';
import { FEATURES } from '@/lib/featureFlags';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { translate } from '@/lib/i18n/translate';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translate(locale, 'daily.title'),
        description: translate(locale, 'meta.dailyDescription'),
        alternates: { canonical: '/daily' },
    };
}

export default async function DailyPage() {
    if (!FEATURES.dailyChallenge) notFound();
    // Anonymous fetch so today's category is in the first HTML. A failure only
    // costs the server render; the client hub fetches again on mount.
    let initialRecent: DailyRecentChallenge[] | null = null;
    try {
        initialRecent = await getRecentDailyChallenges();
    } catch (err) {
        console.error('get_recent_daily_challenges (server) failed:', err);
    }
    return <DailyHub initialRecent={initialRecent} />;
}
