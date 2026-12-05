'use client';

/*
================================================================================
ACCOUNT BUTTON
================================================================================
A compact, reusable profile control: shows "Sign in" when logged out and the
account name when logged in. Clicking opens a profile overview — name + email,
an account-wide rename (display_name + every owned preset's author_name, via
renameAuthor), and sign out — or the email-OTP sign-in flow when logged out.
Used everywhere the player's profile appears (home, daily hub, community).
================================================================================
*/

import { useEffect, useState } from 'react';

import toast from 'react-hot-toast';
import { FaPen, FaTwitch, FaUserCircle } from 'react-icons/fa';

import AuthGate from '@/components/community/AuthGate';
import { useUser, displayNameFor } from '@/components/community/useUser';
import { deleteAccount, renameAuthor } from '@/lib/community';
import { FEATURES } from '@/lib/featureFlags';
import { useT } from '@/lib/i18n/I18nProvider';
import { supabase } from '@/lib/supabase';
import { getTwitchLogin } from '@/lib/twitch';

export default function AccountButton({ className = '', onRenamed }: { className?: string; onRenamed?: () => void }) {
    const { t } = useT();
    const { user, loading } = useUser();
    const [open, setOpen] = useState(false);
    const [renaming, setRenaming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    // undefined until resolved, so the rename control renders neither way while we
    // don't know — otherwise it flashes open for a Twitch-linked account and can be
    // clicked in that window. null means "resolved: not linked".
    const [twitchLogin, setTwitchLogin] = useState<string | null | undefined>(FEATURES.twitchAuth ? undefined : null);

    useEffect(() => {
        if (!user || !FEATURES.twitchAuth) return;
        let alive = true;
        getTwitchLogin()
            .then((l) => alive && setTwitchLogin(l))
            .catch(() => alive && setTwitchLogin(null));
        return () => {
            alive = false;
        };
    }, [user]);

    if (loading) return null;

    const close = () => {
        setOpen(false);
        setRenaming(false);
        setDeleting(false);
    };

    const signOut = async () => {
        await supabase.auth.signOut();
        close();
    };

    const confirmDelete = async () => {
        setBusy(true);
        try {
            await deleteAccount();
            toast.success(t('community.accountDeleted'));
            close();
        } catch {
            toast.error(t('community.deleteAccountError'));
        } finally {
            setBusy(false);
        }
    };

    const openRename = () => {
        setName(displayNameFor(user));
        setRenaming(true);
    };

    const saveRename = async () => {
        const next = name.trim();
        if (!next) return;
        setBusy(true);
        try {
            await renameAuthor(next);
            setRenaming(false);
            toast.success(t('community.nameUpdated'));
            onRenamed?.();
        } catch (e) {
            const code = e instanceof Error ? e.message : '';
            toast.error(code === 'TWITCH_MANAGED' ? t('twitch.nameManaged') : t('community.nameUpdateError'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className={`inline-flex items-center gap-2 rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-sign-blue ${className}`}>
                <FaUserCircle /> {user ? displayNameFor(user) : t('community.signIn')}
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={close}>
                    <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                        {user ? (
                            <div className="flex flex-col gap-4 rounded-xl glass p-6">
                                {renaming ? (
                                    <>
                                        <div>
                                            <h2 className="text-xl font-extrabold tracking-[-0.02em] text-sign-white">{t('community.renameName')}</h2>
                                            <p className="mt-1 text-xs text-slate-300">{t('community.renameNameHelp')}</p>
                                        </div>
                                        <input autoFocus type="text" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveRename()} className="w-full rounded-lg glass-inset p-3 text-sign-white outline-none focus:shadow-[inset_0_0_0_2px_var(--color-sign-yellow)]" />
                                        <div className="flex justify-end gap-2">
                                            <button type="button" onClick={() => setRenaming(false)} className="rounded-lg px-4 py-2 text-sm font-bold uppercase border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue">
                                                {t('common.cancel')}
                                            </button>
                                            <button type="button" onClick={saveRename} disabled={!name.trim() || busy} className="press rounded-lg bg-sign-yellow text-[#111] hover:brightness-105 px-4 py-2 text-sm font-bold uppercase disabled:opacity-50">
                                                {busy ? t('common.loading') : t('community.rename')}
                                            </button>
                                        </div>
                                    </>
                                ) : deleting ? (
                                    <>
                                        <div>
                                            <h2 className="text-xl font-extrabold text-red-300">{t('community.deleteAccountTitle')}</h2>
                                            <p className="mt-1 text-sm text-slate-300">{t('community.deleteAccountWarning')}</p>
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <button type="button" onClick={() => setDeleting(false)} disabled={busy} className="rounded-lg px-4 py-2 text-sm font-bold uppercase border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue disabled:opacity-50">
                                                {t('common.cancel')}
                                            </button>
                                            <button type="button" onClick={confirmDelete} disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold uppercase text-sign-white hover:bg-red-500 disabled:opacity-50">
                                                {busy ? t('common.loading') : t('community.deleteAccountCta')}
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <h2 className="text-xl font-extrabold tracking-[-0.02em] text-sign-white">{displayNameFor(user)}</h2>
                                            {user.email && <p className="mt-1 text-sm text-slate-300">{user.email}</p>}
                                        </div>
                                        {/* A linked Twitch account owns the display name — it is
                                            re-synced to the Twitch handle on every visit, so a manual
                                            rename here would only be undone. set_username rejects it
                                            server-side too; this just doesn't offer it. */}
                                        {twitchLogin ? (
                                            <p className="flex items-center justify-center gap-2 rounded-lg glass-inset px-4 py-2.5 text-sm font-bold text-sign-white">
                                                <FaTwitch size={12} /> {t('twitch.nameManaged')}
                                            </p>
                                        ) : twitchLogin === null ? (
                                            <button type="button" onClick={openRename} className="flex items-center justify-center gap-2 rounded-lg glass-inset px-4 py-2.5 text-sm font-bold text-sign-white transition-colors hover:brightness-125">
                                                <FaPen size={12} /> {t('community.renameName')}
                                            </button>
                                        ) : null}
                                        <div className="flex justify-end gap-2">
                                            <button type="button" onClick={close} className="rounded-lg px-4 py-2 text-sm font-bold uppercase border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue">
                                                {t('community.done')}
                                            </button>
                                            <button type="button" onClick={signOut} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold uppercase text-sign-white hover:bg-red-500">
                                                {t('community.signOut')}
                                            </button>
                                        </div>
                                        <button type="button" onClick={() => setDeleting(true)} className="mt-1 self-center text-xs font-bold text-red-300 transition-colors hover:text-red-200">
                                            {t('community.deleteAccount')}
                                        </button>
                                    </>
                                )}
                            </div>
                        ) : (
                            <AuthGate>
                                <p className="text-sm text-sign-white">{t('community.signedIn')}</p>
                            </AuthGate>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
