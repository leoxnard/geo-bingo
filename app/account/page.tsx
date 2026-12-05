/*
================================================================================
ACCOUNT / PROFILE PAGE  (server shell)
================================================================================
The player's personal profile: lifetime multiplayer stats (games played,
win-rate, categories found), Daily Challenge counters, recent games, and a
friends list with one-tap invites. The interactive part lives in the
AccountProfile client component. Gated behind FEATURES.playerProfiles.
================================================================================
*/

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import AccountProfile from '@/components/account/AccountProfile';
import { FEATURES } from '@/lib/featureFlags';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { translate } from '@/lib/i18n/translate';

// Personal page (signed-in profile, friends): no search value, keep it out of the index.
export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translate(locale, 'account.myProfile'),
        robots: { index: false },
    };
}

export default function AccountPage() {
    if (!FEATURES.playerProfiles) notFound();
    return <AccountProfile />;
}
