/*
================================================================================
ROOT LAYOUT
================================================================================
Global layout wrapper for the Geo Bingo application.
Provides font configuration, metadata, and global styles.
Sets up HTML structure and CSS imports for entire app.
================================================================================
*/

import type { Metadata, Viewport } from 'next';
import { Figtree, Geist_Mono, M_PLUS_Rounded_1c, Overpass } from 'next/font/google';
import { cookies } from 'next/headers';
import './globals.css';

import { GameInvitesProvider } from '@/components/invites/GameInvitesProvider';
import Analytics from '@/components/utils/Analytics';
import AppToaster from '@/components/utils/AppToaster';
import WebVitals from '@/components/utils/WebVitals';
import { getServerLocale } from '@/lib/i18n/getServerLocale';
import { I18nProvider } from '@/lib/i18n/I18nProvider';
import { Locale } from '@/lib/i18n/locales';
import { translate } from '@/lib/i18n/translate';
import { SettingsProvider } from '@/lib/settings/SettingsProvider';
import { SoundProvider } from '@/lib/sound/SoundProvider';
import { DEFAULT_THEME, isTheme, THEME_COOKIE } from '@/lib/theme';

// Mono is only used off the landing page (lobby codes, daily timers), so it is
// wired via its CSS variable but not preloaded — it loads on demand where needed.
const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
    preload: false,
});

// Overpass is an open interpretation of Highway Gothic, the US road-sign face.
// It is the app's one type voice: the visual world is road signage (see DESIGN.md).
const overpass = Overpass({
    variable: '--font-overpass',
    subsets: ['latin'],
    display: 'swap',
});

// Lettering of the UK and Japan themes. Not preloaded: only visitors who pick
// that theme ever request the files (the @font-face rules are inert until used).
const figtree = Figtree({ variable: '--font-figtree', subsets: ['latin'], display: 'swap', preload: false });
const mplusRounded = M_PLUS_Rounded_1c({ variable: '--font-mplus-rounded', subsets: ['latin'], weight: ['500', '700', '800', '900'], display: 'swap', preload: false });

const SITE_URL = 'https://geobingbong.leoshub.de';

// Open Graph wants language_TERRITORY, the UI locale is a bare language code.
const OG_LOCALES: Record<Locale, string> = { de: 'de_DE', en: 'en_US', es: 'es_ES', fr: 'fr_FR', zh: 'zh_CN' };

// Metadata follows the server-resolved UI locale (cookie, then Accept-Language),
// so title and description always match the language of the rendered page.
// Crawlers send neither, so they get English (see getServerLocale). The share image comes from
// app/opengraph-image.tsx (file convention), not from here.
export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    const title = translate(locale, 'meta.siteTitle');
    const description = translate(locale, 'meta.siteDescription');
    return {
        metadataBase: new URL(SITE_URL),
        title: {
            default: title,
            // Sub-pages set a bare title; it renders as "<page> | GeoBingBong".
            template: '%s | GeoBingBong',
        },
        description,
        applicationName: 'GeoBingBong',
        authors: [{ name: 'Leonard Sima' }],
        icons: {
            icon: '/logo.png',
            apple: '/logo.png',
        },
        robots: {
            index: true,
            follow: true,
        },
        openGraph: {
            type: 'website',
            siteName: 'GeoBingBong',
            title,
            description,
            url: '/',
            locale: OG_LOCALES[locale],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
        },
    };
}

// Structured data for the site as a whole: the WebSite entity plus the game
// itself. Kept to facts that never change per page or per locale.
function siteJsonLd(locale: Locale): string {
    const data = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: 'GeoBingBong',
                inLanguage: locale,
            },
            {
                '@type': ['VideoGame', 'WebApplication'],
                '@id': `${SITE_URL}/#game`,
                name: 'GeoBingBong',
                url: SITE_URL,
                description: translate(locale, 'meta.siteDescription'),
                image: `${SITE_URL}/logo.png`,
                applicationCategory: 'GameApplication',
                genre: ['Geography game', 'Bingo', 'Scavenger hunt'],
                gamePlatform: 'Web browser',
                operatingSystem: 'Any',
                playMode: ['MultiPlayer', 'SinglePlayer'],
                inLanguage: ['de', 'en', 'es', 'fr', 'zh'],
                isAccessibleForFree: true,
                offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
                author: { '@type': 'Person', name: 'Leonard Sima', url: 'https://leonardsima.de' },
            },
        ],
    };
    // Escape "<" so no string value can close the surrounding <script> tag.
    return JSON.stringify(data).replace(/</g, '\\u003c');
}

export const viewport: Viewport = {
    themeColor: '#0f172a',
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const locale = await getServerLocale();
    const savedTheme = (await cookies()).get(THEME_COOKIE)?.value;
    const theme = isTheme(savedTheme) ? savedTheme : DEFAULT_THEME;

    return (
        <html lang={locale} data-theme={theme} className={`${geistMono.variable} ${overpass.variable} ${figtree.variable} ${mplusRounded.variable} h-full antialiased`}>
            <body className="min-h-full flex flex-col">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd(locale) }} />
                <I18nProvider initialLocale={locale}>
                    <SettingsProvider>
                        <SoundProvider>
                            <GameInvitesProvider>{children}</GameInvitesProvider>
                        </SoundProvider>
                    </SettingsProvider>
                </I18nProvider>
                <AppToaster />
                <Analytics />
                <WebVitals />
            </body>
        </html>
    );
}
