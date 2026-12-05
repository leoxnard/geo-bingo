import type { Metadata } from 'next';
import Link from 'next/link';

import SignArrow from '@/components/home/SignArrow';

// The page content is English-only, so the metadata is too.
export const metadata: Metadata = {
    title: 'Privacy Policy',
    description: 'Which data GeoBingBong processes, why, and who it is shared with: Supabase, Google Maps, Gemini, Cloudflare and cookie-free analytics.',
    alternates: { canonical: '/privacy' },
};

export default function PrivacyPolicy() {
    return (
        <main className="sign-world relative min-h-screen overflow-hidden bg-slate-950 px-6 py-8 text-sign-white/90 leading-relaxed sm:px-10 md:px-16">
            <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-8">
                <Link href="/" className="sign-plate press inline-flex w-fit items-center gap-2 bg-sign-blue px-4 py-2.5 text-base font-bold text-sign-white [--plate:var(--color-sign-blue)] hover:brightness-110">
                    <SignArrow rotate={-90} className="h-5 w-5" /> GeoBingBong
                </Link>
                <h1 className="sign-plate bg-sign-blue px-7 py-6 text-4xl leading-none font-black tracking-[-0.02em] text-sign-white [--plate:var(--color-sign-blue)] sm:px-10 sm:py-8 sm:text-5xl">Privacy Policy</h1>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-sign-white mb-2">1. Data Controller</h2>
                    <p>
                        Responsible for data processing on this website:
                        <br />
                        Leonard Sima
                        <br />
                        Floriansmühlstrasse 1<br />
                        80939 Munich
                        <br />
                        Germany
                        <br />
                        Email: geobingbong@leonardsima.de
                    </p>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-sign-white mb-2">2. Data We Collect & Why</h2>
                    <p className="mb-2">We only collect data that is strictly necessary for the technical functionality and multiplayer experience of GeoBingBong:</p>
                    <ul className="list-disc pl-6 space-y-2">
                        <li>
                            <strong>Chosen Names:</strong> Your chosen player name is stored in your browser's LocalStorage and sent to our database to identify you in a game lobby.
                        </li>
                        <li>
                            <strong>Session IDs:</strong> A random UUID is generated and stored in your browser's SessionStorage to keep you connected to your active game.
                        </li>
                        <li>
                            <strong>Game State:</strong> Interactions during a game (like bingo board state, voting, game settings) are synchronized and temporarily stored in our database to allow multiplayer functionality.
                        </li>
                        <li>
                            <strong>Account &amp; Email Address (optional):</strong> You can optionally create an account by signing in with your email address via a one-time magic link (Supabase Auth). Your email is used solely for authentication — we do not send marketing emails. Creating an account enables additional features: appearing on the Daily Challenge leaderboard, saving community presets you create, and tracking your personal stats (challenges completed and won).
                        </li>
                        <li>
                            <strong>Daily Challenge Attempts (account holders only):</strong> If you are signed in and complete or forfeit a Daily Challenge, your result (time, whether you found it or gave up, the Street View viewpoint you captured) is stored permanently in our database and displayed on the public leaderboard. Anonymous players can play but their results are not recorded.
                        </li>
                        <li>
                            <strong>Community Presets:</strong> If you create a community preset while signed in, your account ID is linked to that preset as its author, enabling you to edit or delete it later.
                        </li>
                        <li>
                            <strong>IP Addresses &amp; Server Logs:</strong> Standard server logs are created automatically for security and technical stability. These include your IP address, browser type, and time of access. The server is operated by us on our own hardware; these logs are not passed on to any third party.
                        </li>
                        <li>
                            <strong>Usage Statistics:</strong> We run our own installation of Umami, a privacy-friendly analytics tool, on the same server. It records page views, referring site, approximate country, and coarse device/browser type. It sets no cookies, hashes IP addresses instead of storing them, and cannot follow you to other websites. No data is shared with a third party.
                        </li>
                        <li>
                            <strong>Performance &amp; Game Metrics:</strong> Alongside those statistics we record anonymous page-loading measurements (Core Web Vitals) and plain counters for game milestones — such as &quot;game created&quot;, &quot;round started&quot; or &quot;daily challenge completed&quot;. These carry no player names, game IDs, or any other identifier, and cannot be traced back to an individual.
                        </li>
                    </ul>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-sign-white mb-2">3. Local Storage & Cookies</h2>
                    <p>
                        We do not use tracking or advertising cookies; our own analytics works entirely without cookies. The only cookie you may receive is a strictly necessary security cookie set by Cloudflare (see section 4). Beyond that we use functional browser storage (LocalStorage and SessionStorage) to remember your player name, current game session, and — if you are signed in — your authentication session token (a JWT issued by Supabase Auth). You can clear this data at any time by
                        signing out and clearing your browser data.
                    </p>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-sign-white mb-2">4. Third-Party Services</h2>
                    <p className="mb-2">We use the following third-party services to run and operate this application. Where a provider processes data outside the EU, that transfer is governed by the provider&apos;s own data-protection safeguards:</p>
                    <ul className="list-disc pl-6 space-y-2">
                        <li>
                            <strong>Supabase:</strong> We use Supabase (provided by Supabase Inc.) as our database and real-time backend. Game lobbies, player names, and session states are processed and stored on their servers to synchronize the game between players.
                        </li>
                        <li>
                            <strong>netcup:</strong> Our domain is registered with netcup GmbH. They provide the domain registration only and do not process the content of your requests.
                        </li>
                        <li>
                            <strong>Cloudflare:</strong> The site is delivered through Cloudflare (Cloudflare, Inc.), which acts as a proxy in front of our server and terminates the HTTPS encryption. All requests therefore pass through Cloudflare, which processes your IP address and technical request metadata to route and secure the traffic, and may set a strictly necessary security cookie (e.g. <code>__cf_bm</code>).
                        </li>
                        <li>
                            <strong>Google Maps &amp; Street View:</strong> The game embeds the Google Maps JavaScript API and Street View (provided by Google). When you load a game, Google receives technical data such as your IP address in order to deliver map tiles and Street View imagery.
                        </li>
                        <li>
                            <strong>Google Gemini:</strong> To generate game categories and to verify submissions, the relevant text and the Street View image you captured are sent to Google&apos;s Gemini API for processing.
                        </li>
                    </ul>
                </section>

                <section className="border-t-2 border-sign-white/30 pt-6">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-sign-white mb-2">5. Your Rights</h2>
                    <p className="mb-2">Under the General Data Protection Regulation (GDPR), you have the right to request access to, correction of, or deletion of your personal data.</p>
                    <ul className="list-disc pl-6 space-y-2">
                        <li>
                            <strong>Account holders:</strong> You can delete your account and all associated data (Daily Challenge results, community presets, stats) by contacting us at the email address above. We will process your request promptly.
                        </li>
                        <li>
                            <strong>Anonymous players:</strong> Most data is tied to temporary Session IDs or user-defined nicknames and cannot be reliably linked to a specific individual. If you believe data exists that can be attributed to you, please contact us with as much context as possible.
                        </li>
                    </ul>
                </section>

                <div className="flex flex-wrap items-center gap-3 border-t-2 border-sign-white/30 pt-6">
                    <Link href="/" className="press rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-sign-blue">
                        Back to Home
                    </Link>
                    <Link href="/impressum" className="press rounded-lg border-2 border-sign-white px-4 py-2 text-sm font-bold text-sign-white transition-colors hover:bg-sign-white hover:text-sign-blue">
                        Legal Notice
                    </Link>
                </div>
            </div>
        </main>
    );
}
