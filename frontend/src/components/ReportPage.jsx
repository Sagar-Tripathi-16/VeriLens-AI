import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { session, setRun } from '../store';
import { FileDown } from 'lucide-react';
import { api } from '../api';
import { label, verdictOf, conclusion, safeUrl, reasonMessage, limitationMessage, runErrorMessage } from '../format';
import { selectEvidence } from '../printReport.js';
import { ErrorText } from './ErrorText.jsx';
import '../report.css';

export function ReportPage() {
    const { id } = useParams();
    const dispatch = useDispatch();
    const [run, setRun] = useState(null);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let alive = true;
        setRun(null);
        setError('');
        api(`/investigations/${id}`).then(data => {
            if (alive) setRun(data);
        }).catch(e => { if (alive) { if (e.status === 401) { dispatch(setRun(null)); dispatch(session(null)); } else setError(e.message); } });
        return () => { alive = false; };
    }, [id, retry, dispatch]);
    if (!run) return <><ErrorText error={error}/>{error ? <button className="secondary" onClick={() => setRetry(n => n + 1)}>Retry</button> : <p role="status">Loading saved report…</p>}</>;
    if (run.active || !run.report) return <><p>{run.active ? 'The investigation is still running.' : 'No report is available.'}</p><Link className="secondary" to={`/investigations/${id}`}>Back to investigation</Link></>;
    const report = run.report;
    const claims = report.claims ?? [];
    const counts = claims.reduce((a, c) => { const v = verdictOf(c); a[v] = (a[v] ?? 0) + 1; return a; }, {});
    return <div className="report-page">
        <div className="report-toolbar actions">
            <Link className="secondary" to={`/investigations/${id}`}>Back to investigation</Link>
            <a className="secondary" href={`/api/investigations/${id}/export`}>Raw JSON</a>
            <button className="primary" onClick={() => window.print()}><FileDown size={18}/> Print / Save PDF</button>
        </div>
        <p className="report-toolbar muted">Choose Save as PDF in your browser's print dialog. Availability depends on your device.</p>
        <article className="report-paper">
            <div className="report-masthead"><span>VERILENS AI</span><span>Investigation report</span></div>
            <h1>Evidence verification report</h1>
            <p className="report-meta">{label(run.status)} · {run.createdAt ? new Date(run.createdAt).toLocaleString() : 'Date unavailable'}</p>
            <div className="report-metrics">{Object.entries({ claims: claims.length, ...counts }).map(([v,n]) => <div key={v}><strong className={v}>{n}</strong><span>{label(v)}</span></div>)}</div>
            {report.metrics && <p className="report-meta">{report.metrics.searchCalls ?? 0} searches · {report.metrics.llmCalls ?? 0} model calls · {((report.metrics.durationMs ?? 0)/1000).toFixed(1)}s</p>}
            {run.status !== 'completed' && <p className="report-note">This investigation finished with limitations. Not all claims may have completed assessment.</p>}
            {run.error && <p className="report-note">{runErrorMessage(run.error)}</p>}
            {report.extractionTruncated && <p className="report-note">Input exceeded the extraction limit. Additional claims may not have been investigated.</p>}
            <h2>Investigation input</h2><p className="preserve">{run.inputText}</p>
            {claims.map((c,i) => <section className="report-claim" key={c.claimId}>
                <div className="report-claim-heading"><span className={`report-tag ${verdictOf(c)}`}>{String(i+1).padStart(2,'0')} / {label(verdictOf(c))}</span><h2>{c.claim}</h2><p>{conclusion(c)}</p></div>
                {reasonMessage(c.terminationReason) && <p className="report-note">{reasonMessage(c.terminationReason)}</p>}
                <p className="report-meta">{c.assessments?.length ?? 0} of {c.evidence?.length ?? 0} retrieved items assessed</p>
                {selectEvidence(c).map(e => { const a = c.assessments?.find(x => x.evidenceId === e.evidenceId); const url = safeUrl(e.url); return <div className="report-source" key={e.evidenceId}>
                    <span className={`report-tag ${a?.stance ?? 'unassessed'}`}>{label(a?.stance ?? 'unassessed')}</span>
                    <h3>{e.title || e.domain}</h3>{url && <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>}
                    {a?.explanation && <p>{a.explanation}</p>}
                    {(a?.relevantQuote || e.excerpt) && <blockquote>{a?.relevantQuote || e.excerpt}</blockquote>}
                </div>; })}
                <p className="report-meta">Showing {selectEvidence(c).length} of {c.evidence?.length ?? 0} retrieved items. Full evidence is available in the investigation and JSON export.</p>
                {(c.limitations ?? []).map(l => limitationMessage(l,c.terminationReason)).filter(Boolean).map((l,j) => <p className="report-meta" key={j}>{l}</p>)}
            </section>)}
            <div className="report-disclaimer">Assessments reflect retrieved excerpts, not guaranteed factual truth. Review original sources independently.</div>
        </article>
    </div>;
}
