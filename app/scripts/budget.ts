// Size budget from ARCHITECTURE.md §4: app shell under 300 KB compressed.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = new URL('../dist/', import.meta.url).pathname;
let total = 0;
function walk(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else total += gzipSync(readFileSync(path)).length;
  }
}
walk(dist);
const limit = 300 * 1024;
console.log(`app shell: ${(total / 1024).toFixed(1)} KB compressed (budget ${limit / 1024} KB)`);
if (total > limit) {
  console.error('over budget');
  process.exit(1);
}
