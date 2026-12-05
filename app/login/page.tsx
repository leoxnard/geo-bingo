'use client';

/*
================================================================================
LOGIN PAGE
================================================================================
User authentication interface for the Geo Bingo application.
Provides username/password input and authentication handling.
Features error display and form validation functionality.
================================================================================
*/

import { useState } from 'react';

import { useT } from '@/lib/i18n/I18nProvider';

import { authenticate } from './actions';

export default function LoginPage() {
    const { t } = useT();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(false);

        const success = await authenticate(username, password);

        if (success) {
            window.location.href = '/';
        } else {
            setError(true);
            setIsLoading(false);
        }
    };

    return (
        <main className="sign-world relative flex min-h-screen flex-col items-center justify-start sm:justify-center overflow-hidden px-4 py-10 sm:px-8 sm:py-16 lg:p-24 bg-slate-950 text-sign-white">
            <div className="sign-plate relative w-full max-w-md bg-sign-blue p-7 sm:p-9 [--plate:var(--color-sign-blue)] flex flex-col gap-5">
                <h1 className="text-4xl leading-none font-black tracking-[-0.02em] sm:text-5xl">{t('login.title')}</h1>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label className="text-xs text-sign-white font-bold uppercase mb-1 block">{t('login.username')}</label>
                        <input type="text" placeholder={t('login.username')} className="glass-inset w-full p-3 rounded-lg text-sign-white placeholder:text-sign-white/60 outline-none transition-shadow focus:shadow-[inset_0_0_0_2px_var(--color-sign-yellow)]" value={username} onChange={(e) => setUsername(e.target.value)} />
                    </div>

                    <div>
                        <label className="text-xs text-sign-white font-bold uppercase mb-1 block">{t('login.password')}</label>
                        <input type="password" placeholder={t('login.password')} className={`glass-inset w-full p-3 rounded-lg text-sign-white placeholder:text-sign-white/60 outline-none transition-shadow focus:shadow-[inset_0_0_0_2px_var(--color-sign-yellow)] ${error ? '!shadow-[inset_0_0_0_2px_#fca5a5]' : ''}`} value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>

                    {error && <p className="text-red-200 text-sm font-bold text-center">{t('login.failed')}</p>}

                    <button type="submit" disabled={isLoading} className="press w-full bg-sign-yellow text-[#111] hover:brightness-105 font-black py-4 rounded-lg uppercase mt-2 disabled:opacity-50">
                        {isLoading ? t('login.checking') : t('login.unlock')}
                    </button>
                </form>
            </div>
        </main>
    );
}
