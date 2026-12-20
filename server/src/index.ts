import 'dotenv/config';
import { createApp } from './app.js';
import { Store } from './services/store.js';

const store = new Store();

if (process.env.MONGODB_URI) {
  await store.connectMongo(process.env.MONGODB_URI);
}

await store.load();

const app = createApp(store);
const port = Number(process.env.PORT || 4000);

app.listen(port, () => {
  console.log(`CrashScope API listening on http://localhost:${port}`);
});
