import React, { useState } from "react";
import { Link,useNavigate,useLocation } from "react-router-dom";
import {useApp} from "./hooks";
const DROPDOWN_TOPICS = [['World','world'],['Science','science'],['Economy','economy'],['Climate','climate'],['India','india'],['Sports','sports'],['Health','health'],['Technology','technology'],['Conflict','conflict'],['Disasters','disaster']];
export function ProfileMenu({user}) {
    const {logout,notify}=useApp();
    const navigate=useNavigate();
    const {pathname,search}=useLocation();
    const menu=React.useRef(null);
    const [busy,setBusy]=useState(false);
    const name=user.name?.trim() || 'Reader';
    const initials=name.split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
    React.useEffect(()=>{
        function outside(e){if(menu.current&&!menu.current.contains(e.target))menu.current.open=false;}
        function escape(e){if(e.key==='Escape'&&menu.current?.open){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}
        document.addEventListener('pointerdown',outside);
        document.addEventListener('keydown',escape);
        return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
    },[]);
    React.useEffect(()=>{if(menu.current)menu.current.open=false;},[pathname,search]);
    async function signOutUser(){setBusy(true);try{await logout();navigate('/',{replace:true});}catch(e){notify(e.message);}finally{setBusy(false);}}
    return <div className="nw-profile"><details ref={menu} className="nw-profile-menu">
        <summary className="nw-avatar" aria-label={'Open profile menu for '+name} title={name}>{initials}</summary>
        <div className="nw-profile-dropdown" onClick={e=>{if(e.target.closest('a')&&menu.current)menu.current.open=false;}}>
            <div className="nw-profile-identity"><span className="nw-profile-initials" aria-hidden="true">{initials}</span><div><small>YOUR ACCOUNT</small><strong>{name}</strong><small>{user.email}</small></div></div>
            <Link to="/account/settings">Profile &amp; settings</Link>
            <Link to="/account/saved?tab=bookmarks">Bookmarks</Link>
            <Link to="/account/saved?tab=favorites">Favourites</Link>
            <Link to="/account/donations">Donation history</Link>
            <Link to="/account/activity">Coverage activity</Link>
            <button className="nw-signout" disabled={busy} onClick={signOutUser}>{busy?'Signing out…':'Sign out'}</button>
        </div></details></div>;
}
export function DonateNav(){const {pathname}=useLocation();return <Link to="/donate" className={'nw-donate-nav '+(pathname==='/donate'?'nav-active':'')}>DONATE</Link>;}
export function TopicMenu(){const [open,setOpen]=useState(false);const {pathname,search}=useLocation();React.useEffect(()=>setOpen(false),[pathname,search]);return <div className="topics" onMouseEnter={()=>setOpen(true)} onMouseLeave={()=>setOpen(false)}><button className="topics-btn" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>TOPICS <span className="caret">▾</span></button>{open&&<div className="topics-menu">{DROPDOWN_TOPICS.map(([label,key])=><Link key={key} to={'/news?topic='+key} onClick={()=>setOpen(false)}>{label}</Link>)}</div>}</div>;}
export function SiteHeader({user,homeIntro=false,style}) {
    const {pathname}=useLocation();
    return <header className="navbar" style={style}>
        <Link to={user ? '/home' : '/'} className="logo"><span className="logo-box">N</span> <span style={homeIntro?{opacity:0,transition:'opacity 0.8s ease'}:undefined}>NOWLINE</span></Link>
        <nav>{user && <TopicMenu/>}<Link to="/home" className={pathname==='/home'?'nav-active':''}>STORIES</Link><Link to="/about" className={pathname==='/about'?'nav-active':''}>ABOUT</Link><Link to="/live" className={'live '+(pathname==='/live'?'nav-active':'')}><span/> LIVE</Link><DonateNav/></nav>
        {user ? <ProfileMenu user={user}/> : <Link to="/login" className="profile-btn">Sign in</Link>}
    </header>;
}

export function SiteFooter() {
    return (
        <footer className="site-footer">
            <div className="footer-socials">
                <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                </a>
