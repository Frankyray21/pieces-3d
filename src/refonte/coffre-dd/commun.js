// Matières, cotes et autocollant du coffre à outils ITH refait à neuf (mètres, Y vers le haut).
import { THREE, PI, matiere } from '../_racks/coffre.js';
import { patine } from '../../models/patine-outils.js';
import { peindre } from './peinture.js';
import { affiner, etat, peinture } from '../core-knocker/atelier.js';
import { cordonAngle, enCordon } from '../core-knocker/cordon.js';
import { fus } from '../_racks/coffre.js';

export const IN = 0.0254;
// --- dessin 087 (M.R.I. inc., juin 2011) ---
export const W = 48 * IN, D = 39.5 * IN;
export const Y0 = 4 * IN; // dessous de la caisse, posée sur les tubes 4 × 4 × 1/4
export const H = Y0 + 54 * IN; // dessus
export const YK = Y0 + 21 * IN; // haut du devant
export const ZT = -D / 2 + 20 * IN; // bord avant du dessus
export const T = 0.125 * IN; // tôle : épaisseur supposée
export const TP = 0.1875 * IN; // tôle des portes : environ 3/16 po sur la photo du coffre ouvert
export const TILT = Math.atan2(D / 2 - ZT, H - YK); // pente des portes, comptée de la verticale
export const L = Math.hypot(D / 2 - ZT, H - YK); // 38 5/8 po le long de la pente
export const ZB = -D / 2 + T; // face intérieure du derrière

// Rouge des photos (surexposées ; relevé à l'ombre du devant et du côté) : brique un peu terni, peinture d'atelier peu lustrée.
const LAQUE = { roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.52 };
const ROUGE_PHOTO = 0x9e2623;
export const ROUGE = peindre(matiere('red', { color: ROUGE_PHOTO, ...LAQUE }, 'paint', { fine: 0.004, wave: 0.002, rough: 0.06, tint: 0.015, craie: 0, large: 0 }), { voile: 0.008, grain: 1, bas: 0.75 });
// Cordons : même peinture, un peu plus chargée et plus sombre dans les écailles, pour qu'ils se lisent.
export const SOUDURE = peindre(matiere('red', { color: 0x8a201d, ...LAQUE, roughness: 0.4 }, 'paint', { fine: 0.01, wave: 0.003, rough: 0.1, tint: 0.04, craie: 0, large: 0 }), { voile: 0, grain: 0.6, bas: 0.8, arete: 0 });
// Pièces rapportées (plat du joint, pentures, poignées, barre, patins) : même peinture, avec l'état d'usure de chaque sommet
// (core-knocker/atelier.js) : acier nu aux contacts, crasse au pied des cordons.
const USE = { f: 24, arete: 0.0005, poussiere: 0.26, grain: 0.01, raies: 0.14, rouille: 0.12, nu: 0xa09e9b, nuMetal: 0.8, nuRug: 0.38 };
export const PIECE = () => peinture('coffre-piece', ROUGE_PHOTO, USE, LAQUE);
export const PLATINE = () => peinture('coffre-plat', 0x92211f, { ...USE, arete: 0.0008 }, { ...LAQUE, roughness: 0.46, clearcoat: 0.36 }); // plat laminé : à peine plus sombre, plus lisse que la tôle
export const PATIN = () => peinture('coffre-patin', 0x741b19, { ...USE, poussiere: 0.2 }, { ...LAQUE, clearcoat: 0.15 }); // sous la caisse : terni, encrassé
export const CORDON = () => peinture('coffre-cordon', 0x8f2320, { ...USE, arete: 0, raies: 0 }, { ...LAQUE, roughness: 0.55 });
/** Fond les maillages de o et pose l'état des pièces rapportées : pas(x, y, z, l) la finesse, f(p, n) l'état ; tout en pouces, repère de o. */
export function user(o, pas, f) {
  const g = fus(o), M = [PIECE(), PLATINE(), PATIN()];
  for (const m of g.children) if (M.includes(m.material)) m.geometry = etat(affiner(m.geometry, (x, y, z, l) => pas(x / IN, y / IN, z / IN, l / IN) * IN), f, IN);
  return g;
}
/** Fige la place des maillages de o dans leur géométrie : l'usure vient d'un bruit calculé au lieu du point, deux pièces pareilles ne doivent pas porter les mêmes éclats. */
export function cuire(o) {
  const r = new THREE.Group(), g = new THREE.Group();
  r.add(o); r.updateMatrixWorld(true);
  o.traverse((m) => { if (!m.isMesh) return; const n = new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material); n.name = m.name; Object.assign(n.userData, m.userData); g.add(n); });
  return g;
}
export const pres = (d, l) => Math.exp(-Math.max(0, d) / l);
/** Cordon droit de p0 à p1 (pouces) dans l'angle de deux faces : u et v sortent du coin le long de l'une et de l'autre. */
export function filet(p0, p1, u, v, jambe, o = {}) {
  const q = (t, a, b) => p0.map((c, i) => c + (p1[i] - c) * t + u[i] * a + v[i] * b), long = Math.hypot(...p0.map((c, i) => p1[i] - c));
  return enCordon(cordonAngle((t, k) => ({ c: q(t, 0, 0), a: q(t, jambe * k, 0), b: q(t, 0, jambe * k) }), { long, jambe, ferme: false, pas: 0.8, creux: 0.05, bombe: 0.12, sale: 0.25, dos: 0.34, leger: true, graine: p0[0] * 1.3 + p0[1] * 0.7 + p0[2], ...o }), CORDON());
}
/** Cordon d'arête de p0 à p1 (pouces) : il coiffe le coin de deux tôles de normales n1 et n2, d'une face à l'autre. */
export function arete(p0, p1, n1, n2, jambe, o = {}) {
  const q = (t, a, b) => p0.map((c, i) => c + (p1[i] - c) * t - n1[i] * a - n2[i] * b), long = Math.hypot(...p0.map((c, i) => p1[i] - c));
  return enCordon(cordonAngle((t, k) => ({ c: q(t, jambe, jambe), a: q(t, 0, jambe * k), b: q(t, jambe * k, 0) }), { long, jambe, ferme: false, pas: 0.9, creux: 0.055, bombe: 0.83, sale: 0.2, pied: 0.7, dos: 0.36, leger: true, graine: p0[0] + p0[1] * 0.37 + p0[2] * 0.11, ...o }), CORDON());
}
export const JOUR = matiere('jour', { color: 0x2a1210, roughness: 0.9 }, 'paint', { fine: 0.004, tint: 0.02, craie: 0, large: 0 }); // fente dans l'ombre
// Petites pièces soudées montrées seules : même rouge, patine à l'échelle de la main.
export const ROUGE_P = patine(matiere('red', { color: ROUGE_PHOTO, ...LAQUE }, 'paint', { fine: 0.024, tint: 0.07, craie: 0.12 }),
  { arete: 0.0003, eclats: 0, eraflures: 0.35, poussiere: 0.22, crasse: 0.2, f: 7, fond: 0x7d7069 });
// Dedans : blanc cassé, éclairé un peu de lui-même (les parois claires se renvoient la lumière).
const PB = { color: 0xb0aea6, emissive: 0x706e68, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 };
const blanc = () => peindre(matiere('white', PB, 'paint', { fine: 0.004, wave: 0.002, rough: 0.06, tint: 0.015, craie: 0, large: 0 }), { voile: 0.006, grain: 0.45, bas: 0.5, arete: 0.0005, fond: 0x6d655c });
export const BLANC = blanc();
export const BLANC_M = blanc(); // meuble du dedans : tablettes, divisions, tiroir, panier
export const ACIER = patine(matiere('forge', { color: 0x4a4b4d, metalness: 0.6, roughness: 0.5 }, 'cast', { fine: 0.05, env: 1.5 }), { arete: 0.0012, eclats: 0.25, eraflures: 0.5, poussiere: 0.25, crasse: 0.3, f: 9, fond: 0xb9b7b2, fondMetal: 0.9, fondRugosite: 0.32 });
export const FRAPPE = patine(matiere('acierFrappe', { color: 0xaaa9a6, metalness: 0.9, roughness: 0.36 }, 'machined', { tint: 0.08 }), { arete: 0, eclats: 0, eraflures: 0.6, poussiere: 0.15, crasse: 0.3, f: 14 });
export const MANCHE = matiere('mancheHickory', { color: 0xc09a68, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'woodPlaned', { grain: 0.24 });

// --- autocollant Machines Roger, redessiné d'après la photo du coffre fermé et le cartouche du dessin 0102803 ---
export const LOGO = { l: 20 * IN, h: 8.6 * IN };
const U = 1000, V = 430; // unités du tracé
/** Contour à gradins, coins arrondis, rentré de e. */
export function contourLogo(e = 0) {
  const g = 200, d = 800, y1 = 78, y2 = 352, c = 52 - e * 0.6, p = 14;
  const out = [], arc = (cx, cy, r, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * PI / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  arc(g + e + p, e + p, p, PI); arc(d - e - p, e + p, p, -PI / 2); out.push([d - e, y1 + e]);
  arc(U - e - c, y1 + e + c, c, -PI / 2); arc(U - e - c, y2 - e - c, c, 0); out.push([d - e, y2 - e]);
  arc(d - e - p, V - e - p, p, 0); arc(g + e + p, V - e - p, p, PI / 2); out.push([g + e, y2 - e]);
  arc(e + c, y2 - e - c, c, PI / 2); arc(e + c, y1 + e + c, c, PI); out.push([g + e, y1 + e]);
  return out;
}
const R = 'M12,128 L160,128 Q213,128 213,176 Q213,216 168,232 L235,312 L160,312 Q100,272 98,217 L124,215 Q141,213 141,196 Q141,178 124,178 L88,178 L88,312 L12,312 Z';
const G = 'M452,156 Q492,118 562,118 Q612,118 648,130 L648,190 Q606,182 572,183 Q532,186 532,224 Q533,262 568,265 L568,217 L648,217 L648,297 Q610,318 560,318 Q490,318 452,276 Q480,218 452,156 Z';
const E = 'M675,128 L846,128 L846,178 L762,178 L762,208 L836,208 L836,237 L762,237 L762,266 L846,266 L846,312 L675,312 Z';
function dessine() {
  const k = 2.4, c = document.createElement('canvas'); c.width = U * k; c.height = V * k;
  const x = c.getContext('2d'); x.scale(k, k);
  const trace = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); };
  const deg = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([s, v]) => g.addColorStop(s, v)); return g; };
  x.fillStyle = '#c3c6c3'; x.fillRect(0, 0, U, V);
  trace(contourLogo(13)); x.fillStyle = deg(78, 352, [[0, '#6f7473'], [0.16, '#8a8f8f'], [0.45, '#d9dddd'], [0.62, '#cfd3d3'], [0.88, '#868b8a'], [1, '#666b69']]); x.fill();
  x.save(); trace(contourLogo(13)); x.clip();
  x.fillStyle = deg(0, 88, [[0, '#2b2e2e'], [1, '#4b5152']]); x.fillRect(190, 0, 620, 86);
  x.fillStyle = deg(344, 430, [[0, '#4d5250'], [1, '#30332f']]); x.fillRect(190, 344, 620, 90);
  x.fillStyle = '#23272a'; x.fillRect(190, 86, 620, 2.5); x.fillRect(190, 341.5, 620, 2.5);
  x.restore();
  const mot = (t, y, h, x0, x1, gras) => { // lettres une à une, pour tenir la largeur
    x.font = `${gras} ${h}px "Segoe UI", "Open Sans", "DejaVu Sans", Arial, sans-serif`; x.textBaseline = 'middle';
    const l = [...t].map((s) => x.measureText(s).width), e = (x1 - x0 - l.reduce((a, b) => a + b, 0)) / (t.length - 1);
    let q = x0; [...t].forEach((s, i) => { x.fillText(s, q, y); q += l[i] + e; });
  };
  x.fillStyle = '#e8ebea'; mot('MACHINES', 52, 58, 238, 762, 500); mot('INTERNATIONAL', 382, 43, 238, 762, 400);
  x.save(); x.translate(38, 215); x.scale(0.862, 1.06); x.translate(-12, -219);
  x.fillStyle = '#26221f';
  x.fill(new Path2D(R)); x.fill(new Path2D(G)); x.fill(new Path2D(E)); x.translate(852, 0); x.fill(new Path2D(R));
  x.restore();
  const o = (cx, cy, a, b, f) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 2 * PI); x.fillStyle = f; x.fill(); };
  const X = (p) => 38 + (p - 12) * 0.862, Y = (p) => 215 + (p - 219) * 1.06;
  o(X(332), Y(221), 110, 110, '#d9dddc'); o(X(332), Y(221), 102, 102, '#c0202c');
  for (const [a, b] of [[270, 249], [335, 220], [400, 190]]) o(X(a), Y(b), 27, 27, '#eceeed');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}
// Tôles de 3 mm : une plaque du dedans vue presque par la tranche (divisions, tablettes, joues) a une profondeur si pentue
// que l'arrondi de calcul la faisait percer la tôle rouge du dos en fins traits clairs. Son décalage suit donc la pente ; la
// face intérieure des tôles rouges, elle, reste à moins de 3 mm (sinon les pièces du dehors traversent).
for (const m of [ROUGE, SOUDURE, BLANC]) { m.polygonOffsetFactor = 0; m.polygonOffsetUnits = 2; }
BLANC_M.polygonOffsetFactor = 2; BLANC_M.polygonOffsetUnits = 6;
/** Autocollant posé sur le plan XY, centré, face vers +Z. */
export function autocollant() {
  const k = LOGO.l / U, sh = new THREE.Shape(contourLogo().map(([x, y]) => new THREE.Vector2((x - U / 2) * k, (V / 2 - y) * k)).reverse());
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0003, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / LOGO.l + 0.5, p.getY(i) / (V * k) + 0.5);
  const m = matiere('logo', { color: 0xffffff, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25, ...(typeof document === 'undefined' ? {} : { map: dessine() }) }, 'paint', { tint: 0.05, craie: 0.02, large: 0 });
  m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  return new THREE.Mesh(g, m);
}
