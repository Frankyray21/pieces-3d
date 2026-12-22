// Niveau à degrés à fiole pivotante, refait à neuf par Opus 5.6 d'après les deux photos du client (P01 de près, P03 collé
// au poteau du rack) et la planche de cotes P02. Relevé et écarts : RELEVE.md.
//
// Contrat avec le panneau « Mesurer un angle » (src/ui/features/niveau-degres.js) : cotes fonctionnelles, réglage du
// tambour, place de la bulle et lecture viennent de src/models/niveau-a-degres/index.js ; les pièces mobiles portent
// userData.mobile ('tambour', 'fiole', 'molette') et la fiole userData.bulle.
//
// Repère (mm) : x le long de la règle de base depuis le bout du cadran, y depuis la face de mesure, z = 0 au milieu de
// l'épaisseur, cadran vers +z. Modèle en mètres.
import * as THREE from 'three';
import { L, H, T, CADRAN, TAMBOUR, FIOLE, MOLETTE, PENTES, graduation, bulle, placerBulle, niveler } from '../../models/niveau-a-degres/index.js';
import { outil as matiere, avecPatine, preparer } from '../../models/patine-outils.js';
import { withFinish } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';

const MM = 0.001, RAD = Math.PI / 180, ZF = T / 2;
const P = (x, y, z) => [x * MM, y * MM, z * MM];

// ------------------------------------------------------------------ cotes propres à ce modèle (mm)
/** Règles d'aluminium : elles s'arrêtent avant les coins, qui sont en ABS noir (les deux photos). */
const REGLE = { ep: 8.5, base: [8.6, 221.5], bout: [8.6, 104], rainures: [1.5, 2.7, 3.9], creux: 0.5 };
const AIMANT = { large: 6, ep: 1.5, retrait: 0.2 };
/** Cerclage du couvercle : biseau blanc translucide, de 49,6 à 54 mm de rayon, méplat au ras de la règle de base. */
const CERCLE = { r: 54, large: 4.4, plat: 9.1 };
/** Trou de main (photo redressée) : large au cadran, il finit en rond et mord un peu vers la règle de base. */
const TROU = { x0: 131, y0: 38, coin: [13, 11], rond: [196, 45, 17.5], pente: 0.4 };
const MARQUE = { x0: 128, x1: 180, y0: 14.5, y1: 27.5, r: 2.4 };

// ------------------------------------------------------------------ matières
const divers = new Map();
const une = (nom, f) => { if (!divers.has(nom)) { const m = f(); m.name = nom; divers.set(nom, m); } return divers.get(nom); };
const abs = () => matiere('nivn-abs', 'plastic', { color: 0x2a2c2f, roughness: 0.48 }, 'plastic', { env: 1.5, tint: 0.02, tache: 0.15 },
  { arete: 0.0003, eclats: 0, eraflures: 0.4, poussiere: 0.03, crasse: 0, f: 16, fond: 0x5c5e61, fondMetal: 0, fondRugosite: 0.6, terre: 0x8d8674 });
const absLisse = () => matiere('nivn-abs-lisse', 'plastic', { color: 0x17181a, roughness: 0.3 }, 'plastic', { env: 1.9 },
  { arete: 0.0002, eclats: 0, eraflures: 0.25, poussiere: 0.12, crasse: 0, f: 20, fond: 0x4a4c50, fondMetal: 0 });
const alu = () => matiere('nivn-alu', 'steel', { color: 0xe6e7e6, roughness: 0.42, metalness: 0.72 }, 'machined', null,
  { arete: 0.0001, eclats: 0, eraflures: 0.25, poussiere: 0.05, crasse: 0.35, f: 14, fond: 0xf0f0ee, fondMetal: 0.8 });
const bleu = () => matiere('nivn-bleu', 'plastic', { color: 0x1764c4, roughness: 0.4 }, 'plastic', { env: 1.3 },
  { arete: 0.0002, eclats: 0, eraflures: 0.3, poussiere: 0.2, crasse: 0.55, f: 20, fond: 0x5a92d6, fondMetal: 0, terre: 0xa79b80 });
const aimantNoir = () => une('nivn-aimant', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x2b2a29, roughness: 0.8 }), 'rubber'));
const rouge = () => une('nivn-rouge', () => new THREE.MeshStandardMaterial({ color: 0xd9201c, emissive: 0x4a0604, emissiveIntensity: 0.5, roughness: 0.45 }));
const trait = () => une('nivn-trait', () => new THREE.MeshStandardMaterial({ color: 0x0c0f0a, roughness: 0.5 }));
const liquide = () => une('nivn-liquide', () => new THREE.MeshPhysicalMaterial({
  color: 0x86b93a, emissive: 0x2a4a08, emissiveIntensity: 0.5, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.78, depthWrite: false }));
const air = () => une('nivn-air', () => new THREE.MeshPhysicalMaterial({ color: 0xf4fbd8, emissive: 0xdcedaa, emissiveIntensity: 0.55, roughness: 0.08, clearcoat: 1 }));
const glace = () => une('nivn-glace', () => new THREE.MeshPhysicalMaterial({
  color: 0xf2f6f6, roughness: 0.06, transparent: true, opacity: 0.12, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04 }));
const cercleClair = () => une('nivn-cercle', () => new THREE.MeshPhysicalMaterial({
  color: 0xe4e6dd, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12 }));
const chant = () => une('nivn-chant', () => new THREE.MeshStandardMaterial({ color: 0xe2e3dc, roughness: 0.55 }));

// ------------------------------------------------------------------ images (absentes hors navigateur)
function toile(l, h, dessine) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  dessine(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Hasard rejouable. */
const suite = (g) => () => { g = (g * 16807) % 2147483647; return g / 2147483647; };

const R_IMAGE = 51; // demi-côté de l'image du cadran (mm)
/** Cadran imprimé : degrés aux 2° vers le dedans, pente en pouces par pied vers le dehors, PLUMB aux 90, ANGLE / PITCH. */
function imageCadran(g, N) {
  const k = N / (2 * R_IMAGE), encre = '#3a3d40', A = CADRAN.rArc;
  g.fillStyle = '#ecede6';
  g.fillRect(0, 0, N, N);
  // Un peu de saleté : voile inégal, plus marqué sous le cerclage, et poussière fine.
  const v = g.createRadialGradient(N / 2, N / 2, 40 * k, N / 2, N / 2, 51 * k);
  v.addColorStop(0, 'rgba(120,112,84,0)'); v.addColorStop(1, 'rgba(120,112,84,0.3)');
  g.fillStyle = v; g.fillRect(0, 0, N, N);
  const al = suite(4711);
  for (let i = 0; i < 40; i++) {
    const x = al() * N, y = al() * N, r = (3 + al() * 9) * k, t = g.createRadialGradient(x, y, 0, x, y, r);
    t.addColorStop(0, `rgba(130,124,104,${0.03 + al() * 0.06})`); t.addColorStop(1, 'rgba(130,124,104,0)');
    g.fillStyle = t; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(105,92,66,${0.15 + al() * 0.35})`; g.beginPath(); g.arc(al() * N, al() * N, (0.05 + al() * 0.13) * k, 0, 7); g.fill(); }
  g.translate(N / 2, N / 2);
  const pt = (r, b) => [r * Math.cos(b * RAD) * k, -r * Math.sin(b * RAD) * k];
  const ligne = (b, r0, r1, e, c = encre) => { g.strokeStyle = c; g.lineWidth = e * k; g.beginPath(); g.moveTo(...pt(r0, b)); g.lineTo(...pt(r1, b)); g.stroke(); };
  const texte = (s, b, r, haut, { c = encre, dehors = true, gras = 400, serre = 0.8 } = {}) => {
    g.save();
    g.translate(...pt(r, b));
    g.rotate((90 - b) * RAD + (dehors ? 0 : Math.PI));
    g.scale(serre, 1);
    g.fillStyle = c;
    g.font = `${gras} ${haut * 1.38 * k}px Arial, Helvetica, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, 0, 0);
    g.restore();
  };
  const MOTS = 236;
  g.strokeStyle = encre; g.lineWidth = 0.18 * k;
  g.beginPath(); g.arc(0, 0, A * k, 0, 7); g.stroke();
  for (let b = 0; b < 360; b += 2) {
    if (Math.abs(b - MOTS) < 5) continue;
    const dix = Math.round(graduation(b)) % 10 === 0;
    ligne(b, A, A - (dix ? 2 : 1.25), dix ? 0.17 : 0.12);
  }
  for (let b = 0; b < 360; b += 10) {
    const q = Math.round(graduation(b));
    texte(String(q), b, CADRAN.rChiffres, 2.7, { c: q === 90 ? '#c0303a' : encre });
  }
  const lus = [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 20, 30, 40];
  for (const zero of [90, 270]) for (const s of [-1, 1]) for (const p of PENTES) {
    const b = zero + (s * Math.atan(p / 12)) / RAD;
    if (Math.abs(b - MOTS) < 5) continue;
    const lu = lus.includes(p);
    ligne(b, A, A + (lu ? 3.6 : 2.1), 0.11);
    if (lu) texte(String(p), b, 45.2, 1.55);
  }
  for (const b of [0, 180]) { ligne(b, A, A + 3.4, 0.16); texte('PLUMB', b, 45.4, 2.1); }
  texte('ANGLE', MOTS, A - 1.4, 1.55, { dehors: false });
  texte('PITCH', MOTS, A + 1.5, 1.55, { dehors: false });
}
/** Logo argenté usé : seules les lettres lues sur la photo (« Ta », « SLA ») ; la suite, illisible, reste en traces. */
function imageMarque(g, l, h) {
  const k = h / (MARQUE.y1 - MARQUE.y0);
  g.clearRect(0, 0, l, h);
  g.strokeStyle = g.fillStyle = '#a3a6a5';
  g.lineWidth = 0.55 * k;
  g.beginPath(); g.roundRect(0.4 * k, 0.4 * k, l - 0.8 * k, h - 0.8 * k, MARQUE.r * k); g.stroke();
  g.font = `700 ${5 * k}px Arial, sans-serif`; g.textBaseline = 'middle';
  g.fillText('Ta', 3 * k, h * 0.3);
  g.font = `800 ${6 * k}px Arial, sans-serif`;
  g.fillText('SLA', 3 * k, h * 0.7);
  const al = suite(97);
  // Suite des deux mots, usée jusqu'à n'être plus lisible : bas de lettres et frottis.
  for (let i = 0; i < 26; i++) {
    const haut = i % 2, x = (13 + haut * 4 + Math.floor(i / 2) * 2.4) * k, y = h * (haut ? 0.7 : 0.3), t = (haut ? 2.1 : 1.6) * k;
    g.globalAlpha = 0.12 + al() * 0.3; g.lineWidth = (0.5 + al() * 0.5) * k;
    g.beginPath(); g.moveTo(x, y + t); g.lineTo(x + (al() - 0.3) * k, y + t * (1 - 2 * al())); g.stroke();
  }
  g.globalAlpha = 1;
  // Écailles : le vernis est parti par endroits.
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 150; i++) { g.beginPath(); g.arc(al() * l, al() * h, (0.1 + al() * 0.35) * k, 0, 7); g.fill(); }
}
const face = () => une('nivn-cadran', () => { const map = toile(2048, 2048, imageCadran); return new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0xecede6, map, roughness: 0.55 }); });
const marque = () => une('nivn-marque', () => { const map = toile(832, 208, imageMarque); return new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0x9a9d9c, map, transparent: true, roughness: 0.4, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); });

// ------------------------------------------------------------------ contours (mm)
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** Polygone aux coins arrondis : sommets [x, y, r]. */
function conges(S, n = 9) {
  return S.flatMap(([x, y, r = 0], i) => {
    if (!r) return [[x, y]];
    const v = new THREE.Vector2(x, y), a = new THREE.Vector2(...S.at(i - 1)).sub(v), b = new THREE.Vector2(...S[(i + 1) % S.length]).sub(v);
    a.normalize(); b.normalize();
    const d = r / Math.tan(Math.acos(a.dot(b)) / 2), c = a.clone().add(b).normalize().multiplyScalar(Math.hypot(r, d)).add(v);
    const a0 = Math.atan2(y + a.y * d - c.y, x + a.x * d - c.x);
    let da = Math.atan2(y + b.y * d - c.y, x + b.x * d - c.x) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return Array.from({ length: n + 1 }, (_, k) => [c.x + r * Math.cos(a0 + (da * k) / n), c.y + r * Math.sin(a0 + (da * k) / n)]);
  });
}
/** Disque du cadran (centre à l'origine) coupé par un méplat à la hauteur y de l'outil. */
function meplat(r, y, n = 120) {
  const a = Math.asin(Math.max(-1, (y - CADRAN.y) / r)) / RAD;
  return arc(0, 0, r, a, 180 - a, n);
}
function contourTrou() {
  const [cx, cy, r] = TROU.rond, p = TROU.pente, a = Math.atan(1 / p) / RAD; // tangente du côté du haut
  const haut = (x) => cy + r * Math.hypot(1, p) - p * (x - cx);
  const bas = 180 + Math.asin((cy - TROU.y0) / r) / RAD; // le rond quitte le côté du bas
  const xb = cx + r * Math.cos(bas * RAD), yb = cy + r * Math.sin(bas * RAD);
  const suite = bas + 34, ps = [cx + r * Math.cos(suite * RAD), cy + r * Math.sin(suite * RAD)];
  // côté du bas → raccord doux → rond (sens trigonométrique) → côté en pente → coins du côté du cadran
  const raccord = conges([[xb - 14, TROU.y0], [xb + 1, yb, 9], ps]).slice(1, -1);
  const coins = conges([[xb - 14, TROU.y0], [cx, haut(cx)], [TROU.x0, haut(TROU.x0), TROU.coin[0]], [TROU.x0, TROU.y0, TROU.coin[1]]]).slice(2);
  return [...raccord, ...arc(cx, cy, r, suite - 360, a, 34), ...coins];
}
/** Extrusion à arêtes arrondies (b, mm), centrée sur l'épaisseur e. */
function plein(pts, e, m, { trous = [], b = 0, n = 3 } = {}) {
  const f = (l) => l.map(([x, y]) => new THREE.Vector2(x * MM, y * MM));
  const s = new THREE.Shape(f(pts));
  for (const t of trous) s.holes.push(new THREE.Path(f(t)));
  const g = new THREE.ExtrudeGeometry(s, { depth: (e - 2 * b) * MM, bevelEnabled: b > 0, bevelSize: b * MM, bevelThickness: b * MM, bevelOffset: -b * MM, bevelSegments: n, curveSegments: 1 });
  g.translate(0, 0, (-(e - 2 * b) / 2) * MM);
  return new THREE.Mesh(creaseNormals(g, 0.62), m);
}
/** Image à plat sur un contour. */
function aplat(pts, trous, m, uvDe) {
  const f = (l) => l.map(([x, y]) => new THREE.Vector2(x * MM, y * MM));
  const s = new THREE.Shape(f(pts));
  for (const t of trous) s.holes.push(new THREE.Path(f(t)));
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, ...uvDe(p.getX(i) / MM, p.getY(i) / MM));
  return new THREE.Mesh(g, m);
}

// ------------------------------------------------------------------ pièces
/** Rainures d'une face : creux en V, en deux points par bord. */
const rainure = (s, v, c) => [[s * ZF, v - 0.3], [s * (ZF - c), v - 0.08], [s * (ZF - c), v + 0.08], [s * ZF, v + 0.3]];
/** Section d'une règle : u en travers (z), v depuis la face de mesure ; logement d'aimant au besoin. */
function section(aimant) {
  const R = REGLE.rainures, a = AIMANT.large / 2, ch = 0.35;
  return [[-ZF + ch, 0], ...(aimant ? [[-a, 0], [-a, AIMANT.ep], [a, AIMANT.ep], [a, 0]] : []), [ZF - ch, 0], [ZF, ch], ...R.flatMap((v) => rainure(1, v, REGLE.creux)),
    [ZF, REGLE.ep - 0.2], [ZF - 0.2, REGLE.ep], [-ZF + 0.2, REGLE.ep], [-ZF, REGLE.ep - 0.2], ...R.flatMap((v) => rainure(-1, v, REGLE.creux)).reverse(), [-ZF, ch]];
}
/** Profil (section u, v) tiré de t0 à t1 le long de x (base) ou de y (bout). */
function regle(t0, t1, axe, aimant, m) {
  const o = plein(section(aimant), t1 - t0, m), V = (...a) => new THREE.Vector3(...a);
  // creaseNormals adoucirait les rainures : angle serré
  o.geometry = creaseNormals(o.geometry, 0.2);
  o.quaternion.setFromRotationMatrix(axe === 'x' ? new THREE.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)) : new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  const c = ((t0 + t1) / 2) * MM;
  o.position.set(axe === 'x' ? c : 0, axe === 'x' ? 0 : c, 0);
  return o;
}

/** 1 : boîtier d'ABS, percé de part en part au tambour (P03 : on voit les tiges au travers) et au trou de main ; coins des règles. */
function boitier(S) {
  const e = REGLE.ep, g = S.group(), m = abs();
  const contour = conges([[e, e], [L - 0.4, e], [L - 0.4, 70.5, 23], [151, 98.2, 7], [139, H, 5], [0.4, H, 6], [0.4, REGLE.bout[1] + 0.2], [e, REGLE.bout[1] + 0.2]]);
  g.add(plein(contour, T, m, { b: 1.1, trous: [arc(CADRAN.x, CADRAN.y, TAMBOUR.rExt + 0.4, 0, 355, 71).reverse(), contourTrou().reverse()] }));
  // Coins noirs au bout des règles, rainurés comme elles : du côté du cadran, les rainures tournent d'équerre.
  g.add(regle(0.2, REGLE.base[0] - 0.05, 'x', false, m), regle(REGLE.base[1] + 0.05, L - 0.2, 'x', false, m));
  const c = REGLE.rainures;
  for (const s of [-1, 1]) for (const v of c) g.add(S.box(0.3 * MM, (e - v) * MM, 0.12 * MM, alu(), { pos: P(v, (e + v) / 2, s * (ZF + 0.02)) }));
  const q = MARQUE;
  const logo = aplat([[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]], [], marque(), (x, y) => [(x - q.x0) / (q.x1 - q.x0), (y - q.y0) / (q.y1 - q.y0)]);
  logo.position.z = (ZF + 0.06) * MM;
  g.add(logo);
  return g;
}
const regleBase = (S) => S.group(regle(...REGLE.base, 'x', true, alu()));
const regleBout = (S) => S.group(regle(...REGLE.bout, 'y', false, alu()));
function aimant(S) {
  const h = AIMANT.ep - AIMANT.retrait, [a, b] = REGLE.base;
  return S.group(S.box((b - a) * MM, h * MM, (AIMANT.large - 0.2) * MM, aimantNoir(), { pos: P((a + b) / 2, AIMANT.retrait + h / 2, 0) }));
}
/** 4 : plaque imprimée (origine au centre du cadran, sur la face du boîtier). */
function cadran(S) {
  const dehors = meplat(CERCLE.r - 2, CERCLE.plat + 2), trou = arc(0, 0, CADRAN.rTrou, 0, 355, 71).reverse();
  const f = aplat(dehors, [trou], face(), (x, y) => [x / (2 * R_IMAGE) + 0.5, y / (2 * R_IMAGE) + 0.5]);
  f.position.z = (CADRAN.epPlaque + 0.02) * MM;
  const corps = plein(dehors, CADRAN.epPlaque, chant(), { trous: [trou] });
  corps.position.z = (CADRAN.epPlaque / 2) * MM;
  return S.group(corps, f);
}
/** 5 : couvercle : glace, cerclage clair en biseau (P01), bord du dedans. */
function couvercle(S) {
  const k = CADRAN.couvercle, h = k.jour + k.ep, r = CERCLE.r, l = CERCLE.large;
  const g = S.group();
  const vitre = plein(meplat(r - l + 0.3, CERCLE.plat + l - 0.3), 1.2, glace(), { trous: [arc(0, 0, k.rTrou, 0, 355, 71).reverse()] });
  vitre.position.z = (h - 0.7) * MM;
  // Cerclage : profil en quatre lignes (pied, épaule, plat, gorge du dedans) tendu entre contours homothétiques à méplat.
  const profil = [[0, 0], [0, h - 1.6], [0.5, h - 0.6], [1.5, h - 0.05], [2.7, h - 0.05], [3.4, h - 0.7], [l, h - 1.5], [l, CADRAN.epPlaque]];
  const n = 160, pos = [], idx = [];
  for (const [d, z] of profil) for (const [x, y] of (() => { const a = meplat(r - d, CERCLE.plat + d, n); return [...a, a[0]]; })()) pos.push(x * MM, y * MM, z * MM);
  const w = n + 2;
  for (let i = 0; i < profil.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  let c = new THREE.BufferGeometry();
  c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  c.setIndex(idx);
  c = creaseNormals(c, 0.45);
  c.userData.edgeAngle = 80;
  g.add(vitre, new THREE.Mesh(c, cercleClair()));
  return g;
}
/** 6 : tambour : bague noire ouverte de part en part, collerette, aiguille rouge (vers +y au repos). */
function tambour(S) {
  const t = TAMBOUR, a = t.aiguille, z1 = t.saillie, z0 = -T + 0.3;
  const prof = [[t.rInt, z0 + 0.8], [t.rInt + 0.8, z0], [t.rExt - 0.4, z0], [t.rExt, z0 + 0.4], [t.rExt, z1 - 0.5], [t.rExt - 0.4, z1], [t.rExt - 1.3, z1], [t.rExt - 1.5, z1 - 0.7], [t.rInt + 0.9, z1 - 0.7], [t.rInt, z1 - 2], [t.rInt, z0 + 0.8]];
  const g = S.group(S.lathe(prof.map(([r, z]) => [r * MM, z * MM]), absLisse(), { axis: 'z', seg: 96 }));
  g.add(S.ring((t.rExt + 0.35) * MM, (t.rExt - 0.2) * MM, 0.5 * MM, absLisse(), { axis: 'z', seg: 96, pos: P(0, 0, CADRAN.epPlaque + 0.4) }));
  g.add(S.box(a.large * MM, (a.a - a.de) * MM, a.ep * MM, rouge(), { pos: P(0, (a.de + a.a) / 2, CADRAN.epPlaque + 0.5) }));
  return g;
}
/** 7 : fiole : tube vert, traits, embouts noirs à épaulement portés par la bague ; bulle déplacée par le panneau. */
function fiole(S) {
  const f = FIOLE, r = f.d / 2, d = f.embout.d / 2, x0 = f.vue / 2, x1 = TAMBOUR.rInt + 0.2, g = S.group();
  g.add(S.cyl(r * MM, (f.vue + 3) * MM, liquide(), { axis: 'x', seg: 48 }));
  for (const s of [-1, 1]) {
    for (const x of f.traits) g.add(S.torus(r * MM, 0.2 * MM, trait(), { axis: 'x', pos: P(s * x, 0, 0) }));
    // Embout : lèvre sur le verre, corps, fond un peu plus étroit vers la bague.
    const e = S.lathe([[r + 0.05, x0 + 1.5], [r + 0.05, x0], [d - 0.5, x0], [d, x0 + 0.5], [d, x1 - 4.2], [d - 0.35, x1 - 3.9], [d - 0.35, x1], [0, x1]].map(([a, b]) => [a * MM, b * MM]), absLisse(), { axis: s > 0 ? 'x' : '-x', seg: 48 });
    g.add(e);
  }
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), air());
  b.scale.set((f.bulle.long / 2) * MM, (f.bulle.haut / 2) * MM, (f.bulle.large / 2) * MM);
  b.name = 'bulle';
  g.add(b);
  g.userData.bulle = b;
  placerBulle(b, bulle([0, 1, 0], 0));
  return g;
}
/** 8 : molette bleue : jupe crantée en biais, dessus bombé rayé, pastille du centre à fente (P01). */
function molette(S) {
  const r = MOLETTE.d / 2, h = MOLETTE.saillie, dents = 26, nt = dents * 10;
  // [rayon, z, profondeur du cran, décalage en biais (rad)]
  const prof = [[r - 0.6, 0.2, 0.7, 0], [r, 0.9, 1.1, 0.01], [r, h - 3.4, 1.1, 0.07], [r - 0.5, h - 2.2, 1, 0.1], [r - 1.6, h - 1.2, 0.75, 0.14], [r - 3.4, h - 0.5, 0.35, 0.19], [r - 5.6, h - 0.25, 0.12, 0.25], [r - 6.2, h - 0.25, 0, 0.27], [r - 6.4, h - 0.9, 0, 0.27], [r - 6.9, h - 0.9, 0, 0.27], [r - 7.2, h - 0.35, 0, 0.27], [2, h - 0.1, 0, 0], [0.01, h - 0.1, 0, 0]];
  const pos = [], idx = [];
  for (const [rr, z, c, d] of prof) for (let j = 0; j <= nt; j++) {
    const a = (j / nt) * 2 * Math.PI, f = (((j % 10) + 0.5) / 10 - 0.5) * 2, creux = Math.abs(f) > 0.68 ? 1 : 0; // cran étroit entre deux dents bombées
    const q = rr - c * (creux + 0.14 * f * f), b = a + d;
    pos.push(q * Math.cos(b) * MM, q * Math.sin(b) * MM, (z - (creux && c ? c * 0.35 : 0)) * MM);
  }
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, w = nt + 1; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g = creaseNormals(g, 0.6);
  g.userData.edgeAngle = 80;
  return S.group(new THREE.Mesh(g, bleu()), S.box(1.3 * MM, 8.6 * MM, 0.3 * MM, absLisse(), { pos: P(0, 0, h) }));
}

// ------------------------------------------------------------------ assemblage
function pieces(S) {
  const c = CADRAN, k = c.couvercle, pol = (r, a, z) => ({ labelAt: P(r * Math.cos(a * RAD), r * Math.sin(a * RAD), z) });
  const pose = (o, x, y, z, nom) => { o.position.set(x * MM, y * MM, z * MM); if (nom) o.userData.mobile = nom; return o; };
  return [
    { ref: '1', obj: boitier(S), eclate: [0, 0, 0], options: { labelAt: P(30, 113, ZF) } },
    { ref: '2', obj: regleBase(S), eclate: [0, -0.03, 0] },
    { ref: '3', obj: regleBout(S), eclate: [-0.03, 0, 0] },
    { ref: '9', obj: aimant(S), eclate: [0, -0.055, 0] },
    { ref: '4', obj: pose(cadran(S), c.x, c.y, ZF), eclate: [0, 0, 0.03], options: pol(43, 135, k.jour + k.ep + 0.3) },
    { ref: '5', obj: pose(couvercle(S), c.x, c.y, ZF), eclate: [0, 0, 0.095], options: pol(CERCLE.r - 2, 35, k.jour + k.ep) },
    { ref: '6', obj: pose(tambour(S), c.x, c.y, ZF, 'tambour'), eclate: [0, 0, 0.06], options: pol(30, -90, TAMBOUR.saillie) },
    { ref: '7', obj: pose(fiole(S), c.x, c.y, ZF - FIOLE.recul, 'fiole'), eclate: [0, 0, 0.14], options: pol(21, 0, FIOLE.embout.d / 2) },
    { ref: '8', obj: pose(molette(S), MOLETTE.x, MOLETTE.y, ZF, 'molette'), eclate: [0, 0.02, 0.05] },
  ];
}
export function P01(api) {
  for (const p of pieces(api.S)) api.part(p.ref, p.obj, p.eclate, p.options);
  return { view: { dir: [0.35, 0.3, 1], section: { axis: 'x', pos: CADRAN.x / L } } };
}
/** L'outil entier en un objet, pour une autre scène (rack à tiges, étape 5) ; niveler(objet) le règle une fois posé. */
export function outil(S) {
  const g = S.group();
  for (const p of pieces(S)) g.add(preparer(p.obj));
  return g;
}
export { niveler };

export const refonte = { date: '2026-12-22', sources: 'deux photos du client et planche de cotes (P01 à P03)' };
export default { P01: avecPatine(P01) };
