// Membuat ulang ikon & splash Android untuk Saldo (teal #0F766E, dompet putih).
// Ukuran tiap file diambil dari PNG yang sudah ada, jadi tidak ada mismatch densitas.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

const BG = [0x0f, 0x76, 0x6e]; // #0F766E
const FG = [0xff, 0xff, 0xff];

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, painter) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = painter(x, y);
      const i = y * (w * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || y < y0 || x > x1 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

// Dompet: badan membulat + lidah dengan lubang kancing.
function glyphNorm(u, v) {
  const body = inRoundRect(u, v, 0.08, 0.24, 0.92, 0.82, 0.13);
  if (!body) {
    const flap = inRoundRect(u, v, 0.56, 0.42, 0.92, 0.66, 0.09);
    return flap;
  }
  // lubang kancing pada flap menembus badan
  const fx = u - 0.74, fy = v - 0.54;
  if (fx * fx + fy * fy <= 0.045 * 0.045 && u > 0.56 && v > 0.42 && v < 0.66) return false;
  return true;
}

function glyph(x, y, size, scale) {
  const s = size * scale;
  const left = (size - s) / 2;
  const top = (size - s) / 2;
  const u = (x - left) / s, v = (y - top) / s;
  if (u < 0 || v < 0 || u > 1 || v > 1) return false;
  return glyphNorm(u, v);
}

function drawIcon(size, { transparent, round, bg }) {
  const radius = round ? size / 2 : size * 0.22;
  return encodePng(size, size, (x, y) => {
    const dx = Math.min(x, size - 1 - x);
    const dy = Math.min(y, size - 1 - y);
    let inside = true;
    if (dx < radius && dy < radius) {
      const ox = radius - dx, oy = radius - dy;
      inside = ox * ox + oy * oy <= radius * radius;
    }
    if (transparent) {
      return glyph(x, y, size, 0.56) ? [...FG, 255] : [0, 0, 0, 0];
    }
    if (!inside) return [0, 0, 0, 0];
    if (glyph(x, y, size, 0.64)) return [...FG, 255];
    return [...(bg || BG), 255];
  });
}

function drawSplash(w, h) {
  const size = Math.min(w, h);
  const cx = w / 2, cy = h / 2;
  const glyphSize = size * 0.30;
  return encodePng(w, h, (x, y) => {
    const gx = x - (cx - glyphSize / 2);
    const gy = y - (cy - glyphSize / 2);
    if (gx >= 0 && gy >= 0 && gx < glyphSize && gy < glyphSize && glyph(gx, gy, glyphSize, 1)) {
      return [...FG, 255];
    }
    return [...BG, 255];
  });
}

let icons = 0, splashes = 0;

for (const dir of fs.readdirSync(RES)) {
  const full = path.join(RES, dir);
  if (!fs.statSync(full).isDirectory()) continue;

  if (dir.startsWith('mipmap-')) {
    for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const file = path.join(full, name);
      if (!fs.existsSync(file)) continue;
      const { w } = pngSize(file);
      const transparent = name.includes('foreground');
      const round = name.includes('round');
      fs.writeFileSync(file, drawIcon(w, { transparent, round }));
      icons++;
    }
  }

  if (dir.startsWith('drawable') && !dir.includes('anydpi')) {
    const file = path.join(full, 'splash.png');
    if (!fs.existsSync(file)) continue;
    const { w, h } = pngSize(file);
    fs.writeFileSync(file, drawSplash(w, h));
    splashes++;
  }
}

const colorsFile = path.join(RES, 'values', 'ic_launcher_background.xml');
fs.mkdirSync(path.dirname(colorsFile), { recursive: true });
fs.writeFileSync(colorsFile, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F766E</color>\n</resources>\n');

console.log(`ikon diperbarui: ${icons}, splash: ${splashes}, warna latar ikon: #0F766E`);
