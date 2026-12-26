// Place de travail (P001) : foreuse, groupe et waterpack reculés du côté −Z, console du côté +Z tournée vers la tête,
// boyaux et câble au sol. Disposition et boyaux demandés pour le site (le manuel ne montre pas l'installation) ; chaque
// boyau va d'une vraie prise du manuel à l'autre, aucun bout libre. Le waterpack n'a pas de boyau d'huile : aucun document ne
// le montre. L'eau arrive à la foreuse par un des grands trous libres de la plaque de la goulotte (supposé).
import { S, THREE, MAT, traversee } from './_outils.js';
import { PLAQUE } from './structure.js';
import { MOTEUR } from './tete.js';
import { PRISES } from './groupe.js';
import { EAU } from './waterpack.js';
import { CABLE } from './console.js';
import { R12, R34, R1, BRIDE, FICHE, prise, prisePosee, raccord, bride, fiche, poser, sangle } from './boyaux.js';
import { POSES, ATTACHES } from './_boyaux-poses.js';

const { at, group } = S;
const G = { x: -4.3, z: -1.95 };                 // groupe, tourné de 180° : ses passe-cloisons regardent la foreuse
const W = { x: -6.6, z: -1.95 };                 // waterpack, façade ouverte vers +Z
const C = { x: -2.15, z: 2.15, a: -0.43 };       // console, l'opérateur regarde la tête par-dessus
/** Sangles de la nappe au sol (supposées) : [boyaux, boyau repère, rang du point]. Aucun tracé ne bouge. */
const SIX = ['io1', 'io2', 'io3', 'io4', 'io5', 'io6'], TROIS = ['A', 'B', 'drain'];
const LIENS = [[SIX, 'io3', 9], [SIX, 'io3', 27], [SIX, 'io3', 39], [SIX, 'io3', 62], [SIX, 'io3', 77], [[...SIX, 'eau'], 'io3', 93], [[...SIX, 'eau'], 'io3', 103]];
const pose = (x, z, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z);
const M = { groupe: pose(G.x, G.z, Math.PI), water: pose(W.x, W.z), console: pose(C.x, C.z, C.a) };
const auGroupe = (p, d = [-1, 0, 0]) => prisePosee(prise(p, d), M.groupe);
const loin = (q, e) => prise(q.p.clone().addScaledVector(q.d, e), q.d);

/** Arrivée d'eau : grand trou haut, le plus à l'extérieur, de la plaque passe-cloison de la goulotte (p. 3). */
const PASSE_EAU = [PLAQUE.x, PLAQUE.eau[1], PLAQUE.eau[0]];
/** Caoutchoucs : ils n'ont pas tous le même âge. */
const CAOUTCHOUC = { io1: 'boyauSec', io2: 'boyauGris', io3: 'boyauGras', io4: 'boyauGris', io5: 'boyauGras', io6: 'boyauSec', A: 'boyauGras', B: 'boyauGras', drain: 'boyauGris', eau: 'boyauSec', cable: 'boyauGras' };

/**
 * Les conduites : prises A et B, rayon, direction voulue à la sortie des raccords (coude), pièces posées sous le raccord,
 * et texte de l'outil « Circuits » [id, nom, départ, arrivée]. Le tracé entre les deux vient de _tomber-boyaux.mjs.
 */
export function conduites() {
  const L = [];
  // Six 1/2 po : des sorties de la valve aux six petits trous de la plaque de la goulotte. Aucun document ne donne
  // l'affectation des trous : elle suit le côté d'où vient chaque boyau, pour qu'ils ne se croisent pas aux raccords.
  PRISES.valve.forEach((p, i) => {
    const [z, y] = PLAQUE.demiPouce[[3, 1, 0, 5, 4, 2][i]], B = prise([PLAQUE.x, y, z], [-1, 0, 0]);
    L.push({ nom: `io${i + 1}`, r: R12, A: auGroupe(p), B, pieces: () => [at(traversee(R12, PLAQUE.ep, [-1, 0, 0]), [PLAQUE.x, y, z])],
      circuit: ['dr-bloc-io', `Boyau 1/2 po n° ${i + 1}`, `Groupe : orifice de travail ${i + 1} de la valve directionnelle M4-12-3`, 'Foreuse : plaque passe-cloison de la goulotte (affectation supposée)'] });
  });
  const a = prise(MOTEUR.A.p, MOTEUR.A.d), b = prise(MOTEUR.B.p, MOTEUR.B.d), d = prise(MOTEUR.D.p, MOTEUR.D.d);
  L.push({ nom: 'A', r: R1, A: auGroupe(PRISES.A), B: loin(a, BRIDE), versB: [-1, 0, 0.1], pieces: () => [bride(a)], circuit: ['dr-rotation-a', 'Rotation A, 1 po', 'Groupe : orifice A de la pompe hydrostatique, plaque basse', 'Tête : orifice A du moteur (bride du dessus)'] });
  L.push({ nom: 'B', r: R1, A: auGroupe(PRISES.B), B: loin(b, BRIDE), versB: [-1, 0, 0.45], pieces: () => [bride(b)], circuit: ['dr-rotation-b', 'Rotation B, 1 po', 'Groupe : orifice B de la pompe hydrostatique, plaque basse', 'Tête : orifice B du moteur (bride du dessous)'] });
  L.push({ nom: 'drain', r: R34, A: auGroupe(PRISES.drain), B: d, versB: [-1, -0.2, 0], circuit: ['dr-drain', 'Drain, 3/4 po', 'Tête : drain du carter du moteur', 'Groupe : retour de drain, plaque basse (vers le petit refroidisseur)'] });
  L.push({ nom: 'eau', r: R34, A: prisePosee(prise(EAU.p, EAU.d), M.water), versA: [0, -0.55, 0.83], B: prise(PASSE_EAU, [-1, 0, 0]), pieces: () => [at(traversee(R34, PLAQUE.ep, [-1, 0, 0]), PASSE_EAU)], circuit: ['dr-eau', 'Boyau d\'eau, 3/4 po', 'Waterpack : refoulement de la pompe KF40', 'Foreuse : grand trou de la plaque passe-cloison de la goulotte (supposé : aucune entrée d\'eau au manuel)'] });
  const f = auGroupe(PRISES.plug, [1, 0, 0]);
  L.push({ nom: 'cable', r: CABLE.r, nu: true, A: prisePosee(prise(CABLE.p, CABLE.d), M.console), B: loin(f, FICHE - 0.005), pieces: () => [fiche(f)], circuit: ['dr-commande', 'Câble de commande', 'Console : presse-étoupe au dos du boîtier', 'Groupe : prise du coffret électrique'] });
  return L;
}
/** Longueur tenue droite dans la douille ou le presse-étoupe. */
export const tenu = (q) => (q.nu ? 0.075 : 3.6 * q.r);
/** Raccords d'une conduite : départs { p, d } de la gaine et objets à poser. */
export function bouts({ A, B, r, versA = null, versB = null, nu }) {
  if (nu) return { a: A, b: B, objets: [] };
  const a = raccord(A, r, { vers: versA }), b = raccord(B, r, { vers: versB });
  return { a, b, objets: [a.objet, b.objet] };
}
function boyaux() {
  const out = [], traces = {};
  for (const q of conduites()) {
    const { a, b, objets } = bouts(q), l = POSES[q.nom], pts = [];
    for (let i = 0; i < l.length; i += 3) pts.push(new THREE.Vector3(l[i], l[i + 1], l[i + 2]).multiplyScalar(1e-4));
    // Les bouts viennent des raccords eux-mêmes : la gaine reste droite et centrée dans sa douille.
    const t = tenu(q), n = pts.length, le = (o, e) => o.p.clone().addScaledVector(o.d, e);
    pts.splice(n - 2, 2, le(b, t), le(b, t * 0.5), b.p.clone()); pts.splice(0, 2, a.p.clone(), le(a, t * 0.5), le(a, t));
    traces[q.nom] = { pts, r: q.r };
    out.push(poser(pts, q.r, MAT[CAOUTCHOUC[q.nom]], q.circuit, { pas: 1.9 }), ...objets, ...(q.pieces ? q.pieces() : []));
  }
  for (const a of ATTACHES) out.push(sangle(a, a.noms.map((n) => traces[n])));
  // Sangle au milieu des boyaux qu'elle serre, en travers de leur direction.
  for (const [noms, repere, i] of LIENS) {
    const l = traces[repere].pts, t = l[i + 1].clone().sub(l[i - 1]).normalize(), c = new THREE.Vector3(); let k = 0;
    for (const n of noms) { const q = traces[n].pts.reduce((m, x) => { const v = x.clone().sub(l[i]), h = Math.abs(v.dot(t)); return h < 0.05 && v.length() < 0.3 && (!m || v.length() < m.d) ? { x, d: v.length() } : m; }, null); if (q) { c.add(q.x); k++; } }
    if (k > 2) out.push(sangle({ p: c.divideScalar(k).toArray(), t: t.toArray() }, noms.map((n) => traces[n]), { matiere: MAT.sangle, large: 0.045, ep: 0.0025 }));
  }
  for (const i of LIEN3) { const l = traces.B.pts, t = l[i + 1].clone().sub(l[i - 1]).normalize(); out.push(sangle({ p: l[i].toArray(), t: t.toArray() }, TROIS.map((n) => traces[n]), { matiere: MAT.sangle, large: 0.045, ep: 0.0025 })); }
  return out;
}

const LIEN3 = [24, 45, 62];
/** sansBoyaux : pour le calcul des tracés, qui ne garde que les pièces. */
export function P001(api, { sansBoyaux = false } = {}) {
  api.part(1, api.sub('P002', { fin: true }), [0, 0, 0], { labelAt: [-1.0, 1.6, 0] });
  api.part(2, at(group(api.sub('P007', { branche: true, bouchons: true, fin: true })), [G.x, 0, G.z], [0, Math.PI, 0]), [-0.6, 0, -0.9]);
  api.part(3, at(group(api.sub('P009', { branche: true, fin: true })), [W.x, 0, W.z]), [-1.4, 0, -0.9]);
  api.part(4, at(group(api.sub('P026', { cable: false })), [C.x, 0, C.z], [0, C.a, 0]), [0, 0, 1.0]);
  if (!sansBoyaux) for (const o of boyaux()) api.add(o);
  return { view: { dir: [0.55, 0.5, 1] } };
}
