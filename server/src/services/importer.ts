import { randomUUID } from 'node:crypto';
import { parseFile } from '../core/parser.js';
import { findIssue, issueTitle } from '../core/matcher.js';
import type { CrashReport, ImportRecord, Issue } from '../core/types.js';
import { Store } from './store.js';
export class Importer {
    private queue = Promise.resolve();
    constructor(private store: Store) { }
    async run(fileName: string, content: string) { const task = this.queue.then(async () => { const before = structuredClone(this.store.state); try {
        return await this.process(fileName, content);
    }
    catch (error) {
        this.store.state = before;
        throw error;
    } }); this.queue = task.then(() => undefined, () => undefined); return task; }
    async reset() { const task = this.queue.then(async () => { const before = structuredClone(this.store.state); try {
        this.store.reset();
        await this.store.save();
    }
    catch (error) {
        this.store.state = before;
        throw error;
    } }); this.queue = task.then(() => undefined, () => undefined); return task; }
    private async process(fileName: string, content: string) {
        const started = Date.now();
        const parsed = parseFile(content);
        const s = this.store.state;
        const existingIssueIds = new Set(s.issues.map(i => i.id));
        const known = new Set(s.reports.map(r => r.id));
        const seen = new Set<string>();
        const accepted: CrashReport[] = [];
        let duplicates = 0;
        for (const r of parsed.reports) {
            if (known.has(r.id) || seen.has(r.id)) {
                duplicates++;
                continue;
            }
            seen.add(r.id);
            accepted.push(r);
        }
        const reportMap = new Map(s.reports.map(r => [r.id, r]));
        const current = new Set<string>();
        const updatedIssueIds = new Set<string>();
        let created = 0;
        for (const r of accepted) {
            const match = findIssue(r, s.issues, reportMap);
            let issue: Issue;
            if (match.issue) {
                issue = match.issue;
                updatedIssueIds.add(issue.id);
                issue.lastEvidence = match.evidence;
            }
            else {
                issue = { id: randomUUID(), title: issueTitle(r), exceptionType: r.exceptionType, fingerprint: r.fingerprint, fingerprintVersion: 1, status: 'new', reportIds: [], userIds: [], releases: [], firstSeen: r.time, lastSeen: r.time, exampleStack: r.stack, currentReportCount: 0, currentUserCount: 0, currentCrashCount: 0, priority: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
                s.issues.push(issue);
                created++;
            }
            issue.reportIds.push(r.id);
            if (r.user && !issue.userIds.includes(r.user))
                issue.userIds.push(r.user);
            if (!issue.releases.includes(r.release))
                issue.releases.push(r.release);
            if (r.time < issue.firstSeen)
                issue.firstSeen = r.time;
            if (r.time > issue.lastSeen)
                issue.lastSeen = r.time;
            issue.updatedAt = new Date().toISOString();
            current.add(issue.id);
            reportMap.set(r.id, r);
            s.reports.push(r);
        }
        const prior = new Set(s.lastFileIssueIds);
        for (const issue of s.issues) {
            const isCurrent = current.has(issue.id);
            issue.status = isCurrent ? (prior.has(issue.id) ? 'ongoing' : existingIssueIds.has(issue.id) ? 'back' : 'new') : 'quiet';
            const rs = accepted.filter(r => issue.reportIds.includes(r.id));
            issue.currentReportCount = rs.length;
            issue.currentUserCount = new Set(rs.map(r => r.user).filter(Boolean)).size;
            issue.currentCrashCount = rs.filter(r => r.crashed).length;
            // Current-impact score: unique users dominate; report volume and crash severity add signal.
            const users = issue.currentUserCount, reports = issue.currentReportCount, crash = issue.currentCrashCount;
            issue.priority = Number((users * 4 + Math.log2(reports + 1) * 2 + (reports ? crash / reports : 0) * 3 + (issue.status === 'back' ? 1 : 0)).toFixed(3));
        }
        const record: ImportRecord = { id: randomUUID(), fileName: fileName.replace(/[\\/]/g, '_'), sequence: s.imports.length + 1, importedAt: new Date().toISOString(), encountered: parsed.encountered, added: accepted.length, duplicates, invalid: parsed.invalid, createdIssues: created, updatedIssues: updatedIssueIds.size, durationMs: Date.now() - started, result: 'success' };
        s.imports.push(record);
        s.previousIssueIds = [...prior];
        s.lastFileIssueIds = [...current];
        await this.store.save();
        return record;
    }
}

