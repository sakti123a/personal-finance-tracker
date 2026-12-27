// Sumber tunggal: offline/saldo.html → mobile/www/index.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const src = path.join(root, 'offline', 'saldo.html');
const outDir = path.join(root, 'mobile', 'www');
const out = path.join(outDir, 'index.html');

if (!fs.existsSync(src)) {
  console.error('sumber tidak ada:', src);
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(src, out);
console.log('www/index.html dibuat dari', src, '(' + fs.statSync(out).size + ' byte)');
