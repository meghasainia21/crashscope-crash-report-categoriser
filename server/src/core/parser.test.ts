import { describe, expect, it } from 'vitest';
import { parseFile, parseReport } from './parser.js';

const valid = `=== report r_1 ===
time: 2026-11-02T09:23:00Z
release: 4.1.0
device: Pixel 8
crashed: yes
java.lang.IllegalArgumentException: Cannot round NaN value
 at com.app.MoodChart.draw(MoodChart.kt:10)`;

describe('report parser', () => {
  it('parses a valid report without a user ID', () => {
    expect(parseReport(valid)?.user).toBeUndefined();
  });

  it('rejects reports with missing metadata or stack frames', () => {
    expect(parseReport(valid.replace('release: 4.1.0\n', ''))).toBeNull();
    expect(parseReport(valid.replace(/ at com\.app[\s\S]*/, ''))).toBeNull();
  });

  it('parses multiple reports and recovers from malformed records', () => {
    const result = parseFile(`${valid}\n\n=== report broken ===\nnot a valid report\n\n${valid.replace('r_1', 'r_2')}`);

    expect(result.reports).toHaveLength(2);
    expect(result.invalid).toBe(1);
    expect(result.encountered).toBe(3);
  });

  it('accepts CRLF input', () => {
    expect(parseFile(valid.replace(/\n/g, '\r\n')).reports).toHaveLength(1);
  });
});
