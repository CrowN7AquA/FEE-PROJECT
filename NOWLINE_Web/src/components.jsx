import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate, Outlet, Navigate } from 'react-router-dom';
import { useApp } from './hooks';
export const categories = [['latest', 'Latest'], ['world', 'World'], ['conflict', 'Conflict'], ['disaster', 'Disasters'], ['climate', 'Climate'], ['science', 'Science'], ['economy', 'Economy'], ['india','India'], ['sports','Sports'], ['health','Health'], ['technology','Technology']];
export const money = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n) / 100);
export const date = s => { if(!s)return 'Date unavailable'; const d = new Date(s); return Number.isNaN(d.getTime()) ? 'Date unavailable' : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); };
export function Protected() { const { user, ready } = useApp(); const loc = useLocation(); return !ready ? <div className="wrap section">Checking session…</div> : user ? <Outlet /> : <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace/>; }
export function Loading({ text = 'Fetching latest available stories…' }) { return <div className="status"><span className="spinner"/>{text}</div>; }
export function ErrorState({ error, retry }) { return <div role="alert" className="notice">{error} {retry && <button className="outline small" onClick={retry}>Retry</button>}</div>; }
export function FeedStatus({ data }) { if (!data)
    return null; return <div className="feedstatus"><span className={'dot ' + (data.origin === 'cache' ? 'amber' : '')}/>{data.origin === 'cache' ? 'Cached articles — not necessarily current' : data.origin === 'recent' ? 'Recently fetched API results' : 'Retrieved from NewsAPI'}{data.updatedAt && ' · ' + date(data.updatedAt)}{data.delayed && ' · Publication may be delayed'}</div>; }
export function ArticleCard({ article: a, coverage = false }) { const { user, saved, toggle, notify, log } = useApp(); const nav = useNavigate(), loc = useLocation(); const [busy, setBusy] = useState(false); const bookmark = saved.bookmarks.some(x => x.article_id === a.article_id), favorite = saved.favorites.some(x => x.article_id === a.article_id); async function save(kind, current) { if (!user) {
    nav('/login', { state: { from: loc.pathname + loc.search } });
    return;
} setBusy(true); try {
    await toggle(kind, a.article_id, current);
    if (coverage)
        await log(kind === 'bookmarks' ? 'bookmark' : 'favorite', a.article_id, current ? 'remove' : 'add');
}
catch (e) {
    notify(e.message);
}
finally {
    setBusy(false);
} } return <article className="article"><Link to={'/news/' + a.article_id} state={{ coverage }} onClick={() => coverage && log('open_article', a.article_id)} className="articlepic">{a.image_url ? <img src={a.image_url} alt="" loading="lazy" onError={e => { if (!e.currentTarget.src.endsWith('/media/world.webp'))
    e.currentTarget.src = '/media/world.webp';
else
