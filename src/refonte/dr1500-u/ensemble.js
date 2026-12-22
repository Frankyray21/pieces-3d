// Place de travail (P001) : foreuse, groupe et waterpack reculés du côté −Z, console du côté +Z tournée vers la tête,
// boyaux et câble au sol. Disposition et boyaux demandés pour le site (le manuel ne montre pas l'installation) ; chaque
// boyau va d'une vraie prise du manuel à l'autre. Le waterpack n'a pas de boyau d'huile et la foreuse pas d'entrée d'eau :
// aucun document ne les montre ; le boyau d'eau finit donc couché au sol, bouchonné, près de la foreuse.
import { S, THREE, traversee } from './_outils.js';
import { PLAQUE } from './structure.js';
import { MOTEUR } from './tete.js';
import { PRISES } from './groupe.js';
import { EAU } from './waterpack.js';
import { CABLE } from './console.js';
import { R12, R34, R1, BRIDE, FICHE, prise, prisePosee, raccord, bride, bouchon, fiche, poser } from './boyaux.js';
import { POSES } from './_boyaux-poses.js';

const { at, group } = S;
const G = { x: -4.3, z: -1.95 };                 // groupe, tourné de 180° : ses passe-cloisons regardent la foreuse
const W = { x: -6.6, z: -1.95 };                 // waterpack, façade ouverte vers +Z
const C = { x: -2.15, z: 2.15, a: -0.43 };       // console, l'opérateur regarde la tête par-dessus
const pose = (x, z, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z);
const M = { groupe: pose(G.x, G.z, Math.PI), water: pose(W.x, W.z), console: pose(C.x, C.z, C.a) };
const auGroupe = (p, d = [-1, 0, 0]) => prisePosee(prise(p, d), M.groupe);
const loin = (q, e) => prise(q.p.clone().addScaledVector(q.d, e), q.d);

/** Bout libre du boyau d'eau, couché au sol près de l'arrière de la foreuse. */
const BOUT_EAU = prise([-3.36, 0.0225, 0.83], [-0.93, 0, 0.36]);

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
  L.push({ nom: 'eau', r: R34, mat: 'rubber', A: prisePosee(prise(EAU.p, EAU.d), M.water), versA: [0, -0.55, 0.83], B: BOUT_EAU, pieces: () => [bouchon(BOUT_EAU, R34)], circuit: ['dr-eau', 'Boyau d\'eau, 3/4 po', 'Waterpack : refoulement de la pompe KF40', 'Au sol, bouchonné : aucune entrée d\'eau de la foreuse au manuel'] });
  const f = auGroupe(PRISES.plug, [1, 0, 0]);
  L.push({ nom: 'cable', r: CABLE.r, mat: 'rubber', nu: true, A: prisePosee(prise(CABLE.p, CABLE.d), M.console), B: loin(f, FICHE), pieces: () => [fiche(f)], circuit: ['dr-commande', 'Câble de commande', 'Console : presse-étoupe au dos du boîtier', 'Groupe : prise du coffret électrique'] });
  return L;
}
/** Longueur tenue droite dans la douille ou le presse-étoupe. */
export const tenu = (q) => (q.nu ? 0.04 : 3.6 * q.r);
/** Raccords d'une conduite : départs { p, d } de la gaine et objets à poser. */
export function bouts({ A, B, r, versA = null, versB = null, nu }) {
  if (nu) return { a: A, b: B, objets: [] };
  const a = raccord(A, r, { vers: versA }), b = raccord(B, r, { vers: versB });
  return { a, b, objets: [a.objet, b.objet] };
}
function boyaux() {
  const out = [];
  for (const q of conduites()) {
    const { a, b, objets } = bouts(q), l = POSES[q.nom], pts = [];
    for (let i = 0; i < l.length; i += 3) pts.push(new THREE.Vector3(l[i], l[i + 1], l[i + 2]).multiplyScalar(1e-4));
    // Les bouts viennent des raccords eux-mêmes : la gaine reste droite et centrée dans sa douille.
    const t = tenu(q), n = pts.length, le = (o, e) => o.p.clone().addScaledVector(o.d, e);
    pts.splice(n - 2, 2, le(b, t), le(b, t * 0.5), b.p.clone()); pts.splice(0, 2, a.p.clone(), le(a, t * 0.5), le(a, t));
    out.push(poser(pts, q.r, q.mat ?? 'hose', q.circuit, { pas: 1.9 }), ...objets, ...(q.pieces ? q.pieces() : []));
  }
  return out;
}

/** sansBoyaux : pour le calcul des tracés, qui ne garde que les pièces. */
export function P001(api, { sansBoyaux = false } = {}) {
  api.part(1, api.sub('P002'), [0, 0, 0], { labelAt: [-1.0, 1.6, 0] });
  api.part(2, at(group(api.sub('P007', { branche: true })), [G.x, 0, G.z], [0, Math.PI, 0]), [-0.6, 0, -0.9]);
  api.part(3, at(group(api.sub('P009', { branche: true })), [W.x, 0, W.z]), [-1.4, 0, -0.9]);
  api.part(4, at(group(api.sub('P026', { cable: false })), [C.x, 0, C.z], [0, C.a, 0]), [0, 0, 1.0]);
  if (!sansBoyaux) for (const o of boyaux()) api.add(o);
  return { view: { dir: [0.55, 0.5, 1] } };
}
