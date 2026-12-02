import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { session } from '../store';
import { post } from '../api';
import { label } from '../format';
import { ErrorText } from './ErrorText.jsx';
export function Auth({ register = false }) { const [show,setShow]=useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const dispatch = useDispatch(); const navigate = useNavigate(); async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try {
    const data = Object.fromEntries(new FormData(e.currentTarget));
    dispatch(session(await post('/auth/' + (register ? 'register' : 'login'), data)));
    navigate('/workspace');
}
catch (e) {
    setError(e.message);
}
finally {
    setBusy(false);
} } return <section className="panel auth"><div className="eyebrow">YOUR RESEARCH WORKSPACE</div><h2>{register ? 'Create account' : 'Welcome back'}</h2><form onSubmit={submit}>{register && <label>Name<input name="name" required maxLength={80} autoComplete="name"/></label>}<label>Email<input name="email" type="email" required autoComplete="email"/></label><label>Password<input name="password" type={show?"text":"password"} minLength={8} maxLength={72} required autoComplete={register ? 'new-password' : 'current-password'}/></label><button type="button" className="secondary password-toggle" onClick={()=>setShow(v=>!v)}>{show?"Hide password":"Show password"}</button><ErrorText error={error}/><button className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button></form><p>{register ? 'Already registered?' : 'New here?'} <Link className="accent" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p></section>; }
