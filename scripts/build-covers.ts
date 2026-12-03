import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { games } from '../lib/catalog';
import { scenes } from './kivorra-cover-art/scenes';

type Id = keyof typeof scenes;
const width = 720;
const height = 448;

async function build() {
  const folder = 'public/art/covers';
  await mkdir(folder, { recursive: true });
  const sceneIds = new Set(Object.keys(scenes));
  if (sceneIds.size !== games.length || games.some(({ id }) => !sceneIds.has(id))) {
    throw new Error('Cover scenes must match the game catalog one-to-one');
  }
  for (const [{ id }, index] of games.map((game, i) => [game, i] as const)) {
    const [base, light, accent, art] = scenes[id as Id];
    // Keep fine decoration subdued and the left edge clear for overlaid titles.
    const texture = Array.from({ length: 42 }, (_, i) => {
      const x = 170 + (i * 197 + index * 31) % 521;
      const y = 16 + (i * 127 + index * 17) % 411;
      return `<circle cx="${x}" cy="${y}" r="${i % 7 === 0 ? 2 : 1}" fill="${light}" opacity=".28"/>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="background" x2="95%" y2="100%"><stop stop-color="#121527"/><stop offset="1" stop-color="${base}"/></linearGradient>
        <radialGradient id="glow"><stop stop-color="${accent}" stop-opacity=".29"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#background)"/>
      <ellipse cx="476" cy="203" rx="277" ry="224" fill="url(#glow)"/>
      <path d="M92 347 209 347 267 389H682M264 63H554l43 43H693M498 413h138M196 104h63" fill="none" stroke="${light}" opacity=".25" stroke-width="2"/>
      ${texture}
      <g transform="translate(89 17) scale(1.38)">${art}</g>
    </svg>`;
    await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(`${folder}/${id}.webp`);
  }
}
void build().catch((error) => { console.error(error); process.exitCode = 1; });
