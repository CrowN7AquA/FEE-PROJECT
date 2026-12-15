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
    async function signOutUser(){setBusy(true);try{if(await logout())navigate('/',{replace:true});}catch(e){notify(e.message);}finally{setBusy(false);}}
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
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
                <a href="https://discord.com" target="_blank" rel="noopener noreferrer" aria-label="Discord">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028 14.09 14.09 0 001.226-1.994.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
                </a>
            </div>

            <Link to="/" className="footer-logo" aria-label="NOWLINE home">
                <span className="logo-box">N</span>
                <span>NOWLINE</span>
            </Link>

            <p className="footer-copy">
                © 2026 Nowline Media. All rights reserved. Nowline, the Nowline logo,
                and all associated marks are trademarks of Nowline Media.
            </p>

            <div className="footer-links">
                <Link to="/privacy">PRIVACY NOTICE</Link>
                <Link to="/terms">TERMS OF SERVICE</Link>
                <Link to="/support">SUPPORT</Link>
                <Link to="/cookies">COOKIE PREFERENCES</Link>
            </div>
        </footer>
    );
}