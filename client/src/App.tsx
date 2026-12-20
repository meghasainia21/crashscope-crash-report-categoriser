import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, BarChart3, CheckCircle2, Clock3, CloudUpload, FileText, Filter, LayoutDashboard, RefreshCw, Search, ShieldAlert, Trash2, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
type Issue = {
    id: string;
    title: string;
    exceptionType: string;
    status: string;
    priority: number;
    currentReportCount: number;
    currentUserCount: number;
    reportIds: string[];
    userIds: string[];
    releases: string[];
    firstSeen: string;
    lastSeen: string;
    exampleStack: string;
    reports?: any[];
    lastEvidence?: {
        score: number;
        confidence: string;
        features: Record<string, number>;
    };
};
async function get(path: string) { const r = await fetch(API + path); if (!r.ok)
    throw new Error((await r.json()).error || 'Request failed'); return r.json(); }
export default function App() {
    const [page, setPage] = useState('Overview'), [dash, setDash] = useState<any>(null), [issues, setIssues] = useState<Issue[]>([]), [imports, setImports] = useState<any[]>([]), [search, setSearch] = useState(''), [status, setStatus] = useState('all'), [sort, setSort] = useState('priority'), [pageNo, setPageNo] = useState(1), [selected, setSelected] = useState<any>(null), [busy, setBusy] = useState(false), [summary, setSummary] = useState<any>(null), [error, setError] = useState('');
    const refresh = async () => { try {
        const [d, i, h] = await Promise.all([get('/dashboard'), get('/issues?limit=100'), get('/imports')]);
        setDash(d);
        setIssues(i.items);
        setImports(h);
        setError('');
    }
    catch (e) {
        setError((e as Error).message);
    } };
    useEffect(() => { refresh(); }, []);
    const filtered = useMemo(() => issues.filter(i => (status === 'all' || i.status === status) && (`${i.title} ${i.id} ${i.exceptionType}`).toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'users' ? b.currentUserCount - a.currentUserCount : sort === 'reports' ? b.currentReportCount - a.currentReportCount : b.priority - a.priority), [issues, status, search, sort]);
    useEffect(() => { if (selected?.id) {
        get('/issues/' + selected.id).then(setSelected).catch(e => setError((e as Error).message));
    } }, [selected?.id]);
    const visibleIssues = filtered.slice((pageNo - 1) * 20, pageNo * 20);
    useEffect(() => { setPageNo(1); }, [search, status, sort]);
    const upload = async (file?: File) => { if (!file)
        return; setBusy(true); setSummary(null); try {
        const f = new FormData();
        f.append('file', file);
        const r = await fetch(API + '/imports', { method: 'POST', body: f });
        const data = await r.json();
        if (!r.ok)
            throw new Error(data.error);
        setSummary(data);
        await refresh();
        setPage('Import history');
    }
    catch (e) {
        setError((e as Error).message);
    }
    finally {
        setBusy(false);
    } };
    const reset = async () => { if (!confirm('Permanently delete all imported reports, issues and history?'))
        return; await fetch(API + '/reset', { method: 'DELETE' }); setSelected(null); setSummary(null); await refresh(); };
    const nav = [['Overview', LayoutDashboard], ['Import reports', CloudUpload], ['Issues', AlertTriangle], ['Import history', Clock3]] as const;
    return <div className="shell"><aside className="sidebar"><div className="brand"><span className="brandmark"><Activity size={21}/></span><span>CrashScope<small>CRASH INTELLIGENCE</small></span></div><div className="workspace">WORKSPACE <span>DEVELOPMENT</span></div><nav>{nav.map(([name, Icon]) => <button className={page === name ? 'active' : ''} onClick={() => { setPage(name); setSelected(null); }} key={name}><Icon size={17}/>{name}{name === 'Issues' && <b>{issues.length}</b>}</button>)}</nav><div className="sidebottom"><div className="system"><span className="dot"/> Local engine online<small>Deterministic categorisation</small></div><button className="reset" onClick={reset}><Trash2 size={15}/> Reset application data</button></div></aside><main className="main"><header><div><div className="crumb">CRASHSCOPE / {page.toUpperCase()}</div><h1>{selected ? selected.title : page}</h1></div><div className="headright"><span className="live"><span className="dot"/> API connected</span><button className="iconbtn" onClick={refresh} title="Refresh"><RefreshCw size={17}/></button></div></header>{error && <div className="error"><AlertTriangle size={17}/>{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
 {page === 'Overview' && <><div className="intro">A clear view of the crashes and errors affecting your users.</div><div className="metrics">{[['Total issues', dash?.totalIssues ?? '—', ShieldAlert], ['Cumulative reports', dash?.totalReports ?? '—', FileText], ['Affected users', dash?.totalUsers ?? '—', Activity], ['Latest import', dash?.latestImport?.added ?? '—', CloudUpload]].map(([label, val, Icon]: any) => <div className="metric" key={label}><div className="metrichead">{label}<Icon size={17}/></div><strong>{val}</strong><small>{label === 'Latest import' ? 'reports added last file' : 'Across all processed files'}</small></div>)}</div><div className="statusgrid">{['new', 'ongoing', 'back', 'quiet'].map(s => <div className="statuscard" key={s}><span className={'pill ' + s}>{s}</span><b>{dash?.statuses?.[s] ?? 0}</b><small>Issues</small></div>)}</div><div className="severityline"><span><i className="crashdot"/> Crash reports <b>{dash?.crashed ?? 0}</b></span><span><i className="caughtdot"/> Caught errors <b>{dash?.caught ?? 0}</b></span></div><div className="columns"><section className="panel"><div className="paneltitle"><div><h2>Reports processed</h2><p>Weekly import volume</p></div><BarChart3 size={18}/></div><div className="chart">{dash?.reportsByWeek?.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={dash.reportsByWeek}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="week" tickFormatter={v => `File ${v}`}/><YAxis /><Tooltip /><Bar dataKey="reports" fill="#5368d5" radius={[5, 5, 0, 0]}/></BarChart></ResponsiveContainer> : <div className="empty">Import a report file to see weekly trends.</div>}</div></section><section className="panel"><div className="paneltitle"><div><h2>Top impact issues</h2><p>Ranked by current user impact</p></div><button className="textbtn" onClick={() => setPage('Issues')}>View all <ArrowUpRight size={14}/></button></div>{(dash?.topIssues || []).slice(0, 5).map((i: Issue) => <button className="topissue" key={i.id} onClick={() => setSelected(i)}><span className="rank">{i.exceptionType.slice(0, 2)}</span><span className="toptext"><b>{i.title}</b><small>{i.currentUserCount} users · {i.currentReportCount} reports</small></span><strong>{i.priority}</strong></button>)}</section></div><section className="panel recent"><div className="paneltitle"><div><h2>Recent imports</h2><p>Latest processing activity</p></div><button className="textbtn" onClick={() => setPage('Import history')}>Full history <ArrowUpRight size={14}/></button></div><ImportTable rows={imports.slice(-5).reverse()}/></section></>}
 {page === 'Import reports' && <><div className="intro">Upload a weekly TXT export. Parsing, deduplication and issue matching run on the backend.</div><label className="drop"><input type="file" accept=".txt,text/plain" disabled={busy} onChange={e => upload(e.target.files?.[0])}/><span className="uploadicon"><CloudUpload size={26}/></span><b>{busy ? 'Processing report file…' : 'Drop your report file here'}</b><span>or click to browse · TXT files up to 20 MB</span><em>{busy ? 'Please keep this tab open' : 'Choose .txt file'}</em></label>{summary && <section className="panel summary"><div className="success"><CheckCircle2 size={19}/> Import completed · {summary.fileName}</div><div className="metrics four">{[['Added to issues', summary.added], ['Duplicates', summary.duplicates], ['Invalid', summary.invalid], ['New issues', summary.createdIssues]].map(([a, b]) => <div className="metric" key={a as string}><small>{a}</small><strong>{b}</strong></div>)}</div><p className="muted">{summary.encountered} report blocks · {summary.updatedIssues} existing issues updated · {summary.durationMs} ms</p></section>}<section className="panel"><div className="paneltitle"><div><h2>Import history</h2><p>Previously processed files</p></div></div><ImportTable rows={[...imports].reverse()}/></section></>}
 {page === 'Issues' && <><div className="intro">Search and filter categorised issues. Default ranking reflects current-file impact, not lifetime totals.</div><div className="toolbar"><div className="search"><Search size={16}/><input placeholder="Search title, exception or ID…" value={search} onChange={e => setSearch(e.target.value)}/></div><div className="selectwrap"><BarChart3 size={15}/><select value={sort} onChange={e => setSort(e.target.value)}><option value="priority">Sort: priority</option><option value="users">Sort: affected users</option><option value="reports">Sort: report count</option></select></div><div className="selectwrap"><Filter size={15}/><select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option>{['new', 'ongoing', 'back', 'quiet'].map(s => <option key={s}>{s}</option>)}</select></div></div><section className="panel tablepanel"><div className="tablewrap"><table><thead><tr><th>Issue</th><th>Status</th><th>Priority</th><th>Current reports</th><th>Current users</th><th>Lifetime reports</th><th>Lifetime users</th><th>First seen</th><th>Last seen</th><th>Releases</th></tr></thead><tbody>{visibleIssues.map(i => <tr key={i.id} onClick={() => setSelected(i)}><td><b>{i.title}</b><small>{i.id.slice(0, 8)} · {i.exceptionType}</small></td><td><span className={'pill ' + i.status}>{i.status}</span></td><td><b>{i.priority}</b></td><td>{i.currentReportCount}</td><td>{i.currentUserCount}</td><td>{i.reportIds.length}</td><td>{i.userIds.length}</td><td>{new Date(i.firstSeen).toLocaleDateString()}</td><td>{new Date(i.lastSeen).toLocaleDateString()}</td><td>{i.releases.join(', ')}</td></tr>)}</tbody></table>{!filtered.length && <div className="empty">No matching issues yet. Import a weekly file to begin.</div>}<div className="pager"><span>Showing {filtered.length ? ((pageNo - 1) * 20 + 1) : 0}–{Math.min(pageNo * 20, filtered.length)} of {filtered.length}</span><button disabled={pageNo === 1} onClick={() => setPageNo(n => n - 1)}>Previous</button><button disabled={pageNo * 20 >= filtered.length} onClick={() => setPageNo(n => n + 1)}>Next</button></div></div></section></>}
 {page === 'Import history' && <section className="panel tablepanel"><div className="paneltitle"><div><h2>All imports</h2><p>Sequence-based processing history</p></div></div><ImportTable rows={[...imports].reverse()}/></section>}
 {selected && <div className="overlay" onClick={() => setSelected(null)}><div className="detail" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setSelected(null)}><X /></button><span className={'pill ' + selected.status}>{selected.status}</span><h2>{selected.title}</h2><p className="muted">{selected.id}</p><div className="detailstats"><div><b>{selected.currentReportCount}</b><small>Current reports</small></div><div><b>{selected.currentUserCount}</b><small>Current users</small></div><div><b>{selected.reportIds.length}</b><small>Lifetime reports</small></div><div><b>{selected.userIds.length}</b><small>Lifetime users</small></div><div><b>{selected.priority}</b><small>Priority</small></div></div><h3>Issue timeline</h3><p>First seen: {new Date(selected.firstSeen).toLocaleString()}</p><p>Last seen: {new Date(selected.lastSeen).toLocaleString()}</p><p>Releases: {selected.releases.join(', ')}</p><h3>Example stack trace</h3><pre>{selected.exampleStack}</pre><h3>Matching evidence</h3><p>{selected.lastEvidence ? `${selected.lastEvidence.confidence} confidence (${selected.lastEvidence.score}) · ` : 'Fingerprint-based grouping · '}{selected.lastEvidence ? JSON.stringify(selected.lastEvidence.features) : 'Normalised exception and application stack features'}</p><h3>Associated reports ({selected.reports?.length ?? selected.reportIds.length})</h3><div className="reportlist">{(selected.reports || []).map((r: any) => <details key={r.id}><summary><b>{r.id}</b><span>{new Date(r.time).toLocaleString()} · {r.release} · {r.user || 'Anonymous'} · {r.crashed ? 'Crash' : 'Caught'}</span></summary><p>{r.device}</p><pre>{r.stack}</pre></details>)}</div></div></div>}
 </main></div>;
}
function ImportTable({ rows }: {
    rows: any[];
}) { return <div className="tablewrap"><table><thead><tr><th>File</th><th>Sequence</th><th>Encountered</th><th>Added</th><th>Duplicates</th><th>Invalid</th><th>Issues created</th><th>Issues updated</th><th>Duration</th><th>Result</th><th>Imported</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td><b>{r.fileName}</b></td><td>#{r.sequence}</td><td>{r.encountered}</td><td>{r.added}</td><td>{r.duplicates}</td><td>{r.invalid}</td><td>{r.createdIssues}</td><td>{r.updatedIssues}</td><td>{r.durationMs} ms</td><td><span className="pill ongoing">{r.result}</span></td><td>{new Date(r.importedAt).toLocaleString()}</td></tr>)}</tbody></table>{!rows.length && <div className="empty">No imports recorded yet.</div>}</div>; }

