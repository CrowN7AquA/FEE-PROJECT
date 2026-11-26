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
    e.currentTarget.style.visibility = 'hidden'; }}/> : <img src="/media/world.webp" alt="" loading="lazy"/>}<span className="imageTag">{a.topics?.join(' / ') || 'News'}</span></Link><div className="articlebody"><div className="meta">{a.source} <span>·</span> {date(a.published_at)}</div><Link to={'/news/' + a.article_id} state={{ coverage }} onClick={() => coverage && log('open_article', a.article_id)}><h3>{a.title}</h3></Link><p>{(a.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || 'Read the original source for more details.'}</p><div className="articleactions"><a href={a.url} target="_blank" rel="noreferrer" onClick={() => coverage && log('read_source', a.article_id)}>Read source ↗</a><Link to={'/news/'+a.article_id+'#videos'} state={{coverage}} onClick={()=>coverage&&log('watch_video',a.article_id)}>Watch ↗</Link><button aria-pressed={bookmark} aria-label={bookmark ? 'Remove bookmark' : 'Bookmark'} className={'iconbtn ' + (bookmark ? 'selected' : '')} disabled={busy} onClick={() => save('bookmarks', bookmark)}>▣</button><button aria-pressed={favorite} aria-label={favorite ? 'Remove favourite' : 'Favourite'} className={'iconbtn ' + (favorite ? 'selected' : '')} disabled={busy} onClick={() => save('favorites', favorite)}>♥</button>{coverage && <Link className="aidlink" to={'/donate?article=' + a.article_id} onClick={() => log('donate', a.article_id)}>Relief ↗</Link>}</div></div></article>; }
export function ArticleGrid({ articles, coverage = false }) { return articles?.length ? <div className="articlegrid">{articles.map(a => <ArticleCard key={a.article_id} article={a} coverage={coverage}/>)}</div> : <div className="empty">No articles available yet. Try again or choose another topic.</div>; }
export function PageHead({ eyebrow, title, description, children }) { return <section className="pagehead"><div className="wrap"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p>{children}</div></section>; }
