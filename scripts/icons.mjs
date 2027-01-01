// Makes the other icons from public/favicon.svg, so there is one logo to edit:
//   apple-touch-icon.png   home screens. Square corners, because phones round them.
//   favicon.ico            older browsers, and tabs that show a PDF on its own.
//
// The mark is drawn on a 32 grid with its edges on even numbers, so it stays sharp at 16 pixels.

import fs from 'node:fs';
import sharp from 'sharp';

const dir = new URL('../public/', import.meta.url);
const logo = fs.readFileSync(new URL('favicon.svg', dir), 'utf8');
const draw = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / 32 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

const square = logo.replace(/ rx="[\d.]+"/, '');
if (square === logo) throw new Error('favicon.svg has no rounded tile to square off');
fs.writeFileSync(new URL('apple-touch-icon.png', dir), await draw(square, 180));

// An .ico file is a small table of contents followed by ordinary PNGs.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => draw(logo, s)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
images.forEach((png, i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(sizes[i], at);
  head.writeUInt8(sizes[i], at + 1);
  head.writeUInt16LE(1, at + 4);
  head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(png.length, at + 8);
  head.writeUInt32LE(offset, at + 12);
  offset += png.length;
});
fs.writeFileSync(new URL('favicon.ico', dir), Buffer.concat([head, ...images]));
console.log(`wrote apple-touch-icon.png and favicon.ico (${sizes.join(', ')} px)`);
