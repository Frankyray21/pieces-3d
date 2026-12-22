// Boyaux et câbles de l'unité 2912. Photos : faisceau noir gainé qui part de l'arrière du moteur de la tête, passe derrière
// le mât, pend en boucle dessous puis se couche au sol ; tas de boyaux derrière la foreuse. Orifices : ceux du manuel.
// L'itinéraire au sol entre la foreuse et le groupe est supposé (il passe derrière la console, hors champ de la photo).
import { S, THREE, fusion } from '../dr1500-u/_outils.js';
import { MOTEUR } from '../dr1500-u/tete.js';
import { PASSE, GOULOTTE } from '../dr1500-u/structure.js';
import { PRISES } from '../dr1500-u/groupe.js';
import { EAU } from '../dr1500-u/waterpack.js';
import { POULIE, TREUIL } from '../dr1500-u/cotes.js';
import { prise, brancher, corde, gaine, raccord } from '../_commun/raccords.js';
import { gaineFaisceau } from '../_machines/gaines.js';
import { POSE, M, pt } from './pose.js';
import { GALET, teteLevage } from './structure.js';

const { at, group } = S;
const R12 = 0.011, R1 = 0.019, R34 = 0.015, RC = 0.0135;
const poseeSur = (m, p, d) => prise(new THREE.Vector3(...p).applyMatrix4(m), new THREE.Vector3(...d).transformDirection(m));
const matrice = ({ p, a }) => new THREE.Matrix4().makeRotationY(a).setPosition(...p);
/** Place une pièce d'axe Y sur un orifice. */
const surPrise = (o, q) => { const g = group(o); g.position.copy(q.p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d); return g; };

// Obstacles des cordes, repère de la foreuse : patins, montants, treuil.
const BOITES = [[-1.86, 0.02, 0, 0.1, 0.36, 0.62], [-1.86, 0.02, 0, 0.1, -0.62, -0.36], [-1.72, -1.44, 0, 0.62, 0.36, 0.59], [-1.72, -1.44, 0, 0.62, -0.59, -0.36], [-0.56, -0.28, 0, 0.62, 0.36, 0.59], [-1.76, -0.7, 0, 0.72, -0.38, 0.38], [-1.95, -1.71, 0, 0.13, 0.6, 0.8]];

// Nappe au sol, de derrière la foreuse au groupe : axe commun [x, z] ; chaque boyau a son écart et son serpentement.
const NAPPE = [[-2.28, 0.98], [-2.72, 0.72], [-2.95, 0.15], [-2.92, -0.6], [-2.78, -1.3], [-3.05, -2.0], [-3.75, -2.35], [-4.5, -2.45], [-5.15, -2.8], [-5.3, -3.45], [-5.12, -4.05], [-4.86, -4.5]];
function auSol(d, r, g, ampl, axe = NAPPE, haut = 0) {
  const c = new THREE.CatmullRomCurve3(axe.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.3), out = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), s = (i / n) * L, k = d * (1 - 0.6 * Math.max(0, 1 - (L - s) / 2.6)) + ampl * (Math.sin(s * 1.5 + g * 2.1) + 0.55 * Math.sin(s * 3.4 + g * 4.7));
    out.push([p.x - t.z * k, r + 0.004 + haut, p.z + t.x * k]);
  }
  return out;
}

function faisceauTete(G) {
  const T = M.table.clone().multiply(new THREE.Matrix4().makeTranslation(-POSE.tete, 0, 0)), out = [], f = 0.024;
  const bride = () => fusion(S.box(0.082, f, 0.074, 'zinc', { r: 0.004, pos: [0, f / 2, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(S.bolt(0.0095, 0.012, 'zinc'), [a * 0.03, f, b * 0.027]))));
  const o = { A: poseeSur(T, MOTEUR.A, [0, 1, 0]), B: poseeSur(T, MOTEUR.B, [0, 0, 1]), D: poseeSur(T, MOTEUR.D, [0, 0, 1]) };
  for (const k of ['A', 'B']) out.push(surPrise(bride(), o[k]));
  const sur = (q, h) => prise(q.p.clone().addScaledVector(q.d, h), q.d), arr = new THREE.Vector3(-1, 0, 0).transformDirection(M.mat);
  const X = (q) => prise(new THREE.Vector3(...q).applyMatrix4(G), new THREE.Vector3(-1, 0, 0).transformDirection(G));
  const bout = (p, k, r) => X([p[0] + 0.004 - k * 0.15, p[1], p[2]]);
  // Boucle du faisceau, lue sur vue-ensemble : bas de la boucle vers x −2,1, y 1,16.
  const trajet = [pt('mat', [-2.94, 1.55, 0.49]), pt('mat', [-3.05, 1.46, 0.49]), pt('mat', [-3.10, 1.28, 0.47]), pt('mat', [-3.07, 1.05, 0.42]), [-2.31, 1.42, 0.35], [-2.24, 1.25, 0.27], [-2.09, 1.18, 0.26], [-1.95, 1.21, 0.36], [-1.88, 1.30, 0.47], [-1.93, 1.27, 0.60], [-2.02, 1.08, 0.69], [-2.07, 0.78, 0.73], [-2.10, 0.45, 0.78], [-2.14, 0.20, 0.87], [-2.24, 0.075, 0.96], [-2.42, 0.052, 0.95], [-2.6, 0.05, 0.85]];
  const via = (d, r, g) => auSol(d, r, g, 0.035).slice(3);
  const L = [['dr-rotation-a', 'Rotation A, 1 po', 'A', PRISES.A, 0.035, R1, 0.06, 1.3, 'orifice A de la pompe hydrostatique'], ['dr-rotation-b', 'Rotation B, 1 po', 'B', PRISES.B, 0.035, R1, 0.13, 1.45, 'orifice B de la pompe hydrostatique'], ['dr-drain', 'Drain, 3/4 po', 'D', PRISES.drain, 0.024, R34, 0.2, 1.7, 'retour de drain, plaque basse']];
  out.push(gaineFaisceau({
    trajet, boites: BOITES, rubans: [[0.0, 0.93]], ruban: { largeur: 0.05, pas: 0.046 }, mouBouts: 1.03,
    boyaux: L.map(([id, nom, k, p, ad, r, d, g, de]) => ({
      A: k === 'D' ? o.D : sur(o[k], f), B: bout(p, ad, r), r, versA: arr, viaB: via(d, r, g), raccordB: { adapt: false }, matRaccord: 'zinc',
      circuit: [id, nom, `Tête : ${k === 'D' ? 'drain du moteur' : `orifice ${k} du moteur`}`, `Groupe : ${de}`],
    })),
  }));
  return out;
}

function boyauxValve(G) {
  const out = [], D = new THREE.Vector3(-1, 0, 0);
  const ecart = [-0.07, -0.095, -0.17, -0.197, -0.29, 0.28];
  const cote = PRISES.valve.map((p, i) => ({ p, i })).sort((a, b) => a.p[2] - b.p[2] || a.p[1] - b.p[1]);
  for (let k = 0; k < 6; k++) {
    const { p, i } = cote[k], [z, y, rt] = PASSE[k], x0 = GOULOTTE.x0 + 0.02 - 0.0055;
    const A = poseeSur(M.assise, [x0 - 0.004, y, z], D.toArray()), B = poseeSur(G, [p[0] + 0.004 - 0.003, p[1], p[2]], D.toArray());
    out.push(surPrise(S.ring(rt * 1.28, 0.0085, 0.006, 'zinc', { pos: [0, -0.001, 0], seg: 24 }), A));
    const a = A.p, sol = auSol(ecart[k], R12, 2.2 + (k >> 1) * 2.3 + (k % 2) * 0.12, 0.05, NAPPE, k > 3 ? 0.012 : 0);
    // Le mou du dernier est lové devant la nappe, à côté de la patte (vue-ensemble).
    if (k === 5) {
      const i = sol.findIndex((q) => q[2] < -0.8), j = sol.findIndex((q) => q[2] < -1.6);
      sol.splice(i, j - i, ...spire([sol[i][0] + 0.3, -1.12], 0.29, 0.25, Math.PI * 0.92, 2.1, R12 + 0.004));
    }
    const chute = [[a.x - 0.3, a.y - 0.02, a.z + 0.05 + k * 0.012], [a.x - 0.5, a.y - 0.4, a.z + 0.22 + k * 0.02], [a.x - 0.62, 0.32, a.z + 0.36 + k * 0.015]];
    const circuit = ['dr-bloc-io', `Boyau 1/2 po n° ${k + 1}`, 'Foreuse : plaque passe-cloison de la goulotte (affectation supposée)', `Groupe : orifice de travail ${i + 1} de la valve directionnelle M4-12-3`];
    if (k < 5) out.push(brancher(A, B, R12, { via: [...chute, ...sol], tours: 240, boites: BOITES, mou: 1.012 + (k % 3) * 0.006, raccordB: { adapt: false }, circuit }));
    else {
      // Celui-ci fait deux tours au sol : tracé posé, bouts en corde, assez de sections pour rester rond.
      const q = sol.map((v) => new THREE.Vector3(...v)), n = q.length, x = raccord(A, R12), y = raccord(B, R12, { adapt: false }), o = { boites: BOITES, mou: 1.02 };
      const p = [...corde(x, { p: q[0], d: q[0].clone().sub(q[1]) }, R12, { via: [[a.x - 0.3, a.y + 0.02, a.z + 0.06], [a.x - 0.56, a.y - 0.25, a.z + 0.18], [a.x - 0.68, 0.36, a.z + 0.36]], ...o, mou: 1.01, pas: 0.07 }), ...q.slice(1), ...corde({ p: q[n - 1], d: q[n - 1].clone().sub(q[n - 2]) }, y, R12, o).slice(1)];
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 460, R12, 9, false), S.box(0.01, 0.01, 0.01, 'hose').material);
      m.userData = { noEdges: true, circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] };
      out.push(group(m, x.objet, y.objet));
    }
  }
  return out;
}

const spire = (c, r0, r1, a0, n, y) => { const m = Math.round(Math.abs(n) * 12); return Array.from({ length: m + 1 }, (_, i) => { const u = i / m, a = a0 + n * 2 * Math.PI * u, r = r0 + (r1 - r0) * u + 0.012 * Math.sin(i * 2.3); return [c[0] + Math.cos(a) * r, y + Math.abs(n) * u * 0.026, c[1] + Math.sin(a) * r]; }); };

/** Eau : du débitmètre au sol ; l'autre bout, sans arrivée au manuel, est lové et bouchonné. */
function eau(W) {
  const A = poseeSur(W, [EAU[0], EAU[1], EAU[2] + 0.03], [0, 0, 1]), c = [A.p.x + 1.0, A.p.z + 0.95], r = R1;
  const fin = prise([c[0] - 0.05, r * 1.4, c[1] - 0.02], [0.2, 0, -1]);
  const g = brancher(A, fin, r, { mat: 'rubber', matRaccord: 'brass', via: [[A.p.x + 0.26, 0.5, A.p.z + 0.03], [A.p.x + 0.36, 0.06, A.p.z + 0.1], ...spire(c, 0.42, 0.3, -1.9, 1.6, r)], mou: 1.0, sol: 0, circuit: ['dr-eau', 'Boyau d\'eau', 'Waterpack : sortie du débitmètre', 'Au sol, bouchonné : aucun raccord d\'eau de la foreuse au manuel'] });
  const bouchon = surPrise(fusion(S.cyl(r * 1.25, 0.022, 'brass', { seg: 6, pos: [0, -0.005, 0] }), S.cyl(r * 0.7, 0.018, 'brass', { seg: 4, pos: [0, -0.02, 0] })), fin);
  return [g, bouchon];
}

/** Gros câble de la console : il pend derrière elle, son mou est lové au sol, puis il va à la prise du coffret du groupe. */
function commande(C, G) {
  const V = (m, p) => new THREE.Vector3(...p).applyMatrix4(m), a = V(C, [-0.2, 0.4, -0.28]), q = poseeSur(G, PRISES.plug, [1, 0, 0]);
  const c = V(C, [-0.16, 0, -0.66]), au = Math.atan2(a.z - c.z, a.x - c.x);
  const B = { p: q.p.clone().addScaledVector(q.d, 0.112), d: q.d };
  const derriere = [[-0.75, -0.98], [0.1, -0.95], [0.9, -0.92], [1.3, -0.78]].map(([x, z]) => V(G, [x, RC, z]).toArray());
  const sol = [...spire([c.x, c.z], 0.25, 0.2, au + 1.15, 2.4, RC + 0.003), ...derriere].map((v) => new THREE.Vector3(...v)), n = sol.length;
  const p = [...corde({ p: a, d: new THREE.Vector3(0, -1, 0) }, { p: sol[0], d: sol[0].clone().sub(sol[1]) }, RC, { mou: 1.04, courbe: 7 }), ...sol.slice(1),
    ...corde({ p: sol[n - 1], d: sol[n - 1].clone().sub(sol[n - 2]) }, B, RC, { via: [V(G, [1.42, 0.12, -0.55]).toArray(), V(G, [1.4, 0.6, -0.42]).toArray()], mou: 1.0 }).slice(1)];
  const m = gaine(p, RC, 'rubber'); Object.assign(m.userData, { circuit: 'dr-commande', circuitLabel: 'Câble de commande', circuitFrom: 'Console : gros câble noir, dos du boîtier', circuitTo: 'Groupe : prise du coffret électrique' });
  const fiche = fusion(S.lathe([[0, 0], [0.043, 0], [0.043, 0.02], [0.036, 0.026], [0.034, 0.075], [0.024, 0.09], [0.022, 0.12], [0.0145, 0.126], [0, 0.126]], 'black', { seg: 28 }), S.ring(0.05, 0.04, 0.022, 'zinc', { seg: 28, pos: [0, 0.012, 0] }));
  // Manchon de rallonge derrière la console, presse-étoupe au dos de la fiche.
  const manchon = surPrise(S.ring(0.021, RC, 0.06, 'black', { seg: 24 }), { p: a, d: new THREE.Vector3(0, 1, 0) });
  return [m, manchon, surPrise(fiche, q), surPrise(S.ring(0.025, RC, 0.03, 'black', { seg: 24, pos: [0, 0.128, 0] }), q)];
}

/** Câble du treuil : tambour, poulie du bas, poulie du haut, galet de la patte, puis tête de levage posée au plancher. */
export function cableTreuil() {
  const c = new THREE.Vector2(-3.72 - POSE.kit, 0.9), k = Math.cos(POSE.penche), s = Math.sin(POSE.penche), r = 0.0042;
  const poulie = ([x, y]) => { const X = x - POSE.kit - c.x, Y = y - c.y; return new THREE.Vector3(c.x + X * k - Y * s, c.y + X * s + Y * k, 0).applyMatrix4(M.mat); };
  const h = poulie(POULIE.haut), b = poulie(POULIE.bas), g = new THREE.Vector3(GALET.x, GALET.y, GALET.z).applyMatrix4(M.mat);
  const arc = (o, R, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + (a1 - a0) * (i / n)) * Math.PI) / 180; return [o.x + Math.cos(a) * R, o.y + Math.sin(a) * R, o.z]; });
  const dep = [TREUIL.x - 0.40, TREUIL.y + POSE.treuil + 0.035, 0.02], y0 = 0.735, hang = [g.x + GALET.r + r + 0.05, y0, GALET.z];
  const pts = [[TREUIL.x - 0.24, TREUIL.y + POSE.treuil + 0.05, 0.02], dep, [(dep[0] + b.x) / 2, (dep[1] + b.y) / 2 - 0.13, 0.01], ...arc(b, 0.044 + r, -50, -180), ...arc(h, 0.052 + r, 180, 68), [(h.x + g.x) / 2, (h.y + g.y) / 2 + 0.01, GALET.z / 2], ...arc(g, GALET.r + r, 100, 8, 6), [g.x + GALET.r + r + 0.004, g.y - 0.3, GALET.z], [hang[0] - 0.01, y0 + 0.25, GALET.z], hang];
  const m = S.tube(pts, r, 'steel', { seg: 240, ends: 'none', radial: 6, tension: 0.35 });
  m.name = 'Câble du treuil';
  // Tête de levage inclinée, le bout sur les planches.
  const t = at(group(teteLevage()), [hang[0] + 0.15, 0.012, GALET.z - 0.12]), d = new THREE.Vector3(...hang).sub(t.position), L = d.length();
  t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); t.scale.setScalar(L / 0.675);
  t.name = 'Tête de levage pendue au câble (hors manuel, photos)';
  return [m, t];
}

export function tomber(P) {
  const G = matrice(P.groupe), W = matrice(P.water), C = matrice(P.console);
  const l = [...faisceauTete(G), ...boyauxValve(G), ...eau(W), ...commande(C, G)];
  // Boyaux noirs poudrés, pas noyés dans la boue du sol.
  for (const o of l) o.traverse((m) => { if (m.isMesh) m.userData.hautUsure = 0.4; });
  return [...l, ...cableTreuil()];
}
