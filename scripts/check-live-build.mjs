// LIVE BUILD CHECKER
//
// Builds the game the way it goes online and fails if the coaching career is
// missing from it, or if the ?coach test shortcut (dev:coach:quick) got in.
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

const files = readdirSync(out, { recursive: true }).filter(f => f.endsWith('.js'));
const text = files.map(f => readFileSync(path.join(out, f), 'utf8')).join('\n');
const problems = [
  ...(files.some(f => /CoachApp/.test(f)) ? [] : ['no coach screens in the build']),
  ...(text.includes('What Kind of Coach Are You?') ? [] : ['the archetype screen is missing']),
  ...(text.includes('Test Coach') ? ['the ?coach test shortcut is in the build'] : [])
];
rmSync(out, { recursive: true, force: true });
console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.join('\n  ')}\n` : '\nThe live build has the coaching career, and no test shortcut.\n');
process.exit(problems.length ? 1 : 0);
