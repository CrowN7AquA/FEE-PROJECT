import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { passwordRules, strongPassword, passwordMessage } from '../shared/password.js';

export function PasswordChecklist({password}) {
    return <ul className="nw-password-checklist" aria-label="Password requirements">{passwordRules(password).map(([label,pass])=><li key={label} className={pass?'met':''}><span aria-hidden="true">{pass?'✓':'○'}</span><span className="nw-sr-only">{pass?'Met: ':'Not met: '}</span>{label}</li>)}</ul>;
}

export function AuthDialog({title,children,onCancel,busy=false}) {
    const ref=useRef(null);
    useEffect(()=>{const dialog=ref.current;const previous=document.activeElement;dialog.showModal();return()=>{if(dialog.open)dialog.close();previous?.focus?.();};},[]);
    return <dialog ref={ref} className="nw-auth-dialog" aria-labelledby="nw-dialog-heading" onCancel={e=>{e.preventDefault();if(!busy)onCancel();}}>
        <h2 id="nw-dialog-heading">{title}</h2>{children}
    </dialog>;
}
export function SignOutDialog({onCancel,onConfirm,busy,error}) {
    return <AuthDialog title="Signing out?" onCancel={onCancel} busy={busy}>
        <p>Are you sure you want to sign out of NOWLINE?</p>
        {error&&<p role="alert" className="nw-auth-error">{error}</p>}
        <div className="nw-dialog-actions"><button type="button" className="outline" disabled={busy} onClick={onCancel} autoFocus>Cancel</button><button type="button" className="btn" disabled={busy} onClick={onConfirm}>{busy?'Signing out…':'Sign Out'}</button></div>
    </AuthDialog>;
}
export function DeleteAccount({user,onDeleted}) {
    const [open,setOpen]=useState(false),[confirmation,setConfirmation]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
    const social=['google','apple'].includes(user.provider);
    const cancel=()=>{setOpen(false);setConfirmation('');setPassword('');setError('');};
    async function submit(e){e.preventDefault();setBusy(true);setError('');try{
        if(social){const d=await api('/auth/oauth/'+user.provider+'/delete',{method:'POST',body:{confirmation}});window.location.assign(d.url);return;}
        await api('/auth/account',{method:'DELETE',body:{password,confirmation}});cancel();onDeleted();
    }catch(e){setError(e.message);}finally{setBusy(false);}}
    return <section className="nw-danger-zone"><h3>Danger Zone</h3><p>Permanently delete your account, sessions, saved articles and coverage activity. Contribution records remain without your user ID.</p><button className="outline nw-delete-account" type="button" onClick={()=>setOpen(true)}>Delete Account</button>
        {open&&<AuthDialog title="Delete your account?" onCancel={cancel} busy={busy}><p>This cannot be undone. {social?'Continue with your original sign-in provider to confirm your identity.':'Enter your current password to confirm your identity.'}</p><form className="nw-auth-form" onSubmit={submit}>
            {!social&&<label>Current password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required maxLength={128}/></label>}
            <label>Type DELETE to confirm<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" required/></label>
            {error&&<p role="alert" className="nw-auth-error">{error}</p>}
            <div className="nw-dialog-actions"><button type="button" className="outline" disabled={busy} onClick={cancel}>Cancel</button><button className="btn" disabled={busy||confirmation!=='DELETE'||(!social&&!password)}>{busy?'Please wait…':social?'Confirm with '+(user.provider==='google'?'Google':'Apple'):'Delete Account'}</button></div>
        </form></AuthDialog>}
    </section>;
}
export function AuthLinkPage({purpose}) {
    const [token]=useState(()=>new URLSearchParams(window.location.hash.slice(1)).get('token')||'');
    const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[done,setDone]=useState(false);
    const reset=purpose==='reset';
    async function submit(e){e.preventDefault();setMessage('');if(reset&&(!strongPassword(password)||password!==confirm)){setMessage(password!==confirm?'Passwords do not match.':passwordMessage);return;}setBusy(true);try{const d=await api('/auth/'+(reset?'reset-password':'verify-email'),{method:'POST',body:{token,...(reset?{password}:{})}});setDone(true);setMessage(d.message);setPassword('');setConfirm('');window.history.replaceState(null,'',window.location.pathname);}catch(e){setMessage(e.message);}finally{setBusy(false);}}
    return <section className="wrap section"><div className="panel nw-auth-link"><h2>{reset?'Reset password':'Verify your email'}</h2>
        {!token?<p>Invalid link. Request a new email from the sign-in page.</p>:!done&&<form className="form" onSubmit={submit}>
            {reset?<><label>New password<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} maxLength={128}/></label><PasswordChecklist password={password}/><label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required maxLength={128}/></label></>:<p>Confirm only if you requested a NOWLINE account or verification email.</p>}
            <button className="btn" disabled={busy}>{busy?'Please wait…':reset?'Reset password':'Verify email'}</button>
        </form>}
        {message&&<p role="status">{message}</p>}<a className="outline" href="/login">Back to sign in</a>
    </div></section>;
}
