import 'dotenv/config';
import { createApp } from './app';
import { connectDB } from './config/db';
import { initJobs } from './jobs';

async function main() {
  await connectDB();
  await initJobs();

  const app = createApp();
  const port = Number(process.env.PORT || 5000);

  app.listen(port, () => {
    console.log(`[server] listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error('[server] fatal startup error:', err);
  process.exit(1);
});
