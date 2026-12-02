import { verdictOf, conclusion, safeUrl, label } from './format.js';
export function selectEvidence(c, cap=3) {
 const evidence=c.evidence??[], assessments=new Map((c.assessments??[]).map(a=>[a.evidenceId,a]));
 const stance=e=>assessments.get(e.evidenceId)?.stance;
 const sorted=[...evidence].sort((a,b)=>Number(['supports','contradicts','partially_supports'].includes(stance(b)))-Number(['supports','contradicts','partially_supports'].includes(stance(a))));
 const selected=[]; const take=e=>{if(e&&!selected.includes(e)&&selected.length<cap)selected.push(e)};
 for(const s of ['supports','contradicts','partially_supports'])take(sorted.find(e=>stance(e)===s));
 sorted.forEach(take);return selected;
}
export function printReport(run) {
 const report=run.report;if(!report)return;
 const w=window.open('','_blank');if(!w){window.alert('Allow pop-ups to open the printable report.');return;}
 w.opener = null;

const d = w.document;
d.title = 'VeriLens AI — Evidence report';

const viewport = d.createElement('meta');
viewport.name = 'viewport';
viewport.content = 'width=device-width, initial-scale=1';
d.head.append(viewport);
 const style=d.createElement('style');style.textContent=`@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11px/1.45 system-ui,sans-serif;color:#17243a;margin:0 auto;max-width:850px;padding:24px}header{border-top:5px solid #2563eb;padding:12px 0;border-bottom:1px solid #dbe4ef}h1{font-size:25px;margin:2px 0;color:#14284a}h2{font-size:15px;margin:15px 0 6px;break-after:avoid}p{margin:4px 0;overflow-wrap:anywhere}.muted,small{color:#52627a}.kicker{font-size:10px;letter-spacing:1.5px;font-weight:700;color:#2563eb}.summary{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.metric{flex:1;min-width:100px;border:1px solid #dbe4ef;border-radius:6px;padding:8px}.metric b{display:block;font-size:21px}.claim{border-top:1px solid #dbe4ef;margin-top:12px;padding-top:6px}.tag{font-weight:700;text-transform:uppercase;font-size:10px;letter-spacing:.5px}.supported,.supports{color:#166534}.contradicted,.contradicts{color:#b91c1c}.conflicting_evidence,.partially_supported,.partially_supports,.interrupted{color:#92400e}article{break-inside:avoid;border-left:2px solid #93b4e5;padding:5px 9px;margin:7px 0}a{color:#174a91;font-size:10px;overflow-wrap:anywhere;display:block}blockquote{margin:4px 0;color:#334155;font-style:italic}.notice{border:1px solid #dbe4ef;padding:8px;margin-top:10px;break-inside:avoid}button{background:#2563eb;color:white;border:0;border-radius:6px;padding:10px 16px;cursor:pointer;margin-bottom:12px}@media print{body{padding:0;max-width:none}button,.print-help{display:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;
 style.textContent += `
    @media screen and (max-width: 600px) {
        body {
            width: 100%;
            max-width: 100%;
            padding: 16px;
            font-size: 14px;
            line-height: 1.6;
        }

        h1 {
            font-size: 23px;
        }

        h2 {
            font-size: 17px;
        }

        .kicker, .tag, a, small {
            font-size: 12px;
        }

        button {
            width: 100%;
            min-height: 44px;
            font-size: 14px;
            font-weight: 600;
        }

        .metric {
            min-width: 0;
            flex: 1 1 40%;
        }

        article {
            padding: 10px 12px;
        }

        .print-help {
            font-size: 12px;
        }
    }
`;
 const add=(tag,text,parent=d.body,cls='')=>{const el=d.createElement(tag);el.textContent=String(text??'');if(cls)el.className=cls;parent.append(el);return el;};
 const button=add('button','Print / Save as PDF');button.onclick=()=>w.print();add('p','In the print dialog, turn off Headers and footers for a clean report.',d.body,'print-help muted');
 const header=add('header','');add('div','VERILENS AI  /  EVIDENCE INTELLIGENCE',header,'kicker');add('h1','Evidence verification report',header);add('p',`${label(run.status??report.status)} · ${run.createdAt?new Date(run.createdAt).toLocaleString():'Date unavailable'}`,header,'muted');
 const summary=add('div','',d.body,'summary');const counts={};for(const c of report.claims??[])counts[verdictOf(c)]=(counts[verdictOf(c)]??0)+1;
 for(const [v,n] of Object.entries({claims:report.claims?.length??0,...counts})){const tile=add('div','',summary,'metric');add('b',n,tile,v);add('span',label(v),tile);}
 add('p',`${report.metrics?.searchCalls??0} searches · ${report.metrics?.llmCalls??0} model calls`,d.body,'muted');add('h2','Investigation input');add('p',run.inputText);add('p','Assessments reflect retrieved excerpts, not guaranteed factual truth. Review original sources independently. Full evidence is available in JSON.',d.body,'notice');
 for(const [i,c] of (report.claims??[]).entries()){const section=add('section','',d.body,'claim');add('div',`${String(i+1).padStart(2,'0')} / ${label(verdictOf(c))}`,section,`tag ${verdictOf(c)}`);add('h2',c.claim,section);add('p',conclusion(c),section);const selected=selectEvidence(c);for(const e of selected){const a=c.assessments?.find(x=>x.evidenceId===e.evidenceId);const article=add('article','',section);add('div',label(a?.stance??'unassessed'),article,`tag ${a?.stance??''}`);add('strong',e.title??e.domain,article);const url=safeUrl(e.url);if(url){const link=add('a',e.domain??new URL(url).hostname,article);link.href=url;link.title=url;}add('p',a?.explanation,article);add('blockquote',a?.relevantQuote??e.excerpt?.slice(0,200),article);}add('small',`Selected ${selected.length} of ${c.evidence?.length??0} evidence items.`,section);for(const l of c.limitations??[]){if(l.startsWith('Assessment uses retrieved excerpts'))continue;add('p',l.startsWith('assessment_validation')?'Some evidence assessments could not be validated.':label(l),section,'muted');}}
 w.focus();
}
