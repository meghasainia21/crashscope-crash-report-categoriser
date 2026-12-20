import { createHash } from 'node:crypto';
import type { CrashReport, ParsedFile } from './types.js';
const HEADER = /^===\s*report\s+(.+?)\s*===\s*$/m;
const FRAME = /^\s*at\s+([\w.$<>]+)\(([^)]*)\)\s*$/;
const framework = /^(android\.|androidx\.|java\.|javax\.|kotlin\.|kotlinx\.|dalvik\.|com\.android\.|libcore\.)/i;
export function normalizeMessage(s: string): string { return s.toLowerCase().replace(/0x[\da-f]+/g, '<hex>').replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, '<uuid>').replace(/\b\d+(?:\.\d+)?\b/g, '<n>').replace(/\s+/g, ' ').trim().slice(0, 220); }
export function parseReport(raw: string): CrashReport | null {
    const h = raw.match(HEADER);
    if (!h)
        return null;
    const id = h[1].trim();
    const get = (key: string) => raw.match(new RegExp('^' + key + ':\\s*(.*?)\\s*$', 'mi'))?.[1]?.trim();
    const time = get('time'), release = get('release'), device = get('device'), crashedRaw = get('crashed'), user = get('user');
    if (!id || !time || !release || !device || !crashedRaw || !/^\d{4}-\d\d-\d\dT/.test(time) || Number.isNaN(Date.parse(time)) || !['yes', 'no'].includes(crashedRaw.toLowerCase()))
        return null;
    const body = raw.slice((h.index ?? 0) + h[0].length).split(/\r?\n/).filter(x => !/^\s*issue_id\s*:/i.test(x)).join('\n').trim();
    const lines = body.split(/\r?\n/);
    const frames: string[] = [];
    const allFrames: string[] = [];
    let exceptionType = '', message = '';
    for (const line of lines) {
        const fm = line.match(FRAME);
        if (fm) {
            const cls = fm[1].replace(/\$\d+/g, '$*');
            allFrames.push(cls);
            if (!framework.test(cls))
                frames.push(cls);
            continue;
        }
        if (!exceptionType) {
            const em = line.trim().match(/^([\w.$]+(?:Exception|Error|Throwable|Failure))(?::\s*(.*))?$/);
            if (em) {
                exceptionType = em[1].split('.').pop()!;
                message = em[2] || '';
            }
        }
    }
    if (!allFrames.length || !exceptionType)
        return null;
    const meaningfulFrames = frames.length ? frames : allFrames;
    const root = [...lines].reverse().map(x => x.trim().match(/^Caused by:\s*([\w.$]+(?:Exception|Error|Throwable|Failure))/)?.[1]).find(Boolean)?.split('.').pop() || exceptionType;
    const normalized = normalizeMessage(message);
    const fingerprint = createHash('sha1').update([exceptionType, normalized, ...meaningfulFrames.slice(0, 5)].join('|')).digest('hex');
    return { id, time: new Date(time).toISOString(), release, user: user || undefined, device, crashed: crashedRaw.toLowerCase() === 'yes', stack: body, raw, exceptionType, message, rootCauseType: root, frames: meaningfulFrames.slice(0, 12), fingerprint };
}
export function parseFile(input: string): ParsedFile {
    const normalized = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const matches = [...normalized.matchAll(/^===\s*report\s+.+?\s*===\s*$/gm)];
    const reports: CrashReport[] = [];
    let invalid = 0;
    for (let i = 0; i < matches.length; i++) {
        const start = matches[i].index ?? 0;
        const end = i + 1 < matches.length ? (matches[i + 1].index ?? normalized.length) : normalized.length;
        const raw = normalized.slice(start, end).trim();
        const parsed = parseReport(raw);
        if (parsed)
            reports.push(parsed);
        else
            invalid++;
    }
    return { reports, invalid, encountered: matches.length };
}

