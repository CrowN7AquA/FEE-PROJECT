import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useApp,useRemote} from './hooks';
import {Loading,ErrorState,date} from './components';
export default function RelatedVideos({article,coverage}){
    const {log}=useApp(),loc=useLocation();const [open,setOpen]=useState(loc.hash==='#videos');
    const search='https://www.youtube.com/results?search_query='+encodeURIComponent((article.title+' '+article.source).slice(0,200));
