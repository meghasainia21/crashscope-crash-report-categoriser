export type Status = 'new' | 'ongoing' | 'back' | 'quiet';
export interface CrashReport {
    id: string;
    time: string;
    release: string;
    user?: string;
    device: string;
    crashed: boolean;
    stack: string;
    raw: string;
    exceptionType: string;
    message: string;
    rootCauseType: string;
    frames: string[];
    fingerprint: string;
}
export interface MatchEvidence {
    score: number;
    confidence: 'high' | 'medium' | 'low';
    features: Record<string, number>;
}
export interface Issue {
    id: string;
    title: string;
    exceptionType: string;
    fingerprint: string;
    fingerprintVersion: number;
    status: Status;
    reportIds: string[];
    userIds: string[];
    releases: string[];
    firstSeen: string;
    lastSeen: string;
    exampleStack: string;
    currentReportCount: number;
    currentUserCount: number;
    currentCrashCount: number;
    priority: number;
    lastEvidence?: MatchEvidence;
    createdAt: string;
    updatedAt: string;
}
export interface ImportRecord {
    id: string;
    fileName: string;
    sequence: number;
    importedAt: string;
    encountered: number;
    added: number;
    duplicates: number;
    invalid: number;
    createdIssues: number;
    updatedIssues: number;
    durationMs: number;
    result: 'success';
}
export interface State {
    reports: CrashReport[];
    issues: Issue[];
    imports: ImportRecord[];
    previousIssueIds: string[];
    lastFileIssueIds: string[];
}
export interface ParsedFile {
    reports: CrashReport[];
    invalid: number;
    encountered: number;
}

