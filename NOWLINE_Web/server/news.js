
import { db, rows } from './db.js';
import { topics, normalizeArticles } from './core.js';

const memory = new Map();
const inFlight = new Map();

const ttl = Math.max(
    1, Number(process.env.NEWS_CACHE_MINUTES) || 15
) * 60000;

const categoryKeywords = {
    world: [
        'international relations', 'global trade',
        'global economy', 'foreign policy',
        'government', 'election', 'diplomacy',
        'summit', 'United Nations', 'president',
        'prime minister', 'geopolitics'
    ],

    science: [
        'science', 'scientists', 'scientific',
        'researchers', 'NASA', 'astronomy',
        'physics', 'biology', 'planet',
        'telescope', 'space mission',
        'scientific study'
    ],

    economy: [
        'economy', 'economic', 'inflation',
        'stock market', 'GDP', 'recession',
        'interest rates', 'investment',
        'banking', 'finance', 'business',
        'tariffs', 'unemployment'
    ],

    climate: [
        'climate change', 'global warming',
        'carbon emissions', 'climate crisis',
        'greenhouse gases', 'heatwave',
        'renewable energy', 'extreme weather',
        'rising sea levels', 'melting glaciers'
    ],

    india: [
        'India', 'Indian', 'New Delhi',
        'Mumbai', 'Modi', 'Bengaluru',
        'Punjab', 'Kashmir', 'Rajasthan',
        'Kolkata', 'Chennai'
    ],

    sports: [
        'cricket', 'football', 'soccer',
        'tennis', 'basketball', 'sports',
        'Premier League', 'IPL', 'FIFA',
        'Olympics', 'NFL', 'NBA', 'Formula 1'
    ],

    health: [
        'health', 'healthcare', 'hospital',
        'hospitals', 'medicine', 'medical',
        'disease', 'cancer', 'diabetes',
        'vaccine', 'vaccines', 'virus',
        'mental health', 'patients',
        'public health', 'heart attack'
    ],

    technology: [
        'technology', 'artificial intelligence',
        'AI', 'software', 'smartphone',
        'cybersecurity', 'data breach',
        'semiconductor', 'robotics',
        'Apple', 'Google', 'Microsoft',
        'Nvidia', 'OpenAI'
    ],

    conflict: [
        'armed conflict', 'war', 'ceasefire',
        'airstrike', 'airstrikes', 'military',
        'invasion', 'humanitarian crisis',
        'refugees', 'peace talks',
        'armed forces'
    ],

    disaster: [
        'earthquake', 'earthquakes',
        'flood', 'floods', 'flooding',
        'cyclone', 'hurricane', 'tsunami',
        'wildfire', 'wildfires', 'landslide',
        'tornado', 'natural disaster',
        'volcanic eruption'
    ]
};

function cleanText(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

// Additional language filter.
// Reject headlines and descriptions containing
// Chinese, Japanese, Korean, Cyrillic, Arabic,
// Hindi or other non-Latin letters.
function isEnglishScript(article) {
    const title = String(article.title || '').trim();

    const description = String(article.description || '')
        .replace(/<[^>]*>/g, ' ')
        .trim();

    if (!title || !/[a-zA-Z]/.test(title)) {
        return false;
    }

    const text = title + ' ' + description;
    const letters = text.match(/\p{L}/gu) || [];

    return letters.every(letter =>
        /\p{Script=Latin}/u.test(letter)
    );
}

function matchesCategory(article, topic) {
    const title = cleanText(article.title);
    const source = cleanText(article.source);

    if (
        !title ||
        ['no title', 'removed', 'untitled'].includes(title)
    ) {
        return false;
    }

    // Apply language filtering to every category,
    // including latest, search and cached articles.
    if (!isEnglishScript(article)) {
        return false;
    }

    let host = '';

    try {
        host = new URL(article.url).hostname.toLowerCase();
    } catch {}

    // Exclude shopping listings and package releases.
    if (
        /\b(slickdeals|dealnews)\b/.test(source) ||
        /(^|\.)(slickdeals\.net|dealnews\.com|pypi\.org)$/.test(host)
    ) {
        return false;
    }

    if (topic === 'latest' || topic === 'search') {
        return true;
    }

    const keywords = categoryKeywords[topic];

    if (!keywords) return true;

    // Exclude entertainment from crisis categories.
    if (
        (topic === 'conflict' || topic === 'disaster') &&
        /\b(movie|film|marvel|avengers|trailer|video game|box office)\b/.test(title)
    ) {
        return false;
    }

    // Exclude unrelated uses of the word war.
    if (
        topic === 'conflict' &&
        /\b(love and war|love war|bollywood|hollywood|actor|actress|cinema|makeup|meme|price war|trade war|bidding war|console war)\b/.test(title)
    ) {
        return false;
    }

    // Exclude insurance guides and figurative floods.
    if (
        topic === 'disaster' &&
        /\b(car insurance|motor insurance|insurance cover|insurance policy|insurance premium|flood of (trade )?(rumors|rumours|offers|messages|requests|comments)|trade rumors|trade rumours)\b/.test(title)
    ) {
        return false;
    }

    // Exclude unrelated criminal court reporting.
    if (
        topic === 'health' &&
        /\b(murder|killing|life sentence|prosecutors|homicide)\b/.test(title)
    ) {
        return false;
    }

    const headline = ` ${title} `;

    return keywords.some(word =>
        headline.includes(` ${cleanText(word)} `)
    );
}

function buildQuery(topic, search) {
    const keywords = categoryKeywords[topic];

    const categoryQuery = keywords
        ? keywords.map(word => `"${word}"`).join(' OR ')
        : topics[topic];

    const searchText = String(search || '')
        .replace(/["\\]/g, ' ')
        .trim();

    if (searchText) {
        if (topic === 'latest' || !keywords) {
            return `"${searchText}"`;
        }

        return `(${categoryQuery}) AND "${searchText}"`;
    }

    return categoryQuery;
}

async function saveArticles(articles, topic) {
    const c = await db.getConnection();

    try {
        await c.beginTransaction();

        for (const a of articles) {
            const [r] = await c.execute(
                `INSERT INTO articles
                (url,title,description,source,image_url,published_at)
                VALUES(?,?,?,?,?,?)
                ON DUPLICATE KEY UPDATE
                article_id=LAST_INSERT_ID(article_id),
                title=VALUES(title),
                description=VALUES(description),
                source=VALUES(source),
                image_url=VALUES(image_url),
                published_at=VALUES(published_at),
                fetched_at=CURRENT_TIMESTAMP`,
                [
                    a.url,
                    a.title,
                    a.description,
                    a.source,
                    a.image_url,
                    a.published_at
                ]
            );

            if (topic !== 'search') {
                await c.execute(
                    `INSERT IGNORE INTO article_topics
                    (article_id,topic) VALUES(?,?)`,
                    [r.insertId, topic]
                );
            }
        }

        await c.commit();

    } catch (e) {
        await c.rollback();
        throw e;

    } finally {
        c.release();
    }
}

async function cached(topic, search) {
    let articles;

    if (search) {
        articles = await rows(
            `SELECT * FROM articles
            WHERE title LIKE ? OR description LIKE ?
            ORDER BY published_at DESC LIMIT 100`,
            ['%' + search + '%', '%' + search + '%']
        );
    } else {
        articles = await rows(
            `SELECT a.* FROM articles a
            JOIN article_topics t
            ON a.article_id=t.article_id
            WHERE t.topic=?
            ORDER BY a.published_at DESC LIMIT 100`,
            [topic]
        );
    }

    return articles
        .filter(a => matchesCategory(a, topic))
        .slice(0, 24);
}

async function load(topic, search) {
    try {
        if (!process.env.NEWS_API_KEY) {
            throw Error('NewsAPI key not configured');
        }

        const q = new URLSearchParams({
            q: buildQuery(topic, search),
            searchIn: 'title,description',
            language: 'en',
            sortBy: 'publishedAt',
            pageSize: '100'
        });

        const r = await fetch(
            'https://newsapi.org/v2/everything?' + q,
            {
                headers: {
                    'X-Api-Key': process.env.NEWS_API_KEY
                },
                signal: AbortSignal.timeout(25000)
            }
        );

        if (!r.ok) {
            throw Error('NewsAPI HTTP ' + r.status);
        }

        const data = await r.json();

        if (data.status !== 'ok') {
            throw Error('NewsAPI response unavailable');
        }

        const articles = normalizeArticles(data.articles)
            .filter(a => matchesCategory(a, topic))
            .slice(0, 24);

        await saveArticles(
            articles,
            search ? 'search' : topic
        );

        const stored = [];

        for (const a of articles) {
            const [row] = await rows(
                'SELECT * FROM articles WHERE url=?',
                [a.url]
            );

            if (row) stored.push(row);
        }

        return {
            articles: stored,
            origin: 'api',
            updatedAt: new Date().toISOString(),
            delayed: process.env.NEWS_PLAN !== 'paid'
        };

    } catch (e) {
        const articles = await cached(topic, search);

        return {
            articles,
            origin: 'cache',
            updatedAt: null,
            delayed: true,
            message: 'Live feed unavailable; showing previously stored articles if available.'
        };
    }
}

export async function newsFeed(topic, search = '') {
    const key = topic + '|' + search.toLowerCase();
    const hit = memory.get(key);

    if (hit && Date.now() - hit.time < ttl) {
        return {
            ...hit.data,
            origin: 'recent'
        };
    }

    if (inFlight.has(key)) {
        return inFlight.get(key);
    }

    const pending = load(topic, search)
        .then(data => {
            if (data.origin === 'api') {
                if (memory.size >= 100) {
                    memory.delete(memory.keys().next().value);
                }

                memory.set(key, {
                    time: Date.now(),
                    data
                });
            }

            return data;
        })
        .finally(() => inFlight.delete(key));

    inFlight.set(key, pending);

    return pending;
}
