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
