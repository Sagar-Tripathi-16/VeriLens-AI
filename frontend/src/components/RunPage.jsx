import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import { Activity, FileDown } from 'lucide-react';
import { setRun, append, snapshot } from '../store';
import { api, post } from '../api';
import { label, eventTypes } from '../format';
import { ErrorText } from './ErrorText.jsx';
import { printReport } from '../printReport.js';
import { Report } from './Report.jsx';
export function RunPage() { const { id } = useParams(); const dispatch = useDispatch(); const run = useSelector(s => s.runs.current?._id === id ? s.runs.current : null); const [error, setError] = useState(''); const [connection, setConnection] = useState('Connecting'); const [busy, setBusy] = useState(false); const [retry, setRetry] = useState(0); useEffect(() => { let alive = true, es; dispatch(setRun(null)); setError(''); setConnection('Connecting'); api('/investigations/' + id).then(r => { if (!alive)
    return; dispatch(setRun(r)); if (!r.active) {
    setConnection('Finished');
    return;
} const cursor = Math.max(0, ...(r.events ?? []).map(e => e.id)); es = new EventSource(`/api/investigations/${id}/events?after=${cursor}`); es.onopen = () => setConnection('Connected'); es.onerror = () => { if (!alive)
    return; setConnection('Reconnecting…'); if (es.readyState === EventSource.CLOSED) {
    setError('Live connection closed. Refresh to retrieve the latest report.');
} }; for (const type of eventTypes)
    es.addEventListener(type, e => { try {
        dispatch(append({ runId: id, event: JSON.parse(e.data) }));
    }
    catch {
        setError('Invalid progress event');
    } }); es.addEventListener('snapshot', e => { try {
    dispatch(snapshot({ runId: id, data: JSON.parse(e.data) }));
    setConnection('Finished');
    es.close();
}
catch {
    setError('Invalid final snapshot');
} }); }).catch(e => { if (alive)
    setError(e.message); }); return () => { alive = false; es?.close(); }; }, [id, dispatch, retry]); async function cancel() { setBusy(true); try {
    await post(`/investigations/${id}/cancel`);
    setConnection('Cancellation requested');
}
catch (e) {
    setError(e.message);
}
finally {
    setBusy(false);
} } if (!run)
    return <><ErrorText error={error}/><p role="status">{error ? 'Unable to load investigation.' : 'Loading investigation…'}</p>{error && <button className="secondary" onClick={() => setRetry(x => x + 1)}>Retry</button>}</>; const events = run.events ?? []; const claims = events.find(e => e.type === 'claims.extracted')?.claims ?? []; const finished = events.filter(e => e.type === 'claim.finalized').length; return <><div className="between"><div><div className="eyebrow">LIVE INVESTIGATION</div><h2>{run.active ? 'Research in progress' : ({completed:'Investigation complete',partial:'Investigation partially completed',failed:'Investigation failed',cancelled:'Investigation cancelled'}[run.status] ?? label(run.status))}</h2></div>{run.active ? <button className="secondary" disabled={busy} onClick={cancel}>Cancel run</button> : <div className="actions">{run.report && <button className="primary" onClick={()=>printReport(run)}><FileDown size={17}/> Save PDF</button>}<a className="secondary" href={`/api/investigations/${id}/export`}>Raw JSON</a></div>}</div><ErrorText error={error || run.error}/><section className="panel"><p className="preserve">{run.inputText}</p><div className="between muted"><span>{run.status === "partial" ? "Finished with limitations" : connection}</span><span>{finished}/{claims.length || '?'} claims processed</span></div>{claims.length > 0 && <progress max={claims.length} value={finished}/>}<div className="stagebar">{["Extract claims","Plan & search","Assess evidence","Finalize"].map((t,i)=><span key={t} className={(i===0&&claims.length||i===1&&events.some(e=>e.type=== "search.started")||i===2&&events.some(e=>e.type=== "evaluation.completed")||i===3&&finished===claims.length&&finished>0)?"reached":""}>{t}</span>)}</div><div className="claimlist">{claims.map(c => <div key={c.claimId} className="between"><span>{c.normalizedClaim}</span><small>{label(run.report?.claims?.find(x=>x.claimId===c.claimId)?.verdict ?? events.filter(e => e.claimId === c.claimId).at(-1)?.type ?? 'pending')}</small></div>)}</div></section>{run.report && <Report report={run.report}/>}<details className="panel" open={run.active || undefined}><summary className="logheading">Technical execution log</summary><section className="log"><div className="between"><h3><Activity size={18}/> Execution log</h3><button className="secondary" onClick={() => setRetry(x => x + 1)}>Refresh</button></div>{events.length ? events.map(e => <div key={e.id}><time>{e.at ? new Date(e.at).toLocaleTimeString() : ''}</time><span>{label(e.type)} {e.claimId || ''} {e.query || ''} {e.code || ''} {e.sourcesFound !== undefined ? `· ${e.sourcesFound} sources` : ''}</span></div>) : <p>Waiting for backend events…</p>}</section></details></>; }
