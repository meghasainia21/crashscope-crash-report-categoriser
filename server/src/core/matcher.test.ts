import { describe, expect, it } from 'vitest';
import { compareReports, findIssue } from './matcher.js';
import { parseReport } from './parser.js';
import type { Issue } from './types.js';

const report = (
  id: string,
  line: number,
  method = 'drawAverage',
  exception = 'IllegalArgumentException',
  message = 'Cannot round NaN value.',
  cause = '',
) => `=== report ${id} ===
time: 2026-11-02T09:23:00Z
release: 4.1.0
device: Pixel 8
crashed: yes
${exception}: ${message}
 at com.app.chart.MoodChart.${method}(MoodChart.kt:${line})
${cause} at android.os.Looper.loop(Looper.java:289)`;

const issue = (value: NonNullable<ReturnType<typeof parseReport>>): Issue => ({
  id: 'stable-issue-id',
  title: 'NaN in MoodChart',
  exceptionType: value.exceptionType,
  fingerprint: value.fingerprint,
  fingerprintVersion: 1,
  status: 'new',
  reportIds: [value.id],
  userIds: [],
  releases: [],
  firstSeen: value.time,
  lastSeen: value.time,
  exampleStack: value.stack,
  currentReportCount: 0,
  currentUserCount: 0,
  currentCrashCount: 0,
  priority: 0,
  createdAt: '',
  updatedAt: '',
});

describe('hybrid matcher', () => {
  it('matches line-number and release changes', () => {
    const first = parseReport(report('a', 102))!;
    const second = parseReport(report('b', 240))!;

    expect(compareReports(first, second).score).toBeGreaterThanOrEqual(0.76);
  });

  it('normalises dynamic numeric message values', () => {
    const first = parseReport(
      report('a', 10, 'render', 'IllegalStateException', 'Draft 123 already committed'),
    )!;
    const second = parseReport(
      report('b', 99, 'render', 'IllegalStateException', 'Draft 987 already committed'),
    )!;

    expect(compareReports(first, second).score).toBeGreaterThanOrEqual(0.76);
  });

  it('does not merge unrelated paths with the same exception type', () => {
    const first = parseReport(report('a', 1))!;
    const second = parseReport(
      report('b', 2, 'upload', 'IllegalArgumentException', 'Invalid image payload'),
    )!;
    const result = findIssue(second, [issue(first)], new Map([[first.id, first]]));

    expect(result.issue).toBeUndefined();
  });

  it('keeps the issue ID stable when a report matches', () => {
    const first = parseReport(report('a', 10))!;
    const second = parseReport(report('b', 11))!;
    const existing = issue(first);

    expect(findIssue(second, [existing], new Map([[first.id, first]])).issue?.id).toBe(
      'stable-issue-id',
    );
  });
});
