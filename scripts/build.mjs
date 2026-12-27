// Bangun satu file HTML mandiri: offline/saldo.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const tpl = read('src/index.template.html');
const css = read('src/styles.css');
const core = read('src/core.js');
const app = read('src/app.js');

const html = tpl
  .replace('/*__STYLE__*/', () => '\n' + css + '\n')
  .replace('/*__CORE__*/', () => '\n' + core + '\n')
  .replace('/*__APP__*/', () => '\n' + app + '\n');

const outDir = path.join(root, 'offline');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'saldo.html');
fs.writeFileSync(out, html);
console.log('offline/saldo.html dibuat (' + html.length + ' byte)');
