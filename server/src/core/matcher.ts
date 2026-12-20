import type { CrashReport, Issue, MatchEvidence } from './types.js';
const tokens = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter(x => x.length > 2));
const jaccard = (a: Set<string>, b: Set<string>) => a.size || b.size ? [...a].filter(x => b.has(x)).length / Math.max(1, new Set([...a, ...b]).size) : 0;
const seq = (a: string[], b: string[]) => { if (!a.length || !b.length)
    return 0; const aa = a.slice(0, 8), bb = b.slice(0, 8); let hit = 0; for (const x of aa)
    if (bb.includes(x))
        hit++; return hit / Math.max(aa.length, bb.length); };
export function compareReports(a: CrashReport, b: CrashReport): MatchEvidence {
    const type = a.exceptionType === b.exceptionType ? 1 : ((a.rootCauseType === b.rootCauseType || b.rootCauseType === a.exceptionType || a.rootCauseType === b.exceptionType) ? 0.8 : 0);
    const msg = jaccard(tokens(a.message), tokens(b.message));
    const frame = jaccard(new Set(a.frames.slice(0, 8)), new Set(b.frames.slice(0, 8)));
    const ordered = seq(a.frames, b.frames);
    const root = a.rootCauseType === b.rootCauseType ? 1 : 0;
    const score = .27 * type + .22 * msg + .26 * frame + .15 * ordered + .10 * root;
    const confidence: MatchEvidence['confidence'] = score >= .76 ? 'high' : score >= .57 ? 'medium' : 'low';
    return { score: Number(score.toFixed(4)), confidence, features: { exceptionType: type, message: msg, applicationFrames: frame, orderedFrames: ordered, rootCause: root } };
}
export function findIssue(report: CrashReport, issues: Issue[], reports: Map<string, CrashReport>, high = .76, medium = .57): {
    issue?: Issue;
    evidence?: MatchEvidence;
} {
    let best: Issue | undefined, bestEvidence: MatchEvidence | undefined;
    for (const issue of issues) {
        const candidates = issue.reportIds.slice(-5).map(id => reports.get(id)).filter((x): x is CrashReport => Boolean(x));
        for (const rep of candidates) {
            const ev = compareReports(report, rep);
            if (!bestEvidence || ev.score > bestEvidence.score) {
                best = issue;
                bestEvidence = ev;
            }
        }
    }
    if (!bestEvidence || bestEvidence.score < medium)
        return {};
    // Medium matches require both meaningful app-frame overlap and compatible exception/root-cause evidence.
    if (bestEvidence.score < high && !(bestEvidence.features.applicationFrames >= .5 && (bestEvidence.features.exceptionType === 1 || bestEvidence.features.rootCause === 1)))
        return {};
    return { issue: best, evidence: bestEvidence };
}
export function issueTitle(r: CrashReport): string { const frame = r.frames[0] || ''; const cls = frame.split('.').slice(-2, -1)[0] || frame.split('.').pop() || 'Application'; const msg = r.message.replace(/(?:\/[\w.-]+){2,}/g, '<path>').replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '<id>').replace(/\s+/g, ' ').trim().slice(0, 58); return `${r.exceptionType} in ${cls}${msg ? `: ${msg}` : ''}`.slice(0, 110); }

