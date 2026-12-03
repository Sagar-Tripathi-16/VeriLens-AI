
import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { session, setRun } from '../store';
import { Search, ArrowRight } from 'lucide-react';
import { api, post } from '../api';
import { ErrorText } from './ErrorText.jsx';



export function Workspace() {
    const [text, setText] = useState('');
    const [usage, setUsage] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const navigate = useNavigate();
    const dispatch = useDispatch();
    const MAX_INPUT_LENGTH = usage?.maxInputLength;
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let alive = true;
        setError('');
        api('/usage').then(u => {
            if (!Number.isInteger(u?.maxInputLength) || !Number.isInteger(u?.maxClaims) || !Number.isInteger(u?.dailyRunLimit)) throw new Error('Investigation limits are unavailable. Retry after the backend is updated.');
            if (alive) setUsage(u);
        })
            .catch(e => { if (alive) { if (e.status === 401) { dispatch(setRun(null)); dispatch(session(null)); } else setError(e.message); } });
        return () => { alive = false; };
    }, [retry, dispatch]);

    async function submit(e) {
        e.preventDefault();

        if (!usage?.maxInputLength || !text.trim() || busy || usage?.remainingRuns === 0)
            return;

        if (text.length > MAX_INPUT_LENGTH) {
            setError(`Input must not exceed ${MAX_INPUT_LENGTH} characters.`);
            return;
        }

        setBusy(true);
        setError('');

        try {
            const r = await post('/investigations', { text });
            navigate('/investigations/' + r.investigationId);
        } catch (e) {
            if (e.status === 401) { dispatch(setRun(null)); dispatch(session(null)); } else setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <div className="eyebrow">
                INVESTIGATION WORKSPACE
            </div>

            <h2>What would you like to verify?</h2>

            <p>
                {usage?.maxClaims ? `Submit up to ${usage.maxClaims} factual claims or a short passage of up to ${MAX_INPUT_LENGTH.toLocaleString()} characters.` : "Submit factual claims or a short passage."}{' '}
                Avoid confidential or personal information.
            </p>

            <div className="panel">
                <form onSubmit={submit}>
                    <label htmlFor="claim">
                        Factual claims or short passage
                    </label>

                    <textarea
                        id="claim"
                        rows={8}
                        maxLength={MAX_INPUT_LENGTH}
                        value={text}
                        onChange={e => setText(e.target.value)}
                        required
                        placeholder="Enter factual claims to investigate…"
                    />

                    <div className="between">
                        <span className="muted">
                            {text.length}/{MAX_INPUT_LENGTH ?? "…"}
                            {' · '}
                            {usage
                                ? `${usage.remainingRuns} runs remaining today`
                                : 'Usage unavailable'}
                        </span>

                        <button
                            className="primary"
                            disabled={
                                !MAX_INPUT_LENGTH || busy ||
                                !text.trim() ||
                                text.length > MAX_INPUT_LENGTH ||
                                usage?.remainingRuns === 0
                            }
                        >
                            <Search size={18} />
                            {busy ? 'Submitting…' : 'Investigate'}
                        </button>
                    </div>

                    <ErrorText error={error} />
                    {!usage && error && <button type="button" className="secondary" onClick={() => setRetry(x => x + 1)}>Retry loading limits</button>}
                </form>
            </div>

            <div className="notice">
                <strong>Investigation limits</strong>
                {usage?.resetsAt && <p>Daily allowance resets at {new Date(usage.resetsAt).toLocaleString()} (local time).</p>}
                <p>
                    {usage?.maxClaims ? `Up to ${usage.maxClaims} claims per investigation and ${usage.dailyRunLimit} live investigations per account per day.` : "Limits are loaded from the server."}{' '}
                    Shared daily API limits also apply.
                </p>
                <p>
                    Passages exceeding the claim limit
                    may only be partially investigated.
                    Results are not a guarantee of truth.
                </p>
                <Link to="/demo">
                    Explore the interactive demo without using
                    your daily allowance.
                </Link>
            </div>

            <h3>Try an example</h3>

            <div className="featuregrid">
                {[
                    'Python is statically typed.',
                    'HTTPS hides all network metadata.',
                    'The first iPhone was released in 2007.'
                ].map(t => (
                    <button
                        className="panel example"
                        key={t}
                        onClick={() => setText(t)}
                    >
                        {t}
                        <ArrowRight size={16} />
                    </button>
                ))}
            </div>
        </>
    );
}
