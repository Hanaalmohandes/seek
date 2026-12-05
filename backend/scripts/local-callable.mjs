// Serve the same Firebase HTTPS handler locally while Auth and Firestore run in emulators.
import express from 'express';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { facilityCrowd, updateLecture } from '../src/index.mjs';

export async function startLocalCallable() {
  if (process.env.GCLOUD_PROJECT !== 'demo-seek' ||
      !process.env.FIREBASE_AUTH_EMULATOR_HOST || !process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Start the local backend with npm start or npm test.');
  }
  const app = express();
  app.use(express.json({ limit: '32kb' }));
  app.all('/demo-seek/us-central1/updateLecture', updateLecture);
  app.all('/demo-seek/us-central1/facilityCrowd', facilityCrowd);
  const server = app.listen(5001, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startLocalCallable();
  console.log('Seek local backend is ready. Open http://127.0.0.1:4000 and run npm run seed in a second terminal.');
}
