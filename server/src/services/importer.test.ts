import { describe, expect, it } from 'vitest';
import { Importer } from './importer.js';
import { Store } from './store.js';

const report = (id: string, week: number) => `=== report ${id} ===
time: 2026-11-0${week}T09:23:00Z
release: 4.1.${week}
user: u_1
device: Pixel 8
crashed: yes
java.lang.IllegalArgumentException: Cannot round NaN value
 at com.app.MoodChart.drawAverage(MoodChart.kt:${week * 10})`;

describe('weekly importer', () => {
  it('deduplicates report IDs and updates issue lifecycle', async () => {
    const store = new Store('/tmp/crashscope-import-test.json.gz');
    const importer = new Importer(store);

    const first = await importer.run('week1.txt', `${report('r1', 1)}\n${report('r1', 1)}`);
    expect(first.added).toBe(1);
    expect(first.duplicates).toBe(1);
    expect(store.state.issues[0].status).toBe('new');

    await importer.run('week2.txt', report('r2', 2));
    expect(store.state.issues[0].status).toBe('ongoing');

    await importer.run('week3.txt', report('r3', 3).replace('r3', 'r3-different'));
    expect(store.state.issues[0].status).toBe('ongoing');

    await importer.run('week4.txt', report('r4', 4).replace('r4', 'r4-different'));
    expect(store.state.issues[0].reportIds).toContain('r4-different');
  });

  it('clears all state on reset', async () => {
    const store = new Store('/tmp/crashscope-reset-test.json.gz');
    const importer = new Importer(store);

    await importer.run('week1.txt', report('reset-r1', 1));
    await importer.reset();

    expect(store.state.issues).toHaveLength(0);
    expect(store.state.reports).toHaveLength(0);
    expect(store.state.imports).toHaveLength(0);
  });
});
