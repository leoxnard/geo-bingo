'use client';

/*
================================================================================
AUTH GATE
================================================================================
Passwordless (email OTP) sign-in panel. Shown only when a logged-out user tries
to submit a community preset or opens a signed-in-only screen. When a user is
present it simply renders its children. Voting and browsing never mount this —
they use the device id instead. The plate's title and description default to the
preset copy; other screens (daily, account) pass their own, so the gate says why
signing in matters there. The gate is itself the blue plate: callers must not
wrap it in another card.
================================================================================
*/

import { useState } from 'react';

import { FEATURES } from '@/lib/featureFlags';
import { useT } from '@/lib/i18n/I18nProvider';
import { supabase } from '@/lib/supabase';
import { signInWithTwitch } from '@/lib/twitch';

import TwitchButton from './TwitchButton';
import { useUser } from './useUser';

interface Props {
    children: React.ReactNode;
    // Context-specific copy; falls back to the community-preset wording.
    title?: string;
    description?: string;
}

export default function AuthGate({ children, title, description }: Props) {
    const { t } = useT();
    const { user, loading } = useUser();

    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [stage, setStage] = useState<'email' | 'code'>('email');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    if (loading) return <p className="text-slate-300 text-sm">{t('common.loading')}</p>;
    if (user) return <>{children}</>;

    const sendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
        setBusy(false);
        if (error) setError(t('community.signInError'));
        else setStage('code');
    };

    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
        setBusy(false);
        if (error) setError(t('community.signInError'));
        // On success the onAuthStateChange listener in useUser flips `user`,
        // which re-renders this component to show {children}.
    };

    return (
        <div className="glass rounded-xl p-6 flex flex-col gap-4 max-w-md">
            <div>
                <h2 className="text-xl font-extrabold tracking-[-0.02em] text-sign-white">{title ?? t('community.signInTitle')}</h2>
                <p className="text-sm text-sign-white/85 mt-1">{description ?? t('community.signInDesc')}</p>
            </div>

            {FEATURES.twitchAuth && stage === 'email' && (
                <>
                    <TwitchButton label={t('twitch.continueWith')} onClick={() => signInWithTwitch()} />
                    <div className="flex items-center gap-3 text-xs font-medium uppercase text-sign-white/85">
                        <span className="h-px flex-1 bg-sign-white/40" /> {t('twitch.or')} <span className="h-px flex-1 bg-sign-white/40" />
                    </div>
                </>
            )}

            {stage === 'email' ? (
                <form onSubmit={sendCode} className="flex flex-col gap-3">
                    <input type="email" required placeholder={t('community.emailPlaceholder')} className="w-full p-3 rounded-lg glass-inset text-sign-white placeholder:text-sign-white/60 outline-none focus:shadow-[inset_0_0_0_2px_var(--color-sign-yellow)]" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <button type="submit" disabled={busy} className="press bg-sign-yellow text-[#111] font-bold py-3 rounded-lg uppercase hover:brightness-105 disabled:opacity-50">
                        {busy ? t('common.loading') : t('community.sendCode')}
                    </button>
                </form>
            ) : (
                <form onSubmit={verify} className="flex flex-col gap-3">
                    <p className="text-xs text-sign-white/85">{t('community.codeSent', { email })}</p>
                    <input inputMode="numeric" required placeholder={t('community.codePlaceholder')} className="w-full p-3 rounded-lg glass-inset text-sign-white placeholder:text-sign-white/60 outline-none focus:shadow-[inset_0_0_0_2px_var(--color-sign-yellow)] tracking-widest text-center" value={code} onChange={(e) => setCode(e.target.value)} />
                    <button type="submit" disabled={busy} className="press bg-sign-yellow text-[#111] font-bold py-3 rounded-lg uppercase hover:brightness-105 disabled:opacity-50">
                        {busy ? t('common.loading') : t('community.verify')}
                    </button>
                </form>
            )}

            {error && <p className="text-xs font-bold text-red-200">{error}</p>}
        </div>
    );
}
