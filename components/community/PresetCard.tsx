'use client';

/*
================================================================================
PRESET CARD
================================================================================
One community preset in the browse grid: an emoji banner (the author-chosen icon
as a large faded backdrop with the preset title sized to fill it), vote controls
(device-id based, optimistic), an Import button (fork-on-import into a fresh
lobby), and a Delete button for the author.
================================================================================
*/

import { useState } from 'react';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FaLink, FaMagic, FaPen, FaRegTrashAlt, FaThumbsDown, FaThumbsUp } from 'react-icons/fa';

import { countDrawnBoundaries } from '@/components/utils/mapUtils';
import type { CommunityPreset } from '@/components/utils/types';
import { updatePreset } from '@/lib/community';
import { useT } from '@/lib/i18n/I18nProvider';

import { finalizePreset } from './finalizePreset';

interface PresetCardProps {
    preset: CommunityPreset;
    myVote: number; // -1 | 0 | 1
    isOwner: boolean;
    onVote: (value: 1 | -1) => void;
    onDelete: () => void;
    onChanged?: () => void; // re-pull the list after an in-place change (e.g. regenerate)
    highlighted?: boolean; // true when this card was opened via a share link
    style?: React.CSSProperties; // lets the grid stagger the entrance animation
}

// Written back when a preset without an icon is regenerated; never rendered as a placeholder.
const ICON_FALLBACK = '🗺️';

export default function PresetCard({ preset, myVote, isOwner, onVote, onDelete, onChanged, highlighted = false, style }: PresetCardProps) {
    const { t, locale } = useT();
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    // Show the title/description in the viewer's language when a translation exists.
    const displayName = preset.title_translations?.[locale] || preset.name;
    const displayDescription = preset.description_translations?.[locale] || preset.description;

    const hasStart = preset.starting_point !== 'open-world' && preset.starting_point.startsWith('{');
    const boundaryCount = countDrawnBoundaries(preset.boundaries);

    const importPreset = () => {
        const id = Math.random().toString(36).substring(2, 8);
        router.push(`/game/${id}?preset=${preset.id}`);
    };

    // Share a deep link to this preset (/community?preset=<id>). Uses the native
    // share sheet where available (mobile), otherwise copies to the clipboard.
    const sharePreset = async () => {
        const url = `${window.location.origin}/community?preset=${preset.id}`;
        if (typeof navigator.share === 'function') {
            try {
                await navigator.share({ title: displayName, url });
                return;
            } catch (err) {
                // AbortError = user dismissed the share sheet; not a failure.
                if (err instanceof DOMException && err.name === 'AbortError') return;
                // Anything else: fall through to the clipboard path.
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            toast.success(t('community.linkCopied'));
        } catch {
            toast.error(t('community.shareError'));
        }
    };

    // Backfill the emoji + per-language translations in place (Gemini + DeepL),
    // for presets created before the icon/translation columns existed.
    const regenerate = async () => {
        setBusy(true);
        try {
            const fin = await finalizePreset({ name: preset.name, description: preset.description || '', categoryNames: preset.categories.map((c) => c.categoryName) });
            const res = await updatePreset(preset.id, {
                name: preset.name,
                description: preset.description || '',
                icon: fin.icon || preset.icon || ICON_FALLBACK,
                categories: preset.categories,
                boundaries: preset.boundaries,
                startingPoint: preset.starting_point,
                recommendedTime: preset.recommended_time,
                difficulty: preset.difficulty,
                gameMode: preset.game_mode === 'bingo' ? 'bingo' : 'list',
                gridSize: preset.grid_size,
                settings: preset.settings,
                categoryTranslations: fin.translations,
                titleTranslations: fin.titleTranslations,
                descriptionTranslations: fin.descriptionTranslations,
                categoryHintTranslations: fin.hintTranslations,
            });
            if (res.success) {
                toast.success(t('community.regenerated'));
                onChanged?.();
            } else {
                toast.error(t('community.updateError'));
            }
        } catch {
            toast.error(t('community.updateError'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div id={`preset-${preset.id}`} style={style} className={`glass animate-fade-in-up rounded-xl flex flex-col p-5 ${highlighted ? 'ring-4 ring-sign-white ring-offset-4 ring-offset-slate-950' : ''}`}>
            {/* Title row: the author's emoji next to the name */}
            <div className="flex items-start gap-3">
                {preset.icon && (
                    <span aria-hidden className="shrink-0 text-3xl leading-none select-none">
                        {preset.icon}
                    </span>
                )}
                <h3 className="min-w-0 flex-1 text-xl leading-tight font-black tracking-[-0.02em] text-sign-white break-words line-clamp-3">{displayName}</h3>
                {isOwner && (
                    <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                        <button type="button" onClick={regenerate} disabled={busy} aria-label={t('community.regenerate')} title={t('community.regenerate')} className="rounded-md p-1.5 text-sign-white hover:bg-sign-white hover:text-sign-blue disabled:opacity-50">
                            <FaMagic size={13} className={busy ? 'animate-pulse' : ''} />
                        </button>
                        <button type="button" onClick={() => router.push(`/community/create?edit=${preset.id}`)} aria-label={t('community.edit')} className="rounded-md p-1.5 text-sign-white hover:bg-sign-white hover:text-sign-blue">
                            <FaPen size={13} />
                        </button>
                        <button type="button" onClick={onDelete} aria-label={t('community.delete')} className="rounded-md p-1.5 text-sign-white hover:bg-red-600 hover:text-white">
                            <FaRegTrashAlt />
                        </button>
                    </div>
                )}
            </div>

            <div className="mt-3 flex flex-1 flex-col gap-3">
                <p className="min-w-0 text-sm font-medium text-slate-300 truncate">
                    {t('community.by')} {preset.author_name || t('community.anonymous')}
                </p>

                {displayDescription && <p className="text-sm text-sign-white/90 line-clamp-2">{displayDescription}</p>}

                <div className="flex flex-wrap items-center gap-1 text-xs font-medium text-slate-300 mt-auto">
                    <span>{t('community.categoriesCount', { count: preset.category_count })}</span>
                    {boundaryCount > 0 && (
                        <>
                            {' '}
                            <span className="px-1.5">•</span> <span>{t('community.boundariesCount', { count: boundaryCount })}</span>{' '}
                        </>
                    )}
                    {hasStart && (
                        <>
                            {' '}
                            <span className="px-1.5">•</span> <span>{t('community.fixedStart')}</span>{' '}
                        </>
                    )}
                    <span className="px-1.5">•</span> <span>{preset.difficulty}</span>
                </div>

                <div className="flex items-center gap-1 pt-3 border-t-2 border-sign-white/30">
                    <button type="button" onClick={sharePreset} aria-label={t('community.share')} title={t('community.share')} className="flex items-center px-2.5 py-2 rounded-md text-sm text-sign-white hover:bg-sign-white/15 transition-colors">
                        <FaLink size={12} />
                    </button>
                    <button type="button" onClick={() => onVote(1)} aria-label={t('community.upvote')} aria-pressed={myVote === 1} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-bold transition-colors ${myVote === 1 ? 'bg-sign-green text-sign-white' : 'text-sign-white hover:bg-sign-white/15'}`}>
                        <FaThumbsUp size={12} /> {preset.upvotes}
                    </button>
                    <button type="button" onClick={() => onVote(-1)} aria-label={t('community.downvote')} aria-pressed={myVote === -1} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-bold transition-colors ${myVote === -1 ? 'bg-red-600 text-white' : 'text-sign-white hover:bg-sign-white/15'}`}>
                        <FaThumbsDown size={12} /> {preset.downvotes}
                    </button>
                    <button type="button" onClick={importPreset} className="press ml-auto rounded-lg border-2 border-sign-white py-1.5 px-4 text-sm font-black uppercase text-sign-white hover:bg-sign-white hover:text-sign-blue">
                        {t('community.import')}
                    </button>
                </div>
            </div>
        </div>
    );
}
