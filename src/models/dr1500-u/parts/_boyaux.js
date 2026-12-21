// Boyaux et câble de la place de travail (racine P001) : ils relient la foreuse, le groupe hydraulique, le waterpack
// et la console posés aux places ROOT de layout.js (ou, pour une unité réelle, à celles de sa vue).
//
// HYPOTHÈSE DE DISPOSITION demandée par le client le 2026-12-11 (« comme une vraie place de travail », avec les
// boyaux qui relient les équipements) : le manuel ne dessine ni boyau ni câble et ne dit pas quel orifice du groupe
// alimente quel raccord de la foreuse. Les tracés et les affectations ci-dessous sont des hypothèses du modèle ;
// chaque bout arrive sur un raccord ou un orifice modélisé (constantes exportées par les fichiers des pièces).
//
// FORME DES BOYAUX (leçon de François, 2026-12-12 : un boyau ne tient jamais en l'air, il pend et repose comme une
// corde lourde) : seuls les deux bouts sont écrits ici, dans l'axe des raccords (raccords()). Entre les deux, les points
// viennent de _boyaux-tombes.js : chaque boyau y a été calculé comme une corde lourde et raide, tenue à ses raccords et
// lâchée sur les pièces, le plancher et les autres boyaux (poids, frottement, rayon de courbure d'au moins quatre
// diamètres), puis ses points inscrits. Le calcul est dans scripts/boyaux-tombes-dr.mjs, à relancer si une pièce, une
// place ou une pose change.
//
// Ce qui est posé :
//   1. groupe → bloc I/O MA618 : six boyaux 1/2 po, des six orifices de travail de la valve directionnelle M4-12-3
//      (dessus du réservoir), par-dessus le longeron haut du flanc −Z du groupe, au sol, jusqu'aux six mamelons du bloc ;
//   2. moteur de rotation AA6VM160 de la tête : orifices A et B (brides SAE des flancs du bloc arrière) vers les orifices
//      haute pression de la pompe hydrostatique AA4VG125 (1 po), et drain (1/2 po) vers l'orifice bas du double cooler ;
//      ils passent du côté +Z du mât, pendent jusqu'au sol (mou pour la course de la table), contournent l'arrière du
//      traîneau et entrent dans le groupe par la fenêtre du panneau bas du bout +X (« bulkhead », PP7178) ;
//   3. eau : collecteur de refoulement de la pompe KF40 → foreuse. La foreuse n'a aucun raccord d'eau modélisé
//      (l'émerillon n'est pas au manuel) : le boyau s'arrête, embout serti au sol, près de la foreuse ;
//   4. câble de commande : prolongement du gros câble noir de la console (P026), qui pend derrière elle jusqu'au sol et
//      va à la prise de la boîte électrique PA706, avec sa fiche.
// Boyaux hydrauliques sous gaine tressée, comme sur les STM-1500 du site et dans la simulation de la DR1500.
import * as THREE from 'three';
import { TABLE } from '../layout.js';
import { BLOC_IO_RACCORDS } from './ensemble-pieces.js';
import { MOTEUR_ORIFICES } from './P011.js';
import { GROUPE_ORIFICES } from './P007.js';
import { WATER_SORTIE } from './P009.js';
import { CABLE_PENDU, GROS_CABLE } from './P026.js';
import { gainer } from '../../stm-1500/console-arriere.js';

const R_HP = 0.022; // boyaux 1 po (rotation A et B)
const R_IO = 0.011; // boyaux 1/2 po (bloc I/O, drain)
const R_EAU = 0.019; // boyau d'eau 1 po (paroi plus mince)
const R_CABLE = GROS_CABLE.r; // câble de la console (même section que le tronçon de P026)

/**
 * Bouts fixes de chaque boyau (monde) : { nom, r, debut, fin, circuit… } ; debut et fin sont des points [x, y, z] rangés
 * du départ vers l'arrivée ; fin null : boyau arrêté au sol. `posee` (unité réelle, ../pose.js) : { tete, assise }
 * matrices (repère foreuse) de la table et de la partie basculée.
 */
export function raccords({ drill, pack, water, cons }, posee = null) {
  const V = (a) => new THREE.Vector3(...a);
  [drill, pack, water, cons].forEach((o) => o.updateMatrixWorld(true));
  const W = (obj, p) => obj.localToWorld(V(p)).toArray();
  const dans = (m, o) => (m ? { p: V(o.p).applyMatrix4(m).toArray(), n: V(o.n).transformDirection(m).toArray() } : o);
  /** Sortie dans l'axe d'un raccord : bout posé contre sa face (3 mm), puis un point à la distance e. */
  const sortie = (obj, o, e) => [0.003, e].map((d) => W(obj, o.p.map((c, i) => c + o.n[i] * d)));
  const out = [];

  // 1 — Groupe → bloc I/O. Dessus de la valve : les boyaux du côté +Z (« int », sous le levier de leur section)
  // s'écartent de 25 mm le long de X pour passer entre les leviers. Bloc : colonnes et rangées lues dans son repère.
  const ports = BLOC_IO_RACCORDS.map((o) => ({ ...dans(posee?.assise, o), loc: o.p })).sort((a, b) => a.loc[0] - b.loc[0] || a.loc[1] - b.loc[1]);
  const xs = [...new Set(ports.map((q) => q.loc[0].toFixed(4)))];
  GROUPE_ORIFICES.valve.map((o) => {
    const [x, y, z] = o.p, xd = o.cote === 'int' ? x + 0.025 : x;
    const up = o.cote === 'int'
      ? [[x, y, z], [x + 0.006, y + 0.012, z], [x + 0.018, y + 0.032, z - 0.006], [xd, y + 0.065, z - 0.025], [xd, y + 0.11, z - 0.075]]
      : [[x, y, z], [x, y + 0.02, z], [x, y + 0.055, z - 0.012]];
    return { o, xd, up };
  }).sort((a, b) => b.xd - a.xd).forEach((d, k) => {
    const q = ports[k], col = xs.indexOf(q.loc[0].toFixed(4)), row = k % 2 ? 'haute' : 'basse';
    const sec = ['avant', 'milieu', 'arrière'][Math.round((0.8 - d.o.p[0]) / 0.05)] ?? '?';
    out.push({ nom: `io${k + 1}`, r: R_IO, debut: d.up.map((p) => W(pack, p)), fin: sortie(drill, q, 0.04).reverse(), circuit: 'dr-bloc-io',
      circuitLabel: `Bloc I/O : raccord ${k + 1} (colonne ${col + 1}, rangée ${row})`,
      circuitFrom: `Groupe : valve directionnelle M4-12-3, section ${sec}, orifice ${d.o.cote === 'ext' ? 'côté −Z' : 'côté +Z'} (hypothèse du modèle)`,
      circuitTo: `Foreuse : bloc I/O MA618, mamelon colonne ${col + 1}, rangée ${row} (affectation : hypothèse du modèle)` });
  });

  // 2 — Rotation et drain. Côté groupe : des orifices de l'AA4VG125 (flanc +Z), le long des pompes à z 0,27, sous le
  // réservoir vers −Z, jusqu'à la fenêtre du panneau bas du bout +X (y 0,19 à 0,53 ; z −0,51 à −0,33). Drain : de
  // l'orifice bas du double cooler, le long du flanc −Z sous les pompes.
  const nud = (o, e = 0.003) => o.p.map((c, i) => c + o.n[i] * e);
  const ra = nud(GROUPE_ORIFICES.rotA), rb = nud(GROUPE_ORIFICES.rotB), rc = nud(GROUPE_ORIFICES.refroidisseur);
  const inPack = (p, y, zw) => [p, [p[0], p[1], p[2] + 0.04], [p[0] + 0.03, y, p[2] + 0.095], [p[0] + 0.12, y, 0.27], [0.45, y, 0.275], [0.7, y, 0.265],
    [0.83, y, 0.2], [0.89, y, 0.02], [0.93, y - 0.005, -0.2], [1.02, y - 0.01, zw + 0.03], [1.12, y - 0.015, zw], [1.2, y - 0.015, zw]].map((q) => W(pack, q));
  const packD = [rc, [rc[0] + 0.05, rc[1], rc[2]], [-0.03, 0.242, -0.51], [0.4, 0.236, -0.495], [0.85, 0.236, -0.48], [1.05, 0.238, -0.44], [1.12, 0.24, -0.41], [1.2, 0.24, -0.41]].map((q) => W(pack, q));
  const tete = (o, e) => sortie(drill, dans(posee?.tete, { p: o.p.map((c, i) => c + TABLE.pos[i]), n: o.n }), e).reverse();
  const MO = MOTEUR_ORIFICES;
  out.push(
    { nom: 'B', r: R_HP, debut: inPack(rb, 0.46, -0.36), fin: tete(MO.B, 0.06), circuit: 'dr-rotation-b', circuitLabel: 'Rotation B : groupe ↔ moteur de la tête', circuitFrom: 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression supérieur (hypothèse du modèle)', circuitTo: 'Tête : moteur AA6VM160, orifice à bride du côté −Z (B : hypothèse du modèle)' },
    { nom: 'drain', r: R_IO, debut: packD, fin: tete(MO.drain, 0.045), circuit: 'dr-drain', circuitLabel: 'Drain du moteur de la tête → groupe', circuitFrom: 'Tête : raccord de drain du moteur AA6VM160', circuitTo: 'Groupe : orifice bas du double cooler SBV6 (hypothèse du modèle)' },
    { nom: 'A', r: R_HP, debut: inPack(ra, 0.335, -0.46), fin: tete(MO.A, 0.06), circuit: 'dr-rotation-a', circuitLabel: 'Rotation A : groupe ↔ moteur de la tête', circuitFrom: 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression inférieur (hypothèse du modèle)', circuitTo: 'Tête : moteur AA6VM160, orifice à bride du côté +Z (A : hypothèse du modèle)' },
  );

  // 3 — Eau : collecteur de refoulement +X de la pompe KF40, le long de la culasse.
  const S0 = WATER_SORTIE;
  out.push({ nom: 'eau', r: R_EAU, debut: sortie(water, S0, 0.06), fin: null, circuit: 'dr-eau', circuitLabel: 'Eau : waterpack → foreuse',
    circuitFrom: 'Waterpack : pompe Pratissoli KF40, collecteur de refoulement côté +X (hypothèse du modèle)',
    circuitTo: 'Foreuse : aucun raccord d\'eau modélisé (émerillon absent du manuel) — boyau arrêté au sol près de la foreuse' });

  // 4 — Câble de commande : du dernier point du tronçon de P026 (même section, même matière : pas de raccord visible)
  // à la fiche de la boîte électrique, à travers la fenêtre du panneau PP7169.
  const n = CABLE_PENDU.length, pr = GROUPE_ORIFICES.prise.p, FX = pr[0] - 0.105; // bout de la fiche (hors du panneau)
  const bas = CABLE_PENDU[n - 1];
  out.push({ nom: 'commande', r: R_CABLE, debut: [bas, [bas[0], bas[1] - 0.05, bas[2] - 0.001]].map((p) => W(cons, p)), fin: [[FX - 0.05, pr[1], pr[2]], [FX, pr[1], pr[2]]].map((p) => W(pack, p)),
    circuit: 'dr-commande', circuitLabel: 'Câble de commande : console → groupe', circuitFrom: 'Console : gros câble noir (P026)',
    circuitTo: 'Groupe : prise de la boîte électrique PA706 (hypothèse du modèle : seule prise modélisée)', cable: true });
  return out;
}

/** Boyaux et câble : bouts de raccords(), milieu inscrit (`tombes` : une entrée de _boyaux-tombes.js, en mm, par nom). */
export function boyaux(api, objets, tombes, posee = null) {
  const { S } = api;
  const out = raccords(objets, posee).map(({ nom, r, debut, fin, cable, ...etiquettes }) => {
    const c = tombes[nom], milieu = [];
    for (let i = 0; i < c.length; i += 3) milieu.push([c[i] / 1000, c[i + 1] / 1000, c[i + 2] / 1000]);
    const pts = [...debut, ...milieu, ...(fin ?? [])].map((p) => new THREE.Vector3(...p));
    let L = 0;
    for (let k = 1; k < pts.length; k++) L += pts[k].distanceTo(pts[k - 1]);
    const t = S.tube(pts, r, 'hose', { seg: Math.ceil(L / (r > 0.015 ? 0.03 : 0.025)), radial: r > 0.015 ? 12 : 8, ...(cable ? { ends: 'none' } : {}) });
    t.userData.hose = { pts, r };
    if (!cable && nom !== 'eau') gainer(t);
    return Object.assign(t.userData, etiquettes) && t;
  });
  // Fiche du câble : corps (dans la fenêtre du panneau, contre la prise), bague de verrouillage, presse-étoupe.
  const pr = GROUPE_ORIFICES.prise.p, FX = pr[0] - 0.105;
  const fiche = S.group(
    S.at(S.cyl(0.04, pr[0] - FX - 0.012, 'black', { axis: 'x', seg: 20 }), [(pr[0] + FX) / 2 - 0.006, pr[1], pr[2]]),
    S.at(S.ring(0.046, 0.039, 0.02, 'darkSteel', { axis: 'x', seg: 20 }), [pr[0] - 0.02, pr[1], pr[2]]),
    S.at(S.cyl(0.026, 0.03, 'black', { axis: 'x', seg: 6 }), [FX + 0.012, pr[1], pr[2]]),
  );
  fiche.applyMatrix4(objets.pack.matrixWorld); // posée comme le groupe
  out.push(fiche);
  return out;
}
