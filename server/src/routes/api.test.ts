import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { Store } from '../services/store.js';

const sample = `=== report r_api_1 ===
time: 2026-11-02T09:23:00Z
release: 4.1.0
user: u_1
device: Pixel 8 (Android 15)
crashed: yes
java.lang.IllegalArgumentException: Cannot round NaN value
 at com.app.chart.MoodChart.drawAverage(MoodChart.kt:102)
 at android.os.Looper.loop(Looper.java:289)`;

const store = new Store('/tmp/crashscope-api-test.json.gz');
const app = createApp(store);

describe('REST API', () => {
  afterEach(() => store.reset());

  it('reports health and imports a TXT report', async () => {
    const health = await request(app).get('/api/health');
    const result = await request(app)
      .post('/api/imports')
      .attach('file', Buffer.from(sample), 'week1.txt');
    const issues = await request(app).get('/api/issues');

    expect(health.status).toBe(200);
    expect(result.status).toBe(201);
    expect(result.body.added).toBe(1);
    expect(issues.body.items).toHaveLength(1);
  });

  it('rejects missing uploads and resets state', async () => {
    await request(app).post('/api/imports').expect(400);
    await request(app).delete('/api/reset').expect(200);

    const dashboard = await request(app).get('/api/dashboard');
    expect(dashboard.body.totalIssues).toBe(0);
  });
});
