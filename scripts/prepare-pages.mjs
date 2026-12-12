// Assemble the static site without committing large audio or publishing development files.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
fs.rmSync(output, {recursive:true, force:true});
fs.mkdirSync(output, {recursive:true});
const tracked = execFileSync('git', ['ls-files', '-z'], {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean);
for (const file of tracked) {
  if (file.startsWith('.') && file !== '.nojekyll') continue;
  if (['scripts/', 'tests/', 'research/'].some(prefix => file.startsWith(prefix))) continue;
  if (file.endsWith('.md') && !file.startsWith('assets/')) continue;
  const target = new URL(file, output);
  fs.mkdirSync(path.dirname(target.pathname), {recursive:true});
  fs.copyFileSync(new URL(file, root), target);
}
console.log('Prepared static FOG site in _site; audio is added and verified during deployment.');
