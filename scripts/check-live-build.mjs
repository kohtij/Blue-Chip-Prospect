// LIVE BUILD CHECKER
//
// Builds the game the way it goes online and fails if anything from the
// coaching variant got into it: a coach screen's file, or a line of its text.
//
//   npm run check:live

import { build } from 'vite';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = mkdtempSync(path.join(tmpdir(), 'bcp-live-'));
await build({ root, logLevel: 'error', build: { outDir: out, emptyOutDir: true } });

// Lines that only the coach screens have.
const MARKERS = ['What Kind of Coach Are You?', 'The Combine', 'Summer Camp', 'Behind the Bench', 'Test Coach'];
const files = readdirSync(out, { recursive: true }).filter(f => f.endsWith('.js'));
const problems = [
  ...files.filter(f => /coach/i.test(f)).map(f => `coach file in the build: ${f}`),
  ...files.flatMap(f => {
    const text = readFileSync(path.join(out, f), 'utf8');
    return MARKERS.filter(m => text.includes(m)).map(m => `"${m}" in ${f}`);
  })
];
rmSync(out, { recursive: true, force: true });
console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.join('\n  ')}\n` : '\nThe live build has no coaching in it.\n');
process.exit(problems.length ? 1 : 0);
