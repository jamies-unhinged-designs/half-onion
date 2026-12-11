// Builds the app twice into fresh folders and checks every file is byte-for-byte
// the same, so anyone can rebuild a release from source and compare it (F-Droid
// and other reproducible-build checks rely on this).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

function hashes(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else out.set(relative(root, path), createHash('sha256').update(readFileSync(path)).digest('hex'));
    }
  };
  walk(root);
  return out;
}

const dirs = [0, 1].map(() => mkdtempSync(join(tmpdir(), 'half-onion-build-')));
try {
  for (const dir of dirs) execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir'], { stdio: 'ignore' });
  const [a, b] = dirs.map(hashes);
  const differ = [...new Set([...a.keys(), ...b.keys()])].filter((f) => a.get(f) !== b.get(f));
  if (differ.length) {
    console.error(`Builds differ: ${differ.join(', ')}`);
    process.exit(1);
  }
  console.log(`reproducible: ${a.size} files identical across two builds`);
} finally {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
}
