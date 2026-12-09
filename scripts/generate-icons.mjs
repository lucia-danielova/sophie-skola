// Vygeneruje pôvodné pixel-art ikony aplikácie EduCraft (blok trávy so smaragdom)
// bez externých závislostí: PNG sa skladá ručne pomocou vstavaného modulu zlib.
// Spustenie: npm run icons
import { mkdir, writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';

const OUTPUT_DIR = new URL('../public/icons/', import.meta.url);
const GRID_SIZE = 16;
const BACKGROUND = '#1b1d1e';

const PALETTE = {
  G: '#86d150',
  g: '#62ad3b',
  h: '#3f7a28',
  l: '#a8744a',
  d: '#8a5a35',
  D: '#5f3a20',
  k: '#0b4f24',
  E: '#0f9e45',
  e: '#1fd468',
  w: '#c4ffd9',
};

const GRASS_ROWS = [
  'GGgGGGgGGgGGGgGG',
  'gGggGgggGggGggGg',
  'ghgghggghgghgggh',
];

// Výbežky trávy, ktoré "stekajú" do hliny v riadkoch 3 a 4.
const DRIP_ROW_3 = [0, 1, 3, 4, 6, 8, 9, 11, 13, 14];
const DRIP_ROW_4 = [1, 4, 8, 13];

const EMERALD = [
  '..kkkk..',
  '.kwEeek.',
  'kweeeEEk',
  'kweeeeEk',
  'keeeeeEk',
  'kEeeeEEk',
  '.kEEEEk.',
  '..kkkk..',
];
const EMERALD_TOP = 6;
const EMERALD_LEFT = 4;

function dirtPixel(x, y) {
  const noise = (x * 7 + y * 13 + x * y * 3) % 11;
  if (noise === 0 || noise === 5) return 'D';
  if (noise === 3) return 'l';
  return 'd';
}

function buildGrid() {
  const grid = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    const row = [];
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (y < GRASS_ROWS.length) {
        row.push(GRASS_ROWS[y][x]);
      } else if (y === 3 && DRIP_ROW_3.includes(x)) {
        row.push(x % 2 === 0 ? 'g' : 'h');
      } else if (y === 4 && DRIP_ROW_4.includes(x)) {
        row.push('h');
      } else {
        row.push(dirtPixel(x, y));
      }
    }
    grid.push(row);
  }

  EMERALD.forEach((line, dy) => {
    [...line].forEach((pixel, dx) => {
      if (pixel !== '.') {
        grid[EMERALD_TOP + dy][EMERALD_LEFT + dx] = pixel;
      }
    });
  });

  return grid;
}

function hexToRgba(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

function pngChunk(type, data) {
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderPng(grid, { size, scale, background }) {
  const rgba = Buffer.alloc(size * size * 4);
  if (background) {
    const color = hexToRgba(background);
    for (let i = 0; i < size * size; i += 1) {
      rgba.set(color, i * 4);
    }
  }

  const artSize = GRID_SIZE * scale;
  if (artSize > size) {
    throw new Error(`Ikona ${size}px je menšia ako kresba (${artSize}px).`);
  }
  const offset = Math.floor((size - artSize) / 2);

  for (let y = 0; y < artSize; y += 1) {
    for (let x = 0; x < artSize; x += 1) {
      const pixel = grid[Math.floor(y / scale)][Math.floor(x / scale)];
      rgba.set(hexToRgba(PALETTE[pixel]), ((offset + y) * size + offset + x) * 4);
    }
  }

  return encodePng(size, size, rgba);
}

function renderSvg(grid) {
  const rects = [];
  grid.forEach((row, y) => {
    let start = 0;
    for (let x = 1; x <= row.length; x += 1) {
      if (x === row.length || row[x] !== row[start]) {
        rects.push(`<rect x="${start}" y="${y}" width="${x - start}" height="1" fill="${PALETTE[row[start]]}"/>`);
        start = x;
      }
    }
  });
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">',
    ...rects,
    '</svg>',
    '',
  ].join('\n');
}

const ICONS = [
  { file: 'favicon-32.png', size: 32, scale: 2, background: null },
  { file: 'apple-touch-icon.png', size: 180, scale: 11, background: BACKGROUND },
  { file: 'icon-192.png', size: 192, scale: 12, background: null },
  { file: 'icon-512.png', size: 512, scale: 32, background: null },
  // Maskovateľná ikona: kresba sa celá zmestí do bezpečnej zóny (kruh s polomerom 40 %).
  { file: 'icon-maskable-512.png', size: 512, scale: 18, background: BACKGROUND },
];

async function main() {
  const grid = buildGrid();
  await mkdir(OUTPUT_DIR, { recursive: true });

  for (const icon of ICONS) {
    await writeFile(new URL(icon.file, OUTPUT_DIR), renderPng(grid, icon));
    console.log(`Vytvorená ikona public/icons/${icon.file}`);
  }

  await writeFile(new URL('icon.svg', OUTPUT_DIR), renderSvg(grid));
  console.log('Vytvorená ikona public/icons/icon.svg');
}

try {
  await main();
} catch (error) {
  console.error('Generovanie ikon zlyhalo:', error);
  process.exitCode = 1;
}
