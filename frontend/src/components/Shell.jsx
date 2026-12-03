import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Routes, Route, Link, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { ShieldCheck, History, LogOut, Menu } from 'lucide-react';
import { store, session, setRun } from '../store';
import { api, post } from '../api';
import { label } from '../format';
import { sample } from '../sample';
import { ErrorText } from './ErrorText.jsx';
import { Guard } from './Guard.jsx';
import { Landing } from './Landing.jsx';
import { Auth } from './Auth.jsx';
import { Workspace } from './Workspace.jsx';
import { RunPage } from './RunPage.jsx';
import { ReportPage } from './ReportPage.jsx';
import { Demo } from './Demo.jsx';
import { HistoryPage } from './HistoryPage.jsx';
export function Shell() { const { user, ready } = useSelector(s => s.auth); const dispatch = useDispatch(); const navigate = useNavigate(); const [error, setError] = useState(''); const [menu, setMenu] = useState(false); const [sessionRetry, setSessionRetry] = useState(0); const [sessionError, setSessionError] = useState(''); useEffect(() => { let alive = true; setSessionError(''); api('/auth/me').then(u => { if (alive && !store.getState().auth.ready)
    dispatch(session(u)); }).catch(e => { if (!alive || store.getState().auth.ready) return; if (e.status === 401) dispatch(session(null)); else setSessionError('Unable to check your session. The backend may be unavailable.'); }); return () => { alive = false; }; }, [dispatch, sessionRetry]); async function logout() { try {
    await post('/auth/logout');
    dispatch(session(null));
    dispatch(setRun(null));
    navigate('/');
}
catch (e) {
    setError(e.message);
} } return <><header><Link className="brand" to="/"><ShieldCheck size={29}/> VeriLens <span>AI</span></Link><button className="mobile" aria-label="Toggle navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu /></button><nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><NavLink to="/demo">Explore demo</NavLink>{user ? <><NavLink to="/workspace">Workspace</NavLink><NavLink to="/history">History</NavLink><button onClick={logout}><LogOut size={16}/> Sign out</button></> : <Link className="primary" to="/login">Sign in</Link>}</nav></header><main><ErrorText error={error}/>{sessionError && <div><ErrorText error={sessionError}/><button className="secondary" onClick={() => setSessionRetry(x => x + 1)}>Retry session check</button></div>}<Routes><Route path="/" element={<Landing />}/><Route path="/demo" element={<Demo/>}/><Route path="/login" element={<Auth />}/><Route path="/register" element={<Auth register/>}/><Route path="/workspace" element={<Guard ready={ready} user={user}><Workspace /></Guard>}/><Route path="/history" element={<Guard ready={ready} user={user}><HistoryPage /></Guard>}/><Route path="/investigations/:id" element={<Guard ready={ready} user={user}><RunPage /></Guard>}/><Route path="/investigations/:id/report" element={<Guard ready={ready} user={user}><ReportPage /></Guard>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></main><footer>VeriLens AI · Evidence investigation assistant, not an authority on truth.</footer></>; }
