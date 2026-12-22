// Habillage de la machine, d'après les photos U011, U046, U099 et U105 : autocollants des trousses P022 et P014 à leur place, deux arrêts
// d'urgence (P550, liste P542 ligne 3.7), feux de travail à DEL (P542 ligne 3.3 ; U099 rép. 8 et 9) et inox brossé du coffret avant droit.
// Aucun numéro lisible sur une photo n'est repris : seulement les pictogrammes et les désignations des listes.
import { THREE, S, T, G, PI, fondre, bloc, cylE, tole, rr } from '../outils.js';
import { XP, YS } from '../avant-std/base.js';
import { CATALOGUE, LK16, etiquette } from '../options/etiquettes.js';

// ---------------------------------------------------------------- autocollants à plat : [numéro, place, tour, repère de P022]
const G1 = [0, PI, 0], D1 = [0, 0, 0], AR = [0, -PI / 2, 0], ISO = (n) => `${n}-ISO`;
const c = (n, x, y, z, rot, ref) => [CATALOGUE[ISO(n)] ? ISO(n) : n, [x, y, z], rot, ref];
export const AUTOCOLLANTS = [
  // articulation : zone d'écrasement et pincement, l'un au-dessus de l'autre (U099)
  ...[[-1, G1], [1, D1]].flatMap(([s, r]) => [c('CX021470', 0.315, 0.80, s * 0.5118, r, '25'), c('CX000586', 0.315, 0.715, s * 0.5118, r, '21')]),
  // ronds bleus : petit réservoir avant gauche et caisson du marchepied (U011, U099)
  c('CP13046', 0.60, 0.775, -0.9138, G1, '9'), c('CP13002', -0.42, 0.60, -0.6808, G1, '3'),
  // coffrets électriques : haute tension, pas de lavage sous pression (U046, U099)
  c('CX001888', 0.425, 1.60, 0.8508, D1, '23'), c('CX001888', -4.0950, 1.840, 0.262, AR, '23'), c('CX000560', -4.0950, 1.752, 0.262, AR, '10'),
  // flanc de la cabine au-dessus du marchepied (U011)
  c('CX000570', -1.02, 1.335, -0.8632, G1, '19'),
];
/** Pictogramme triangulaire enroulé sur un fût de rayon R, d'axe vertical en (x, z) ; a : direction, 0 vers +Z. */
function surFut(numero, x, y, z, R, a) {
  const o = etiquette(numero), [w, h] = o.userData.taille, p = [], uv = [], id = [], N = 8, L = 8;
  for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) { const q = 0.06 + 0.94 * (j / L), u = (i / N - 0.5) * w * q, v = h / 2 - (j / L) * h, t = a + u / R; p.push(x + Math.sin(t) * (R + 0.0007), y + v, z + Math.cos(t) * (R + 0.0007)); uv.push(u / w + 0.5, v / h + 0.5); }
  for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; id.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); g.userData.partagee = true;
  const m = new THREE.Mesh(g, o.material); m.userData.imprime = true; return m;
}
/** Un triangle « vérin stabilisateur » au bas de chacun des quatre fûts (P022 rép. 17, quantité 4). */
export const stabilisateurs = () => G(...[-1, 1].flatMap((s) => [surFut('CX000568-ISO', 2.483, 0.45, s * 0.90, 0.064, s > 0 ? 0.45 : PI - 0.45), surFut('CX000568-ISO', -2.415, 0.55, s * 0.858, 0.064, s > 0 ? -0.2 : PI + 0.2)]));

// ---------------------------------------------------------------- plaques blanches des leviers (trousse P014), une par fente des supports P228 rép. 2 et 23
/** Le vinyle sans l'épaisseur de la plaque : 23 plaques sur la machine. */
const vinyleSeul = (n) => { const o = etiquette(n); let v = o; o.traverse((k) => { if (k.isMesh && k.userData.imprime) v = k; }); v.position.set(0, 0, 0); return v; };
const NOMMEES = LK16.filter((q) => q[1]).map((q) => q[0]);
export const plaquesLeviers = () => {
  const o = []; let k = 0;
  for (const [s, xf, n] of [[-1, XP(837), 11], [1, XP(855.5), 12]]) for (let i = 0; i < n; i++) o.push(T(G(vinyleSeul(NOMMEES[k++ % NOMMEES.length])), [xf - 0.118 - i * 0.0476, YS(1101.5), s * 0.8252], [0, s > 0 ? 0 : PI, PI / 2]));
  return G(...o);
};

// ---------------------------------------------------------------- arrêt d'urgence P550 : boîte de fonte carrée, collerette jaune, champignon rouge
function boiteArret() {
  const o = [T(S.box(0.082, 0.082, 0.052, 'grey', { r: 0.006 }), [0, 0, 0.028]), tole('z', rr(0.076, 0.076, 0.006, 3), 0.0548, 0.0016, 'safety'),
    cylE('z', 0.055, 0.066, 0.021, 0, 0, 'yellow', 24), S.lathe([[0.016, 0.066], [0.0175, 0.070], [0.015, 0.074], [0.0175, 0.078], [0.013, 0.082]], 'yellow', { axis: 'z', seg: 24 }), S.lathe([[0.013, 0.080], [0.0205, 0.083], [0.021, 0.091], [0.016, 0.097], [0, 0.0985]], 'red', { axis: 'z', seg: 24 }),
    S.nut(0.026, 0.007, 'black', { pos: [0, -0.0445, 0.027] }), S.cyl(0.0095, 0.018, 'black', { seg: 16, pos: [0, -0.054, 0.027] })];
  for (const x of [-1, 1]) for (const y of [-1, 1]) o.push(cylE('z', 0.053, 0.0575, 0.0032, x * 0.0325, y * 0.0325, 'zinc', 10));
  return fondre(...o);
}
/** Feu de travail à DEL : boîtier noir à ailettes, verre carré, étrier. Face vers +Z, pied de l'étrier en y = −0,066. */
function feu() {
  const o = [T(S.box(0.098, 0.084, 0.034, 'black', { r: 0.008 }), [0, 0, 0.012]), tole('z', rr(0.084, 0.070, 0.006, 3), 0.0298, 0.002, 'glass')];
  for (let i = 0; i < 6; i++) o.push(S.box(0.003, 0.070, 0.018, 'black', { pos: [-0.0385 + i * 0.0154, 0, -0.012] }));
  for (const x of [-1, 1]) for (const y of [-1, 1]) o.push(S.lathe([[0.0065, 0.024], [0.015, 0.0288]], 'chrome', { axis: 'z', seg: 16, pos: [x * 0.020, y * 0.0165, 0] }), cylE('z', 0.0235, 0.0255, 0.0062, x * 0.020, y * 0.0165, 'white', 12));
  for (const s of [-1, 1]) o.push(S.box(0.003, 0.078, 0.02, 'black', { pos: [s * 0.0535, -0.027, 0.006] }), cylE('x', s > 0 ? 0.051 : -0.060, s > 0 ? 0.060 : -0.051, 0.0065, 0, 0.006, 'zinc', 12));
  o.push(S.box(0.11, 0.003, 0.02, 'black', { pos: [0, -0.0655, 0.006] }), S.bolt(0.008, 0.018, 'zinc', { axis: 'y', pos: [0, -0.064, 0.006] }));
  return fondre(...o);
}
const cable = (p, r = 0.0045) => S.tube(p, r, 'black', { seg: 22, radial: 5 });
/** Deux arrêts d'urgence sur la façade des bancs, deux feux au bas avant des bancs, deux sur les pattes P194 rép. 1 et 2 des stabilisateurs avant. */
export function arretsEtFeux() {
  const o = [], y = YS(1158);
  for (const [s, x] of [[-1, XP(837) - 0.56], [1, XP(855.5) - 0.51]]) {
    const z = s * 0.825;
    o.push(T(boiteArret(), [x, y, z], [0, s > 0 ? 0 : PI, 0]));
    // câble de la boîte : sous le bord de la façade, vers l'intérieur du banc
    o.push(cable([[x, y - 0.062, z + s * 0.027], [x, y - 0.078, z + s * 0.026], [x - 0.004, y - 0.095, z + s * 0.010], [x - 0.008, y - 0.095, z - s * 0.030], [x - 0.012, y - 0.070, z - s * 0.050]]));
    // feu du banc : patte boulonnée au bas du bout avant de la façade
    const xf = s < 0 ? XP(837) : XP(855.5), yf = 1.165, zf = s * 0.90;
    o.push(T(feu(), [xf + 0.01, yf, zf], [0, PI / 2 - s * 0.12, 0]), bloc(xf - 0.055, xf + 0.035, yf - 0.0715, yf - 0.0665, Math.min(s * 0.822, s * 0.915), Math.max(s * 0.822, s * 0.915), 'rougeMRI', 0.002), bloc(xf - 0.055, xf - 0.015, yf - 0.0715, yf - 0.030 + 0.03, Math.min(s * 0.8255, s * 0.8305), Math.max(s * 0.8255, s * 0.8305), 'rougeMRI', 0.002));
    o.push(cable([[xf - 0.006, yf - 0.02, zf], [xf - 0.035, yf - 0.03, zf - s * 0.003], [xf - 0.055, yf - 0.055, zf - s * 0.03], [xf - 0.065, yf - 0.085, zf - s * 0.062], [xf - 0.075, yf - 0.075, zf - s * 0.095]]));
    // feu du stabilisateur avant
    const zs = s * 0.89, xs = 2.353, ys = 0.6655;
    o.push(T(feu(), [xs, ys + 0.0005, zs], [0, PI / 2, 0]), cable([[xs - 0.016, ys, zs], [xs - 0.05, ys - 0.004, zs - s * 0.01], [xs - 0.07, ys + 0.02, zs - s * 0.04], [xs - 0.055, ys + 0.07, zs - s * 0.075], [xs - 0.01, ys + 0.10, zs - s * 0.0985]]));
  }
  return fondre(...o);
}

// ---------------------------------------------------------------- inox brossé
const brosse = new Map();
/** Inox brossé (porte : avec le trait et les reflets) : clair, trait vertical, reflets larges et doux (U099). */
export function inoxBrosse(porte = false) {
  if (brosse.has(porte)) return brosse.get(porte);
  let t = null;
  if (porte && typeof document !== 'undefined') {
    const W = 512, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#d3d4d3'; g.fillRect(0, 0, W, H);
    const large = g.createLinearGradient(0, 0, W, 0); [[0, 0.02], [0.18, 0.16], [0.33, 0], [0.5, 0.05], [0.62, 0], [0.8, 0.18], [1, 0.04]].forEach(([q, a], i) => large.addColorStop(q, i % 2 ? `rgba(120,122,125,${a})` : `rgba(255,255,255,${a + 0.06})`)); g.fillStyle = large; g.fillRect(0, 0, W, H);
    let h = 7; const al = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${al() > 0.5 ? '255,255,255' : '70,72,75'},${0.015 + al() * 0.03})`; g.fillRect(al() * W, al() * H - 60, 1, 60 + al() * 260); }
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  }
  const m = new THREE.MeshStandardMaterial({ color: t ? 0xffffff : 0xc9cac9, map: t, metalness: 0.45, roughness: 0.33 }); m.name = 'inoxBrosse'; brosse.set(porte, m);
  return m;
}
export { etiquette };
