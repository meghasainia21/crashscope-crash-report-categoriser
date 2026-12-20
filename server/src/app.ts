import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Store } from './services/store.js';
import { routes } from './routes/api.js';
export function createApp(store: Store) { const app = express(); app.use(helmet()); app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' })); app.use(express.json({ limit: '1mb' })); app.use('/api', routes(store)); app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => { const e = err as {
    code?: string;
    message?: string;
}; const status = e.code === 'LIMIT_FILE_SIZE' ? 413 : 400; res.status(status).json({ error: status === 413 ? 'File exceeds 20 MB limit' : e.message || 'Request failed' }); }); return app; }

