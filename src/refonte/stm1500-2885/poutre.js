// Longerons de la poutre d'avance de l'unité 2885, d'après la photo de la glissière : côté −Z, croûte de boue brune et grumeleuse au fond
// du profilé ; rail en V et dessus du côté +Z polis à nu, rayés dans le sens du glissement ; côté −Z, les mêmes ternis de graisse.
// Cotes en mm, repère du mât au repos : âme intérieure à z = 218, semelle du bas à y = 722,5, rail de z = 230 à 268.
import * as THREE from 'three';
import { outilsPose, k } from '../_machines/stm.js';

const h2 = (i, j) => { let n = (i * 374761393 + j * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const alea = (g) => { let s = (g * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const M = {};

/** Croûte : nappe posée sur l'âme et la semelle du bas du longeron −Z, relief et teinte tirés du même bruit. */
export function croute(pose, { x0 = 430, x1 = 2196 } = {}) {
  const O = outilsPose(pose), P = [], C = [], F = [];
  // Du haut de l'âme au bord de la semelle du bas, un congé de terre dans l'angle : [y, z, normale y, normale z].
  const prof = [];
  for (let y = 951; y > 745; y -= 7) prof.push([y, -217.5, 0, 1]);
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; prof.push([745 - 22 * Math.sin(a), -195.5 - 22 * Math.cos(a), Math.sin(a), Math.cos(a)]); }
  for (let z = -189; z <= -172; z += 6) prof.push([723, z, 1, 0]);
  const n = Math.round((x1 - x0) / 10), m = prof.length;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    prof.forEach(([y, z, ny, nz], j) => {
      const s = j * 6, coule = bruit(x / 95, s / 60 + 7), gros = bruit(x / 15, s / 13 + 31), fin = bruit(x / 7, s / 7 + 3), amas = bruit(x / 60, s / 45 + 19);
      const motte = Math.max(0, gros - 0.5) * 2 * Math.max(0, amas * 1.9 - 0.45), angle = Math.exp(-(((s - 225) / 45) ** 2));
      const h = 0.6 + 2.2 * coule + 9 * motte * motte + 6 * motte * fin + 1.6 * fin + 5 * angle, bord = Math.min(1, j / 3, (m - 1 - j) / 2, i / 3, (n - i) / 3), e = 0.25 + h * bord;
      P.push(...O.mat([x, y + ny * e, z + nz * e]).map((v) => v * k));
      // Boue sèche ocre sur les bosses, terre humide et grasse dans les creux.
      const t = Math.min(1, 0.3 + 0.55 * (coule - 0.3) + 0.22 * motte + 0.4 * (fin - 0.5) + 0.3 * (gros - 0.5)), a = [0.062, 0.036, 0.017], b = [0.29, 0.165, 0.075];
      C.push(...a.map((v, q) => v + (b[q] - v) * Math.max(0, t)));
      if (i < n && j < m - 1) { const q = i * m + j; F.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(F); g.computeVertexNormals();
  M.croute ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }), { name: 'boue-2885-croute' });
  const o = new THREE.Mesh(g, M.croute); o.userData.noEdges = true; o.userData.usureProfil = { neuve: true };
  return o;
}

/** Acier frotté : raies fines dans la longueur, traînées de graisse. terni : côté −Z. */
function acier(terni) {
  const c = terni ? 'terni' : 'nu';
  if (M[c]) return M[c];
  const m = M[c] = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: terni ? 0.3 : 0.45, roughness: terni ? 0.7 : 0.56 });
  m.name = `acier-2885-rail-${c}`;
  if (typeof document === 'undefined') { m.color.setHex(terni ? 0x6b6459 : 0x8d9296); return m; }
  const W = 2048, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), r = alea(terni ? 5 : 9);
  x.fillStyle = terni ? '#68635a' : '#63696e'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const y = r() * H, h = 4 + r() * 26, l = 300 + r() * 1700, a = r() * W; x.fillStyle = r() < 0.5 ? `rgba(40,42,44,${0.05 + 0.13 * r()})` : `rgba(205,210,214,${0.05 + 0.12 * r()})`; for (const d of [0, -W]) x.fillRect(a + d, y, l, h); }
  for (let i = 0; i < 520; i++) { const y = r() * H, l = 60 + r() ** 2 * 1700, a = r() * W; x.fillStyle = r() < 0.5 ? `rgba(28,30,32,${0.05 + 0.16 * r()})` : `rgba(232,236,238,${0.05 + 0.18 * r()})`; for (const d of [0, -W]) x.fillRect(a + d, y, l, 0.5 + r() * 1.3); }
  // Crasse au bord des faces, là où la table ne frotte pas ; terre sèche côté −Z.
  for (let i = 0; i < (terni ? 420 : 130); i++) { const b = r() < 0.5, y = b ? r() ** 2 * H * 0.3 : H - r() ** 2 * H * 0.3, a = r() * W, l = 10 + r() * 150; x.fillStyle = terni ? `rgba(${88 + r() * 40},${62 + r() * 26},${34 + r() * 16},${0.06 + 0.2 * r()})` : `rgba(58,44,30,${0.08 + 0.26 * r()})`; x.beginPath(); x.ellipse(a, y, l, 1.5 + r() * 7, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  m.map = t; m.bumpMap = t; m.bumpScale = 0.25;
  return m;
}

/** Peau d'acier du dessus et des deux pentes du rail en V, sur la longueur où la table frotte. */
export function railsNus(pose, { x0 = -384, x1 = 2214 } = {}) {
  const O = outilsPose(pose), g = new THREE.Group();
  for (const s of [-1, 1]) {
    const P = [], N = [], U = [], F = [];
    [[[172, 965], [234, 965], [0, 1]], [[234.6, 964.7], [267.4, 931.9], [0.707, 0.707]], [[268, 931], [268, 927], [1, 0]], [[267.4, 926.1], [234.6, 893.3], [0.707, -0.707]]].forEach(([a, b, d], f) => {
      const o = P.length / 3, D = O.dir([0, d[1], s * d[0]]), larg = Math.hypot(a[0] - b[0], a[1] - b[1]);
      for (let i = 0; i <= 1; i++) for (const [q, v] of [[a, 0], [b, 1]]) {
        const x = i ? x1 : x0;
        P.push(...O.mat([x, q[1] + d[1] * 0.45, s * (q[0] + d[0] * 0.45)]).map((w) => w * k)); N.push(...D); U.push((x + f * 370) / 1300, larg < 10 ? 0.5 : v);
      }
      F.push(...(s > 0 ? [o, o + 1, o + 2, o + 1, o + 3, o + 2] : [o, o + 2, o + 1, o + 1, o + 2, o + 3]));
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(F);
    const m = new THREE.Mesh(G, acier(s < 0)); m.userData.noEdges = true; m.userData.usureProfil = { neuve: true };
    g.add(m);
  }
  return g;
}
