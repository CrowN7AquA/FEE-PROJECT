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
