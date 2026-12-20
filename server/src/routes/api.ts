import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { Store } from '../services/store.js';
import { Importer } from '../services/importer.js';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => cb(null, /\.txt$/i.test(file.originalname)) });
export function routes(store: Store) {
    const router = Router();
    const importer = new Importer(store);
    router.get('/health', (_req, res) => res.json({ ok: true, mode: 'local-json', reports: store.state.reports.length }));
    router.post('/imports', upload.single('file'), async (req, res, next) => { try {
        if (!req.file)
            return res.status(400).json({ error: 'Upload a .txt file using field "file".' });
        const result = await importer.run(req.file.originalname, req.file.buffer.toString('utf8'));
        res.status(201).json(result);
    }
    catch (e) {
        next(e);
    } });
    router.get('/imports', (_req, res) => res.json(store.state.imports));
    router.get('/imports/:id', (req, res) => { const x = store.state.imports.find(i => i.id === req.params.id); return x ? res.json(x) : res.status(404).json({ error: 'Import not found' }); });
    router.get('/dashboard', (_req, res) => { const issues = store.state.issues; const latest = store.state.imports.at(-1); res.json({ totalIssues: issues.length, statuses: Object.fromEntries(['new', 'ongoing', 'back', 'quiet'].map(k => [k, issues.filter(i => i.status === k).length])), totalReports: store.state.reports.length, totalUsers: new Set(store.state.reports.map(r => r.user).filter(Boolean)).size, latestImport: latest ?? null, reportsByWeek: store.state.imports.map(i => ({ week: i.sequence, reports: i.added, file: i.fileName })), crashed: store.state.reports.filter(r => r.crashed).length, caught: store.state.reports.filter(r => !r.crashed).length, topIssues: [...issues].sort((a, b) => b.priority - a.priority).slice(0, 8) }); });
    router.get('/issues', (req, res) => { const q = z.object({ search: z.string().optional(), status: z.enum(['new', 'ongoing', 'back', 'quiet']).optional(), sort: z.enum(['priority', 'users', 'reports']).default('priority'), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) }).safeParse(req.query); if (!q.success)
        return res.status(400).json({ error: 'Invalid query', details: q.error.flatten() }); let list = [...store.state.issues]; if (q.data.search)
        list = list.filter(i => (i.title + ' ' + i.id + ' ' + i.exceptionType).toLowerCase().includes(q.data.search!.toLowerCase())); if (q.data.status)
        list = list.filter(i => i.status === q.data.status); const key = q.data.sort === 'users' ? 'currentUserCount' : q.data.sort === 'reports' ? 'currentReportCount' : 'priority'; list.sort((a, b) => b[key] - a[key] || a.id.localeCompare(b.id)); const total = list.length; res.json({ items: list.slice((q.data.page - 1) * q.data.limit, q.data.page * q.data.limit), total, page: q.data.page, limit: q.data.limit }); });
    router.get('/issues/:id', (req, res) => { const issue = store.state.issues.find(i => i.id === req.params.id); if (!issue)
        return res.status(404).json({ error: 'Issue not found' }); const reports = store.state.reports.filter(r => issue.reportIds.includes(r.id)); res.json({ ...issue, reports }); });
    router.get('/issues/:id/reports', (req, res) => { const issue = store.state.issues.find(i => i.id === req.params.id); if (!issue)
        return res.status(404).json({ error: 'Issue not found' }); res.json(store.state.reports.filter(r => issue.reportIds.includes(r.id))); });
    router.get('/reports/:id', (req, res) => { const r = store.state.reports.find(x => x.id === req.params.id); return r ? res.json(r) : res.status(404).json({ error: 'Report not found' }); });
    router.delete('/reset', async (_req, res, next) => { try {
        await importer.reset();
        res.json({ ok: true, message: 'Application data reset' });
    }
    catch (e) {
        next(e);
    } });
    return router;
}

