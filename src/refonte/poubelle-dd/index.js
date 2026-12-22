// Poubelle DD refaite à neuf d'après les plans 154011700 (poubelle, 1:5) et 0103001 (couvercle, 1:4) : voir RELEVE.md.
// Repère : Y vers le haut (0 au bord du bas de la virole), tenons du fond sur l'axe X, joint de la virole derrière (−Z) ;
// le plan X = 0 est celui des deux coupes A-A ; poignée du côté −X. Peinte en noir (demande du client).
import * as THREE from 'three';
import * as K from '../_racks/acier.js';

const { IN, cordon, maille, depuis } = K;
const VIROLE = { r: 7.125, t: 1 / 8, h: 27, joint: 1 / 32 };
const FOND = { r: 7, y: 3 / 16, t: 1 / 8, tenon: 3 / 16, bout: 7.125 + 1 / 16 };
const ENCOCHE = { l: 5 / 16, h: 5 / 16 };
const COUV = { t: 1 / 16, anneau: [7.3125, 6.9375], jupe: 4, jeu: 1 / 8, dessus: 7.5, poignee: { x: -4.5, l: 1, long: 6, h: 2 } };

const BAS = { haut: 0.09, force: 0.6 };
const noir = () => K.matiere('poubelle-noire', 'black', { color: 0x3b3d41, roughness: 0.36, clearcoat: 0.75, clearcoatRoughness: 0.22 }, 'paintDark', { env: 2.1, wave: 0.012, cs: 2.4, tint: 0.1 },
  { arete: 0.0003, eclats: 0, eraflures: 0.6, poussiere: 0.11, crasse: 0.05, f: 5, fond: 0x8d8780, terre: 0x827a6e }, BAS);
const soudure = () => K.matiere('poubelle-soudure', 'black', { color: 0x393b3f, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }, 'paintDark', { env: 2.1 },
  { arete: 0, eclats: 0, eraflures: 0, poussiere: 0.3, crasse: 0.5, f: 10, terre: 0x827a6e }, BAS);

/** Tôle roulée : léger faux-rond de fabrication (± 0,012 po), qui casse le reflet parfaitement droit. */
const fauxRond = (a, y) => 0.006 * Math.sin(3 * a + 0.12 * y) + 0.004 * Math.sin(7 * a - 0.21 * y + 1) + 0.002 * Math.sin(17 * a + 0.3 * y);

/** Virole : plaque de 1/8 po roulée, ouverte au joint, deux encoches au bord du bas. a = 0 vers +X, joint à −Z. */
function virole() {
  const { r, t, h, joint } = VIROLE, ri = r - t, c = 0.018, tri = [];
  const dj = joint / 2 / (r - t / 2), de = ENCOCHE.l / 2 / (r - t / 2), a0 = -Math.PI / 2 + dj, a1 = 1.5 * Math.PI - dj;
  const nets = [-de, de, Math.PI - de, Math.PI + de], angles = [a0, ...nets, a1];
  for (let i = 1; i < 144; i++) { const a = a0 + (i / 144) * (a1 - a0); if (nets.every((n) => Math.abs(a - n) > 0.012)) angles.push(a); }
  angles.sort((a, b) => a - b);
  const p = (R, a, y) => { const k = (R + fauxRond(a, y)) * IN; return new THREE.Vector3(k * Math.cos(a), y * IN, -k * Math.sin(a)); };
  // (−sin : a croissant tourne vers −Z ; le joint à −π/2 serait à +Z, d'où le signe retourné ci-dessous.)
  const q = (R, a, y) => { const v = p(R, a, y); v.z = -v.z; return v; };
  const nY = 10, ys = (bas) => [bas, ...Array.from({ length: nY - 1 }, (_, i) => 1 + (i / (nY - 1)) * (h - 2)), h - c];
  const colonne = (a, bas) => [...ys(bas).map((y) => q(r, a, y)), q(r - c, a, h), q(ri + c, a, h), ...ys(bas).reverse().map((y) => q(ri, a, y))];
  const bande = (A, B) => { const n = A.length; for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri.push(A[j], B[j], B[k], A[j], B[k], A[k]); } };
  const bout = (A, s) => { const n = A.length; for (let j = 0; j < n / 2 - 1; j++) { const [a, b, d, e] = [A[j], A[j + 1], A[n - 2 - j], A[n - 1 - j]]; if (s) tri.push(a, b, d, a, d, e); else tri.push(a, d, b, a, e, d); } };
  const creux = (a) => Math.abs(a) < de || Math.abs(a - Math.PI) < de;
  for (let i = 0; i < angles.length - 1; i++) {
    const m = (angles[i] + angles[i + 1]) / 2, bas = creux(m) ? ENCOCHE.h : 0;
    bande(colonne(angles[i], bas), colonne(angles[i + 1], bas));
  }
  bout(colonne(a0, 0), true); bout(colonne(a1, 0), false);
  for (const [k, a] of nets.entries()) {
    const l = [q(r, a, 0), q(r, a, ENCOCHE.h), q(ri, a, ENCOCHE.h), q(ri, a, 0)], s = k % 2 === 1;
    if (s) tri.push(l[0], l[1], l[2], l[0], l[2], l[3]); else tri.push(l[0], l[2], l[1], l[0], l[3], l[2]);
  }
  const g = K.orienter(depuis(tri)), o = maille(g, noir(), { angle: 0.5 });
  o.name = 'virole'; o.userData.hasInterior = true;
  return o;
}

const cercle = (r, y, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), y, r * Math.sin((i / n) * 2 * Math.PI)]);
const versAxe = (P) => [-P.x, 0, -P.z];

/** Fond : disque à deux tenons, soudé à la virole des deux côtés, tout le tour. */
function fond() {
  const { r, y, t, tenon, bout } = FOND, pts = [], e = tenon / 2, a = Math.asin(e / r);
  for (const s of [0, Math.PI]) {
    const k = s ? -1 : 1;
    pts.push([k * bout, -k * e], [k * bout, k * e]);
    for (let i = 0; i <= 60; i++) { const f = s + a + (i / 60) * (Math.PI - 2 * a); pts.push([r * Math.cos(f), r * Math.sin(f)]); }
  }
  const o = K.tole(pts, y, y + t, noir());
  o.geometry.rotateX(-Math.PI / 2);
  return new THREE.Group().add(o, K.cordons([cordon(cercle(r, y + t), versAxe, [0, 1, 0], 1 / 8, soudure(), { ferme: true }), cordon(cercle(r, y), versAxe, [0, -1, 0], 1 / 8, soudure(), { ferme: true })], soudure()));
}

export function P02(api) {
  api.part('1', K.appreter(new THREE.Group().add(virole())), [0, 0, 0]);
  api.part('2', K.appreter(fond()), [0, -0.3, 0]);
  return { view: { dir: [0.8, 0.75, 1.1], section: { axis: 'x' } } };
}

// ------------------------------------------------------------------ couvercle 0103001 (0 = dessous de l'anneau)

const Y1 = COUV.t + COUV.jeu, Y2 = Y1 + COUV.t; // dessous et dessus du disque
/** Terre au pied : seulement dans la vue de la poubelle ; le couvercle est loin du sol même quand on le montre seul. */
const LOIN = -0.6;

function dessus() {
  // Disque de 1/16 po : tôle mince, à peine voilée (± 0,01 po), bord cassé.
  const n = 128, rs = [0, 1.5, 3, 4.5, 6, 6.9, COUV.dessus - 0.012, COUV.dessus], tri = [];
  const y = (r, a) => Y2 + (0.007 * Math.sin(2 * a + 0.6) * (r / 7) ** 2 + 0.004 * Math.min(1, (r / 4) ** 2) * Math.sin(3 * a + r * 0.7)) * (r > 6.95 ? 0.6 : 1);
  const P = (i, k, f) => { const a = ((k % n) / n) * 2 * Math.PI, r = rs[i], b = i === rs.length - 1 ? 0.012 : 0; return new THREE.Vector3(r * Math.cos(a), y(Math.min(r, 7.4), a) - (f ? COUV.t - b : b), r * Math.sin(a)).multiplyScalar(IN); };
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < rs.length - 1; i++) {
      const [a, b, c, d] = [P(i, k, 0), P(i + 1, k, 0), P(i + 1, k + 1, 0), P(i, k + 1, 0)], [e, f, g, h] = [P(i, k, 1), P(i + 1, k, 1), P(i + 1, k + 1, 1), P(i, k + 1, 1)];
      if (i) tri.push(a, c, b, a, d, c, e, f, g, e, g, h); else tri.push(a, c, b, e, f, g);
    }
    const m = rs.length - 1; tri.push(P(m, k, 0), P(m, k + 1, 1), P(m, k, 1), P(m, k, 0), P(m, k + 1, 0), P(m, k + 1, 1));
  }
  return maille(K.orienter(depuis(tri)), noir(), { angle: 0.5 });
}

function poignee() {
  const p = COUV.poignee, t = COUV.t, z = p.long / 2 - t / 2, h = Y2 + p.h - t / 2, x = p.x, l = p.l / 2;
  const trace = K.conger([[x, Y2, -z], [x, h, -z], [x, h, z], [x, Y2, z]], t * 1.5, 6);
  const o = maille(K.balayage(trace, K.rectRond(t, p.l, 0.014, 2), [1, 0, 0]), noir(), { angle: 0.5 });
  const j = [];
  for (const s of [1, -1]) for (const [zz, d] of [[s * p.long / 2, s], [s * (p.long / 2 - t), -s]]) j.push(cordon([[x - l + 0.02, Y2, zz], [x + l - 0.02, Y2, zz]], [0, 0, d], [0, 1, 0], 0.09, soudure()));
  return new THREE.Group().add(o, K.cordons(j, soudure()));
}

export function P03(api) {
  const [ro, ri] = COUV.anneau, n = noir();
  const g = (...o) => K.appreter(new THREE.Group().add(...o), LOIN);
  api.part('3', g(dessus()), [0, 0.1, 0]);
  api.part('4', g(poignee()), [0, 0.2, 0]);
  api.part('1', g(K.tuyau(ro, ri, 0, COUV.t, n, { seg: 128, c: 0.01 }), cordon(cercle(ro, 0), versAxe, [0, -1, 0], 0.075, soudure(), { ferme: true })), [0, -0.08, 0]);
  api.part('2', g(K.tuyau(ro + COUV.t, ro, Y1 - COUV.jupe, Y1, n, { seg: 128, c: 0.012 })), [0, -0.22, 0]);
  return { view: { dir: [0.8, 0.75, 1.1], section: { axis: 'x' } } };
}

export function P01(api) {
  api.part('1', api.sub('P02'), [0, 0, 0]);
  const c = api.sub('P03');
  c.position.y = VIROLE.h * IN;
  api.part('2', c, [0, 0.3, 0]);
  return { view: { dir: [0.8, 0.7, 1.1], section: { axis: 'x' } } };
}

export const refonte = { date: '2026-12-22', sources: 'Plans Machines Roger 154011700 (poubelle) et 0103001 (couvercle), vues et coupes A-A' };
export default { P01, P02, P03 };
