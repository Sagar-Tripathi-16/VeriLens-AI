import React from 'react';
import { ExternalLink, ChevronDown } from 'lucide-react';
import { label, safeUrl, verdictOf, conclusion, reasonMessage, limitationMessage, orderedEvidence } from '../format';

export function Report({ report }) {
    const claims = report.claims ?? [];
    const counts = Object.entries(claims.reduce((a,c) => {
        const verdict = verdictOf(c);
        a[verdict] = (a[verdict] ?? 0) + 1;
        return a;
    }, {}));
    return <section className="verification-report">
        <div className="eyebrow">EVIDENCE REPORT</div>
        <h2>Verification results</h2>
        <p>{claims.length} claims · {claims.reduce((n,c) => n + (c.evidence?.length ?? 0), 0)} retrieved evidence items</p>
        {report.status === 'partial' && <p className="notice">Partial investigation — some assessments may not have completed.</p>}
        <div className="metricgrid">{counts.map(([v,n]) => <div className="panel metric" key={v}>
            <strong>{n}</strong><span className={`verdict ${v}`}>{label(v)}</span>
        </div>)}</div>
        {report.metrics && <p className="muted">{report.metrics.searchCalls ?? 0} searches · {report.metrics.llmCalls ?? 0} model calls · {((report.metrics.durationMs ?? 0)/1000).toFixed(1)}s</p>}
        {claims.length === 0 && <p>No finalized claims available.</p>}
        {claims.map(c => {
            const verdict = verdictOf(c);
            const reason = reasonMessage(c.terminationReason);
            const limitations = [...new Set((c.limitations ?? []).map(l => limitationMessage(l, c.terminationReason)).filter(l => l && l !== reason))];
            return <details className="panel claim" key={c.claimId}>
                <summary><span><small className={`verdict ${verdict}`}>{label(verdict)}</small><strong>{c.claim}</strong></span><ChevronDown size={20}/></summary>
                <div className="evidence">
                    <p className="conclusion">{conclusion(c)}</p>
                    {reason && <div className="notice" role="status">{reason}</div>}
                    <p className="muted">{c.assessments?.length ?? 0} of {c.evidence?.length ?? 0} retrieved items assessed</p>
                    {orderedEvidence(c).map(e => {
                        const a = c.assessments?.find(x => x.evidenceId === e.evidenceId);
                        const url = safeUrl(e.url);
                        return <article key={e.evidenceId}>
                            <div className="between"><small>{e.domain}{e.sourceType === 'primary_candidate' ? ' · potential primary source' : ''}</small><small className={`verdict ${a?.stance ?? 'unassessed'}`}>{label(a?.stance ?? 'unassessed')}</small></div>
                            {url ? <a href={url} target="_blank" rel="noopener noreferrer">{e.title || e.domain} <ExternalLink size={14}/></a> : <strong>{e.title || e.domain}</strong>}
                            {a?.explanation && <p>{a.explanation}</p>}
                            {(a?.relevantQuote || e.excerpt) && <details className="quotation"><summary>{a?.relevantQuote ? 'View assessed quotation' : 'View retrieved excerpt'}</summary><blockquote>{a?.relevantQuote || e.excerpt}</blockquote></details>}
                        </article>;
                    })}
                    {limitations.length > 0 && <div className="notice">{limitations.map(l => <p key={l}>{l}</p>)}</div>}
                </div>
            </details>;
        })}
        <p className="notice">Assessments reflect available evidence, not guaranteed factual truth. Review original sources independently.</p>
    </section>;
}
