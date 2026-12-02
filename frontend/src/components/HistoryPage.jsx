import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, History } from 'lucide-react';
import { api } from '../api';
import { label } from '../format';
import { ErrorText } from './ErrorText.jsx';
export function HistoryPage() { const [items, setItems] = useState([]); const [page, setPage] = useState(1); const [status,setStatus]=useState('all'); const [filter, setFilter] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(true); const [refresh, setRefresh] = useState(0); useEffect(() => { let alive = true; setLoading(true); setError(''); api('/investigations?page=' + page).then(r => { if (alive)
    setItems(r.items); }).catch(e => { if (alive)
    setError(e.message); }).finally(() => { if (alive)
    setLoading(false); }); return () => { alive = false; }; }, [page, refresh]); async function remove(id) { if (!window.confirm('Delete this saved investigation?'))
    return; try {
    await api('/investigations/' + id, { method: 'DELETE' });
    setRefresh(x => x + 1);
}
catch (e) {
    setError(e.message);
} } return <><div className="between"><h2><History size={24}/> Investigation history</h2><Link className="primary" to="/workspace">New investigation</Link></div><label>Filter this page<input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search saved text…"/></label><div className="actions filters">{["all","completed","partial","failed","cancelled"].map(v=><button key={v} className={status===v?"primary":"secondary"} onClick={()=>setStatus(v)}>{label(v)}</button>)}</div><ErrorText error={error}/>{loading ? <p>Loading…</p> : items.filter(r => (status=== "all" || r.status===status) && r.inputText.toLowerCase().includes(filter.toLowerCase())).map(r => <article className="panel history" key={r._id}><Link to={'/investigations/' + r._id}><small className="muted">{new Date(r.createdAt).toLocaleString()} · {label(r.status)}</small><p>{r.inputText.slice(0, 220)}</p><span className="accent">View investigation →</span></Link>{!r.active && <button className="secondary" onClick={() => remove(r._id)}>Delete</button>}</article>)}{!loading && !items.some(r => (status=== "all" || r.status===status) && r.inputText.toLowerCase().includes(filter.toLowerCase())) && <p>No matching investigations on this page.</p>}<div className="actions"><button className="secondary" disabled={page === 1 || loading} onClick={() => setPage(x => x - 1)}>Previous</button><span>Page {page}</span><button className="secondary" disabled={items.length < 20 || loading} onClick={() => setPage(x => x + 1)}>Next</button></div></>; }
