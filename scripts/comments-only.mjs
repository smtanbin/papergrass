// Proves that src/ differs from a git ref only in comments: `node scripts/comments-only.mjs <ref>`.
import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const ref = process.argv[2] ?? 'HEAD';
const code = text => ts.transpileModule(text, { compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext } }).outputText;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const source = f => /\.tsx?$/.test(f);
const before = git('ls-tree', '-r', '--name-only', ref, 'src').split('\n').filter(source);
const now = readdirSync('src', { recursive: true }).map(f => `src/${f}`).filter(source);
const changed = [...new Set([...before, ...now])].filter(f => !before.includes(f) || !existsSync(f) || code(git('show', `${ref}:${f}`)) !== code(readFileSync(f, 'utf8')));
changed.forEach(f => console.log(f));
process.exit(changed.length ? 1 : 0);
