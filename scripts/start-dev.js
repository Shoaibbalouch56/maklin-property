const net = require('net');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const envFile = path.join(process.cwd(), '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*["']?([^"']*)["']?\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].trim();
    }
  }
}

const port = Number(process.env.PORT) || 3000;
const host = '127.0.0.1';

function isPortOpen() {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });

    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function start() {
  if (await isPortOpen()) {
    console.log(`[start-dev] Backend is already running at http://localhost:${port}`);
    console.log('[start-dev] Reusing the existing process; no duplicate server was started.');
    return;
  }

  const child = spawn('nest', ['start', '--watch'], {
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
    }
    process.exit(code ?? 1);
  });
}

start().catch((error) => {
  console.error('[start-dev] Failed to start backend:', error);
  process.exit(1);
});
