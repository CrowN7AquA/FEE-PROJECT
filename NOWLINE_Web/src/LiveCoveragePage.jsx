import React from 'react';
import {SiteHeader,SiteFooter} from './SiteChrome';
import DisasterMap from './DisasterMap';
import { useEffect, useMemo, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp, useRemote } from './hooks';
import { PageHead, Loading, ErrorState, ArticleGrid, FeedStatus, date } from './components';
const filters = [['all', 'All coverage'], ['conflict', 'Conflict'], ['disaster', 'Disasters'], ['climate', 'Climate']];
export default function LiveCoveragePage() { const [params, setParams] = useSearchParams(), topic = filters.some(([k]) => k === params.get('topic')) ? params.get('topic') : 'all'; const feed = useRemote('/coverage?topic=' + topic); const { user, log, notify } = useApp(); const [clock, setClock] = useState(new Date()), [speaking, setSpeaking] = useState(false), [priority, setPriority] = useState(''); const speech = useRef(null); useEffect(() => { const timer = setInterval(() => setClock(new Date()), 1000); return () => { clearInterval(timer); window.speechSynthesis?.cancel(); }; }, []); const articles = feed.data?.articles || []; const [page,setPage]=useState(1); useEffect(()=>setPage(1),[topic,feed.data]); const counts = useMemo(() => Object.fromEntries(filters.slice(1).map(([k]) => [k, articles.filter(a => a.topics.includes(k)).length])), [articles]); function audio() { if (!window.speechSynthesis) {
    notify('Audio is not supported by this browser.');
    return;
} if (speaking) {
    window.speechSynthesis.cancel();
    setSpeaking(false);
    log('stop_audio', null, topic);
