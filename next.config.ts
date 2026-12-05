import type { NextConfig } from 'next';
/** @type {import('next').NextConfig} */

const nextConfig: NextConfig = {
    reactStrictMode: true,
    turbopack: {},

    // Allow overriding the build output dir (e.g. for CI/sandbox verification
    // builds that can't write to .next). Defaults to the standard .next.
    distDir: process.env.NEXT_DIST_DIR || '.next',

    // Baseline security headers on every response, plus X-Robots-Tag: noindex
    // on non-production deployments (e.g. dev branch). HSTS is set at the
    // Cloudflare edge, not here. No CSP yet: Google Maps, Supabase realtime and
    // Umami would need a carefully tested allow-list.
    // APP_ENV is set per deployment (Coolify env vars); it replaced VERCEL_ENV
    // when the app moved off Vercel. The check deliberately fails *open*: an
    // unset APP_ENV means indexable. Getting it the other way round silently
    // de-indexed production for as long as nobody set the variable.
    async headers() {
        const securityHeaders = [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ];
        const appEnv = process.env.APP_ENV;
        const isProduction = !appEnv || appEnv === 'production';
        return [
            {
                source: '/:path*',
                headers: isProduction ? securityHeaders : [...securityHeaders, { key: 'X-Robots-Tag', value: 'noindex' }],
            },
        ];
    },

    // Browsers and crawlers request /favicon.ico regardless of <link rel="icon">;
    // serve the logo there instead of a 404.
    async rewrites() {
        return [{ source: '/favicon.ico', destination: '/logo.png' }];
    },

    webpack: (config) => {
        config.ignoreWarnings = [{ module: /node_modules\/@googlemaps\/markerclusterer/ }, { module: /node_modules\/@react-google-maps\/api/ }];
        return config;
    },
};

export default nextConfig;
