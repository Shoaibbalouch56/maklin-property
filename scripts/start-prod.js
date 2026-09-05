/**
 * Local production start.
 * - Validates the local PostgreSQL connection setting
 * - Runs pending Prisma migrations
 * - Starts Nest on 0.0.0.0
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function fail(message) {
  console.error(`[start-prod] ${message}`);
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  fail('DATABASE_URL is missing. Copy .env.example to .env and configure PostgreSQL.');
}

let host = '';
try {
  host = new URL(databaseUrl).hostname;
} catch {
  fail('DATABASE_URL is invalid. Use a full local PostgreSQL URL.');
}

console.log(`[start-prod] Database host: ${host}`);

const mainCandidates = [
  path.join(process.cwd(), 'dist', 'src', 'main.js'),
  path.join(process.cwd(), 'dist', 'main.js'),
];

const mainFile = mainCandidates.find((candidate) => fs.existsSync(candidate));

if (!mainFile) {
  fail(
    'Built server not found. Expected dist/src/main.js. Build Command must run "npm run build" successfully.',
  );
}

console.log('[start-prod] Running prisma migrate deploy...');
const migrate = spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

if (migrate.status !== 0) {
  console.error('[start-prod] migrate deploy failed — trying db push fallback...');
  const push = spawnSync(
    'npx',
    ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'],
    {
      stdio: 'inherit',
      shell: true,
      env: process.env,
    },
  );

  if (push.status !== 0) {
    fail(
      'Database sync failed. Check that local PostgreSQL is running and DATABASE_URL is correct.',
    );
  }

  console.log('[start-prod] db push succeeded');
}

console.log(`[start-prod] Starting ${mainFile} on PORT=${process.env.PORT || 3000}`);
const server = spawnSync(process.execPath, [mainFile], {
  stdio: 'inherit',
  env: process.env,
});

process.exit(server.status ?? 1);
