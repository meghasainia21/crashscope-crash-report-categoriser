import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { gzip, gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import path from 'node:path';
import type { State } from '../core/types.js';
const compress = promisify(gzip), decompress = promisify(gunzip);
const empty = (): State => ({ reports: [], issues: [], imports: [], previousIssueIds: [], lastFileIssueIds: [] });
export class Store {
    state: State = empty();
    private file: string;
    private queue = Promise.resolve();
    private mongoModel: any = null;
    private mongo = false;
    constructor(file = process.env.STATE_FILE || './data/state.json.gz') { this.file = file; }
    async connectMongo(uri: string) { const mongoose = await import('mongoose'); await mongoose.default.connect(uri); const model = await import('../models/StateSnapshot.js'); this.mongoModel = model.StateSnapshot; this.mongo = true; }
    async load() { try {
        if (this.mongo) {
            const doc = await this.mongoModel.findById('main').lean();
            if (doc?.payload)
                this.state = JSON.parse((await decompress(doc.payload as Buffer)).toString('utf8')) as State;
            return;
        }
        const bytes = await readFile(this.file);
        const data = bytes[0] === 0x1f && bytes[1] === 0x8b ? await decompress(bytes) : bytes;
        this.state = JSON.parse(data.toString('utf8')) as State;
    }
    catch {
        this.state = empty();
    } }
    async save() { this.queue = this.queue.then(async () => { const data = await compress(Buffer.from(JSON.stringify(this.state))); if (this.mongo) {
        await this.mongoModel.findOneAndUpdate({ _id: 'main' }, { $set: { payload: data, updatedAt: new Date() } }, { upsert: true, new: true });
        return;
    } await mkdir(path.dirname(this.file), { recursive: true }); await writeFile(this.file, data); }); await this.queue; }
    reset() { this.state = empty(); }
}

