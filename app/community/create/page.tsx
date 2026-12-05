/*
================================================================================
COMMUNITY PRESET BUILDER PAGE  (server shell)
================================================================================
The 5-step preset authoring wizard. Reachable blank from /community, or
pre-seeded from the lobby "publish" path (via sessionStorage). All the
interactivity lives in the CommunityBuilder client component.
================================================================================
*/

import { Suspense } from 'react';

import type { Metadata } from 'next';

import CommunityBuilder from '@/components/community/CommunityBuilder';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { translate } from '@/lib/i18n/translate';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return {
        title: translate(locale, 'meta.createPresetTitle'),
        robots: { index: false },
    };
}

export default function CreatePresetPage() {
    // Suspense boundary required because CommunityBuilder reads useSearchParams (?edit).
    return (
        <Suspense fallback={null}>
            <CommunityBuilder />
        </Suspense>
    );
}
