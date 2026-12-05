import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import SignArrow from '@/components/home/SignArrow';

// The page content is English-only, so the metadata is too.
export const metadata: Metadata = {
    title: 'Legal Notice',
    description: 'Legal notice (Impressum) for GeoBingBong: who runs the site and how to get in touch.',
    alternates: { canonical: '/impressum' },
};

export default function Impressum() {
    return (
        <main className="sign-world relative min-h-screen overflow-hidden bg-slate-950 px-6 py-8 text-sign-white/90 leading-relaxed sm:px-10">
            <div className="relative mx-auto flex w-full max-w-xl flex-col gap-8">
                <Link href="/" className="sign-plate press inline-flex w-fit items-center gap-2 bg-sign-blue px-4 py-2.5 text-base font-bold text-sign-white [--plate:var(--color-sign-blue)] hover:brightness-110">
                    <SignArrow rotate={-90} className="h-5 w-5" /> GeoBingBong
                </Link>
                <h1 className="sign-plate bg-sign-blue px-7 py-6 text-4xl leading-none font-black tracking-[-0.02em] text-sign-white [--plate:var(--color-sign-blue)] sm:px-10 sm:py-8 sm:text-5xl">Legal Notice</h1>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="mb-2 text-2xl font-extrabold tracking-[-0.02em] text-sign-white">Information pursuant to § 5 TMG</h2>
                    {/* The address and email are images with white text (scraper protection), so they sit in a dark blue well. */}
                    <div className="glass-inset w-fit rounded-md p-3">
                        <Image src="/images/address-info.png" alt="Address Details" width={270} height={60} className="pointer-events-none select-none" />
                    </div>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="mb-2 text-2xl font-extrabold tracking-[-0.02em] text-sign-white">Contact</h2>
                    <div className="glass-inset w-fit rounded-md p-3">
                        <Image src="/images/email-info.png" alt="Contact Email" width={270} height={60} className="pointer-events-none select-none" />
                    </div>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="mb-2 text-2xl font-extrabold tracking-[-0.02em] text-sign-white">Hosting</h2>
                    <p>This website runs on privately operated hardware in Germany; no commercial hosting provider is involved. The domain is registered with netcup GmbH, Daimlerstraße 25, 76185 Karlsruhe, Germany. Delivery of the site is routed through Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA.</p>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="mb-2 text-2xl font-extrabold tracking-[-0.02em] text-sign-white">Data Protection</h2>
                    <p>
                        See our{' '}
                        <Link href="/privacy" className="font-bold text-sign-white underline underline-offset-4 hover:no-underline">
                            Privacy Policy
                        </Link>{' '}
                        for how personal data is processed.
                    </p>
                </section>

                <div className="flex flex-wrap items-center gap-3 border-t-2 border-sign-white/30 pt-6">
                    <Link href="/" className="press rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-sign-blue">
                        Back to Home
                    </Link>
                    <Link href="/privacy" className="press rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-sign-blue">
                        Privacy
                    </Link>
                </div>
            </div>
        </main>
    );
}
