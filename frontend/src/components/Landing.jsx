import React from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Workflow, BookOpen } from 'lucide-react';
import { sample } from '../sample';
export function Landing() { const user = useSelector(s => s.auth.user); return <><section className="hero"><div className="eyebrow">AGENTIC EVIDENCE INTELLIGENCE</div><h1>Question everything.<br /><span>Verify with evidence.</span></h1><p>
    Investigate factual claims with adaptive AI research,
    transparent sources and evidence-backed assessments.
    Explore factual claims within the live investigation limits.
</p><div className="actions"><Link className="primary" to={user ? '/workspace' : '/register'}>Start investigating <ArrowRight size={18}/></Link><Link className="secondary" to="/demo">Try interactive demo</Link></div></section><section className="panel"><div className="eyebrow">HOW IT WORKS</div><div className="stagebar">{["01 Extract claims","02 Plan research","03 Retrieve evidence","04 Assess & review"].map(t=><span key={t} className="reached">{t}</span>)}</div></section><div className="featuregrid">{[[Workflow, 'Adaptive research', 'Investigations refine search queries when evidence is incomplete.'], [BookOpen, 'Traceable evidence', 'Inspect sources, excerpts and the basis for each assessment.'], [ShieldCheck, 'Explicit uncertainty', 'Unresolved claims stay unresolved rather than forcing a verdict.']].map(([Icon, t, d]) => <section className="panel" key={t}><Icon className="accent"/><h3>{t}</h3><p>{d}</p></section>)}</div></>; }
