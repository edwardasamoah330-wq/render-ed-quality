import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderArchIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  // Safe zone scaling for maskable icons (keep core graphic inside central 72%)
  const padScale = maskable ? 0.72 : 0.88;
  const half = size / 2;

  const bg = [15, 23, 42]; // #0F172A deep architectural slate
  const grid = [30, 41, 59]; // #1E293B subtle drafting grid
  const white = [248, 250, 252];
  const cobalt = [59, 130, 246];
  const amber = [245, 158, 11];

  const strokeOuter = size * 0.045 * padScale;
  const strokeInner = size * 0.032 * padScale;
  const strokeBase = size * 0.028 * padScale;

  // Normalized coordinates (-1 to 1) scaled by padScale
  const mapX = (nx) => half + nx * half * padScale;
  const mapY = (ny) => half + ny * half * padScale;

  const p1 = [mapX(-0.52), mapY(0.48)];
  const p2 = [mapX(-0.52), mapY(-0.18)];
  const p3 = [mapX(0), mapY(-0.54)];
  const p4 = [mapX(0.52), mapY(-0.18)];
  const p5 = [mapX(0.52), mapY(0.48)];

  const q1 = [mapX(-0.26), mapY(0.48)];
  const q2 = [mapX(-0.26), mapY(-0.02)];
  const q3 = [mapX(0), mapY(-0.22)];
  const q4 = [mapX(0.26), mapY(-0.02)];
  const q5 = [mapX(0.26), mapY(0.48)];

  const b1 = [mapX(-0.66), mapY(0.48)];
  const b2 = [mapX(0.66), mapY(0.48)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = bg[0];
      let g = bg[1];
      let b = bg[2];

      // Subtle architectural drafting grid
      const step = size / 8;
      if (x % Math.round(step) < 1 || y % Math.round(step) < 1) {
        r = grid[0];
        g = grid[1];
        b = grid[2];
      }

      // Outer white architectural gable wireframe
      const dOuter = Math.min(
        distToSegment(x, y, p1[0], p1[1], p2[0], p2[1]),
        distToSegment(x, y, p2[0], p2[1], p3[0], p3[1]),
        distToSegment(x, y, p3[0], p3[1], p4[0], p4[1]),
        distToSegment(x, y, p4[0], p4[1], p5[0], p5[1])
      );

      // Inner cobalt blueprint elevation
      const dInner = Math.min(
        distToSegment(x, y, q1[0], q1[1], q2[0], q2[1]),
        distToSegment(x, y, q2[0], q2[1], q3[0], q3[1]),
        distToSegment(x, y, q3[0], q3[1], q4[0], q4[1]),
        distToSegment(x, y, q4[0], q4[1], q5[0], q5[1])
      );

      // Datum amber baseline
      const dBase = distToSegment(x, y, b1[0], b1[1], b2[0], b2[1]);

      if (dOuter <= strokeOuter * 0.55) {
        [r, g, b] = white;
      } else if (dInner <= strokeInner * 0.55) {
        [r, g, b] = cobalt;
      } else if (dBase <= strokeBase * 0.55) {
        [r, g, b] = amber;
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }

  return encodePNG(size, size, rgba);
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderArchIcon(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderArchIcon(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderArchIcon(512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderArchIcon(180, false));

console.log('Generated PWA PNG icons in public/');
