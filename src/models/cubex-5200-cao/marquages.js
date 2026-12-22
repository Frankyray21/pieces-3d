// Marquages et petites pièces de façade de la 5200, relevés sur les photos de la machine et sur la feuille F09, posés sur la
// géométrie du modèle CAO : cadrans blancs, leviers des deux bancs et leurs étiquettes, cadre et serrures des portes de
// boîtes, écussons, façade du coffret arrière, boyaux imprimés. Aucun numéro de série ni nom de lieu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { decal } from '../lp12-4845/decals.js';
import { peau } from './peau.js';

const ici = typeof document !== 'undefined', PI = Math.PI, cache = new Map();
const pose = (o, [x, y, z], [rx, ry, rz] = [0, 0, 0]) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const groupe = (...l) => { const g = new THREE.Group(); g.add(...l.filter(Boolean)); return g; };

/** Feuille mince dessinée (largeur w, hauteur h, en m), face vers +Z ; hors navigateur : plaque unie. */
function feuille(nom, w, h, dessine, { px = 2400, fond = 'blanc', brillant = 0.3, rond = false } = {}) {
  const g = rond ? new THREE.CircleGeometry(w / 2, 30) : new THREE.PlaneGeometry(w, h);
  if (!ici) return new THREE.Mesh(g, peau(fond));
  if (!cache.has(nom)) {
    const cv = document.createElement('canvas'), W = (cv.width = Math.min(1024, Math.round(w * px))), H = (cv.height = Math.round((W * h) / w));
    dessine(cv.getContext('2d'), W, H);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.55, metalness: 0, clearcoat: brillant, clearcoatRoughness: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = `marquage-${nom}`;
    cache.set(nom, m);
  }
  const m = new THREE.Mesh(g, cache.get(nom));
  m.userData.decal = true; m.userData.noEdges = true;
  return m;
}
const graine = (s) => () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
/** Voile de poussière et petites taches sur un dessin. */
function salir(c, W, H, k, s) {
  const r = graine(s);
  for (let i = 0; i < 26 * k; i++) { const x = r() * W, y = r() * H, R = (0.06 + 0.2 * r()) * W, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(120,108,88,${0.05 + 0.09 * r()})`); g.addColorStop(1, 'rgba(120,108,88,0)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, W, H); }
  for (let i = 0; i < 90 * k; i++) { c.fillStyle = `rgba(70,58,44,${0.12 + 0.3 * r()})`; const a = 0.6 + 2.2 * r(); c.fillRect(r() * W, r() * H, a, a); }
  c.globalCompositeOperation = 'source-over';
}
const POL = 'Arial, Helvetica, sans-serif';

// ---------------------------------------------------------------- tableau des cadrans (F13 ; photo de la pompe)
// De haut en bas : manomètres 10 à 15 de la feuille F13, avec leur étendue (PSI).
const MANOS = [['PUMP #2', 4000], ['PUMP #1', 4000], ['HYDRAULIC', 600], ['DRILL AIR', 600], ['AIR MINE', 300], ['COMP. OIL', 300]];
/** Cadran d'un manomètre : fond blanc, échelle noire dehors, rouge dedans, aiguille au repos. */
const cadran = (k, max) => feuille(`cadran${k}`, 0.0592, 0.0592, (c, W, H) => {
  const R = W / 2; c.translate(R, R); c.fillStyle = '#efeee8'; c.beginPath(); c.arc(0, 0, R, 0, 2 * PI); c.fill();
  const an = (u) => (0.75 + 1.5 * u) * PI;
  for (let i = 0; i <= 50; i++) { const a = an(i / 50), g = i % 5 === 0; c.strokeStyle = '#1a1a1a'; c.lineWidth = R * (g ? 0.028 : 0.014); c.beginPath(); c.moveTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); c.lineTo(Math.cos(a) * R * (g ? 0.75 : 0.81), Math.sin(a) * R * (g ? 0.75 : 0.81)); c.stroke(); }
  c.strokeStyle = '#b3282b'; c.lineWidth = R * 0.02; c.beginPath(); c.arc(0, 0, R * 0.5, an(0), an(1)); c.stroke();
  for (let i = 0; i <= 20; i++) { const a = an(i / 20); c.lineWidth = R * 0.018; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); c.lineTo(Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${R * 0.13}px ${POL}`;
  for (let i = 0; i <= 5; i++) { const a = an(i / 5); c.fillStyle = '#1a1a1a'; c.fillText(String((i * max) / 5), Math.cos(a) * R * 0.65, Math.sin(a) * R * 0.65); }
  c.fillStyle = '#b3282b'; c.fillText('PSI', 0, R * 0.36); c.fillStyle = '#1a1a1a'; c.font = `700 ${R * 0.1}px ${POL}`; c.fillText('bar', 0, R * 0.52);
  c.save(); c.rotate(an(0.015 + 0.02 * (k % 3))); c.fillStyle = '#151515'; c.beginPath(); c.moveTo(-R * 0.22, -R * 0.03); c.lineTo(R * 0.72, -R * 0.008); c.lineTo(R * 0.72, R * 0.008); c.lineTo(-R * 0.22, R * 0.03); c.fill(); c.beginPath(); c.arc(0, 0, R * 0.085, 0, 2 * PI); c.fill(); c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0); salir(c, W, H, 0.5, 11 + k);
}, { px: 4300, rond: true, brillant: 1 });
export function cadrans() {
  return MANOS.flatMap(([nom, max], i) => { const y = 1.4563 - 0.08892 * i; return [pose(cadran(i, max), [0.4023, y, 0.4853]), pose(etiquette(nom, 0.052, 0.012), [0.4765, y, 0.4858])]; });
}

// ---------------------------------------------------------------- bancs de distributeurs (F09, 14 à 20 ; photo du banc)
export const LACET = 0.48; // les plaques et les boîtes du modèle CAO regardent l'avant de 27,5 degrés
const LEVIERS = ['FEED', 'SLIP PLATE', 'AIR', 'CENTRALIZER', 'WATER PUMP', 'FAST FEED', 'ROTATION'];
const etiquette = (t, w = 0.078, h = 0.0145) => feuille(`et-${t}`, w, h, (c, W, H) => {
  c.fillStyle = '#e9e7de'; c.fillRect(0, 0, W, H); c.strokeStyle = '#20201f'; c.lineWidth = H * 0.05; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
  c.fillStyle = '#161616'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${H * 0.62}px ${POL}`; c.fillText(t, W / 2, H * 0.54, W * 0.76);
  for (const x of [0.055, 0.945]) { c.fillStyle = '#55524c'; c.beginPath(); c.arc(W * x, H / 2, H * 0.17, 0, 2 * PI); c.fill(); }
  salir(c, W, H, 0.6, t.length * 97 + 5);
}, { px: 5200 });
/** Sept leviers d'un banc (tige zinguée, poignée noire) sortant des lumières de la plaque ; étiquettes sur le banc de forage. */
export function leviers(banc) {
  const [u, n] = banc ? [-0.8235, 0.352] : [-1.2745, 0.103], tiges = [], poignees = [], g = new THREE.Group(), M = new THREE.Matrix4(), E = new THREE.Euler();
  const profil = [[0, 0], [0.0095, 0.001], [0.0125, 0.011], [0.0142, 0.045], [0.0162, 0.086], [0.0146, 0.097], [0.008, 0.101], [0, 0.102]].map(([x, y]) => new THREE.Vector2(x, y));
  for (let i = 0; i < 7; i++) {
    const y = 1.042 + 0.048 * i, a = PI / 2 + (banc ? (i < 2 ? 0.2 : 0.4) : 0.3) + 0.07 * Math.sin(i * 2.3 + (banc ? 0 : 1)), l = 0.05 * Math.sin(i * 1.7 + 1);
    M.makeRotationFromEuler(E.set(a, 0, l, 'ZXY')).setPosition(u, y, n - 0.03);
    tiges.push(new THREE.CylinderGeometry(0.005, 0.005, 0.155, 8).translate(0, 0.0775, 0).applyMatrix4(M), new THREE.CylinderGeometry(0.0095, 0.0095, 0.02, 12).translate(0, 0.01, 0).applyMatrix4(M));
    poignees.push(new THREE.LatheGeometry(profil, 14).translate(0, 0.142, 0).applyMatrix4(M));
    if (banc) g.add(pose(etiquette(LEVIERS[i]), [u, y + 0.024, n + 0.0012]));
  }
  if (!cache.has(`lev${+banc}`)) cache.set(`lev${+banc}`, [tiges, poignees].map((l) => mergeGeometries(l.map((x) => x.toNonIndexed()))));
  const [a, b] = cache.get(`lev${+banc}`);
  g.add(new THREE.Mesh(a, peau('boulon')), new THREE.Mesh(b, peau('noir')));
  g.rotation.y = LACET;
  return g;
}

// ---------------------------------------------------------------- boîtes de jonction (F09, 9 et 10)
/** Serrure à clé d'une porte (quart de tour). */
const serrure = (x, y) => {
  const g = mergeGeometries([new THREE.CylinderGeometry(0.0125, 0.0135, 0.004, 22).rotateX(PI / 2).translate(0, 0, 0.002).toNonIndexed(), new THREE.CylinderGeometry(0.0085, 0.0085, 0.0025, 18).rotateX(PI / 2).translate(0, 0, 0.0048).toNonIndexed(), new THREE.BoxGeometry(0.0035, 0.013, 0.003).translate(0, 0, 0.0065).toNonIndexed()]);
  return pose(new THREE.Mesh(g, peau('phosphate')), [x, y, 0]);
};
/** Porte : liseré noir, écusson, serrures ; pictogramme engrenage et clé sur la boîte de préparation. */
export function porte(api, [x, z], prep) {
  const g = groupe(feuille(`porte${+prep}`, 0.246, 0.274, (c, W, H) => {
    c.strokeStyle = '#1b1b1b'; c.lineWidth = W * 0.009; const m = W * 0.045, r = W * 0.03; c.beginPath(); c.roundRect(m, m, W - 2 * m, H - 2 * m, r); c.stroke();
    if (prep) { // engrenage et clé
      const X = W * 0.5, Y = H * 0.83, R = W * 0.05; c.fillStyle = '#1b1b1b'; c.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * 2 * PI, q = i % 4 < 2 ? R : R * 0.76; c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(X, Y, R * 0.4, 0, 2 * PI); c.fill(); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#1b1b1b'; c.lineWidth = R * 0.42; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + R * 0.5, Y + R * 0.4); c.lineTo(X + R * 1.7, Y + R * 1.5); c.stroke();
    }
  }, { px: 2600 }), pose(decal(api, 'roger', 0.17), [0, 0.004, 0.0008]), serrure(0, 0.098), prep ? null : serrure(0, -0.098));
  g.children[0].renderOrder = 1;
  const h = 0.0797; // demi-profondeur de la boîte jusqu'à la porte
  g.position.set(x + Math.sin(LACET) * h, 1.2053, z + Math.cos(LACET) * h);
  g.rotation.y = LACET;
  return g;
}

// ---------------------------------------------------------------- cuve d'huile de marteau et coffret arrière (photos)
export function cuveHuile(api) {
  return groupe(pose(decal(api, 'roger', 0.225), [-2.155, 1.3, 0.6884]), pose(feuille('huile', 0.056, 0.05, (c, W, H) => {
    c.fillStyle = '#e8e6de'; c.fillRect(0, 0, W, H); c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${H * 0.2}px ${POL}`; c.fillText('ROCK DRILL', W / 2, H * 0.36, W * 0.86); c.fillText('OIL', W / 2, H * 0.62); salir(c, W, H, 0.6, 77);
  }, { px: 5200 }), [-2.297, 1.468, 0.6884]));
}
/** Façade du coffret électrique arrière : tôle blanche, écusson, écran, sélecteurs noirs et voyants. */
export function facade(api) {
  const w = 0.3, h = 0.66, g = groupe(feuille('facade', w, h, (c, W, H) => {
    c.fillStyle = '#d8d7cf'; c.beginPath(); c.roundRect(0, 0, W, H, W * 0.03); c.fill(); c.strokeStyle = '#1c1c1c'; c.lineWidth = W * 0.008; c.beginPath(); c.roundRect(W * 0.035, W * 0.035, W * 0.93, H - W * 0.07, W * 0.03); c.stroke();
    c.fillStyle = '#17191b'; c.beginPath(); c.roundRect(W * 0.3, H * 0.24, W * 0.4, H * 0.13, W * 0.02); c.fill(); c.fillStyle = '#3d5561'; c.fillRect(W * 0.335, H * 0.255, W * 0.33, H * 0.1);
    for (const [x, y] of BOUTONS) { c.fillStyle = '#26282a'; c.fillRect(W * (x - 0.075), H * (1 - y) - W * 0.145, W * 0.15, W * 0.034); }
    salir(c, W, H, 1.6, 31);
  }, { px: 1700 }), pose(decal(api, 'roger', 0.13), [0, 0.262, 0.001]));
  const b = [], v = [];
  for (const [x, y] of BOUTONS) b.push(new THREE.CylinderGeometry(0.0135, 0.015, 0.006, 20).rotateX(PI / 2).translate((x - 0.5) * w, (y - 0.5) * h, 0.003).toNonIndexed(), new THREE.BoxGeometry(0.007, 0.024, 0.013).rotateZ(0.6).translate((x - 0.5) * w, (y - 0.5) * h, 0.011).toNonIndexed());
  for (const x of [0.62, 0.71, 0.8]) v.push(new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 16).rotateX(PI / 2).translate((x - 0.5) * w, -0.4 * h, 0.0035).toNonIndexed());
  g.add(new THREE.Mesh(mergeGeometries(b), peau('noir')), new THREE.Mesh(mergeGeometries(v), peau('voyant')));
  return pose(g, [-2.2984, 1.146, -0.02], [0, -PI / 2, 0]);
}
const BOUTONS = [[0.3, 0.55], [0.7, 0.55], [0.2, 0.38], [0.4, 0.38], [0.6, 0.38], [0.8, 0.38], [0.2, 0.22], [0.4, 0.22]];

// ---------------------------------------------------------------- boyaux imprimés (photos des bancs et des pompes)
const TX = 0.62;
const SORTES = {
  vert: { fond: '#2f3130', bande: '#2c8a63', mots: ['448 BAR (6500 PSI)    1/2"  12,7 mm', '100R16S    1/2"    EN 857 2SC'], encre: '#dfe9e2' },
  jaune: { fond: '#262727', mots: ['4SH    1.00"    DN 25    MAX WP 38 MPa', '4SH    DN 25'], encre: '#dcb52f' },
  troisQuarts: { fond: '#262727', mots: ['3/4"    DN 19', '3/4"    DN 19'], encre: '#dcb52f' }, // grosseur de la nomenclature
  noir: { fond: '#333433', mots: ['', ''], encre: '#777' },
  gris: { fond: '#3a3936', mots: ['', ''], encre: '#777' },
};
/** Caoutchouc d'un boyau : bande et marquage du fabricant, traces de main, poussière de roc par plages. */
export function gaineImprimee(sorte) {
  const nom = `boyau-${sorte}`;
  if (cache.has(nom)) return cache.get(nom);
  const k = SORTES[sorte], m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0, specularIntensity: 0.6, clearcoat: 0.14, clearcoatRoughness: 0.45, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  m.name = nom; cache.set(nom, m);
  if (!ici) { m.color.set(k.fond); return m; }
  const W = 1024, H = 128, cv = document.createElement('canvas'), c = cv.getContext('2d'), r = graine(nom.length * 131 + nom.charCodeAt(7)); cv.width = W; cv.height = H;
  c.fillStyle = k.fond; c.fillRect(0, 0, W, H);
  for (let x = -H; x < W; x += 6) { c.strokeStyle = 'rgba(0,0,0,0.09)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 30, H); c.stroke(); }
  if (k.bande) for (const [x, l] of [[20, 430], [545, 420]]) { c.fillStyle = k.bande; c.fillRect(x, H * 0.43, l, H * 0.14); }
  c.fillStyle = k.encre; c.textBaseline = 'middle'; c.font = `700 ${H * (k.bande ? 0.125 : 0.19)}px ${POL}`; k.mots.forEach((t, i) => t && c.fillText(t, i ? 565 : 40, H * 0.505));
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, R = 24 + r() * 100, f = r() < 0.68; for (const dx of [-W, 0, W]) { const g = c.createRadialGradient(x + dx, y, 1, x + dx, y, R); g.addColorStop(0, f ? `rgba(150,142,126,${0.04 + r() * 0.16})` : `rgba(12,12,11,${0.06 + r() * 0.24})`); g.addColorStop(1, 'rgba(110,104,92,0)'); c.fillStyle = g; c.fillRect(x + dx - R, y - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 220; i++) { c.fillStyle = r() < 0.6 ? `rgba(176,168,150,${0.05 + r() * 0.2})` : `rgba(8,8,8,${0.1 + r() * 0.25})`; c.fillRect(r() * W, r() * H, 4 + r() * 40, 0.6 + r() * 1.4); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  m.map = t; m.bumpMap = t; m.bumpScale = 0.6;
  return m;
}
/** Marquage à l'échelle le long du boyau, tourné vers l'extérieur de la machine au milieu du boyau, décalé d'un boyau à l'autre. */
export function enrouler(m, rang) {
  const q = m.geometry.parameters, L = q.path.getLength(), uv = m.geometry.attributes.uv, N = m.geometry.attributes.normal, P = m.geometry.attributes.position, a = (rang * 0.618) % 1;
  const R = q.radialSegments, i0 = Math.round(q.tubularSegments / 2) * (R + 1), x = P.getX(i0) > 1.2 ? 0.7 : 0, z = Math.sign(P.getZ(i0)) || 1;
  let mieux = -9, v0 = 0;
  for (let j = 0; j < R; j++) { const d = N.getX(i0 + j) * x + N.getY(i0 + j) * 0.45 + N.getZ(i0 + j) * z; if (d > mieux) { mieux = d; v0 = uv.getY(i0 + j); } }
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / TX + a, uv.getY(i) + 0.495 - v0 + 0.06 * Math.sin(rang));
  return m;
}
/** Sorte d'un boyau d'après son circuit et sa grosseur : le marquage dit la même grosseur que la nomenclature (descBoyau). */
export const sorteDe = (t, i) => {
  if (/aspiration|air|eau/.test(t.cat || '')) return 'gris';
  if (t.r === 0.016) return 'jaune';
  if (t.r === 0.013) return 'troisQuarts';
  return t.r === 0.011 && i % 4 !== 3 ? 'vert' : 'noir';
};
