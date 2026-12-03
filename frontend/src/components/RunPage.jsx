import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { Activity, FileDown } from 'lucide-react';
import { setRun, append, snapshot, session } from '../store';
import { api, post } from '../api';
import { label, eventTypes, verdictOf, claimStatus, runErrorMessage } from '../format';
import { ErrorText } from './ErrorText.jsx';
import { Report } from './Report.jsx';

export function RunPage() {
    const { id } = useParams();
    const dispatch = useDispatch();
    const run = useSelector(s => s.runs.current?._id === id ? s.runs.current : null);
    const [error, setError] = useState('');
    const [connection, setConnection] = useState('Connecting');
    const [busy, setBusy] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let alive = true, stream, timer, fallback = false;
        const controller = new AbortController();
        setError('');
        setConnection('Connecting');

        function stop() {
            stream?.close();
            clearTimeout(timer);
        }
        function handleError(e) {
            if (!alive) return;
            if (e.status === 401) {
                stop();
                dispatch(setRun(null));
                dispatch(session(null));
                return;
            }
            setError(e.message);
        }
        async function load() {
            const latest = await api(`/investigations/${id}`, { signal: controller.signal });
            if (!alive) return null;
            dispatch(setRun(latest));
            setError('');
            if (!latest.active) {
                stop();
                setConnection('Finished');
            }
            return latest;
        }
        // Only one polling request at a time. Close SSE first so a REST response
        // cannot overwrite newer events from a simultaneously connected stream.
        async function poll() {
            if (!alive) return;
            try {
                const latest = await load();
                if (!latest?.active || !alive) return;
                setConnection('Live updates via refresh');
            } catch (e) {
                handleError(e);
                if (!alive || [401, 404].includes(e.status)) return;
                setConnection('Connection interrupted; retrying');
            }
            if (alive) timer = setTimeout(poll, 5000);
        }
        function startFallback() {
            if (!alive || fallback) return;
            fallback = true;
            stream?.close();
            setConnection('Retrieving saved progress…');
            void poll();
        }
        async function start() {
            try {
                const latest = await load();
                if (!latest?.active || !alive) return;
                const cursor = Math.max(0, ...(latest.events ?? []).map(e => e.id));
                stream = new EventSource(`/api/investigations/${id}/events?after=${cursor}`);
                stream.onopen = () => { if (alive && !fallback) setConnection('Connected'); };
                stream.onerror = startFallback;
                for (const type of eventTypes) {
                    stream.addEventListener(type, e => {
                        if (!alive || fallback) return;
                        try { dispatch(append({ runId: id, event: JSON.parse(e.data) })); }
                        catch { startFallback(); }
                    });
                }
                stream.addEventListener('snapshot', e => {
                    if (!alive || fallback) return;
                    try {
                        dispatch(snapshot({ runId: id, data: JSON.parse(e.data) }));
                        setConnection('Finished');
                        stop();
                    } catch { startFallback(); }
                });
            } catch (e) {
                handleError(e);
            }
        }
        void start();
        return () => { alive = false; controller.abort(); stop(); };
    }, [id, dispatch, retry]);

    async function cancel() {
        setBusy(true);
        try {
            await post(`/investigations/${id}/cancel`);
            setConnection('Cancellation requested');
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    if (!run) return <>
        <ErrorText error={error}/>
        <p role="status">{error ? 'Unable to load investigation.' : 'Loading investigation…'}</p>
        {error && <button className="secondary" onClick={() => setRetry(x => x + 1)}>Retry</button>}
    </>;

    const events = run.events ?? [];
    const extraction = events.find(e => e.type === 'claims.extracted');
    const claims = extraction?.claims ?? [];
    const finalized = new Map(events.filter(e => e.type === 'claim.finalized').map(e => [e.claimId, e]));
    const saved = new Map((run.report?.claims ?? []).map(c => [c.claimId, c]));
    const processedIds = new Set([...finalized.keys(), ...saved.keys()]);
    const interrupted = [...processedIds].filter(cid => (saved.has(cid) ? verdictOf(saved.get(cid)) : finalized.get(cid)?.verdict) === 'interrupted').length;
    const assessed = [...processedIds].filter(cid => ['supported', 'contradicted', 'partially_supported', 'conflicting_evidence', 'insufficient_evidence'].includes(saved.has(cid) ? verdictOf(saved.get(cid)) : finalized.get(cid)?.verdict)).length;
    const total = claims.length || (run.active ? 0 : saved.size);
    const heading = run.active ? 'Research in progress' : ({ completed: 'Investigation complete', partial: 'Investigation partially completed', failed: 'Investigation failed', cancelled: 'Investigation cancelled' }[run.status] ?? label(run.status));

    return <>
        <div className="between">
            <div><div className="eyebrow">LIVE INVESTIGATION</div><h2>{heading}</h2></div>
            {run.active ? <button className="secondary" disabled={busy} onClick={cancel}>Cancel run</button> : <div className="actions">
                {run.report && <Link className="primary" to={`/investigations/${id}/report`}><FileDown size={17}/> View / Save PDF</Link>}
                <a className="secondary" href={`/api/investigations/${id}/export`}>Raw JSON</a>
            </div>}
        </div>
        <ErrorText error={error || runErrorMessage(run.error)}/>
        {error && <button className="secondary" onClick={() => setRetry(x => x + 1)}>Reconnect / refresh</button>}
        <section className="panel">
            <p className="preserve">{run.inputText}</p>
            <div className="between muted" role="status">
                <span>{run.active ? connection : run.status === 'partial' ? 'Finished with limitations' : 'Finished'}</span>
                <span>{processedIds.size}/{total || '?'} claims processed</span>
            </div>
            {total > 0 && <div className="run-progress" role="progressbar" aria-label="Claims processed" aria-valuenow={processedIds.size} aria-valuemin={0} aria-valuemax={total}>
                <span style={{ width: `${(processedIds.size - interrupted) / total * 100}%` }}/>
                <span className="interrupted" style={{ width: `${interrupted / total * 100}%` }}/>
            </div>}
            <p className="muted">{assessed} evidence assessments finished · {interrupted} interrupted</p>
            {(extraction?.truncated || run.report?.extractionTruncated) && <p className="notice">Only claims within the configured limit were extracted. Additional claims may not have been investigated.</p>}
            <div className="claimlist">
                {claims.map(c => <div key={c.claimId} className="between">
                    <span>{c.normalizedClaim}</span>
                    <small className={processedIds.has(c.claimId) ? `verdict ${saved.has(c.claimId) ? verdictOf(saved.get(c.claimId)) : finalized.get(c.claimId)?.verdict}` : ''}>{claimStatus(events, c.claimId, saved.get(c.claimId))}</small>
                </div>)}
            </div>
        </section>
        {run.report && <Report report={run.report}/>}
        <details className="panel">
            <summary className="logheading">Technical execution log</summary>
            <section className="log">
                <div className="between"><h3><Activity size={18}/> Execution log</h3><button className="secondary" onClick={() => setRetry(x => x + 1)}>Refresh</button></div>
                {events.length ? events.map(e => <div key={e.id}><time>{e.at ? new Date(e.at).toLocaleTimeString() : ''}</time><span>{label(e.type)} {e.claimId || ''} {e.query || ''} {e.code || ''} {e.attempt ? `· attempt ${e.attempt} after ${e.delayMs}ms` : ''} {e.sourcesFound !== undefined ? `· ${e.sourcesFound} sources` : ''}</span></div>) : <p>Waiting for backend events…</p>}
            </section>
        </details>
    </>;
}
