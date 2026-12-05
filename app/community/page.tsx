/*
================================================================================
COMMUNITY PRESETS PAGE  (server shell)
================================================================================
Browse, vote on, and import community-made game presets. The interactive list
lives in the CommunityBrowse client component; this shell just sets metadata.
================================================================================
*/

import { Suspense } from 'react';

import type { Metadata } from 'next';

import CommunityBrowse from '@/components/community/CommunityBrowse';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { translate } from '@/lib/i18n/translate';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translate(locale, 'community.title'),
        description: translate(locale, 'meta.communityDescription'),
        alternates: { canonical: '/community' },
    };
}

export default function CommunityPage() {
    return (
        // Suspense boundary required because CommunityBrowse reads the
        // ?preset= share-link param via useSearchParams.
        <Suspense fallback={<main className="min-h-dvh bg-slate-950" />}>
            <CommunityBrowse />
        </Suspense>
    );
}
