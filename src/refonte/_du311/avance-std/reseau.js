// Réseau de boyaux de P028 : raccords d'appoint (tés, coudes, bouchons) et liste des boyaux, d'une prise réelle à une autre. Repère du mât.
// Les trajets sont dans boyaux.data.js, écrit par calculer.mjs : relancer celui-ci après tout déplacement d'une pièce.
import { S, THREE, G, T, fondre, M } from '../outils.js';
import { prise, raccord, gaine } from '../../_commun/raccords.js';
import { D, ori, male, droit, coude, ecrouT, avance, capuchon } from '../mat-tvk/commun.js';
import { M6 } from '../mat-std/commun.js';
import { CHEMIN, TROUS, XM104, dX } from '../mat-std/boucle.js';
import { DATA } from './boyaux.data.js';

const V = (a) => new THREE.Vector3(...a);
export const RB = { 6: 0.009, 8: 0.01, 12: 0.015 };
const X = [1, 0, 0], Y = [0, 1, 0], nY = [0, -1, 0], nZ = [0, 0, -1];

// ---------------------------------------------------------------- raccords d'appoint
const bras = (d, c, dir, e) => ori(G(S.cyl(d * 0.44, d * 0.5, 'zinc', { seg: e ? 8 : 18, pos: [0, d * 0.45, 0] }), T(male(d, e), [0, d * 0.62, 0])), c, dir);
const sortie = (c, dir, d) => prise(avance(c, dir, d * 0.87), dir);
const corps = (d, c, e) => T(S.box(d * 0.98, d * 0.98, d * 0.95, 'zinc', { r: e ? 0 : d * 0.18 }), c);
/** Té à écrou tournant vissé sur le mâle q ; dirs : ses sorties mâles. */
const tournant = (q, dirs, t, e) => { const d = D[t], dir = q.d.toArray(), c = avance(q.p, dir, d * 1.55); return { o: G(ori(G(ecrouT(d, e), S.cyl(d * 0.44, d * 0.7, 'zinc', { seg: e ? 8 : 18, pos: [0, d * 1.1, 0] })), q.p.toArray(), dir), corps(d, c, e), ...dirs.map((v) => bras(d, c, v, e))), q: dirs.map((v) => sortie(c, v, d)) }; };
/** Té union à trois mâles, centré en c. */
const union = (c, dirs, t, e) => { const d = D[t]; return { o: G(corps(d, c, e), ...dirs.map((v) => bras(d, c, v, e))), q: dirs.map((v) => sortie(c, v, d)) }; };

/** Raccords posés au montage : { o : objets, q : nouvelles prises }. P : prises des feuilles. */
export function raccords(P, e = false) {
  const o = [], q = {}, add = (r, ...noms) => { o.push(r.o); (Array.isArray(r.q) ? r.q : [r.q]).forEach((x, i) => { if (noms[i]) q[noms[i]] = x; }); return r; }, a = (v) => v.toArray(), o2 = { e };
  // moteurs de la tête : la boucle arrive au moteur gauche (tés), un boyau en travers sert le moteur droit
  for (const s of ['A', 'B']) {
    const l = droit(a(P[`P050.${s}_G`].p), X, 12, { ...o2, L: s === 'A' ? 0.35 : 0.95 }); add(l); add(tournant(l.q, [Y, X], 12, e), `te${s}`, `te${s}x`);
    add(droit(a(P[`P050.${s}_D`].p), X, 12, { ...o2, L: s === 'A' ? 0.95 : 0.35 }), `m${s}`);
  }
  add(coude(a(P['P050.haut'].p), Y, nZ, 6, o2), 'haut');
  // tés des vérins de cales : descente droite vers le vérin arrière, arceau vers le vérin avant
  for (const n of ['fond', 'tige']) { const z = P[`P032.calesAr${n}`].p.z; add(union([-0.038, 0.475, z], [Y, nY, X], 6, e), `${n}E`, `${n}Ar`, `${n}Av`); }
  // banc du carrousel : ouverture des deux pinces
  add(tournant(P['P140.D_B2'], [[0, 0, 1], X], 6, e), 'ouvre1', 'ouvre2');
  // raccords rapides : adaptateurs JIC des quatre bouts
  for (const n of ['male1', 'femelle1', 'femelle2', 'male2']) add(droit(a(P[`P096.${n}`].p), a(P[`P096.${n}`].d), 6, o2), `r_${n}`);
  // orifices en réserve bouchonnés
  for (const [n, t] of [['P104.boucle6', 6], ['P104.boucle7', 8], ['P104.bas6', 6], ['P104.bas7', 8], ['P108.cloisonH5', 6], ['P108.cloisonB5', 6]]) o.push(ori(capuchon(D[t]), a(P[n].p), a(P[n].d)));
  return { o, q };
}

// ---------------------------------------------------------------- boyaux : [circuit, départ, arrivée, grosseur, options]
export const CIRCUITS = { rotation: 'Rotation de la tête', avance: "Vérin d'avance", air: 'Air du piston cannelé', stingers: 'Stingers', centreurs: 'Vérins des centreurs', cales: 'Vérins des cales', bras: 'Bras du carrousel', pinces: 'Pinces du bras', barillet: 'Moteur du barillet' };
export const LIENS = [];
const n0 = {}, L = (c, a, b, t, opt = {}) => { n0[c] = (n0[c] || 0) + 1; LIENS.push({ c, a, b, t, opt, id: `${c}${n0[c]}` }); };
/** Passages dans les entretoises de la boucle (P104-4 et -5) : trou k, points et tangente. */
const passe = (k) => [1, 2, 4, 8].map((i) => { const [z, y] = CHEMIN[i], a = CHEMIN[i - 1], b = CHEMIN[Math.min(CHEMIN.length - 1, i + 1)]; return { p: [XM104 + TROUS[k][0] + dX(y) + M6.XA, y + 1.801, z + M6.ZS], d: V([0, b[1] - a[1], b[0] - a[0]]).normalize().toArray() }; });
/** Milieu de la boucle entre les entretoises, pour garder l'arc du dessin. */
const arc = (k) => { const x = (y) => XM104 + TROUS[k][0] + dX(y) + M6.XA; return [3, 5, 6, 7].map((i) => ({ i, p: [x(CHEMIN[i][1]), CHEMIN[i][1] + 1.801, CHEMIN[i][0] + M6.ZS] })); };
const boucle = (k) => { const s = passe(k), m = arc(k); return { tunnel: [s[0], s[1], { p: m[0].p }, s[2], { p: m[1].p }, { p: m[2].p }, { p: m[3].p }, s[3]] }; };
L('rotation', 'P104.boucle1', 'teA', 12, boucle(3)); L('rotation', 'P104.boucle2', 'teB', 12, boucle(2)); L('rotation', 'teAx', 'mA', 12); L('rotation', 'teBx', 'mB', 12);
L('avance', 'P104.boucle3', 'P070.bloc1', 8, boucle(0)); L('avance', 'P104.boucle4', 'P070.bloc2', 8, boucle(1));
L('avance', 'P104.derive1', 'P058.hautDehors', 8); L('avance', 'P058.hautDedans', 'P070.haut', 8); L('avance', 'P104.derive2', 'P070.bas', 8);
L('air', 'P104.boucle5', 'haut', 6, boucle(4));
for (const s of ['D', 'G']) for (const h of ['Haut', 'Bas']) L('stingers', `P064${s}.bloc${h}`, `P064${s}.tete${h}`, 6);
['R1', 'E1', 'R2', 'E2'].forEach((n, i) => L('stingers', `P058.G${i + 1}`, `P064G.${n}`, 6));
L('centreurs', 'P092.E1', 'P032.morsDfond', 6); L('centreurs', 'P092.E2', 'P032.morsDtige', 6); L('centreurs', 'P092.R1', 'P032.morsGfond', 6); L('centreurs', 'P092.R2', 'P032.morsGtige', 6);
L('cales', 'r_male1', 'P074.valve1', 6); L('cales', 'r_femelle2', 'P074.valve2', 6); L('cales', 'P074.cyl1', 'fondE', 6); L('cales', 'P074.cyl2', 'tigeE', 6);
for (const n of ['fond', 'tige']) { L('cales', `${n}Ar`, `P032.calesAr${n}`, 6); L('cales', `${n}Av`, `P032.calesAv${n}`, 6); }
L('barillet', 'P140.D_A3', 'P108.moteurA', 6); L('barillet', 'P140.D_B3', 'P108.moteurB', 6);
L('bras', 'P140.D_A1', 'P140.M_PA', 6); L('bras', 'P140.D_B1', 'P140.M_PB', 6);
L('bras', 'P140.M_CSP1', 'P108.sortieH_fond', 6); L('bras', 'P140.M_CSR1', 'P108.sortieH_tige', 6); L('bras', 'P140.M_CSP2', 'P108.sortieB_fond', 6); L('bras', 'P140.M_CSR2', 'P108.sortieB_tige', 6);
L('bras', 'P140.M_CLP', 'P108.rotation_fond', 6); L('bras', 'P140.M_CLR', 'P108.rotation_tige', 6);
// les quatre lignes des pinces montent droit des cloisons du bras et passent en un faisceau de deux rangs vers le banc
const bras4 = (y, z) => ({ vb: [0, 1, 0], cb: 45, tunnel: [{ p: [0.25, y, z], d: X }] });
L('pinces', 'P140.D_A2', 'P108.cloisonH1', 6, bras4(2.7, -0.66)); L('pinces', 'ouvre1', 'P108.cloisonH2', 6, bras4(2.7, -0.639)); L('pinces', 'ouvre2', 'P108.cloisonH3', 6, bras4(2.721, -0.66)); L('pinces', 'P140.M_T2', 'P108.cloisonH4', 6, bras4(2.7, -0.681));
L('pinces', 'P108.cloisonB1', 'P108.pilote', 6); L('pinces', 'P108.serrage1', 'P108.pinceH_fond', 6); L('pinces', 'P108.serrage2', 'P108.pinceB_fond', 6);
L('pinces', 'P108.cloisonB2', 'P108.pinceH_tige', 6); L('pinces', 'P108.cloisonB3', 'P108.pinceB_tige', 6); L('pinces', 'P108.cloisonB4', 'P108.retour', 6);

/** Orifices sans nez mâle : l'adaptateur vient avec le boyau. */
export const NU = /^P108\.moteur/;
export const nomDe = (n) => n.replace('.', ' ').replace('_', ' ');

// ---------------------------------------------------------------- pose
const memo = {};
/** Collet entre le six-pans du mâle et l'écrou tournant : le raccord porte sans jour. */
const collet = (q, r, e) => ori(S.cyl(1.02 * r, 0.75 * r, 'zinc', { seg: e ? 8 : 16, pos: [0, -0.02 * r, 0] }), q.p.toArray(), q.d.toArray());
/** Bout d'un boyau ; allégé (e) : mêmes cotes que raccord(), moins de facettes. */
export function bout(q, r, vers, coudeA, adapt, e) {
  const b = bout0(q, r, vers, coudeA, adapt, e); if (!adapt) b.objet = G(b.objet, collet(q, r, e)); return b;
}
function bout0(q, r, vers, coudeA, adapt, e) {
  if (!e || vers) return raccord(q, r, { vers, coude: vers ? coudeA : 0, adapt });
  const g = (memo[`${r}${adapt}`] ||= (() => { const b = adapt ? 0.95 * r : 0, n = 8, y = b + 1.5 * r; return [fondre([S.lathe([[adapt ? 1.2 * r : 0.6 * r, 0], [1.4 * r, b], [1.4 * r, b + 0.95 * r], [0.7 * r, b + 1.5 * r]], 'zinc', { seg: 6 }), S.lathe([[0.7 * r, y - 0.2 * r], [0.66 * r, y + 0.45 * r], [1.34 * r, y + 0.8 * r], [1.34 * r, y + 5.2 * r], [0.95 * r, y + 5.3 * r], [0.95 * r, y + 3.5 * r]], 'zinc', { seg: n })]), y + 1.8 * r]; })());
  return { objet: ori(g[0].clone(), q.p.toArray(), q.d.toArray()), p: q.p.clone().addScaledVector(q.d, g[1]), d: q.d.clone() };
}
/** Un boyau posé : gaine (points de DATA) et ses deux bouts. t : toutes les prises. */
export function boyau(l, t, e = false) {
  const r = RB[l.t], w = DATA[l.id]; if (!w || !t[l.a] || !t[l.b]) return null;
  const a = bout(t[l.a], r, w.a && V(w.a), w.ca, NU.test(l.a), e), b = bout(t[l.b], r, w.b && V(w.b), w.cb, NU.test(l.b), e);
  const q = []; for (let i = 0; i < w.p.length; i += 3) q.push(V(w.p.slice(i, i + 3))); q[0] = a.p; q[q.length - 1] = b.p;
  const m = gaine(q, r, 'hose', e ? { radial: 7, pas: 3.2 } : { radial: r > 0.0125 ? 14 : 10, pas: 2.1 });
  Object.assign(m.userData, { circuit: l.c, circuitLabel: CIRCUITS[l.c], circuitFrom: nomDe(l.a), circuitTo: nomDe(l.b) });
  return G(m, a.objet, b.objet);
}
/** Tout le réseau : raccords, boyaux, attaches. */
export function reseau(P, e = false) {
  const R = raccords(P, e), t = { ...P, ...R.q }, o = [fondre(R.o)];
  for (const l of LIENS) { const b = boyau(l, t, e); if (b) o.push(b); }
  for (const c of DATA.attaches || []) o.push(attache(c, e));
  return { o, t };
}
/** Attache de boyaux (P020-7) : bande autour d'un faisceau ; c : centre, axe, contour dans le plan (u, v). */
export function attache({ c, d, h }, e) {
  const g = new THREE.BufferGeometry(), y = V(d), x = V(Math.abs(y.y) < 0.9 ? [0, 1, 0] : [1, 0, 0]).cross(y).normalize(), z = x.clone().cross(y), C = V(c), n = h.length / 2, w = 0.0055, t = 0.0016, P = [], pt = (i, k, s) => { const j = i % n; const u = h[2 * j], v = h[2 * j + 1], l = Math.hypot(u, v), f = 1 + (k * t) / l; return C.clone().addScaledVector(x, u * f).addScaledVector(z, v * f).addScaledVector(y, s * w); };
  const f = (A, B, E, F) => P.push(...A.toArray(), ...B.toArray(), ...E.toArray(), ...A.toArray(), ...E.toArray(), ...F.toArray());
  for (let i = 0; i < n; i++) { f(pt(i, 1, -1), pt(i + 1, 1, -1), pt(i + 1, 1, 1), pt(i, 1, 1)); f(pt(i, 0, 1), pt(i, 1, 1), pt(i + 1, 1, 1), pt(i + 1, 0, 1)); f(pt(i, 1, -1), pt(i, 0, -1), pt(i + 1, 0, -1), pt(i + 1, 1, -1)); }
  void e; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, S.box(1, 1, 1, 'plastic').material);
}
void M;
