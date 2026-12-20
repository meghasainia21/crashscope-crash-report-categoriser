import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseFile } from './core/parser.js';
import { findIssue } from './core/matcher.js';
import type { Issue, CrashReport } from './core/types.js';
import { randomUUID } from 'node:crypto';
const file = process.argv[2] || '../data/labelled-sample.txt';
const source = await readFile(file, 'utf8');
const blocks = [...source.matchAll(/^===\s*report\s+.+?\s*===\s*$/gm)];
const labels = new Map<string, string>();
for (let i = 0; i < blocks.length; i++) {
    const start = blocks[i].index ?? 0, end = i + 1 < blocks.length ? blocks[i + 1].index ?? source.length : source.length;
    const raw = source.slice(start, end);
    const id = blocks[i][0].match(/report\s+(.+?)\s*===/)?.[1];
    const label = raw.match(/^issue_id:\s*(.+)$/m)?.[1]?.trim();
    if (id && label)
        labels.set(id, label);
}
const parsed = parseFile(source);
const issues: Issue[] = [];
const reports = new Map<string, CrashReport>();
const predicted = new Map<string, string>();
for (const r of parsed.reports) {
    const m = findIssue(r, issues, reports);
    let issue = m.issue;
    if (!issue) {
        issue = { id: randomUUID(), title: r.exceptionType, exceptionType: r.exceptionType, fingerprint: r.fingerprint, fingerprintVersion: 1, status: 'new', reportIds: [], userIds: [], releases: [], firstSeen: r.time, lastSeen: r.time, exampleStack: r.stack, currentReportCount: 0, currentUserCount: 0, currentCrashCount: 0, priority: 0, createdAt: '', updatedAt: '' };
        issues.push(issue);
    }
    issue.reportIds.push(r.id);
    reports.set(r.id, r);
    predicted.set(r.id, issue.id);
}
let tp = 0, fp = 0, fn = 0;
const falseMerges: string[] = [];
const falseSplits: string[] = [];
const arr = parsed.reports.filter(r => labels.has(r.id));
for (let i = 0; i < arr.length; i++)
    for (let j = i + 1; j < arr.length; j++) {
        const sameTruth = labels.get(arr[i].id) === labels.get(arr[j].id), samePred = predicted.get(arr[i].id) === predicted.get(arr[j].id);
        if (sameTruth && samePred)
            tp++;
        else if (!sameTruth && samePred) {
            fp++;
            if (falseMerges.length < 20)
                falseMerges.push(`${arr[i].id} (${labels.get(arr[i].id)}) + ${arr[j].id} (${labels.get(arr[j].id)})`);
        }
        else if (sameTruth && !samePred) {
            fn++;
            if (falseSplits.length < 20)
                falseSplits.push(`${arr[i].id} + ${arr[j].id} (${labels.get(arr[i].id)})`);
        }
    }
const precision = tp / (tp + fp) || 0, recall = tp / (tp + fn) || 0, f1 = 2 * precision * recall / (precision + recall) || 0;
const result = { reports: arr.length, groundTruthIssues: new Set(arr.map(r => labels.get(r.id))).size, predictedIssues: issues.length, tp, fp, fn, pairwisePrecision: precision, pairwiseRecall: recall, pairwiseF1: f1, falseMergePairs: fp, falseSplitPairs: fn, falseMergeExamples: falseMerges, falseSplitExamples: falseSplits, invalid: parsed.invalid };
console.log(JSON.stringify(result, null, 2));
await mkdir('results', { recursive: true });
await writeFile('results/evaluation.json', JSON.stringify(result, null, 2));

