'use client';

/*
================================================================================
OPTIONS BUTTON
================================================================================
The gear menu on every pre-game + community surface (landing page, lobby, daily
hub, community browse/builder). It opens a small panel with account controls, UI
language and master audio volume. Adding a new option later means adding one row
here (and a field in SettingsProvider) — account / language / volume are
independent rows, not a fixed set.

Position is `absolute` to the top-right by default, so it sits at the top-right
of its (relative) page container and scrolls away with the content rather than
staying pinned to the viewport (overridable via `className`). `scrollbar-gutter:
stable` on <html> (globals.css) keeps it from shifting when a scrollbar appears.
Every host surface wraps it in a `relative` container. The dropdown stays mounted while
closed (just hidden) so the account section is already loaded the instant the
menu is opened — no flash of an empty account row.
================================================================================
*/

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import Link from 'next/link';
import { FaCog, FaUserCircle } from 'react-icons/fa';

import AccountButton from '@/components/account/AccountButton';
import { useUser, displayNameFor } from '@/components/community/useUser';
import GameInvitesButton from '@/components/invites/GameInvitesButton';
import { FEATURES } from '@/lib/featureFlags';
import { useT } from '@/lib/i18n/I18nProvider';
import { LOCALE_CODES, LOCALES } from '@/lib/i18n/locales';
import { useSettings } from '@/lib/settings/SettingsProvider';
import { applyTheme, isTheme, Theme, THEME_CODES, THEMES } from '@/lib/theme';

function subscribeTheme(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
}

export default function OptionsButton({ className = 'absolute top-3 right-3 z-[1000]', onRenamed }: { className?: string; onRenamed?: () => void }) {
    const { t, locale, setLocale } = useT();
    const { settings, setSetting } = useSettings();
    const { user } = useUser();
    const [open, setOpen] = useState(false);
    // The theme lives on <html data-theme> (server-rendered from the cookie);
    // subscribe to that attribute instead of mirroring it in state.
    const currentTheme = useSyncExternalStore(
        subscribeTheme,
        () => document.documentElement.dataset.theme ?? null,
        () => null,
    );
    const theme = isTheme(currentTheme) ? currentTheme : null;
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [open]);

    const handleThemeChange = (code: Theme) => applyTheme(code);

    const volumePct = Math.round(settings.volume * 100);

    return (
        <div className={`${className} flex items-center gap-1`}>
            {/* Invitations button — only visible while there are live invites. */}
            <GameInvitesButton />

            <div ref={ref} className="relative">
                <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="dialog" aria-expanded={open} aria-label={t('options.title')} className="rounded-lg p-2 text-sign-white/85 transition-colors hover:bg-sign-white hover:text-plate">
                    <FaCog size={18} />
                </button>

                {/* Kept mounted while closed (just hidden) so the async account row is
                    already loaded by the time the menu is first opened. */}
                <div role="dialog" aria-label={t('options.title')} hidden={!open} className="glass-dark absolute right-0 mt-2 w-64 rounded-xl p-4">
                    {/* Account — links to the full profile page (stats + name edit +
                    account deletion). Falls back to the inline overlay only when
                    player profiles are switched off. */}
                    <div className="mb-4">
                        {FEATURES.playerProfiles ? (
                            <Link href="/account" onClick={() => setOpen(false)} className="press inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-plate">
                                <FaUserCircle /> {user ? displayNameFor(user) : t('community.signIn')}
                            </Link>
                        ) : (
                            <AccountButton className="w-full justify-center" onRenamed={onRenamed} />
                        )}
                    </div>

                    {/* UI language */}
                    <p className="mb-1.5 text-xs font-bold uppercase text-sign-white/85">{t('options.language')}</p>
                    <div className="mb-4 flex flex-col gap-1">
                        {LOCALE_CODES.map((code) => {
                            const item = LOCALES[code];
                            const selected = code === locale;
                            return (
                                <button key={code} type="button" aria-pressed={selected} onClick={() => setLocale(code)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${selected ? 'bg-sign-white font-bold text-plate' : 'text-sign-white hover:bg-sign-white/15'}`}>
                                    <span className="text-base leading-none">{item.flag}</span>
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Country of the road signs (lib/theme.ts) */}
                    <p className="mb-1.5 text-xs font-bold uppercase text-sign-white/85">{t('options.design')}</p>
                    <div className="mb-4 grid grid-cols-2 gap-1">
                        {THEME_CODES.map((code) => {
                            const selected = code === theme;
                            return (
                                <button key={code} type="button" aria-pressed={selected} onClick={() => handleThemeChange(code)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${selected ? 'bg-sign-white font-bold text-plate' : 'text-sign-white hover:bg-sign-white/15'}`}>
                                    <span className="text-base leading-none">{THEMES[code].flag}</span>
                                    <span>{t(`theme.${code}`)}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Audio volume */}
                    <label htmlFor="options-volume" className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase text-sign-white/85">
                        <span>{t('options.volume')}</span>
                        <span>{volumePct}%</span>
                    </label>
                    <input id="options-volume" type="range" min={0} max={100} value={volumePct} onChange={(e) => setSetting('volume', Number(e.target.value) / 100)} className="w-full accent-accent" />
                </div>
            </div>
        </div>
    );
}
