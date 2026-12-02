import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { api, post } from '../api';
import { label } from '../format';
import { ErrorText } from './ErrorText.jsx';
export function Workspace() { const [text, setText] = useState(''); const [usage, setUsage] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate(); useEffect(() => { api('/usage').then(setUsage).catch(e => setError(e.message)); }, []); async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try {
    const r = await post('/investigations', { text });
    navigate('/investigations/' + r.investigationId);
}
catch (e) {
    setError(e.message);
}
finally {
    setBusy(false);
} } return <><div className="eyebrow">INVESTIGATION WORKSPACE</div><h2>What would you like to verify?</h2><p>Submit up to 5,000 characters. Avoid confidential or personal information.</p><div className="panel"><form onSubmit={submit}><label htmlFor="claim">Claim or article</label><textarea id="claim" rows={8} maxLength={5000} value={text} onChange={e => setText(e.target.value)} required placeholder="Paste a factual claim or article…"/><div className="between"><span className="muted">{text.length}/5000 · {usage ? `${usage.remainingRuns} runs remaining today` : 'Usage unavailable'}</span><button className="primary" disabled={busy || !text.trim() || usage?.remainingRuns === 0}><Search size={18}/>{busy ? 'Submitting…' : 'Investigate'}</button></div><ErrorText error={error}/></form></div><div className="notice">Research is bounded by daily usage and available evidence. Results are not a guarantee of truth.</div><h3>Try an example</h3><div className="featuregrid">{['Python is statically typed.', 'HTTPS hides all network metadata.', 'The first iPhone was released in 2007.'].map(t => <button className="panel example" key={t} onClick={() => setText(t)}>{t}<ArrowRight size={16}/></button>)}</div></>; }
