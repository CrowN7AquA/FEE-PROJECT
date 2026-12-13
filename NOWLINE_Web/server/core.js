import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
export const topics = { latest: 'world OR India', conflict: 'war OR conflict OR humanitarian', disaster: 'earthquake OR flood OR cyclone OR wildfire', climate: 'climate OR extreme weather', world: 'world OR international', science: 'science OR technology', economy: 'economy OR business', india: 'India OR Indian', sports: 'sports OR cricket OR football', health: 'public health OR medicine OR healthcare', technology: 'technology OR artificial intelligence OR cybersecurity' };
export const coverageTopics = ['conflict', 'disaster', 'climate'];
export const actions = ['filter', 'open_article', 'read_source', 'audio', 'stop_audio', 'refresh', 'bookmark', 'favorite', 'donate', 'priority', 'map_filter', 'map_event', 'map_refresh', 'map_source', 'map_news', 'watch_video'];
export const hashToken = t => createHash('sha256').update(t).digest('hex');
export function hashPassword(password) { const salt = randomBytes(16).toString('hex'); return salt + ':' + scryptSync(password, salt, 64).toString('hex'); }
export function checkPassword(password, hash) { try {
    const [salt, key] = hash.split(':');
    return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(key, 'hex'));
}
catch {
    return false;
} }
export function safeUrl(value) { try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : null;
}
catch {
    return null;
} }
export function normalizeArticles(items) { const seen = new Set(); return (Array.isArray(items) ? items : []).flatMap(a => { const url = safeUrl(a?.url); if (!url || url.length > 700 || seen.has(url) || typeof a.title !== 'string' || !a.title.trim() || a.title === '[Removed]')
    return []; seen.add(url); return [{ url, title: a.title.slice(0, 500), description: String(a.description || '').slice(0, 12000), source: String(a.source?.name || 'Unknown source').slice(0, 180), image_url: safeUrl(a.urlToImage), published_at: String(a.publishedAt || 'Unknown').slice(0, 40) }]; }); }
export function amountInPaise(value) { if (typeof value !== 'number' || !Number.isInteger(value) || value < 10 || value > 100000)
    throw Error('Enter a whole amount between ₹10 and ₹100,000.'); return value * 100; }
// Cashfree payment data is fetched directly from the authenticated provider API.
export function matchesPayment(payment, donation) {
    return payment?.payment_status === 'SUCCESS' && payment.is_captured !== false &&
        payment.payment_currency === 'INR' && typeof payment.payment_amount === 'number' &&
        Math.round(payment.payment_amount * 100) === donation.amount_paise &&
        !!donation.order_id && payment.order_id === donation.order_id &&
        /^\d{1,90}$/.test(String(payment.cf_payment_id ?? ''));
}

// Near-identical headlines across publishers are collapsed only in the coverage view.
export function uniqueCoverage(articles) {
    const kept=[]; const words=t=>new Set(String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).filter(Boolean));
    for(const a of articles){const w=words(a.title);if(!w.size)continue;const match=kept.some(k=>{if((a.article_id!=null&&k.article_id===a.article_id)||(a.url&&k.url===a.url))return true;const v=words(k.title);const common=[...w].filter(x=>v.has(x)).length;return common/(w.size+v.size-common)>=0.85;});if(!match)kept.push(a);}
    return kept;
}
