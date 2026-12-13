import express from 'express';
import QRCode from 'qrcode';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows } from './db.js';
import { hashPassword, checkPassword, hashToken, topics, coverageTopics, actions, safeUrl, uniqueCoverage } from './core.js';
import { newsFeed } from './news.js';
import { hazardsFeed } from './hazards.js';
import { relatedVideos } from './videos.js';
import { paymentConfig, createDonation, checkDonation } from './payments.js';
const app = express(), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); if (!['GET', 'HEAD'].includes(req.method)) {
    const origin = req.get('origin');
    const allowed = [`http://${req.get('host')}`, `https://${req.get('host')}`, 'http://localhost:5173', 'http://127.0.0.1:5173', process.env.PUBLIC_SITE_URL].filter(Boolean).map(s => { try {
        return new URL(s).origin;
    }
    catch {
        return '';
    } });
    if (origin && !allowed.includes(origin))
        return res.status(403).json({ error: 'Origin not allowed.' });
    if (!req.is('application/json'))
        return res.status(415).json({ error: 'JSON required.' });
} next(); });
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (status, message) => Object.assign(Error(message), { status });
const token = req => (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('nowline_session='))?.split('=')[1];
async function currentUser(req) { const t = token(req); if (!t || !/^[a-f0-9]{64}$/.test(t))
    return null; const [u] = await rows('SELECT u.user_id,u.name,u.email FROM users u JOIN sessions s ON s.user_id=u.user_id WHERE s.token_hash=? AND s.expires_at>NOW()', [hashToken(t)]); return u || null; }
const auth = route(async (req, res, next) => { req.user = await currentUser(req); if (!req.user)
    throw fail(401, 'Please sign in first.'); next(); });
async function session(req, res, u) { const t = randomBytes(32).toString('hex'); await rows('DELETE FROM sessions WHERE expires_at<=NOW()'); if (token(req))
    await rows('DELETE FROM sessions WHERE token_hash=?', [hashToken(token(req))]); await rows('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 7 DAY))', [hashToken(t), u.user_id]); res.cookie('nowline_session', t, { httpOnly: true, sameSite: 'lax', secure: process.env.PUBLIC_SITE_URL?.startsWith('https://') || false, ...(req.body.remember === false ? {} : {maxAge: 7 * 86400000}), path: '/' }); res.json({ user: { user_id: u.user_id, name: u.name, email: u.email } }); }
const loginLimits = new Map();
function limit(req, res, next) { const key = req.ip; let state = loginLimits.get(key); if (!state || Date.now() - state.start > 600000) {
    if (loginLimits.size > 10000)
        loginLimits.clear();
    state = { start: Date.now(), count: 0 };
    loginLimits.set(key, state);
} if (++state.count > 30)
    return res.status(429).json({ error: 'Too many sign-in attempts. Try later.' }); next(); }
app.get('/api/health', route(async (req, res) => { await rows('SELECT 1'); res.json({ database: 'connected' }); }));
app.get('/api/auth/me', route(async (req, res) => res.json({ user: await currentUser(req) })));
app.post('/api/auth/register', limit, route(async (req, res) => { const name = String(req.body.name || '').trim(), email = String(req.body.email || '').trim().toLowerCase(), password = req.body.password; if (name.length < 2 || name.length > 100 || email.length > 190 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8 || password.length > 128)
    throw fail(400, 'Enter a name, valid email and password of 8–128 characters.'); try {
    const r = await rows('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)', [name, email, hashPassword(password)]);
    await session(req, res, { user_id: r.insertId, name, email });
}
catch (e) {
    if (e.code === 'ER_DUP_ENTRY')
        throw fail(409, 'Email already registered.');
    throw e;
} }));
app.post('/api/auth/login', limit, route(async (req, res) => { const email = String(req.body.email || '').trim().toLowerCase(), password = req.body.password; if (typeof password !== 'string' || password.length > 128 || email.length > 190)
    throw fail(401, 'Invalid email or password.'); const [u] = await rows('SELECT * FROM users WHERE email=?', [email]); if (!u || !checkPassword(password, u.password_hash))
    throw fail(401, 'Invalid email or password.'); await session(req, res, u); }));
app.post('/api/auth/logout', route(async (req, res) => { if (token(req))
    await rows('DELETE FROM sessions WHERE token_hash=?', [hashToken(token(req))]); res.clearCookie('nowline_session', { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.PUBLIC_SITE_URL?.startsWith('https://') || false }); res.json({ ok: true }); }));
app.put('/api/auth/profile',auth,route(async(req,res)=>{const name=String(req.body.name||'').trim();if(name.length<2||name.length>100)throw fail(400,'Enter a name of 2–100 characters.');await rows('UPDATE users SET name=? WHERE user_id=?',[name,req.user.user_id]);res.json({user:{...req.user,name}});}));
app.get('/api/news', route(async (req, res) => { const topic = String(req.query.topic || 'latest'), q = String(req.query.q || '').trim().slice(0, 100); if (!Object.hasOwn(topics, topic))
    throw fail(400, 'Invalid topic.'); res.json(await newsFeed(topic, q)); }));
app.get('/api/hazards', route(async (req,res)=>res.json(await hazardsFeed())));
app.get('/api/coverage', route(async (req, res) => { const topic = String(req.query.topic || 'all'); if (topic !== 'all' && !coverageTopics.includes(topic))
    throw fail(400, 'Invalid coverage topic.'); const selected = topic === 'all' ? coverageTopics : [topic]; const feeds = await Promise.all(selected.map(async (t) => ({ topic: t, ...await newsFeed(t) }))); const map = new Map(); for (const f of feeds)
    for (const a of f.articles) {
        if (map.has(a.article_id))
            map.get(a.article_id).topics.push(f.topic);
        else
            map.set(a.article_id, { ...a, topics: [f.topic] });
    } res.json({ articles: uniqueCoverage([...map.values()].sort((a, b) => b.published_at.localeCompare(a.published_at))), feeds: feeds.map(({ articles, ...f }) => ({ ...f, count: articles.length })), delayed: feeds.some(f => f.delayed) }); }));
app.get('/api/articles/:id/videos',route(async(req,res)=>{if(!/^\d+$/.test(req.params.id))throw fail(400,'Invalid article.');const [a]=await rows('SELECT article_id,title,source FROM articles WHERE article_id=?',[req.params.id]);if(!a)throw fail(404,'Article not found.');res.json(await relatedVideos(a));}));
app.get('/api/articles/:id', route(async (req, res) => { const [a] = await rows('SELECT * FROM articles WHERE article_id=?', [req.params.id]); if (!a)
    throw fail(404, 'Article not found.'); res.json(a); }));
app.get('/api/saved', auth, route(async (req, res) => { const data = {}; for (const kind of ['bookmarks', 'favorites'])
    data[kind] = await rows(`SELECT a.* FROM ${kind} s JOIN articles a ON a.article_id=s.article_id WHERE s.user_id=? ORDER BY s.created_at DESC`, [req.user.user_id]); res.json(data); }));
app.put('/api/saved/:kind/:id', auth, route(async (req, res) => { const { kind, id } = req.params; if (!['bookmarks', 'favorites'].includes(kind) || typeof req.body.saved !== 'boolean' || !/^\d+$/.test(id))
    throw fail(400, 'Invalid saved item.'); if (!(await rows('SELECT article_id FROM articles WHERE article_id=?', [id])).length)
    throw fail(404, 'Article not found.'); if (req.body.saved)
    await rows(`INSERT IGNORE INTO ${kind}(user_id,article_id) VALUES(?,?)`, [req.user.user_id, id]);
else
    await rows(`DELETE FROM ${kind} WHERE user_id=? AND article_id=?`, [req.user.user_id, id]); res.json({ ok: true }); }));
app.post('/api/coverage/actions', auth, route(async (req, res) => { const { action, articleId = null, value = '' } = req.body; if (!actions.includes(action) || typeof value !== 'string' || value.length > 100 || articleId !== null && (!Number.isInteger(articleId) || !(await rows('SELECT article_id FROM articles WHERE article_id=?', [articleId])).length))
    throw fail(400, 'Invalid coverage action.'); await rows('INSERT INTO coverage_actions(user_id,article_id,action_type,option_value) VALUES(?,?,?,?)', [req.user.user_id, articleId, action, value]); res.json({ ok: true }); }));
app.get('/api/coverage/my-activity', auth, route(async (req, res) => res.json(await rows('SELECT c.*,a.title FROM coverage_actions c LEFT JOIN articles a ON a.article_id=c.article_id WHERE c.user_id=? ORDER BY c.action_id DESC LIMIT 100', [req.user.user_id]))));
app.delete('/api/coverage/my-activity', auth,
    route(async (req, res) => {
        await rows(
            'DELETE FROM coverage_actions WHERE user_id = ?',
            [req.user.user_id]
        );

        res.json({ ok: true });
    })
);

app.delete('/api/coverage/my-activity/:id', auth,
    route(async (req, res) => {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Invalid activity ID.'
            });
        }

        await rows(
            'DELETE FROM coverage_actions WHERE action_id = ? AND user_id = ?',
            [id, req.user.user_id]
        );

        res.json({ ok: true });
    })
);
app.get('/api/donations/config', route(async (req, res) => { const cfg = paymentConfig(); const base = safeUrl(process.env.PUBLIC_SITE_URL || 'http://localhost:5173') || 'http://localhost:5173'; const url = new URL('/donate', base).href; res.json({ ...cfg, pageUrl: url, pageQr: await QRCode.toDataURL(url, { width: 240, margin: 2 }) }); }));
app.post('/api/donations', auth, route(async (req, res) => res.json(await createDonation(req.user, req.body))));
app.post('/api/donations/:id/check', auth, route(async (req, res) => res.json(await checkDonation(req.user, req.params.id, req.body))));
app.get('/api/donations/history', auth, route(async (req, res) => res.json(await rows('SELECT d.donation_id,d.amount_paise,d.method,d.mode,d.status,d.created_at,d.paid_at,a.title FROM donations d LEFT JOIN articles a ON a.article_id=d.article_id WHERE d.user_id=? ORDER BY d.donation_id DESC', [req.user.user_id]))));
app.get('/api/donations/totals', route(async (req, res) => res.json(await rows("SELECT mode,COUNT(*) AS count,COALESCE(SUM(amount_paise),0) AS total FROM donations WHERE status='paid' GROUP BY mode"))));
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));
if (existsSync(path.join(root, 'dist', 'index.html'))) {
    app.use(express.static(path.join(root, 'dist')));
    app.get('*', (req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
}
app.use((e, req, res, next) => { if (res.headersSent)
    return next(e); if (!e.status)
    console.error('Request error:', e.code || e.name); res.status(e.status || 500).json({ error: e.status ? e.message : 'Server/database error. Check MySQL and server terminal.' }); });
const port = Number(process.env.PORT || 3001);
app.listen(port, 'localhost', () => console.log('NOWLINE API listening on http://localhost:' + port));
