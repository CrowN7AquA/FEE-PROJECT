import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from './hooks';
import { ArticleCard, FeedStatus, Loading, ErrorState } from './components';
import worldBgImg from './world-bg.jpg';
import scienceBgImg from './science-bg.jpg';
import economyBgImg from './economy-bg.jpg';
import climateBgImg from './climate-bg.jpg';
const sections = [
  ['world','World','Global headlines: stories shaping our world',worldBgImg],
  ['science','Science','Discovery and innovation',scienceBgImg],
  ['economy','Economy','Markets and money',economyBgImg],
  ['climate','Climate','Our changing planet',climateBgImg]
];
function TopicFeed({topic}) {
  const feed=useRemote('/news?topic='+topic), [index,setIndex]=useState(0);
  const articles=feed.data?.articles||[], n=articles.length;
  useEffect(()=>setIndex(0),[feed.data]);
  const a=articles[index%n];
  return <div className="nw-tools topic-feed">
    <FeedStatus data={feed.data}/>
    {feed.loading?<Loading/>:feed.error?<ErrorState {...feed}/>:!a?<div className="empty">No stories available. <button className="outline" onClick={feed.retry}>Retry</button></div>:<>
      <div className="mp-carousel-controls"><button className="mp-nav-btn" aria-label="Previous story" onClick={()=>setIndex(i=>(i-1+n)%n)}>←</button><span className="mp-nav-counter">{index+1} / {n}</span><button className="mp-nav-btn" aria-label="Next story" onClick={()=>setIndex(i=>(i+1)%n)}>→</button></div>
      <ArticleCard article={a}/>
      <Link className="outline" to={'/news?topic='+topic}>All {topic} stories →</Link>
    </>}
  </div>;
}
function TopicSection({entry}) {
  const [id,tag,title,bg]=entry, ref=useRef(null), [visible,setVisible]=useState(false);
  useEffect(()=>{const el=ref.current;if(!el)return; if(!window.IntersectionObserver){setVisible(true);return;} const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'250px'});observer.observe(el);return ()=>observer.disconnect();},[]);
  return <section ref={ref} id={id} className="mp-topic-row has-bg-section" style={{'--section-bg':`url(${bg})`}}><div className="mp-topic-header"><div className="mp-topic-title-wrap"><span className="mp-topic-tag">{tag}</span><h2>{title}</h2></div></div><div className="topic-content">{visible?<TopicFeed topic={id}/>:<p>Scroll to load the latest {tag.toLowerCase()} stories.</p>}</div></section>;
}
export default function ScrollSnapSection(){return <div className="mp-in-depth-container"><div className="section-top in-depth-top"><div><span>IN-DEPTH COVERAGE</span><h2>Stories that move us to act.</h2></div><small>CRISIS · CONTEXT · RELIEF</small></div>{sections.map(entry=><TopicSection key={entry[0]} entry={entry}/>)}</div>;}
