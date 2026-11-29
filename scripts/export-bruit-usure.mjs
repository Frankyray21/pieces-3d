// Écrit la texture de bruit partagée (materials.js surfaceTexture) en PNG 128×128 RGBA pour Unreal.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as THREE from 'three';
globalThis.__tex = null;
const src = (await import('node:fs')).readFileSync(new URL('../src/viewer/materials.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function surfaceTexture()'), src.indexOf('const SURF_VERT_PARS'));
const f = new Function('THREE', 'let SURF_TEX = null;\n' + body + '\nreturn surfaceTexture();');
const tex = f(THREE);
const { data, width: N } = tex.image;
const raw = Buffer.alloc((N * 4 + 1) * N);
for (let y = 0; y < N; y++) { raw[y * (N * 4 + 1)] = 0; Buffer.from(data.buffer, y * N * 4, N * 4).copy(raw, y * (N * 4 + 1) + 1); }
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(type), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(N, 0); ih.writeUInt32BE(N, 4); ih[8] = 8; ih[9] = 6;
writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('ok', N);
