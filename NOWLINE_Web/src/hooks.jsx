import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from './api';
import { SignOutDialog } from './AuthUI';
const Context = createContext(null);
export function AppProvider({ children }) { const [user, setUser] = useState(null), [ready, setReady] = useState(false), [authError, setAuthError] = useState(''), [saved, setSaved] = useState({ bookmarks: [], favorites: [] }), [toast, setToast] = useState(''); const timer = useRef(null); const notify = useCallback(message => { setToast(message); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3500); }, []); useEffect(() => () => clearTimeout(timer.current), []); useEffect(() => { let active = true; api('/auth/me').then(d => { if (active)
    setUser(d.user); }).catch(e => { if (active)
    setAuthError(e.message); }).finally(() => { if (active)
    setReady(true); }); return () => { active = false; }; }, []); const reloadSaved = useCallback(async () => { const d = await api('/saved'); setSaved(d); }, []); useEffect(() => { let active = true; if (user)
    api('/saved').then(d => { if (active)
        setSaved(d); }).catch(e => notify(e.message));
else
    setSaved({ bookmarks: [], favorites: [] }); return () => { active = false; }; }, [user, notify]); const signIn = useCallback(async (mode, body) => { const d = await api('/auth/' + mode, { method: 'POST', body }); if(d.user)setUser(d.user); setAuthError(''); return d; }, []); const [signOut,setSignOut]=useState(null); const logoutPending=useRef(null);
const logout=useCallback(()=>{if(logoutPending.current)return Promise.resolve(false);return new Promise(resolve=>{logoutPending.current=resolve;setSignOut({busy:false,error:''});});},[]);
const closeSignOut=useCallback(()=>{logoutPending.current?.(false);logoutPending.current=null;setSignOut(null);},[]);
const confirmSignOut=useCallback(async()=>{setSignOut({busy:true,error:''});try{await api('/auth/logout',{method:'POST',body:{}});setUser(null);setSaved({bookmarks:[],favorites:[]});logoutPending.current?.(true);logoutPending.current=null;setSignOut(null);}catch(e){setSignOut({busy:false,error:e.message});}},[]);
const accountDeleted=useCallback(()=>{setUser(null);setSaved({bookmarks:[],favorites:[]});},[]); const toggle = useCallback(async (kind, id, isSaved) => { await api(`/saved/${kind}/${id}`, { method: 'PUT', body: { saved: !isSaved } }); await reloadSaved(); notify(isSaved ? 'Removed from ' + kind : 'Added to ' + kind); }, [reloadSaved, notify]); const log = useCallback(async (action, articleId = null, value = '') => { if (!user)
    return; try {
    await api('/coverage/actions', { method: 'POST', body: { action, articleId, value } });
}
catch (e) {
    notify('Activity could not be saved: ' + e.message);
} }, [user, notify]); const updateProfile=useCallback(async name=>{const d=await api('/auth/profile',{method:'PUT',body:{name}});setUser(d.user);},[]); const value = useMemo(() => ({ user, ready, authError, saved, toast, notify, signIn, logout, toggle, log, updateProfile, accountDeleted }), [user, ready, authError, saved, toast, notify, signIn, logout, toggle, log,updateProfile,accountDeleted]); return <Context.Provider value={value}>{children}{signOut&&<SignOutDialog onCancel={closeSignOut} onConfirm={confirmSignOut} busy={signOut.busy} error={signOut.error}/>}</Context.Provider>; }
export const useApp = () => useContext(Context);
export function useRemote(path, initial = null) { const [data, setData] = useState(initial), [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0); const retry = useCallback(() => setVersion(v => v + 1), []); useEffect(() => { const controller = new AbortController(); setLoading(true); setError(''); setData(null); api(path, { signal: controller.signal }).then(d => { if (!controller.signal.aborted)
    setData(d); }).catch(e => { if (!controller.signal.aborted)
    setError(e.message); }).finally(() => { if (!controller.signal.aborted)
    setLoading(false); }); return () => controller.abort(); }, [path, version]); return { data, loading, error, retry }; }
export function useDebounce(value, ms = 400) { const [result, setResult] = useState(value); useEffect(() => { const t = setTimeout(() => setResult(value), ms); return () => clearTimeout(t); }, [value, ms]); return result; }
