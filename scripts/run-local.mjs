import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { startLocalCallable } from '../backend/scripts/local-callable.mjs';

const backend = await startLocalCallable();
try {
  await import('../backend/scripts/seed.mjs');
  const phone = process.env.HANA_MODE === 'phone';
  const port = process.env.SEEK_PORT ?? '8081';
  const host = phone ? process.env.HANA_LAN_HOST : '127.0.0.1';
  if (phone) {
    const qr = createRequire(new URL('../backend/package.json', import.meta.url))('qrcode-terminal');
    console.log('Once Metro is ready, scan the Expo Go QR on the same Wi-Fi: exp://' + host + ':' + port);
    qr.generate('exp://' + host + ':8081', { small: true });
  } else console.log('Seek app: http://localhost:' + port + '   |   Firebase data: http://127.0.0.1:4000');
  const appDir = fileURLToPath(new URL('../', import.meta.url));
  const expo = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', ...(phone ? ['--go','--lan'] : ['--web','--localhost']), '--port', port], {
    cwd: appDir,
    env: { ...process.env, EXPO_PUBLIC_SEEK_EMULATOR_HOST: host, ...(phone ? { REACT_NATIVE_PACKAGER_HOSTNAME: host } : {}) },
    stdio: 'inherit',
  });
  const [code, signal] = await once(expo, 'exit');
  process.exitCode = code ?? (signal === 'SIGINT' ? 0 : 1);
} finally {
  backend.close();
}
