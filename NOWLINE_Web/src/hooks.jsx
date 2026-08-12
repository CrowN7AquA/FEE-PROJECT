import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from './api';
const Context = createContext(null);
export function AppProvider({ children }) { const [user, setUser] = useState(null), [ready, setReady] = useState(false), [authError, setAuthError] = useState(''), [saved, setSaved] = useState({ bookmarks: [], favorites: [] }), [toast, setToast] = useState(''); const timer = useRef(null); const notify = useCallback(message => { setToast(message); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3500); }, []); useEffect(() => () => clearTimeout(timer.current), []); useEffect(() => { let active = true; api('/auth/me').then(d => { if (active)
    setUser(d.user); }).catch(e => { if (active)
    setAuthError(e.message); }).finally(() => { if (active)
    setReady(true); }); return () => { active = false; }; }, []); const reloadSaved = useCallback(async () => { const d = await api('/saved'); setSaved(d); }, []); useEffect(() => { let active = true; if (user)
    api('/saved').then(d => { if (active)
        setSaved(d); }).catch(e => notify(e.message));
