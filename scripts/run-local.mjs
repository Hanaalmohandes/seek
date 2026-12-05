import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { startLocalCallable } from '../backend/scripts/local-callable.mjs';

const backend = await startLocalCallable();
try {
  await import('../backend/scripts/seed.mjs');
  console.log('Maya’s facilities: http://localhost:8081/facilities   |   Home: http://localhost:8081   |   Firebase data: http://127.0.0.1:4000');
  const appDir = fileURLToPath(new URL('../seek/', import.meta.url));
  const expo = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', '--web', '--localhost', '--port', '8081'], {
    cwd: appDir,
    env: { ...process.env, EXPO_PUBLIC_SEEK_EMULATOR_HOST: '127.0.0.1' },
    stdio: 'inherit',
  });
  const [code, signal] = await once(expo, 'exit');
  process.exitCode = code ?? (signal === 'SIGINT' ? 0 : 1);
} finally {
  backend.close();
}
