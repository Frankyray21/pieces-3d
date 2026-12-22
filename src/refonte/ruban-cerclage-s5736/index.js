// Ruban de cerclage à filaments de verre Uline S-5736 (1 po × 60 verges), refait à neuf d'après la photo de la fiche (P01)
// et la feuille de cotes (P02). Relevé : RELEVE.md.
// Repère : rouleau debout sur sa tranche, y = 0 au sol ; axe du rouleau selon z (+z : face de la photo), amorce vers +x.
import * as THREE from 'three';
import { MM, peau, maille, toile, voile, eraflures, unique, lisse, hasard, bruit } from '../_racks/plastique.js';

const IN = 25.4;
export const LARGEUR = IN;                                   // publié : 1 po
export const LONGUEUR = 60 * 914.4;                          // publié : 60 verges
export const EPAISSEUR = 0.1016;                             // publié : 4,0 mil
export const MANDRIN = { dInt: 3 * IN, paroi: 2.4 };         // confirmé par la photo
export const MECHES = 15;                                    // comptées sur la photo
export const AMORCE = { angle: 15, rayon: 25, plat: 25 };    // relevée sur la photo
const rm = MANDRIN.dInt / 2 + MANDRIN.paroi, PHI = AMORCE.angle * Math.PI / 180;

/** Trajet de l'amorce pour un rouleau de rayon R : points [x, y] et longueur développée. */
function trajet(R, n = 60) {
  const pts = [], rho = AMORCE.rayon, c = Math.cos(PHI), s = Math.sin(PHI), d = [R * c, R + R * s], yA = rho * (1 - s), l = (d[1] - yA) / c;
  const a = [d[0] + l * s, yA], o = [a[0] + rho * c, rho], arc = rho * (Math.PI / 2 - PHI);
  // Un peu de galbe dans la partie droite : le ruban garde la mémoire du rouleau.
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([d[0] + l * s * t + 1.6 * Math.sin(Math.PI * t), d[1] - l * c * t]); }
  for (let i = 1; i <= n / 2; i++) { const q = Math.PI + PHI + (i / (n / 2)) * (Math.PI / 2 - PHI); pts.push([o[0] + rho * Math.cos(q), o[1] + rho * Math.sin(q)]); }
  for (let i = 1; i <= n / 3; i++) { const t = i / (n / 3); pts.push([o[0] + AMORCE.plat * t, 1.1 * t ** 3]); } // le bout rebique d'un millimètre
  // Coude adouci : pas égal de 1 mm, puis moyenne glissante de la pente (aucune arête au passage droit, arc, plat).
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const N = Math.round(L.at(-1)), fin = []; let k = 1;
  for (let i = 0; i <= N; i++) { const q = (L.at(-1) * i) / N; while (k < pts.length - 1 && L[k] < q) k++; const t = (q - L[k - 1]) / (L[k] - L[k - 1]); fin.push([0, 1].map((c) => pts[k - 1][c] + (pts[k][c] - pts[k - 1][c]) * t)); }
  let doux = fin;
  for (let p = 0; p < 2; p++) doux = doux.map((_, i, D) => { const w = Math.min(7, i, N - i), o = [0, 0]; for (let j = i - w; j <= i + w; j++) { o[0] += D[j][0]; o[1] += D[j][1]; } return [o[0] / (2 * w + 1), Math.max(0, o[1] / (2 * w + 1))]; });
  return { pts: doux, longueur: l + arc + AMORCE.plat };
}
/** Rayon extérieur : la couronne de ruban vaut longueur × épaisseur. */
export function rayon() { let R = 58; for (let k = 0; k < 4; k++) R = Math.sqrt(rm * rm + ((LONGUEUR - trajet(R).longueur) * EPAISSEUR) / Math.PI); return R; }

// ------------------------------------------------------------------ matières

/** Dos du ruban : film satiné, 15 mèches de verre légèrement inégales dans la longueur (u), colle un peu jaunie. */
const largeurs = (() => { const h = hasard(9); return Array.from({ length: MECHES }, (_, i) => ({ c: (i + 0.5 + (h() - 0.5) * 0.24) / MECHES, l: 0.017 + 0.009 * h() })); })();
const dessinDos = (transparent) => (g, L, H) => {
  g.clearRect(0, 0, L, H);
  g.fillStyle = transparent ? 'rgba(243,245,244,.8)' : '#eceeed'; g.fillRect(0, 0, L, H); // amorce : film translucide, les mèches seules sont opaques
  if (!transparent) { // couches de colle vues au travers : bandes pâles et jaunies en travers (photo)
    voile(g, L, H, [214, 213, 200], (u, v, n) => 0.45 * lisse(0.45, 0.75, n), { graine: 301, p: 13, q: 1, o: 2 });
    voile(g, L, H, [252, 253, 254], (u, v, n) => 0.7 * lisse(0.5, 0.78, n), { graine: 302, p: 10, q: 1, o: 2 });
  }
  const br = bruit(303, 40, 15, 3);
  for (const { c, l } of largeurs) for (let x = 0; x < L; x += 4) {
    const w = l * H * (0.75 + 0.6 * br(x / L, c)), y = (1 - c) * H + (br(x / L + 0.3, c) - 0.5) * H * 0.008;
    for (const [k, a] of [[1, 0.3], [0.62, 0.45], [0.3, 0.55]]) { g.fillStyle = `rgba(255,255,253,${a * (0.7 + 0.3 * br(x / L + 0.7, c))})`; g.fillRect(x, y - (w * k) / 2, 4, w * k); } // mèche fondue dans le film, sans bord net
    g.fillStyle = `rgba(160,164,162,${transparent ? 0.1 : 0.16})`; g.fillRect(x, y + w / 2, 4, H * 0.005);
  }
  eraflures(g, L, H, 400, 60, '255,255,255', { jeu: 0.05, graine: 304, e: 0.8 });
  voile(g, L, H, [150, 146, 136], (u, v, n) => 0.3 * lisse(0.55, 0.8, n) * lisse(0.93, 1, Math.abs(v - 0.5) * 2), { graine: 305, p: 60, q: 30, o: 3, l: 1024, h: 256 }); // rives un peu ternies
  if (transparent) { const d = g.createLinearGradient(0, 0, L * 0.32, 0); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = d; g.fillRect(0, 0, L, H); g.globalCompositeOperation = 'source-over'; } // naît dans la dernière spire, sans cassure de teinte
};
const relief = () => toile('ruban-relief', 64, 512, (g, L, H) => {
  g.fillStyle = '#404040'; g.fillRect(0, 0, L, H);
  for (const { c, l } of largeurs) { const d = g.createLinearGradient(0, (1 - c - l) * H, 0, (1 - c + l) * H); d.addColorStop(0, '#404040'); d.addColorStop(0.5, '#ffffff'); d.addColorStop(1, '#404040'); g.fillStyle = d; g.fillRect(0, (1 - c - l) * H, L, 2 * l * H); }
}, { repete: true, couleur: false });
const BLANC = 0xf0f6ff; // compense la lumière chaude de la scène : le ruban est blanc froid (photo)
const carte = (map, bumpMap, e = 1) => ({ ...(map ? { map } : {}), ...(bumpMap ? { bumpMap, bumpScale: e } : {}) });
const dos = () => unique('ruban-dos', () => new THREE.MeshPhysicalMaterial({ color: BLANC, ...carte(toile('ruban-dos', 2048, 512, dessinDos(false), { repete: true }), relief(), 0.16), roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.25, vertexColors: true, emissive: 0x3a3c40, emissiveIntensity: 0.6 }));
const libre = () => unique('ruban-amorce', () => new THREE.MeshPhysicalMaterial({ color: 0xf5f8fb, ...carte(toile('ruban-amorce', 1024, 512, dessinDos(true)), relief(), 0.08), roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.25, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, emissive: 0x646563, emissiveIntensity: 0.8 }));
/** Flanc : tranches des 176 spires, blanc presque lisse sur la photo ; à peine quelques cernes, un voile de poussière. */
const flanc = () => unique('ruban-flanc', () => new THREE.MeshPhysicalMaterial({ color: 0xf1f6fb, ...carte(toile('ruban-flanc', 2048, 512, (g, L, H) => {
  g.fillStyle = '#f8f9f9'; g.fillRect(0, 0, L, H);
  const h = hasard(306);
  for (let i = 0; i < 176; i++) { g.fillStyle = `rgba(190,194,196,${0.12 + 0.3 * h() ** 2})`; g.fillRect(0, (i / 176) * H, L, H / 176 * 0.5); }
  voile(g, L, H, [186, 180, 166], (u, v, n) => 0.4 * lisse(0.5, 0.75, n) * lisse(0.9, 1, v) + 0.1 * lisse(0.55, 0.8, n), { graine: 308, p: 26, q: 8, o: 5, l: 1024, h: 256 }); // poussière collée à l'arête, où le rouleau roule
}, { repete: true })), roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.45, emissive: 0x6a6c6e, emissiveIntensity: 0.6, vertexColors: true }));
const kraft = () => unique('mandrin-kraft', () => new THREE.MeshStandardMaterial({ color: 0xffffff, ...carte(toile('mandrin-kraft', 1024, 64, (g, L, H) => {
  g.fillStyle = '#c9a676'; g.fillRect(0, 0, L, H);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(104,70,32,.35)' : 'rgba(238,206,150,.4)'; g.fillRect(0, i * H / 6 + 3, L, 4); }
  eraflures(g, L, H, 700, 20, '236,206,156', { jeu: 0.5, graine: 310 }); eraflures(g, L, H, 500, 18, '110,74,36', { jeu: 0.5, graine: 311 });
}, { repete: true })), roughness: 0.92, vertexColors: true }));
/** Papier blanc du mandrin : quatre logos bleus par tour, en travers comme sur la photo. */
const LOGO = { long: 28, haut: 11, n: 4 };
const interieur = () => unique('mandrin-papier', () => new THREE.MeshPhysicalMaterial({ color: BLANC, ...carte(toile('mandrin-papier', 4096, 434, (g, L, H) => {
  g.fillStyle = '#f7f7f6'; g.fillRect(0, 0, L, H);
  const k = L / (Math.PI * MANDRIN.dInt), l = LOGO.long * k, h = LOGO.haut * k;
  for (let i = 0; i < LOGO.n; i++) {
    const x = L * (i + 0.5) / LOGO.n; g.save(); g.translate(x, H / 2); g.scale(1, -1); // vu du dedans : retourné, U en haut sur la paroi de gauche (photo)
    g.fillStyle = '#12409a'; g.fillRect(-l / 2, -h / 2, l, h);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.86}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.fillText('ULINE', 0, h * 0.05, l * 0.86); g.restore();
  }
  voile(g, L, H, [176, 168, 152], (u, v, n) => 0.3 * lisse(0.45, 0.75, n) * lisse(0.7, 1, Math.abs(v - 0.5) * 2) + 0.06 * n, { graine: 312, p: 30, q: 4, l: 1024, h: 128 });
  g.strokeStyle = 'rgba(150,146,138,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(L * 0.62, 0); g.lineTo(L * 0.66, H); g.stroke(); // joint du papier
}, { repete: true })), roughness: 0.55, clearcoat: 0.15, side: THREE.FrontSide, vertexColors: true }));

// ------------------------------------------------------------------ pièces

/** Surface de révolution d'axe z : profil [[r, z, v], …] ; centre à la hauteur R du sol. */
function autour(R, profil, { seg = 200, ton = null, ov = null } = {}) {
  const g = peau(profil.map(([r, z, v]) => ({ v, pts: Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 2 * Math.PI, q = r + (ov ? ov(a, r, z) : 0); return [q * Math.cos(a), R + q * Math.sin(a), z]; }) })), { pli: 0.7, ton, inverse: true });
  return g;
}

/** Repère 1 : mandrin de carton kraft, papier blanc imprimé dedans ; il affleure des deux côtés, serré dans le ruban. */
function mandrin(R) {
  const b = LARGEUR / 2, r0 = MANDRIN.dInt / 2, r1 = rm + 0.04, z0 = -b - 0.12, z1 = b + 0.2;
  const g = new THREE.Group();
  g.add(maille(autour(R, [[r0, z1, 0], [r0, z0, 1]].map(([r, z, v]) => [r, z, 1 - v]), { ton: (p) => 0.9 + 0.1 * lisse(0, b, Math.abs(p[2])) }), interieur()));
  const bord = (z, s) => autour(R, s > 0 ? [[r1, z - 1.2, 0], [r1, z - 0.3, 0.1], [r1 - 0.3, z, 0.15], [r0 + 0.35, z, 0.9], [r0, z - 0.35, 1]] : [[r0, z + 0.35, 1], [r0 + 0.35, z, 0.9], [r1 - 0.3, z, 0.15], [r1, z + 0.3, 0.1], [r1, z + 1.2, 0]]);
  g.add(maille(bord(z1, 1), kraft()), maille(bord(z0, -1), kraft()));
  g.userData.hasInterior = true;
  return g;
}

/** Repère 2 : le ruban : couronne enroulée, dernière spire et son décrochement, amorce déroulée jusqu'au sol. */
function ruban(R) {
  const b = LARGEUR / 2, e = 0.28, h = hasard(14), g = new THREE.Group();
  // Flancs : spires presque parfaitement alignées (0,03 mm au plus), arête extérieure adoucie.
  const n = 26, cernes = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 0 : (h() - 0.5) * 0.05));
  const cote = (s) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([rm + (R - e - rm) * t, s * (b + cernes[i] * 0.8), t]); } return s > 0 ? p.reverse() : p; };
  g.add(maille(autour(R, cote(1), { ton: (p, i, j) => (j === n ? 0.72 : 1) }), flanc()), maille(autour(R, cote(-1), { ton: (p, i, j) => (j === 0 ? 0.72 : 1) }), flanc()));
  const creux = (z) => { let q = 0; for (const { c, l } of largeurs) q = Math.max(q, Math.exp(-(((z / LARGEUR + 0.5 - c) / l) ** 2))); return q; };
  const pr = [[R - e, -b, 0], [R - 0.09, -b + 0.07, 0.003]]; for (let i = 1; i < 90; i++) { const z = -b + (LARGEUR * i) / 90; pr.push([R - 0.05 + 0.012 * creux(z) + 0.03, z, i / 90]); } pr.push([R - 0.09, b - 0.07, 0.997], [R - e, b, 1]);
  g.add(maille(autour(R, pr), dos()));
  // Amorce : ruban fermé (dos, colle et tranches), translucide, 0,12 mm au total ; bout découpé au dévidoir.
  const { pts, longueur } = trajet(R), m = 60, EP = 0.12, faces = [[], []], uv = [], idx = [], col = []; let l = 0;
  const depart = []; for (let i = 10; i > 0; i--) { const a = PHI + i * 0.03; depart.push([(R + 0.03 + 0.03 * (10 - i) / 10) * Math.cos(a), R + (R + 0.03 + 0.03 * (10 - i) / 10) * Math.sin(a)]); }
  const T = [...depart, ...pts], tot = longueur + 18, M = m + 1;
  T.forEach((p, j) => {
    if (j) l += Math.hypot(p[0] - T[j - 1][0], p[1] - T[j - 1][1]);
    const q = T[Math.min(j + 1, T.length - 1)], o = T[Math.max(j - 1, 0)], t = [q[0] - o[0], q[1] - o[1]], k = Math.hypot(...t) || 1, N = [-t[1] / k, t[0] / k], bout = j === T.length - 1, f = lisse(0, 1, (l - 18) / longueur);
    for (let i = 0; i <= m; i++) {
      const z = -b + (LARGEUR * i) / m, haut = 0.03 + 0.5 * f * ((2 * i / m - 1) ** 2), d = bout ? 0.9 * Math.abs(((i / m) * 12) % 1 - 0.5) * 2 : 0;
      const e0 = EP * lisse(6, 12, j), y0 = Math.max(0.03, p[1] + N[1] * (haut - e0));
      for (const [q2, dy] of [[0, 0], [1, e0]]) faces[q2].push((p[0] + N[0] * (haut - (q2 ? 0 : e0)) + d) * MM, (q2 ? Math.max(y0 + 0.02, p[1] + N[1] * haut, N[1] > 0.5 ? y0 + dy : 0) : y0) * MM, (z + 1.5 * f * f) * MM);
      uv.push(l / tot, i / m); col.push(1, 1, 1);
    }
  });
  const J = T.length, dessous = J * M; // dos (face 1) d'abord, colle (face 0) ensuite
  for (let j = 1; j < J; j++) for (let i = 1; i < M; i++) { const a = j * M + i; idx.push(a - M - 1, a - M, a, a - M - 1, a, a - 1); idx.push(dessous + a - M - 1, dessous + a, dessous + a - M, dessous + a - M - 1, dessous + a - 1, dessous + a); }
  const am = new THREE.BufferGeometry();
  am.setAttribute('position', new THREE.Float32BufferAttribute([...faces[1], ...faces[0]], 3)); am.setAttribute('uv', new THREE.Float32BufferAttribute([...uv, ...uv], 2)); am.setAttribute('color', new THREE.Float32BufferAttribute([...col, ...col.map((c) => c * 0.93)], 3)); am.setIndex(idx); am.computeVertexNormals();
  am.setIndex(idx.filter((v) => v < dessous)); const film = maille(am, libre()); film.renderOrder = 2; g.add(film); // une seule peau, vue des deux côtés
  // Tranches : les deux rives et le bout, plus grises que le dos.
  const F = [faces[1], faces[0]], P3 = (s, k) => F[s].slice(3 * k, 3 * k + 3), tr = [], quad = (a, c, sens) => { const A = P3(0, a), B = P3(0, c), C = P3(1, c), D = P3(1, a); tr.push(...(sens ? [...A, ...B, ...C, ...A, ...C, ...D] : [...A, ...C, ...B, ...A, ...D, ...C])); };
  for (let j = 12; j < J; j++) { quad((j - 1) * M + m, j * M + m, true); quad((j - 1) * M, j * M, false); }
  for (let i = 1; i < M; i++) quad((J - 1) * M + i - 1, (J - 1) * M + i, false);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tr, 3)); tg.computeVertexNormals();
  g.add(maille(tg, unique('ruban-tranche', () => new THREE.MeshStandardMaterial({ color: 0xe4eaf0, emissive: 0x6a6e74, roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }))));
  // Alésage du ruban : ferme la couronne autour du mandrin.
  g.add(maille(autour(R, [[rm, b - 0.02, 0.01], [rm, -b + 0.02, 0.01]]), flanc()));
  g.userData.hasInterior = true;
  return g;
}

export function P01(api) {
  const R = rayon(), bout = trajet(R).pts.at(-1)[0];
  api.part('1', mandrin(R), [0, 0, 0.075], { labelAt: [-(MANDRIN.dInt / 2) * MM, R * MM, 0] });
  api.part('2', ruban(R), [0, 0, 0], { labelAt: [0, 2 * R * MM, 0] });
  return { view: { dir: [0.78, 0.42, 0.47], section: { axis: 'x', pos: R / (R + bout) } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Photo de la fiche Uline S-5736 (P01), données publiées et feuille de cotes (P02)' };
