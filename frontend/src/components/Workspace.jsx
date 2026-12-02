
import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { api, post } from '../api';
import { ErrorText } from './ErrorText.jsx';

const MAX_INPUT_LENGTH = 1500;

export function Workspace() {
    const [text, setText] = useState('');
    const [usage, setUsage] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        api('/usage')
            .then(setUsage)
            .catch(e => setError(e.message));
    }, []);

    async function submit(e) {
        e.preventDefault();

        if (!text.trim() || busy || usage?.remainingRuns === 0)
            return;

        if (text.length > MAX_INPUT_LENGTH) {
            setError('Input must not exceed 1,500 characters.');
            return;
        }

        setBusy(true);
        setError('');

        try {
            const r = await post('/investigations', { text });
            navigate('/investigations/' + r.investigationId);
        } catch (e) {
            setError(e.message);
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
                Submit up to three factual claims or a short
                passage of up to 1,500 characters.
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
                            {text.length}/{MAX_INPUT_LENGTH}
                            {' · '}
                            {usage
                                ? `${usage.remainingRuns} runs remaining today`
                                : 'Usage unavailable'}
                        </span>

                        <button
                            className="primary"
                            disabled={
                                busy ||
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
                </form>
            </div>

            <div className="notice">
                <strong>Investigation limits</strong>
                <p>
                    Up to 3 claims per investigation and 2 live
                    investigations per account per day.
                    Shared daily API limits also apply.
                </p>
                <p>
                    Passages containing more than three claims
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
