import { MetadataRoute } from 'next';

// No lastModified: a request-time timestamp on every URL tells crawlers nothing
// and teaches them to ignore the field.

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {
            url: 'https://geobingbong.leoshub.de',
            changeFrequency: 'monthly',
            priority: 1,
        },
        {
            url: 'https://geobingbong.leoshub.de/how-to-play',
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: 'https://geobingbong.leoshub.de/daily',
            changeFrequency: 'daily',
            priority: 0.8,
        },
        {
            url: 'https://geobingbong.leoshub.de/community',
            changeFrequency: 'daily',
            priority: 0.7,
        },
        {
            url: 'https://geobingbong.leoshub.de/privacy',
            changeFrequency: 'yearly',
            priority: 0.3,
        },
        {
            url: 'https://geobingbong.leoshub.de/impressum',
            changeFrequency: 'yearly',
            priority: 0.3,
        },
    ];
}
