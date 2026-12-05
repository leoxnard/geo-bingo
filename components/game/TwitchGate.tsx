'use client';

/*
================================================================================
TWITCH GATE
================================================================================
Shown instead of the lobby when a host has enabled "Twitch required" and this
visitor has not linked a Twitch account. Offers a one-tap connect that returns
to this same game URL — on return the join proceeds automatically. A signed-in
visitor links Twitch to their existing account; a guest signs up with Twitch.
================================================================================
*/

import Link from 'next/link';
import { FaTwitch } from 'react-icons/fa';

import TwitchButton from '@/components/community/TwitchButton';
import { useUser } from '@/components/community/useUser';
import SignArrow from '@/components/home/SignArrow';
import { useT } from '@/lib/i18n/I18nProvider';
import { linkTwitch, signInWithTwitch } from '@/lib/twitch';

export default function TwitchGate() {
    const { t } = useT();
    const { user, loading } = useUser();

    const connect = () => {
        const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
        return user ? linkTwitch(redirectTo) : signInWithTwitch(redirectTo);
    };

    return (
        <main className="sign-world relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-slate-950 px-4 text-white">
            <div className="relative flex w-full max-w-md flex-col gap-5 rounded-xl glass p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-sign-white text-2xl text-[#9146ff]">
                    <FaTwitch />
                </div>
                <div>
                    <h1 className="text-2xl font-black tracking-[-0.02em] text-sign-white">{t('twitch.gateTitle')}</h1>
                    <p className="mt-1 text-sm text-sign-white/85">{t('twitch.gateDesc')}</p>
                </div>
                {!loading && <TwitchButton label={user ? t('twitch.connect') : t('twitch.continueWith')} onClick={connect} />}
                <Link href="/" className="press inline-flex w-fit items-center gap-2 rounded-lg border-2 border-sign-white px-3.5 py-1.5 text-sm font-bold text-sign-white hover:bg-sign-white hover:text-sign-blue">
                    <SignArrow rotate={-90} className="h-4 w-4" /> {t('twitch.gateBack')}
                </Link>
            </div>
        </main>
    );
}
