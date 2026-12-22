// Graisse à filets des tiges de forage : bidon de fer-blanc de 1 gal US, graisse brassée et pinceau. Refait à neuf par
// Opus 5.6 d'après les deux photos du client (P01) et la page de cotes (P02). Voir RELEVE.md. Les clés à tuyau de la
// photo ne servent que d'échelle : la fiche les exclut du modèle.
//
// Repère, en millimètres : y vers le haut (0 sous le bidon), x par les deux oreilles, +z vers l'observateur de la photo.
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MM, TAU, borne, doux, mel, teinte, alea, fbm, bruit, conges, tour, cuire, matiereTextures, unie } from '../_graisse/outils.js';

const RAD = Math.PI / 180;
// ------------------------------------------------------------------ cotes (mm ; page P02 et fiche)
const R = 82.55, H = 190.5, TOLE = 0.4, NIVEAU = H - 24, FOND = 5;
const OREILLE = { r: 9, saillie: 7, y: H - 24 }, AGRAFE = 8 * RAD;
const PIN = { soies: 55, virole: 28, manche: 185, l: 19, e: 13, bande: [100, 143], bout: 6, hors: 160, pente: 18 * RAD, angle: 25 * RAD };
const LONG = PIN.soies + PIN.virole + PIN.manche;
const ca = Math.cos(PIN.angle), sa = Math.sin(PIN.angle), cp = Math.cos(PIN.pente), sp = Math.sin(PIN.pente);
const DIR = new THREE.Vector3(cp * ca, sp, -cp * sa);
const APPUI = new THREE.Vector3((R - 1) * ca, H + PIN.e / 2 + 0.3, -(R - 1) * sa);
const ORIGINE = APPUI.clone().addScaledVector(DIR, -(LONG - PIN.hors)); // bout des soies

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);
const ecart = (a, b) => { const d = a - b; return d - TAU * Math.round(d / TAU); };
const CREME = [226, 215, 176], HUILE = [194, 175, 118];

// ------------------------------------------------------------------ bidon

/** Peau d'une tôle : ligne moyenne [[r, y], …] décalée de d vers sa droite (dehors quand on monte). */
function peau(pts, d) {
  return pts.map(([r, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [Math.max(0, r + ((b[1] - a[1]) / l) * d), y - ((b[0] - a[0]) / l) * d];
  });
}
/** Fer-blanc terni : traînées verticales, rouille orangée par plaques qui coulent, agrafe sombre (photo). dehors : flanc ou intérieur. */
function ferBlanc(p, dehors) {
  const { x, y, z, a, r } = p, g = fbm(x, y * 0.45, z, 0.028, 4), m = fbm(x, y * 0.6, z, 0.16, 4), f = bruit(x * 1.4, y * 1.4, z * 1.4), v = fbm(x, y * 0.04 + 20, z, 0.22, 3);
  const flanc = dehors && r > R - 1 && y > 6 && y < H - 6;
  let c = teinte([196, 196, 192], [146, 147, 146], doux(0.32, 0.7, v * 0.55 + g * 0.45)); c = teinte(c, [204, 202, 194], doux(0.6, 0.8, m) * 0.35);
  let ro = 0.42 + 0.2 * v, me = 0.6;
  // Rouille : au bas, autour de l'agrafe et sous le serti du haut.
  const s = ecart(a, AGRAFE) * R, bas = flanc ? 0.075 * doux(75, 8, y) + 0.06 * doux(H - 75, H - 20, y) * (Math.abs(s) < 75 ? 1 : 0.3) + 0.05 * pres(s, 12, 40) : -0.05;
  const q = g * 0.62 + m * 0.38 + bas + (dehors ? 0 : -0.06), halo = doux(0.5, 0.63, q), coeur = doux(0.575, 0.66, q + (f - 0.5) * 0.09);
  c = teinte(c, [160, 128, 98], halo * 0.55); c = teinte(c, teinte([168, 92, 44], [104, 58, 34], doux(0.4, 0.7, m)), coeur * 0.88);
  ro = mel(ro, 0.82, Math.max(halo * 0.5, coeur)); me = mel(me, 0.12, Math.max(halo * 0.4, coeur));
  if (flanc) { // agrafe : pli rabattu, un bord noir, l'autre clair
    const n = pres(s, -2.7, 0.9) + pres(s, 2.8, 0.5) * 0.35; c = teinte(c, [48, 42, 38], borne(n) * 0.85); ro = mel(ro, 0.8, borne(n)); me = mel(me, 0.3, borne(n));
    c = teinte(c, [206, 205, 200], pres(s, -1.4, 0.8) * 0.35);
  }
  if (dehors && (y <= 6 || y >= H - 6) && r > R - 3) { const n = pres(y, 6.4, 1) + pres(y, H - 6.2, 1); c = teinte(c, [70, 58, 48], borne(n) * 0.6); c = teinte(c, [206, 208, 208], borne(pres(y, H, 3) + pres(y, 1, 1.5)) * 0.6 * (1 - coeur)); }
  if (r < R - 1.5 && y > H - 22) { // anneau : métal poli par le couvercle, graisse au fond de la gorge
    c = teinte(c, [196, 199, 202], 0.6 * (1 - coeur)); ro = mel(ro, 0.26, 0.6 * (1 - coeur));
    const gr = pres(y, H - 10.5, 3.2) * doux(0.42, 0.6, m) * 0.9; c = teinte(c, [150, 138, 104], gr); ro = mel(ro, 0.4, gr); me = mel(me, 0, gr);
  }
  if (!dehors && r > R - 2 && y < H - 7) { const w = doux(H - 9, NIVEAU + 3, y + (m - 0.5) * 16); c = teinte(c, teinte(HUILE, CREME, doux(0.45, 0.65, m)), w * 0.92); ro = mel(ro, 0.3, w); me = mel(me, 0, w); }
  return [c[0] * (0.95 + 0.1 * f), c[1] * (0.95 + 0.1 * f), c[2] * (0.95 + 0.1 * f), ro, me];
}
/** 1. Bidon : fond rentré, sertis roulés, flanc un peu cabossé, anneau à gorge, oreilles d'anse. */
function bidon(seg = 192) {
  const flanc = Array.from({ length: 21 }, (_, i) => [R - TOLE / 2, 7.5 + (H - 15.5) * (i / 20)]);
  const axe = conges([[0, FOND], [R - 4.2, FOND, 1.2], [R - 4.2, 0.6, 1.2], [R + 1.2, 0.6, 1.6], [R + 1.2, 4.8, 1], ...flanc, [R + 1.2, H - 5, 1], [R + 1.2, H - 0.4, 1.7], [R - 2.6, H - 0.4, 1.2], [R - 3, H - 5.6, 0.8], [R - 5, H - 6, 0.8], [R - 6.4, H - 10.2, 1], [R - 8.4, H - 10.2, 1], [R - 9.6, H - 4, 0.8], [R - 10.8, H - 3.8, 0.6], [R - 10.9, H - 7]], 4);
  const pas = (a, r, y) => {
    if (r < R - 2 || y < 7 || y > H - 7) return r;
    const k = doux(7, 22, y) * doux(H - 7, H - 22, y), s = Math.abs(ecart(a, AGRAFE)) * R;
    return r + (fbm(Math.sin(a) * 82, y, Math.cos(a) * 82, 0.022, 2) - 0.5) * 1.5 * k + 0.4 * doux(3.4, 2.4, s);
  };
  const dehors = tour(peau(axe, TOLE / 2), cuire('bidon-dehors', (p) => ferBlanc(p, true), { w: 1536, h: 1024, fini: 'machined', reglages: { stretch: 2, fine: 0.02 } }), { seg, rayon: pas, pli: 0.7 });
  const dedans = tour(peau(axe, -TOLE / 2).reverse(), cuire('bidon-dedans', (p) => ferBlanc(p, false), { w: 768, h: 512, fini: 'machined', reglages: { stretch: 2, fine: 0.02 } }), { seg, rayon: pas, pli: 0.7 });
  const mO = cuire('bidon-oreille', (p) => { const m = fbm(p.x, p.y, p.z, 0.5, 3); return [...teinte([134, 78, 46], [150, 142, 132], doux(0.45, 0.7, m)), 0.75, mel(0.15, 0.75, doux(0.45, 0.7, m))]; }, { w: 128, h: 64 });
  const oreilles = [1, -1].map((s) => {
    const o = tour(conges([[OREILLE.r, -0.8], [OREILLE.r, 0.6, 0.5], [6.4, 1.2, 1], [5.8, 5.6, 0.8], [4.8, OREILLE.saillie, 0.8], [2.3, OREILLE.saillie, 0.5], [2.1, 2], [0, 1.8]]), mO, { seg: 40 });
    o.rotation.z = -s * Math.PI / 2; o.position.set(s * (R - 0.1) * MM, OREILLE.y * MM, 0); return o;
  });
  const g = G(dehors, dedans, oreilles);
  g.userData.hasInterior = true;
  return g;
}

// ------------------------------------------------------------------ graisse
/** Dessus de la graisse : { h (mm), p (0 = huile jaune lisse, 1 = pâte crème brassée) } au point (x, z). */
function dessus(x, z) {
  const s = x * ca - z * sa, t = x * sa + z * ca; // repère du pinceau : s vers le manche, t vers l'observateur
  const r = Math.hypot(x, z), ond = (fbm(x, 0, z, 0.05, 3) - 0.5) * 15, fin = fbm(s * 0.4, 9, t, 0.13, 2) - 0.5;
  const s0 = ORIGINE.x * ca - ORIGINE.z * sa, haut = ORIGINE.y + (s - s0) * (sp / cp) - NIVEAU; // axe du pinceau au-dessus du niveau
  const w = 11 + 25 * doux(-62, -8, s) + 3 * doux(10, 40, s), bord = Math.abs(t + ond * 0.5) / w;
  const p = doux(1.12, 0.86, bord + fin * 0.25) * doux(-66, -52, s + ond) * doux(76, 60, s);
  // Recouvre les soies de 2 mm, puis s'abaisse contre la virole qui en sort.
  const cible = Math.max(5 + 2.5 * fin, haut + 7.5 + 3 * fin) - 3.5 * doux(28, 48, s) - 13 * doux(52, 70, s);
  let h = 1.6 * p + (cible - 1.6) * doux(1.02, 0.66, bord) * p;
  // Plis feuilletés laissés par le pinceau, crêtes qui suivent sa course.
  const pli = (t * 0.085 + s * 0.012 + fbm(s, 3, t, 0.03, 2) * 3.2) % 1, dent = pli < 0.7 ? doux(0, 0.7, pli) : doux(1, 0.7, pli);
  h += p * (dent * 2.4 + fin * 2.2) * (0.35 + 0.65 * doux(0.1, 0.7, bord));
  // Sillon et bourrelet ambré derrière (trace du dernier brassage), ondulation lente, ménisque.
  h += 1.8 * Math.exp(-(((t + 34 - s * 0.1) / 2.4) ** 2)) * doux(-46, -30, s) * doux(58, 40, s) - 1.0 * Math.exp(-(((t + 40 - s * 0.1) / 4) ** 2)) * doux(-46, -30, s);
  h += (fbm(x, 40, z, 0.03, 2) - 0.5) * 2.4 + 2.2 * doux(R - 9, R - 0.8, r) + 0.35 * Math.sin(r * 0.42 + 2.5 * fbm(x, 60, z, 0.03, 2) * 4) * (1 - p);
  return { h, p, dent: dent * p, s, t };
}
let mGraisse = null;
/** Matière de la graisse, à plat sur le dessus : pâte crème satinée, huile jaune brillante, creux plus ambrés. */
function matGraisse() {
  if (mGraisse) return mGraisse;
  const n = 512, c = new Uint8Array(n * n * 4), o = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n * 2 - 1) * R, z = ((j + 0.5) / n * 2 - 1) * R, { p, dent, s, t } = dessus(x, z), g = fbm(x, 5, z, 0.05, 4), m = fbm(x, 9, z, 0.3, 3), e = (j * n + i) * 4;
    let q = teinte(teinte([204, 190, 138], [184, 163, 104], doux(0.35, 0.65, g)), teinte([232, 222, 188], [212, 196, 150], borne(0.55 - dent * 0.6 + m * 0.5)), p);
    q = teinte(q, [186, 130, 58], Math.exp(-(((t + 34 - s * 0.1) / 3) ** 2)) * doux(-46, -30, s) * doux(58, 40, s) * 0.6);
    q = teinte(q, [96, 88, 76], doux(0.7, 0.86, m) * p * 0.5 + doux(46, 62, s) * p * doux(0.42, 0.65, m) * 0.6); // un peu de crasse, noir de la virole
    c[e] = q[0]; c[e + 1] = q[1]; c[e + 2] = q[2]; c[e + 3] = 255;
    o[e] = 255; o[e + 1] = 255 * mel(0.14, 0.42 + 0.15 * m, p); o[e + 2] = 0; o[e + 3] = 255;
  }
  mGraisse = matiereTextures('graisse-filets', c, o, n, n, 'plastic', { fine: 0.012, wave: 0.004, env: 1.25, tint: 0.02 }, { clearcoat: 0.35, clearcoatRoughness: 0.18, specularIntensity: 0.9 });
  return mGraisse;
}
const pate = () => unie('graisse-bavure', 0xded0a2, { rug: 0.36, fini: 'plastic', clearcoat: 0.3, clearcoatRoughness: 0.2 });
/** 2. Graisse : dessus modelé, flanc et dessous contre la tôle, bavures sur l'anneau devant le pinceau. */
function graisse(SEG = 224, ANN = 92) {
  const rG = R - 1.3, pos = [], uv = [], idx = [], P = (r, a, y) => { const x = r * Math.sin(a), z = r * Math.cos(a); pos.push(x * MM, y * MM, z * MM); uv.push((x / R + 1) / 2, (z / R + 1) / 2); };
  const N = ANN + 3, W = SEG + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j <= SEG; j++) {
    const a = (j / SEG) * TAU, r = i <= ANN ? rG * Math.pow(i / ANN, 0.85) : i === ANN + 1 ? rG : 0;
    P(r, a, i <= ANN ? NIVEAU + dessus(r * Math.sin(a), r * Math.cos(a)).h : FOND + 0.6);
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; if (i > 0) idx.push(a, c, b); if (i < N - 2) idx.push(b, c, d); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
  g = creaseNormals(g, 0.9);
  const m = new THREE.Mesh(g, matGraisse()); m.userData.noEdges = true;
  // Bavures : traits de pâte raclés au bord du bidon, qui passent l'anneau et coulent un peu dehors.
  const rnd = alea(12), traits = [];
  const rim = [[R - 9.8, H - 3], [R - 7.4, H - 6.5], [R - 5.2, H - 5], [R - 2.4, H + 0.4], [R + 1.2, H + 0.5], [R + 2.1, H - 2.4]];
  for (let k = 0; k < 9; k++) {
    const a = (-14 + k * 2.6 + rnd() * 2.6) * RAD, cr = 0.4 + 0.65 * rnd(), l = 2 + 9 * rnd() * rnd(), de = Math.floor(rnd() * 3.6), pli = (rnd() - 0.5) * 0.05;
    const pts = [...rim.slice(de), [R + 2 - 0.2, H - 3 - l * 0.4], [R + 0.7, H - 4 - l]].map(([r, y], i) => { const b = a + pli * i / 3; return new THREE.Vector3(r * Math.cos(b) * MM, y * MM, -r * Math.sin(b) * MM); });
    const g2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 22, 1, 8), q = g2.attributes.position, cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    for (let i = 0; i <= 22; i++) { const o = cv.getPointAt(i / 22), e = cr * MM * Math.sqrt(borne(Math.min(i, 22 - i) / 2.2 + 0.02)) * (0.7 + 0.6 * bruit(i * 0.6, k, 2)); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; q.setXYZ(n, o.x + (q.getX(n) - o.x) * e, o.y + (q.getY(n) - o.y) * e, o.z + (q.getZ(n) - o.z) * e); } }
    g2.computeVertexNormals(); traits.push(g2);
  }
  const b = new THREE.Mesh(mergeGeometries(traits, false), pate()); b.userData.noEdges = true;
  const o = G(m, b); o.userData.hasInterior = true;
  return o;
}

// ------------------------------------------------------------------ pinceau
/** Section superelliptique : demi-largeur l, demi-épaisseur e, exposant n. */
const sup = (l, e, n) => (a) => (Math.abs(Math.sin(a) / l) ** n + Math.abs(Math.cos(a) / e) ** n) ** (-1 / n);
/** 3. Pinceau : soies, virole, manche. Repère : Y vers le bout du manche, Z vers le dessus, 0 au bout des soies. */
function pinceau() {
  const y1 = PIN.soies, y2 = y1 + PIN.virole, y3 = LONG, pas = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [1, mel(a, b, i / n)]);
  const soies = tour([[0, 1], ...pas(1, y1, 16), [0, y1]], cuire('pinceau-soies', (p) => { const f = fbm(p.a * 60, p.y * 0.05, 2, 0.6, 3), m = fbm(p.a * 9, p.y, 4, 0.14, 3); return [...teinte([58, 48, 40], CREME, borne(doux(0.35, 0.6, m) + f * 0.3)), 0.6, 0]; }, { w: 512, h: 128, fini: 'rubber' }),
    { seg: 96, rayon: (a, r, y) => sup(25 * mel(0.93, 1, doux(0, 25, y)), 5.5 * mel(0.35, 1, doux(0, 24, y)), 5)(a) + (bruit(a * 40, y * 0.06, 1) - 0.5) * 0.9 });
  const pv = conges([[0, y1 - 1], [1, y1 - 1], [1, y1 + 5], [0.93, y1 + 6.2, 1], [1, y1 + 7.4], [1, y2 - 7.4], [0.93, y2 - 6.2, 1], [1, y2 - 5], [1, y2], [0, y2]], 3);
  const virole = tour(pv, cuire('pinceau-virole', (p) => { const m = fbm(p.a * 12, p.y, 7, 0.2, 4), n = fbm(p.a * 12, p.y, 30, 0.12, 3); const s = doux(0.4, 0.66, n) * 0.75; return [...teinte(teinte([112, 106, 98], [72, 65, 60], doux(0.35, 0.65, m)), CREME, s * 0.9), mel(0.5, 0.35, s), 0.75 * (1 - s)]; }, { w: 384, h: 128 }),
    { seg: 96, rayon: (a, r) => r * sup(26, 6.5, 6)(a) });
  // Manche : gorge à la virole, ventre, bout arrondi ; ovale de 19 × 13 mm.
  const d = (y) => mel(1.12, 1, doux(0, 26, y)) - 0.1 * Math.exp(-(((y - 6) / 5) ** 2)) - 0.07 * doux(95, 180, y);
  const pm = [[0, y2 - 0.1]]; for (let i = 0; i <= 44; i++) { const y = (PIN.manche - 2.5) * (i / 44); pm.push([d(y), y2 + y]); }
  pm.push([d(184) * 0.95, y3 - 1.2], [d(184) * 0.84, y3 - 0.3], [d(184) * 0.7, y3], [0, y3]);
  const manche = tour(pm, cuire('pinceau-manche', (p) => {
    const y = p.y - y2, a = ecart(p.a, 0), g = fbm(p.a * 4, y * 0.35, 3, 0.12, 4), m = fbm(p.a * 6, y, 8, 0.3, 4), veine = fbm(p.a * 14, y * 0.05, 6, 0.5, 3);
    let c = teinte([186, 98, 60], [140, 66, 42], doux(0.3, 0.7, g * 0.6 + veine * 0.4)), ro = 0.42;
    const use = doux(0.66, 0.74, m) * 0.8; c = teinte(c, [112, 74, 52], use); // peinture écaillée, bois sali
    // Bande blanche : étiquette sur le dessus, bords un peu mangés ; bout trempé dans le blanc.
    const lar = doux(1.62, 1.5, Math.abs(a - 0.25) + (m - 0.5) * 0.35), bl = doux(PIN.bande[0] - 0.4, PIN.bande[0] + 0.4, y + (m - 0.5) * 1.5) * doux(PIN.bande[1] + 0.4, PIN.bande[1] - 0.4, y + (m - 0.5) * 1.5) * lar;
    c = teinte(c, teinte([232, 226, 206], [196, 186, 160], doux(0.45, 0.75, g)), bl * 0.96); ro = mel(ro, 0.6, bl);
    const bt = doux(PIN.manche - PIN.bout - 0.8, PIN.manche - PIN.bout + 0.4, y + (m - 0.5) * 3); c = teinte(c, [224, 224, 218], bt); ro = mel(ro, 0.55, bt);
    // Pâte : manchette grise à la virole, traces de doigts en virgules sur le premier tiers.
    const gr = doux(9, 2, y + (g - 0.5) * 12), vir = doux(0.16, 0.05, Math.abs(fbm(p.a * 5, y, 11, 0.13, 2) - 0.56) * 4) * doux(62, 30, y) * doux(0.42, 0.55, g);
    c = teinte(c, [98, 82, 68], gr * 0.75); c = teinte(c, [234, 224, 194], borne(vir)); ro = mel(ro, 0.35, borne(vir));
    return [...c, ro, 0];
  }, { w: 384, h: 1024, fini: 'plastic', reglages: { fine: 0.02, tint: 0.03 }, params: { clearcoat: 0.2, clearcoatRoughness: 0.35 } }),
  { seg: 72, pli: 0.8, rayon: (a, r) => r * sup(PIN.l / 2, PIN.e / 2, 2.35)(a) });
  return G(soies, virole, manche);
}
/** Pinceau posé : manche appuyé sur le serti, tête dans la graisse. */
function pose() {
  const p = pinceau(), Y = DIR, X = new THREE.Vector3(sa, 0, ca), Z = new THREE.Vector3().crossVectors(X, Y);
  p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); p.position.copy(ORIGINE).multiplyScalar(MM);
  return p;
}

// ------------------------------------------------------------------ assemblage
export function P01(api) {
  api.part('1', bidon(), [0, 0, 0], { labelAt: [0, H * 0.45 * MM, R * MM] });
  api.part('2', graisse(), [0, 0.17, 0], { labelAt: [-R * 0.55 * MM, (NIVEAU + 2) * MM, R * 0.2 * MM] });
  api.part('3', pose(), [0.1, 0.3, -0.045], { labelAt: [0, (PIN.soies + PIN.virole + 70) * MM, 7 * MM] });
  return { view: { dir: [0.3, 0.6, 0.85], section: { axis: 'z', pos: 0.5 } } };
}
/** Bidon, graisse et pinceau assemblés, allégés, pour un décor (même nom et mêmes options que l'ancien modèle). */
export function ensemble({ seg = 64, SEG = 64, ANN = 30 } = {}) {
  const g = G(bidon(seg), graisse(SEG, ANN), pose());
  g.name = 'graisse-a-filets';
  return g;
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'deux photos du bidon fournies par le client (P01) et page de cotes P02' };
