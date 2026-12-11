// Usage: npm run check:copy -- path/to/assessment-tool-specification.md
import { readFileSync } from 'node:fs';

const specPath = process.argv[2];
if (!specPath) { console.error('Pass the path to the approved specification.'); process.exit(2); }
const code = readFileSync(new URL('../src/data/questions.ts', import.meta.url), 'utf8');
const rows = readFileSync(specPath, 'utf8').split('\n').filter(l => /^\|\s*(10|[1-9])\s*\|\s*\*\*/.test(l));
if (rows.length !== 10) { console.error(`Expected 10 question rows, found ${rows.length}.`); process.exit(1); }

const blocks = code.split(/(?=\{ id: 'Q\d+')/).slice(1);
const strings = block => [...block.matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)].map(m => m[1] ?? m[2]);
let failures = 0;
rows.forEach((row, i) => {
  const [, , question, a0, a1, a2] = row.split('|').map(c => c.trim());
  const [, area, prompt] = question.match(/^\*\*(.+?)\.\*\*\s*(.+)$/);
  const found = new Set(strings(blocks[i] ?? ''));
  for (const text of [area, prompt, a0, a1, a2]) {
    if (!found.has(text)) { failures++; console.error(`Q${i + 1} mismatch: ${text}`); }
  }
});
console.log(failures ? `${failures} mismatches` : 'All 10 areas, prompts and 30 anchors match.');
process.exit(failures ? 1 : 0);
