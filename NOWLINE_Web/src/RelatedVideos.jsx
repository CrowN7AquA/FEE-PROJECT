import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useApp,useRemote} from './hooks';
import {Loading,ErrorState,date} from './components';
export default function RelatedVideos({article,coverage}){
    const {log}=useApp(),loc=useLocation();const [open,setOpen]=useState(loc.hash==='#videos');
    const search='https://www.youtube.com/results?search_query='+encodeURIComponent((article.title+' '+article.source).slice(0,200));
    useEffect(()=>{if(loc.hash==='#videos'){setOpen(true);requestAnimationFrame(()=>document.getElementById('videos')?.scrollIntoView({block:'start'}));}},[loc.hash,article.article_id]);
    return <section id="videos" className="panel video-panel"><div className="eyebrow">WATCH / RELATED REPORTING</div><h2>Watch the story</h2><p>Search videos using the actual NewsAPI headline and publisher. Related video results may provide additional context; verify the source.</p><div className="homequick"><a className="btn" href={search} target="_blank" rel="noreferrer" onClick={()=>coverage&&log('watch_video',article.article_id)}>Search YouTube ↗</a><button className="outline" onClick={()=>setOpen(v=>!v)}>{open?'Hide related videos':'Load related videos'}</button></div>{open&&<Results article={article} coverage={coverage}/>}</section>;
}
function Results({article,coverage}){const r=useRemote('/articles/'+article.article_id+'/videos'),{log}=useApp();if(r.loading)return <Loading text="Searching related videos…"/>;if(r.error)return <ErrorState {...r}/>;return <><p className="muted">{r.data?.message}</p>{r.data?.videos?.length?<div className="nw-video-grid">{r.data.videos.map(v=><a key={v.id} href={v.url} target="_blank" rel="noreferrer" onClick={()=>coverage&&log('watch_video',article.article_id,v.id)}><img src={v.thumbnail} alt="" loading="lazy"/><strong>{v.title}</strong><small>{v.channel} · {date(v.publishedAt)}</small></a>)}</div>:<p>No direct video results available here. The YouTube search above remains available.</p>}</>;}
