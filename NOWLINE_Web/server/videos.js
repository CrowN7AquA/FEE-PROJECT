
const cache = new Map(), pending = new Map();

function decodeText(value) {
    const entities = {
        amp: '&',
        quot: '"',
        apos: "'",
        lt: '<',
        gt: '>',
        nbsp: ' ',
        ndash: '–',
        mdash: '—',
        lsquo: '‘',
        rsquo: '’',
        ldquo: '“',
        rdquo: '”',
        hellip: '…'
    };

    return String(value ?? '').replace(
        /&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,
        (original, entity) => {
            if (entity.startsWith('#')) {
                const code = /^#x/i.test(entity)
                    ? parseInt(entity.slice(2), 16)
                    : Number(entity.slice(1));

                return Number.isInteger(code) &&
                    code > 0 &&
                    code <= 0x10ffff &&
                    !(code >= 0xd800 && code <= 0xdfff)
                    ? String.fromCodePoint(code)
                    : original;
            }

            return Object.hasOwn(entities, entity)
                ? entities[entity]
                : original;
        }
    );
}

const RECENT_DAYS = 30;

export function videoSearch(article) {
    const query = `${article.title} ${article.source || ''}`
        .trim()
        .slice(0, 200);

    return {
        query,
        searchUrl:
            'https://www.youtube.com/results?search_query=' +
            encodeURIComponent(query)
    };
}

export function parseVideos(data) {
    const seen = new Set();

    return (Array.isArray(data?.items) ? data.items : [])
        .flatMap(item => {
            const id = item?.id?.videoId;
            const s = item?.snippet;

            if (
                typeof id !== 'string' ||
                !/^[-_A-Za-z0-9]{11}$/.test(id) ||
                seen.has(id) ||
                !s?.title
            ) {
                return [];
            }

            seen.add(id);

            return [{
                id,
                title: decodeText(s.title),
                channel: decodeText(
                    s.channelTitle || 'Unknown channel'
                ),
                publishedAt: s.publishedAt,
                url: 'https://www.youtube.com/watch?v=' + id,
                thumbnail:
                    'https://i.ytimg.com/vi/' +
                    id +
                    '/hqdefault.jpg'
            }];
        })
        .slice(0, 6);
}

export async function relatedVideos(
    article,
    key = process.env.YOUTUBE_API_KEY,
    fetcher = fetch
) {
    const base = videoSearch(article);

    if (!key) {
        return {
            ...base,
            mode: 'search',
            videos: [],
            message: 'YouTube API key not configured. Open the headline search to find related videos.'
        };
    }

    const id = article.article_id + '|' + base.query;
    const hit = cache.get(id);

    if (hit && Date.now() - hit.time < 3600000) {
        return hit.data;
    }

    if (pending.has(id)) {
        return pending.get(id);
    }

    const job = (async () => {
        try {
            const query = decodeText(article.title)
                .trim()
                .slice(0, 200);

            const publishedAfter = new Date(
                Date.now() - RECENT_DAYS * 86400000
            ).toISOString();

            const params = new URLSearchParams({
                part: 'snippet',
                type: 'video',
                maxResults: '6',
                q: query,
                key,
                relevanceLanguage: 'en',
                order: 'relevance',
                publishedAfter
            });

            const r = await fetcher(
                'https://www.googleapis.com/youtube/v3/search?' +
                params,
                {
                    signal: AbortSignal.timeout(15000)
                }
            );

            if (!r.ok) {
                throw Error('Video service unavailable');
            }

            const data = {
                ...base,
                mode: 'api',
                videos: parseVideos(await r.json()),
                message: 'Related search results from the past 30 days, not independently verified matches to this story.'
            };

            if (cache.size >= 100) {
                cache.delete(cache.keys().next().value);
            }

            cache.set(id, {
                time: Date.now(),
                data
            });

            return data;

        } catch {
            return {
                ...base,
                mode: 'search',
                videos: [],
                message: 'Video API unavailable. Use the headline search instead.'
            };
        }
    })().finally(() => pending.delete(id));

    pending.set(id, job);

    return job;
}
