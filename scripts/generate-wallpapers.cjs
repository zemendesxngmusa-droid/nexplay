const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'public', 'wallpapers');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const SIZES = [
  { w: 3840, h: 2160 },
  { w: 2560, h: 1440 },
  { w: 1920, h: 1080 },
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const protocol = url.startsWith('https') ? https : http;
    protocol.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        return download(response.headers.location, dest).then(resolve).catch(reject);
      }
      response.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => { file.close(); fs.unlinkSync(dest); reject(err); });
  });
}

function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function generateMultiGradientBmp(w, h, seed) {
  const rng = mulberry32(seed);
  const rowSize = w * 3 + (w * 3 % 4 === 0 ? 0 : 4 - (w * 3 % 4));
  const pixelDataSize = rowSize * h;
  const fileSize = 54 + pixelDataSize;
  const buf = Buffer.alloc(fileSize);
  buf.write('BM', 0);
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(w, 18);
  buf.writeInt32LE(h, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  buf.writeUInt32LE(0, 34);
  buf.writeUInt32LE(pixelDataSize, 38);

  const colorStops = [];
  for (let i = 0; i < 5; i++) {
    colorStops.push({
      y: rng() * h,
      r: Math.floor(20 + rng() * 100),
      g: Math.floor(5 + rng() * 40),
      b: Math.floor(5 + rng() * 30),
    });
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const offset = 54 + y * rowSize + x * 3;
      let r = 0, g = 0, b = 0, totalW = 0;
      for (const cs of colorStops) {
        const dy = y - cs.y;
        const dx = x / w * h - cs.y;
        const dist = Math.sqrt(dy * dy + dx * dx);
        const wgt = Math.max(0, 1 - dist / (h * 0.4));
        r += cs.r * wgt;
        g += cs.g * wgt;
        b += cs.b * wgt;
        totalW += wgt;
      }
      if (totalW > 0) {
        r /= totalW; g /= totalW; b /= totalW;
      }
      const noise = (rng() - 0.5) * 8;
      buf[offset] = Math.min(255, Math.max(0, Math.floor(b + noise)));
      buf[offset + 1] = Math.min(255, Math.max(0, Math.floor(g + noise)));
      buf[offset + 2] = Math.min(255, Math.max(0, Math.floor(r + noise)));
    }
  }
  return buf;
}

async function generateBmp(filename, w, h) {
  const filePath = path.join(outDir, filename);
  const rowSize = w * 3 + (w * 3 % 4 === 0 ? 0 : 4 - (w * 3 % 4));
  const pixelDataSize = rowSize * h;
  const fileSize = 54 + pixelDataSize;

  const buf = Buffer.alloc(fileSize);
  // BMP header
  buf.write('BM', 0);
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(w, 18);
  buf.writeInt32LE(h, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  buf.writeUInt32LE(0, 34);
  buf.writeUInt32LE(pixelDataSize, 38);

  // Pixel data - orange/dark gradient
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const offset = 54 + y * rowSize + x * 3;
      const r = Math.floor(60 + (y / h) * 40 + Math.sin(x * 0.01) * 20);
      const g = Math.floor(20 + (x / w) * 15);
      const b = Math.floor(10 + (y / h) * 10);
      buf[offset] = b;
      buf[offset + 1] = g;
      buf[offset + 2] = r;
    }
  }
  fs.writeFileSync(filePath, buf);
  return fileSize;
}

(async () => {
  console.log('Generating high-res wallpapers...\n');

  // Generate BMP wallpapers with multi-color gradients (dark/orange themed)
  const configs = [
    { w: 3840, h: 2160, seed: 1001 },
    { w: 3840, h: 2160, seed: 1002 },
    { w: 3840, h: 2160, seed: 1003 },
    { w: 3840, h: 2160, seed: 1004 },
    { w: 3840, h: 2160, seed: 1005 },
    { w: 3840, h: 2160, seed: 1006 },
    { w: 3840, h: 2160, seed: 1007 },
    { w: 3840, h: 2160, seed: 1008 },
    { w: 3840, h: 2160, seed: 1009 },
    { w: 3840, h: 2160, seed: 1010 },
    { w: 3840, h: 2160, seed: 1011 },
    { w: 3840, h: 2160, seed: 1012 },
    { w: 3840, h: 2160, seed: 1013 },
    { w: 3840, h: 2160, seed: 1014 },
    { w: 3840, h: 2160, seed: 1015 },
    { w: 3840, h: 2160, seed: 1016 },
    { w: 3840, h: 2160, seed: 1017 },
    { w: 3840, h: 2160, seed: 1018 },
    { w: 3840, h: 2160, seed: 1019 },
    { w: 3840, h: 2160, seed: 1020 },
    { w: 3840, h: 2160, seed: 1021 },
    { w: 3840, h: 2160, seed: 1022 },
    { w: 3840, h: 2160, seed: 1023 },
    { w: 3840, h: 2160, seed: 1024 },
    { w: 3840, h: 2160, seed: 1025 },
    { w: 2560, h: 1440, seed: 2001 },
    { w: 2560, h: 1440, seed: 2002 },
    { w: 1920, h: 1080, seed: 3001 },
  ];

  for (const cfg of configs) {
    const name = `bg-${cfg.w}x${cfg.h}-s${cfg.seed}.bmp`;
    console.log(`Generating ${name} (${cfg.w}x${cfg.h})...`);
    const buf = generateMultiGradientBmp(cfg.w, cfg.h, cfg.seed);
    const filePath = path.join(outDir, name);
    fs.writeFileSync(filePath, buf);
    const mb = buf.length / 1024 / 1024;
    console.log(`  OK - ${mb.toFixed(2)} MB`);
  }

  // Download a few picsum wallpapers for variety
  console.log('\nDownloading online wallpapers...');
  const seeds = ['nexplay', 'gaming', 'dark', 'neon', 'cyber', 'orange', 'abstract'];
  for (const seed of seeds) {
    const name = `wp-${seed}.jpg`;
    const url = `https://picsum.photos/seed/${seed}/1920/1080`;
    const outPath = path.join(outDir, name);
    try {
      console.log(`Downloading ${name}...`);
      await download(url, outPath);
      const bytes = fs.statSync(outPath).size;
      console.log(`  OK - ${(bytes / 1024 / 1024).toFixed(2)} MB`);
    } catch (err) {
      console.log(`  Falhou: ${err.message}`);
    }
  }

  console.log(`\n=== Total ===`);
  const files = fs.readdirSync(outDir);
  let totalBytes = 0;
  files.forEach(f => {
    const p = path.join(outDir, f);
    const s = fs.statSync(p).size;
    totalBytes += s;
    console.log(`${(s / 1024 / 1024).toFixed(2)} MB - ${f}`);
  });
  console.log(`\nTotal wallpapers: ${files.length} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
})();
