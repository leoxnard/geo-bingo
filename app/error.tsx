'use client';

import { useEffect } from 'react';

import Link from 'next/link';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error('[GlobalError]', error);
    }, [error]);

    return (
        <div className="sign-world min-h-screen flex flex-col items-center justify-center bg-slate-950 text-sign-white p-6">
            <div className="sign-plate max-w-md w-full bg-sign-blue p-8 text-center [--plate:var(--color-sign-blue)]">
                <h1 className="text-3xl font-black tracking-[-0.02em] mb-3">Something broke</h1>
                <p className="text-sign-white/90 mb-6">An unexpected error knocked the game off the road. You can try again, or head back to the home screen.</p>
                {error.digest && <p className="text-xs text-sign-white/85 font-mono mb-6 break-all">ref: {error.digest}</p>}
                <div className="flex gap-3 justify-center">
                    <button type="button" onClick={reset} className="press px-5 py-2.5 rounded-lg bg-sign-yellow text-[#111] hover:brightness-105 font-black uppercase">
                        Try again
                    </button>
                    <Link href="/" className="press px-5 py-2.5 rounded-lg border-2 border-sign-white text-sign-white hover:bg-sign-white hover:text-sign-blue font-black uppercase transition-colors">
                        Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
