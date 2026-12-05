'use client';

/*
================================================================================
NAME PROMPT
================================================================================
Shown when a player opens a game link (/game/<id>) without a saved username —
i.e. they never passed through the home screen where the name is normally set.
Lets them type a name before joining; leaving it blank generates a random one
(matching the home screen's behaviour). The resolved name is handed back via
onSubmit, which gates the rest of the game-room initialization.
================================================================================
*/

import { useState } from 'react';

import SignArrow from '@/components/home/SignArrow';
import { useT } from '@/lib/i18n/I18nProvider';

import { adjectives, badAdjectives, animals } from '../../lib/names';

const randomName = (bad: boolean) => {
    const pool = bad ? badAdjectives : adjectives;
    return `${pool[Math.floor(Math.random() * pool.length)]}${animals[Math.floor(Math.random() * animals.length)]}`;
};

export default function NamePrompt({ onSubmit }: { onSubmit: (name: string) => void }) {
    const { t } = useT();
    const [name, setName] = useState('');
    const [showBadNames, setShowBadNames] = useState(false);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(name.trim() || randomName(showBadNames));
    };

    return (
        <section className="sign-world relative min-h-dvh flex flex-col items-center justify-center overflow-hidden bg-slate-950 px-4 py-8">
            <form onSubmit={submit} className="sign-plate relative flex w-full max-w-md flex-col gap-5 bg-sign-blue px-6 py-8 text-sign-white [--plate:var(--color-sign-blue)] sm:px-9 sm:py-10">
                <h1 className="text-center text-4xl font-black tracking-[-0.02em] text-sign-white sm:text-5xl">GeoBingBong</h1>
                <div>
                    <button type="button" className="mb-2 block text-sm font-bold uppercase tracking-wide text-sign-white/85 transition-colors hover:text-sign-white" onClick={() => setShowBadNames(!showBadNames)}>
                        {showBadNames ? t('home.yourBadassName') : t('home.yourName')}
                    </button>
                    <input type="text" autoFocus placeholder={t('home.namePlaceholder')} className="w-full rounded-lg bg-sign-blue-deep p-4 text-lg font-medium text-sign-white placeholder:text-sign-white/60 focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sign-yellow" value={name} onChange={(e) => setName(e.target.value)} />
                    <p className="mt-2 text-sm text-sign-white/85">{t('game.namePromptHint')}</p>
                </div>

                <button type="submit" className="press flex w-full items-center justify-center gap-3 rounded-lg bg-sign-yellow px-6 py-4 text-lg font-black uppercase tracking-wide text-[#111] hover:brightness-105">
                    {t('home.joinGame')} <SignArrow className="h-6 w-6" />
                </button>
            </form>
        </section>
    );
}
