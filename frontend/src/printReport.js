// Select concise, balanced evidence for the printable report.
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
