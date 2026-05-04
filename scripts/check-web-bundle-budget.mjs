/**
 * CI performance guard: total size of Next.js static JS chunks after `pnpm build`.
 * Tune `maxBytes` with @alumni/config PERF targets in mind (FSD §5).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const chunksDir = path.resolve(__dirname, '../apps/web/.next/static/chunks');

const maxBytes = 4 * 1024 * 1024; // 4 MiB aggregate — raise only with deliberate tradeoff

function totalJsBytes(dir) {
  if (!fs.existsSync(dir)) {
    console.error(`Missing ${dir} — run web build first.`);
    process.exit(1);
  }
  let total = 0;
  const walk = (d) => {
    for (const name of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, name.name);
      if (name.isDirectory()) walk(p);
      else if (name.isFile() && name.name.endsWith('.js')) total += fs.statSync(p).size;
    }
  };
  walk(dir);
  return total;
}

const total = totalJsBytes(chunksDir);
console.log(`Web static JS chunks total: ${(total / 1024 / 1024).toFixed(2)} MiB (budget ${(maxBytes / 1024 / 1024).toFixed(2)} MiB)`);

if (total > maxBytes) {
  console.error('Bundle budget exceeded. Split routes, lazy-load heavy modules, or raise the budget with justification.');
  process.exit(1);
}
