// Generates a minimal solid-color 32x32 .ico so `tauri-build` can embed a Windows resource.
// Run: node scripts/gen-icon.cjs
const fs = require('fs');
const path = require('path');

const SIZE = 32;
const outDir = path.join(__dirname, '..', 'src-tauri', 'icons');
const outFile = path.join(outDir, 'icon.ico');

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);

const entry = Buffer.alloc(16);
entry.writeUInt8(SIZE, 0);
entry.writeUInt8(SIZE, 1);
entry.writeUInt8(0, 2);
entry.writeUInt8(0, 3);
entry.writeUInt16LE(1, 4);
entry.writeUInt16LE(32, 6);

const xor = Buffer.alloc(SIZE * SIZE * 4);
for (let i = 0; i < SIZE * SIZE; i += 1) {
  xor[i * 4] = 0xd2;
  xor[i * 4 + 1] = 0x76;
  xor[i * 4 + 2] = 0x19;
  xor[i * 4 + 3] = 0xff;
}
const and = Buffer.alloc((SIZE * SIZE) / 8, 0);

const dib = Buffer.alloc(40);
dib.writeUInt32LE(40, 0);
dib.writeInt32LE(SIZE, 4);
dib.writeInt32LE(SIZE * 2, 8);
dib.writeUInt16LE(1, 12);
dib.writeUInt16LE(32, 14);
dib.writeUInt32LE(0, 16);
dib.writeUInt32LE(xor.length, 20);

const image = Buffer.concat([dib, xor, and]);
entry.writeUInt32LE(image.length, 8);
entry.writeUInt32LE(22, 12);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, Buffer.concat([header, entry, image]));
console.log('wrote', outFile);
