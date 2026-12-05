'use client';

/*
================================================================================
COMMUNITY BROWSE
================================================================================
The interactive community-presets list: sort tabs, optimistic device-id voting,
and links into the builder (/community/create). Authoring requires an account;
everything here works logged out. The header is a blue sign with the yellow
"create" action; the sort tabs are small plates (active = inverted white).
Signed-in users get a name chip (with an account-wide rename) plus edit/delete
on their own presets.
================================================================================
*/

import { useCallback, useEffect, useRef, useState } from 'react';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { FaPlus } from 'react-icons/fa';

import SignArrow from '@/components/home/SignArrow';
import type { CommunityPreset } from '@/components/utils/types';
import { getMyVotes, getPreset, listPresets, votePreset, deletePreset, type PresetSort } from '@/lib/community';
import { useT } from '@/lib/i18n/I18nProvider';
import OptionsButton from '@/lib/settings/OptionsButton';

import PresetCard from './PresetCard';
import { useUser } from './useUser';

const SORTS: { key: PresetSort; labelKey: string }[] = [
    { key: 'top', labelKey: 'community.sortTop' },
    { key: 'new', labelKey: 'community.sortNew' },
];

export default function CommunityBrowse() {
    const { t } = useT();
    const { user } = useUser();

    // Share-link deep link: /community?preset=<id> pins that preset to the top
    // (fetching it if absent), highlights it and scrolls it into view once.
    const sharedId = useSearchParams().get('preset');
    const scrolledToSharedRef = useRef(false);

    const [presets, setPresets] = useState<CommunityPreset[]>([]);
    const [myVotes, setMyVotes] = useState<Record<string, number>>({});
    const [sort, setSort] = useState<PresetSort>('top');
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [rows, votes] = await Promise.all([listPresets(sort), getMyVotes()]);
            let list = rows;
            if (sharedId) {
                const inList = rows.find((p) => p.id === sharedId);
                if (inList) {
                    // Pin the shared preset to the top so the recipient sees it first.
                    list = [inList, ...rows.filter((p) => p.id !== sharedId)];
                } else {
                    const shared = await getPreset(sharedId);
                    if (shared && shared.status === 'published') list = [shared, ...rows];
                }
            }
            setPresets(list);
            setMyVotes(votes);
        } catch {
            toast.error(t('community.loadError'));
        } finally {
            setLoading(false);
        }
    }, [sort, t, sharedId]);

    useEffect(() => {
        load();
    }, [load]);

    // Scroll the shared preset into view once it has rendered.
    useEffect(() => {
        if (loading || !sharedId || scrolledToSharedRef.current) return;
        const el = document.getElementById(`preset-${sharedId}`);
        if (el) {
            scrolledToSharedRef.current = true;
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [loading, sharedId, presets]);

    const handleVote = async (preset: CommunityPreset, value: 1 | -1) => {
        try {
            const res = await votePreset(preset.id, value);
            if (!res.success) return;
            setMyVotes((prev) => ({ ...prev, [preset.id]: res.my_vote }));
            setPresets((prev) => prev.map((p) => (p.id === preset.id ? { ...p, upvotes: res.upvotes, downvotes: res.downvotes, score: res.upvotes - res.downvotes } : p)));
        } catch {
            toast.error(t('community.voteError'));
        }
    };

    const handleDelete = async (preset: CommunityPreset) => {
        if (!window.confirm(t('community.deleteConfirm'))) return;
        try {
            const res = await deletePreset(preset.id);
            if (res.success) {
                setPresets((prev) => prev.filter((p) => p.id !== preset.id));
                toast.success(t('community.deleted'));
            }
        } catch {
            toast.error(t('community.deleteError'));
        }
    };

    return (
        <main className="sign-world relative min-h-dvh overflow-hidden bg-slate-950 text-sign-white">
            <OptionsButton onRenamed={load} />
            <div className="relative max-w-6xl mx-auto px-4 py-8 flex flex-col gap-6">
                {/* Header sign: back arrow, title, and the one yellow action */}
                <header className="sign-plate flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-sign-blue px-5 py-5 [--plate:var(--color-sign-blue)] sm:px-8 sm:py-6 mt-9 sm:mt-0 sm:mr-12 xl:mr-0">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue" aria-label={t('landing.backHome')}>
                            <SignArrow rotate={-90} className="h-5 w-5" />
                        </Link>
                        <div>
                            <h1 className="text-3xl leading-none font-black tracking-[-0.02em] sm:text-4xl">{t('community.title')}</h1>
                            <p className="mt-1.5 text-sm font-medium text-sign-white/85 sm:text-base">{t('community.subtitle')}</p>
                        </div>
                    </div>

                    <Link href="/community/create" className="press flex items-center gap-2 rounded-lg bg-sign-yellow px-5 py-3 font-black uppercase text-[#111] hover:brightness-105">
                        <FaPlus size={12} /> {t('community.createCta')}
                    </Link>
                </header>

                <div className="flex gap-2">
                    {SORTS.map((s) => (
                        <button key={s.key} type="button" onClick={() => setSort(s.key)} aria-pressed={sort === s.key} className={`press rounded-lg px-5 py-2 text-sm font-black ${sort === s.key ? 'bg-sign-white text-sign-blue' : 'glass text-sign-white hover:brightness-110'}`}>
                            {t(s.labelKey as Parameters<typeof t>[0])}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}>
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="glass animate-pulse rounded-xl p-5">
                                <div className="flex flex-col gap-3">
                                    <div className="h-6 w-2/3 rounded-md bg-sign-white/20" />
                                    <div className="h-3 w-1/3 rounded bg-sign-white/15" />
                                    <div className="h-3 w-full rounded bg-sign-white/15" />
                                    <div className="h-8 w-full rounded-lg bg-sign-white/15" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : presets.length === 0 ? (
                    <div className="py-16 text-center flex flex-col items-center gap-4">
                        <p className="text-slate-300">{t('community.empty')}</p>
                        <Link href="/community/create" className="press rounded-lg bg-sign-yellow px-5 py-3 font-black uppercase text-[#111] hover:brightness-105">
                            {t('community.createCta')}
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {presets.map((preset, index) => (
                            <PresetCard key={preset.id} preset={preset} myVote={myVotes[preset.id] ?? 0} isOwner={!!user && user.id === preset.author_id} onVote={(value) => handleVote(preset, value)} onDelete={() => handleDelete(preset)} onChanged={load} highlighted={preset.id === sharedId} style={{ animationDelay: `${Math.min(index, 9) * 40}ms` }} />
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
