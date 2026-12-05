/*
================================================================================
COUNTRY THEMES
================================================================================
The road-sign world comes in the signage of several countries. A theme is only
a code: app/globals.css holds the actual values on html[data-theme='<code>'],
so components name roles (plate, accent) and never a country's colours.

The choice lives in a cookie (not localStorage) so the server can render the
right data-theme on <html> and the first paint never flashes the default.
================================================================================
*/

export const THEMES = {
    de: { flag: '🇩🇪' },
    us: { flag: '🇺🇸' },
    uk: { flag: '🇬🇧' },
    jp: { flag: '🇯🇵' },
} as const;

export type Theme = keyof typeof THEMES;

export const THEME_CODES = Object.keys(THEMES) as Theme[];
export const DEFAULT_THEME: Theme = 'de';
export const THEME_COOKIE = 'theme';

export function isTheme(value: unknown): value is Theme {
    return typeof value === 'string' && value in THEMES;
}

export function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    document.cookie = `${THEME_COOKIE}=${theme};path=/;max-age=31536000;samesite=lax`;
}
