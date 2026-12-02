
import {
    verdictOf,
    conclusion,
    safeUrl,
    label
} from './format.js';

export function selectEvidence(c, cap = 3) {
    const evidence = c.evidence ?? [];

    const assessments = new Map(
        (c.assessments ?? []).map(a => [a.evidenceId, a])
    );

    const stance = e => assessments.get(e.evidenceId)?.stance;

    const relevant = [
        'supports',
        'contradicts',
        'partially_supports'
    ];

    const sorted = [...evidence].sort(
        (a, b) =>
            Number(relevant.includes(stance(b))) -
            Number(relevant.includes(stance(a)))
    );

    const selected = [];

    const take = e => {
        if (
            e &&
            !selected.includes(e) &&
            selected.length < cap
        ) {
            selected.push(e);
        }
    };

    for (const s of relevant) {
        take(sorted.find(e => stance(e) === s));
    }

    sorted.forEach(take);

    return selected;
}

const REPORT_CSS = `
    @page {
        size: A4;
        margin: 14mm;
    }

    * {
        box-sizing: border-box;
    }

    html {
        width: 100%;
        background: #edf2f7;
        -webkit-text-size-adjust: 100%;
    }

    body {
        margin: 0;
        width: 100%;
        color: #17243a;
        font-family: system-ui, -apple-system,
            BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 14px;
        line-height: 1.65;
    }

    .toolbar {
        max-width: 900px;
        margin: 24px auto 12px;
        padding: 0 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
    }

    button {
        border: 0;
        border-radius: 8px;
        background: #2563eb;
        color: white;
        padding: 12px 20px;
        min-height: 44px;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
    }

    button:hover {
        background: #1d4ed8;
    }

    .print-help {
        font-size: 12px;
        color: #64748b;
        margin: 0;
    }

    .report {
        width: calc(100% - 32px);
        max-width: 868px;
        margin: 0 auto 32px;
        padding: 32px;
        background: #ffffff;
        border: 1px solid #dbe4ef;
        border-radius: 12px;
        box-shadow: 0 4px 24px rgba(15, 23, 42, .06);
    }

    header {
        border-top: 5px solid #2563eb;
        padding: 20px 0;
        border-bottom: 1px solid #dbe4ef;
    }

    .kicker {
        font-size: 11px;
        font-weight: 750;
        letter-spacing: 1.5px;
        color: #2563eb;
        text-transform: uppercase;
    }

    h1 {
        margin: 8px 0;
        font-size: 30px;
        line-height: 1.25;
        letter-spacing: -.7px;
        color: #14284a;
    }

    h2 {
        margin: 0 0 10px;
        font-size: 19px;
        line-height: 1.4;
        color: #14284a;
        break-after: avoid;
        overflow-wrap: anywhere;
    }

    p {
        margin: 6px 0;
        overflow-wrap: anywhere;
    }

    .muted {
        color: #64748b;
    }

    small {
        display: block;
        color: #64748b;
        font-size: 12px;
    }

    .summary {
        display: grid;
        grid-template-columns:
            repeat(auto-fit, minmax(110px, 1fr));
        gap: 10px;
        margin: 22px 0 12px;
    }

    .metric {
        min-width: 0;
        border: 1px solid #dbe4ef;
        border-radius: 8px;
        padding: 14px;
        background: #f8fafc;
        overflow-wrap: anywhere;
    }

    .metric b {
        display: block;
        font-size: 27px;
        line-height: 1.3;
    }

    .metric span {
        font-size: 12px;
        color: #475569;
    }

    .execution {
        font-size: 12px;
        color: #64748b;
        margin-bottom: 22px;
    }

    .input-section {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 16px;
        margin: 20px 0;
    }

    .input-section p {
        white-space: pre-wrap;
    }

    .notice {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-left: 3px solid #2563eb;
        border-radius: 6px;
        padding: 12px 14px;
        margin: 16px 0 24px;
        font-size: 12px;
        color: #334155;
        break-inside: avoid;
    }

    .claim {
        margin-top: 26px;
        padding-top: 20px;
        border-top: 1px solid #dbe4ef;
    }

    .claim-heading {
        break-inside: avoid;
    }

    .tag {
        display: inline-block;
        max-width: 100%;
        padding: 4px 9px;
        border-radius: 5px;
        font-weight: 700;
        text-transform: uppercase;
        font-size: 10px;
        letter-spacing: .5px;
        margin-bottom: 10px;
        background: #f1f5f9;
        color: #475569;
        overflow-wrap: anywhere;
    }

    .supported,
    .supports {
        color: #166534;
    }

    .contradicted,
    .contradicts {
        color: #b91c1c;
    }

    .conflicting_evidence,
    .partially_supported,
    .partially_supports,
    .interrupted {
        color: #92400e;
    }

    .tag.supported,
    .tag.supports {
        background: #dcfce7;
        color: #166534;
    }

    .tag.contradicted,
    .tag.contradicts {
        background: #fee2e2;
        color: #b91c1c;
    }

    .tag.conflicting_evidence,
    .tag.partially_supported,
    .tag.partially_supports,
    .tag.interrupted {
        background: #fef3c7;
        color: #92400e;
    }

    article {
        border: 1px solid #dbe4ef;
        border-left: 3px solid #93b4e5;
        border-radius: 7px;
        background: #ffffff;
        padding: 14px 16px;
        margin: 12px 0;
        break-inside: avoid;
    }

    article strong {
        display: block;
        font-size: 14px;
        line-height: 1.45;
        color: #17243a;
        overflow-wrap: anywhere;
    }

    a {
        display: block;
        color: #2563eb;
        font-size: 12px;
        text-decoration: none;
        overflow-wrap: anywhere;
        margin: 4px 0 8px;
    }

    a:hover {
        text-decoration: underline;
    }

    blockquote {
        margin: 10px 0 0;
        padding: 10px 12px;
        background: #f8fafc;
        border-left: 2px solid #cbd5e1;
        border-radius: 3px;
        color: #475569;
        font-size: 13px;
        font-style: italic;
        overflow-wrap: anywhere;
    }

    .limitations {
        margin-top: 10px;
        font-size: 12px;
        color: #64748b;
    }

    footer {
        margin-top: 28px;
        padding-top: 14px;
        border-top: 1px solid #dbe4ef;
        color: #64748b;
        font-size: 11px;
    }

    @media screen and (max-width: 600px) {
        html {
            background: #ffffff;
        }

        body {
            width: 100%;
            font-size: 14px;
        }

        .toolbar {
            width: 100%;
            margin: 0;
            padding: 16px;
            flex-direction: column;
            align-items: stretch;
            gap: 8px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
        }

        button {
            width: 100%;
            min-height: 46px;
            font-size: 15px;
        }

        .print-help {
            text-align: center;
            font-size: 11px;
        }

        .report {
            width: 100%;
            max-width: none;
            margin: 0;
            padding: 18px 16px 28px;
            border: 0;
            border-radius: 0;
            box-shadow: none;
        }

        header {
            padding: 16px 0;
        }

        h1 {
            font-size: 25px;
        }

        h2 {
            font-size: 17px;
        }

        .kicker {
            font-size: 10px;
            letter-spacing: 1px;
        }

        .summary {
            grid-template-columns:
                repeat(2, minmax(0, 1fr));
            gap: 8px;
            margin-top: 16px;
        }

        .metric {
            padding: 12px;
        }

        .metric b {
            font-size: 24px;
        }

        article {
            padding: 12px;
        }

        article strong {
            font-size: 14px;
        }

        blockquote {
            font-size: 13px;
        }
    }

    @media print {
        html,
        body {
            background: #ffffff;
            width: auto;
            margin: 0;
            padding: 0;
        }

        body {
            font-size: 10pt;
            line-height: 1.45;
        }

        .toolbar {
            display: none !important;
        }

        .report {
            width: 100%;
            max-width: none;
            margin: 0;
            padding: 0;
            border: 0;
            border-radius: 0;
            box-shadow: none;
        }

        header {
            padding: 10px 0;
        }

        h1 {
            font-size: 22pt;
        }

        h2 {
            font-size: 13pt;
        }

        .summary {
            margin: 12px 0 8px;
            gap: 6px;
            break-inside: avoid;
        }

        .metric {
            padding: 8px;
        }

        .metric b {
            font-size: 18pt;
        }

        .input-section {
            padding: 10px;
            margin: 12px 0;
        }

        .notice {
            padding: 8px;
            margin: 10px 0;
            font-size: 9pt;
        }

        .claim {
            margin-top: 16px;
            padding-top: 12px;
        }

        article {
            padding: 8px 10px;
            margin: 8px 0;
            break-inside: avoid;
            page-break-inside: avoid;
        }

        article strong {
            font-size: 10pt;
        }

        blockquote {
            font-size: 9pt;
            padding: 6px 8px;
        }

        a, small, .limitations {
            font-size: 8.5pt;
        }

        * {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
        }
    }
`;

export function printReport(run) {
    const report = run.report;

    if (!report) return;

    const w = window.open('', '_blank');

    if (!w) {
        window.alert(
            'Allow pop-ups to open the printable report.'
        );
        return;
    }

    w.opener = null;

    const d = w.document;

    d.open();

    d.write(
        '<!DOCTYPE html>' +
        '<html lang="en">' +
        '<head>' +
        '<meta charset="UTF-8">' +
        '<meta name="viewport" ' +
        'content="width=device-width, initial-scale=1">' +
        '<title>VeriLens AI — Evidence Report</title>' +
        '</head>' +
        '<body></body>' +
        '</html>'
    );

    d.close();

    const style = d.createElement('style');

    style.textContent = REPORT_CSS;

    // Essential: attach the stylesheet to the document.
    d.head.appendChild(style);

    const add = (
        tag,
        text,
        parent = d.body,
        cls = ''
    ) => {
        const el = d.createElement(tag);

        el.textContent = String(text ?? '');

        if (cls) {
            el.className = cls;
        }

        parent.appendChild(el);

        return el;
    };

    // Print toolbar

    const toolbar = add(
        'div', '', d.body, 'toolbar'
    );

    const button = add(
        'button', 'Print / Save as PDF', toolbar
    );

    button.type = 'button';
    button.onclick = () => w.print();

    add(
        'p',
        'For a clean PDF, disable Headers and footers in the print dialog.',
        toolbar,
        'print-help'
    );

    // Report container

    const page = add(
        'main', '', d.body, 'report'
    );

    // Header

    const header = add('header', '', page);

    add(
        'div',
        'VERILENS AI / EVIDENCE INTELLIGENCE',
        header,
        'kicker'
    );

    add(
        'h1',
        'Evidence verification report',
        header
    );

    const date = run.createdAt
        ? new Date(run.createdAt).toLocaleString()
        : 'Date unavailable';

    add(
        'p',
        `${label(run.status ?? report.status)} · ${date}`,
        header,
        'muted'
    );

    // Investigation summary

    const summary = add(
        'div', '', page, 'summary'
    );

    const counts = {};

    for (const c of report.claims ?? []) {
        const verdict = verdictOf(c);

        counts[verdict] = (counts[verdict] ?? 0) + 1;
    }

    const metrics = {
        claims: report.claims?.length ?? 0,
        ...counts
    };

    for (const [v, n] of Object.entries(metrics)) {
        const tile = add(
            'div', '', summary, 'metric'
        );

        add('b', n, tile, v);
        add('span', label(v), tile);
    }

    add(
        'p',
        `${report.metrics?.searchCalls ?? 0} searches · ` +
        `${report.metrics?.llmCalls ?? 0} model calls`,
        page,
        'execution'
    );

    // Original investigation input

    const inputSection = add(
        'section', '', page, 'input-section'
    );

    add(
        'h2',
        'Investigation input',
        inputSection
    );

    add('p', run.inputText, inputSection);

    add(
        'p',
        'Assessments reflect retrieved excerpts, not guaranteed factual truth. ' +
        'Review original sources independently. ' +
        'Full evidence is available in JSON.',
        page,
        'notice'
    );

    // Individual claim assessments

    for (
        const [i, c] of
        (report.claims ?? []).entries()
    ) {
        const verdict = verdictOf(c);

        const section = add(
            'section', '', page, 'claim'
        );

        const heading = add(
            'div', '', section, 'claim-heading'
        );

        add(
            'div',
            `${String(i + 1).padStart(2, '0')} / ${label(verdict)}`,
            heading,
            `tag ${verdict}`
        );

        add('h2', c.claim, heading);

        add('p', conclusion(c), heading);

        const selected = selectEvidence(c);

        for (const e of selected) {
            const assessment = c.assessments?.find(
                x => x.evidenceId === e.evidenceId
            );

            const article = add(
                'article', '', section
            );

            add(
                'div',
                label(assessment?.stance ?? 'unassessed'),
                article,
                `tag ${assessment?.stance ?? ''}`
            );

            add(
                'strong',
                e.title ?? e.domain ?? 'Evidence source',
                article
            );

            const url = safeUrl(e.url);

            if (url) {
                const link = add(
                    'a',
                    e.domain ?? new URL(url).hostname,
                    article
                );

                link.href = url;
                link.title = url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            }

            if (assessment?.explanation) {
                add(
                    'p',
                    assessment.explanation,
                    article
                );
            }

            const quote =
                assessment?.relevantQuote ??
                e.excerpt?.slice(0, 200);

            if (quote) {
                add(
                    'blockquote',
                    quote,
                    article
                );
            }
        }

        add(
            'small',
            `Selected ${selected.length} of ` +
            `${c.evidence?.length ?? 0} evidence items.`,
            section
        );

        for (const l of c.limitations ?? []) {
            if (
                l.startsWith(
                    'Assessment uses retrieved excerpts'
                )
            ) {
                continue;
            }

            add(
                'p',
                l.startsWith('assessment_validation')
                    ? 'Some evidence assessments could not be validated.'
                    : label(l),
                section,
                'limitations'
            );
        }
    }

    // Footer

    const footer = add('footer', '', page);

    add(
        'strong',
        'VeriLens AI',
        footer
    );

    add(
        'p',
        "Don't just trust the answer. Verify the evidence.",
        footer
    );

    w.focus();
}
