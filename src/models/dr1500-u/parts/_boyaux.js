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
//
// RACCORDS (retour de François, 21 décembre 2026 : « on voit plusieurs raccords hydrauliques mal raccordés ») : à chaque
// orifice, l'adaptateur, l'écrou tournant, le coude là où la place manque et la douille sertie (outil commun
// src/refonte/_commun/raccords.js) ; le boyau sort de la douille dans son axe et rejoint son tracé inscrit sans pli
// (joindre()). Les points d'accroche debut / fin de raccords() restent ceux du calcul de scripts/boyaux-tombes-dr.mjs.
import * as THREE from 'three';
import { TABLE } from '../layout.js';
import { BLOC_IO_RACCORDS } from './ensemble-pieces.js';
import { MOTEUR_ORIFICES } from './P011.js';
import { GROUPE_ORIFICES } from './P007.js';
import { WATER_SORTIE } from './P009.js';
import { CABLE_PENDU, GROS_CABLE } from './P026.js';
import { gainer } from '../../stm-1500/console-arriere.js';
import { trace, rayonMini, fondu } from '../../stm-1500/boyaux-machine.js';
import { gaineRuban } from '../../stm-1500/boyaux-photo.js';
import { raccord } from '../../../refonte/_commun/raccords.js';

// Rayons extérieurs. Sur les photos de la 2912, les boyaux sont de grosseurs bien différentes ; le manuel n'en donne
// aucune : grosseurs courantes pour ces organes (hypothèse du modèle).
const R_HP = 0.0235; // boyaux 1 1/4 po (rotation A et B : moteur de 160 cm³)
const R_DRAIN = 0.0145; // boyau 3/4 po (drain du moteur, basse pression)
const R_IO = [0.0125, 0.011, 0.0095]; // boyaux 5/8, 1/2 et 3/8 po du bloc I/O, par section de la valve (avant, milieu, arrière)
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
  /** Prise d'un raccord (monde) : { p, d, vers, adapt } ; vers : direction voulue après le raccord, dans le repère de la pièce. */
  const prise = (obj, o, { vers = null, ...plus } = {}) => ({ p: obj.localToWorld(V(o.p)), d: V(o.n).transformDirection(obj.matrixWorld), vers: vers && V(vers).transformDirection(obj.matrixWorld), adapt: true, ...plus });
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
    const is = Math.round((0.8 - d.o.p[0]) / 0.05), sec = ['avant', 'milieu', 'arrière'][is] ?? '?', r = R_IO[is] ?? 0.011;
    // Valve : coudes à 45° vers le flanc −Z, parallèles (ceux du côté +Z passent par-dessus ceux du côté −Z).
    const prises = [prise(pack, d.o, { vers: [0, 1, -1] }), prise(drill, q, { adapt: false })];
    out.push({ nom: `io${k + 1}`, r, prises, debut: d.up.map((p) => W(pack, p)), fin: sortie(drill, q, 0.04).reverse(), circuit: 'dr-bloc-io',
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
  // Tête : coudes tournés vers l'arrière, le long du mât (photo vue-ensemble de la 2912 : les boyaux filent vers l'arrière).
  const recul = dans(posee?.tete, { p: [0, 0, 0], n: [-1, 0, 0] }).n;
  const surTete = (o, vers = recul) => prise(drill, dans(posee?.tete, { p: o.p.map((c, i) => c + TABLE.pos[i]), n: o.n }), { vers });
  const G = GROUPE_ORIFICES;
  out.push(
    { nom: 'B', r: R_HP, prises: [prise(pack, G.rotB, { vers: [1, 0, 0] }), surTete(MO.B)], debut: inPack(rb, 0.46, -0.36), fin: tete(MO.B, 0.06), circuit: 'dr-rotation-b', circuitLabel: 'Rotation B : groupe ↔ moteur de la tête', circuitFrom: 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression supérieur (hypothèse du modèle)', circuitTo: 'Tête : moteur AA6VM160, orifice à bride du côté −Z (B : hypothèse du modèle)' },
    { nom: 'drain', r: R_DRAIN, prises: [prise(pack, G.refroidisseur), surTete(MO.drain)], debut: packD, fin: tete(MO.drain, 0.045), circuit: 'dr-drain', circuitLabel: 'Drain du moteur de la tête → groupe', circuitFrom: 'Tête : raccord de drain du moteur AA6VM160', circuitTo: 'Groupe : orifice bas du double cooler SBV6 (hypothèse du modèle)' },
    { nom: 'A', r: R_HP, prises: [prise(pack, G.rotA, { vers: [1, 0, 0] }), surTete(MO.A, posee ? recul : [0, -1, 0])], debut: inPack(ra, 0.335, -0.46), fin: tete(MO.A, 0.06), circuit: 'dr-rotation-a', circuitLabel: 'Rotation A : groupe ↔ moteur de la tête', circuitFrom: 'Groupe : pompe hydrostatique AA4VG125, orifice haute pression inférieur (hypothèse du modèle)', circuitTo: 'Tête : moteur AA6VM160, orifice à bride du côté +Z (A : hypothèse du modèle)' },
  );

  // 3 — Eau : collecteur de refoulement +X de la pompe KF40, le long de la culasse.
  const S0 = WATER_SORTIE;
  out.push({ nom: 'eau', r: R_EAU, prises: [prise(water, S0), null], debut: sortie(water, S0, 0.06), fin: null, circuit: 'dr-eau', circuitLabel: 'Eau : waterpack → foreuse',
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

/** Points inscrits (mm, à la suite) → points du monde. */
const inscrits = (c) => Array.from({ length: c.length / 3 }, (_, i) => new THREE.Vector3(c[3 * i], c[3 * i + 1], c[3 * i + 2]).multiplyScalar(0.001));
/** Points à pas constant sur une courbe sans boucle. */
const redecouper = (pts, pas) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 1500; return c.getSpacedPoints(Math.max(8, Math.round(c.getLength() / pas))); };

/**
 * D'un raccord ({ p, d } : départ du boyau dans la douille) à un tracé inscrit (points à partir de ce bout) : droit dans la
 * douille, puis courbe douce jusqu'à un point du tracé, le plus proche qui ne fasse pas plier le boyau. de, max : portion
 * du tracé où la courbe peut arriver (m depuis son début).
 */
function joindre(bout, pts, r, { de = 0.12, max = 1.1 } = {}) {
  let s = 0, mieux = null, note = -1e9;
  for (let k = 1; k < pts.length - 3 && s < max; k++) {
    s += pts[k].distanceTo(pts[k - 1]);
    if (s < de) continue;
    const t = pts[k + 1].clone().sub(pts[k - 1]).normalize().negate();
    for (const long of [0.9, 1.05, 1.25, 1.5]) {
      const c = trace(bout, { p: pts[k], d: t }, r, { long, droit: 3.9 }), n = Math.min(rayonMini(c) / r, 9) - 5 * s - 0.6 * (long - 0.9);
      if (n > note) { note = n; mieux = [...c, ...pts.slice(k + 1)]; }
    }
  }
  return mieux;
}

/** Efface les plis (rayon de moins de 6,5 fois celui du boyau) d'un tracé à pas constant ; les n0 premiers et n1 derniers points (douilles) ne bougent pas. */
function deplier(pts, r, n0, n1) {
  const P = pts.map((p) => p.clone()), u = new THREE.Vector3(), v = new THREE.Vector3(), bas = r + 0.003;
  for (let t = 0; t < 400; t++) {
    let plis = 0;
    for (let i = n0; i < P.length - n1; i++) {
      u.copy(P[i]).sub(P[i - 1]); v.copy(P[i + 1]).sub(P[i]);
      if (u.angleTo(v) < (u.length() + v.length()) / 2 / (6.5 * r)) continue;
      plis++;
      for (let j = Math.max(n0, i - 3); j <= Math.min(P.length - n1 - 1, i + 3); j++) { u.copy(P[j - 1]).add(P[j + 1]).multiplyScalar(0.5); P[j].lerp(u, 0.5); if (P[j].y < bas) P[j].y = bas; }
    }
    if (!plis) break;
  }
  return P;
}

/** Gros câble de la console d'un seul tenant (option grosCable de P026, repère de la console) : du presse-étoupe à la fiche de la boîte électrique. */
export function cableConsole(place, groupe, tombes) {
  const pose = ({ pos, yaw }) => new THREE.Matrix4().makeRotationY(yaw || 0).setPosition(...pos);
  const C = pose(place), P = pose(groupe), pr = GROUPE_ORIFICES.prise.p, FX = pr[0] - 0.105;
  const debut = CABLE_PENDU.map((p) => new THREE.Vector3(...p).applyMatrix4(C));
  const fiche = { p: new THREE.Vector3(FX + 0.004, pr[1], pr[2]).applyMatrix4(P), d: new THREE.Vector3(-1, 0, 0).transformDirection(P) };
  const pts = joindre(fiche, [...debut, ...inscrits(tombes.commande)].reverse(), R_CABLE, { de: 0.1 }).reverse(), inv = C.clone().invert();
  return redecouper(pts, 0.05).map((p) => p.applyMatrix4(inv).toArray());
}

/**
 * Faisceau de la tête sous gaine (unité 2912, photos vue-ensemble et dessous-glissiere : les boyaux du moteur passent par-dessus
 * le bord +Z du mât et pendent dessous, serrés dans une gaine spiralée d'une dizaine de centimètres tenue par de larges
 * colliers) : entre le bord du mât et le plancher, les trois tracés (A, drain, B, du groupe vers la tête) se rapprochent
 * d'une ligne commune et s'y tiennent côte à côte. Rend { traces, gaine, colliers } (points).
 */
function serrerFaisceau(traces) {
  const T = traces.map((q) => redecouper(q.slice().reverse(), 0.02)), Yb = 0.32;
  const debut = T.map((P) => { let i = 5; while (i < P.length - 5 && !(P[i].z > 0 && P[i - 2].y - P[i + 2].y > 0.066)) i++; return i; });
  const fin = T.map((P, j) => { let i = debut[j]; while (i < P.length - 5 && P[i].y > Yb) i++; return i; });
  const N = 80, a = new THREE.Vector3(), doux = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
  const lu = (P, x) => { const i = Math.min(P.length - 2, Math.floor(x)); return P[i].clone().lerp(P[i + 1], x - i); };
  const axe = Array.from({ length: N + 1 }, (_, n) => { const c = new THREE.Vector3(); T.forEach((P, j) => c.add(lu(P, debut[j] + ((fin[j] - debut[j]) * n) / N)));
    // Le faisceau est raide : lâché du bord du mât, il fait le ventre vers l'extérieur et vers l'arrière avant de toucher le plancher.
    const b = Math.sin((Math.PI * n) / N); return c.divideScalar(3).add(new THREE.Vector3(-0.13 * b * b, 0, 0.15 * b)); });
  // Places dans la gaine : A et B côte à côte, le drain dans leur creux ; l'ensemble tourne un peu sur lui-même.
  const place = [[0.0245, 0], [0, 0.0335], [-0.0245, 0]];
  const neufs = T.map((P, j) => {
    const milieu = [];
    for (let n = 0; n <= N; n++) {
      const t = n / N, w = doux(t / 0.27) * doux((1 - t) / 0.16), d = a.copy(axe[Math.min(N, n + 1)]).sub(axe[Math.max(0, n - 1)]).normalize();
      const u = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), v = new THREE.Vector3().crossVectors(d, u).negate(), an = 0.9 * (t - 0.5);
      const [x, y] = place[j], X = x * Math.cos(an) - y * Math.sin(an), Z = x * Math.sin(an) + y * Math.cos(an);
      const c = axe[n].clone().addScaledVector(u, X).addScaledVector(v, Z);
      milieu.push(lu(P, debut[j] + (fin[j] - debut[j]) * t).lerp(c, w));
    }
    return [...P.slice(0, debut[j] - 1), ...milieu, ...P.slice(fin[j] + 2)].reverse();
  });
  const dans = axe.slice(Math.round(0.24 * N), Math.round(0.88 * N) + 1);
  return { traces: neufs, gaine: dans, colliers: [0.06, 0.5, 0.94].map((u) => { const i = Math.max(1, Math.min(dans.length - 2, Math.round(u * (dans.length - 1)))); return { p: dans[i], d: dans[i + 1].clone().sub(dans[i - 1]).normalize() }; }) };
}

/**
 * Boyaux de la place : raccords aux deux bouts, milieu inscrit (`tombes` : une entrée de _boyaux-tombes.js, en mm, par nom).
 * faisceau : boyaux de la tête serrés sous gaine (unité 2912). Le câble de commande est celui de la console (cableConsole()).
 */
export function boyaux(api, objets, tombes, posee = null, { faisceau = false } = {}) {
  const { S } = api, liste = raccords(objets, posee), out = [];
  const traces = new Map(), bouts = new Map();
  for (const q of liste) {
    if (q.cable) continue;
    const { nom, r, prises, debut } = q;
    const [A, B] = prises.map((o) => {
      if (!o) return null;
      // Mâle déjà porté par la pièce (adapt: false) : l'écrou le coiffe d'un tiers de rayon.
      return raccord({ p: o.p.clone().addScaledVector(o.d, o.adapt ? 0 : -0.35 * r), d: o.d }, r, { vers: o.vers, adapt: o.adapt });
    });
    // Le boyau ne descend jamais plus bas que son rayon : le calcul a pu être fait avec un boyau un peu plus fin.
    const fixes = debut.map((p) => new THREE.Vector3(...p)), milieu = inscrits(tombes[nom]).map((p) => p.setY(Math.max(p.y, r + 0.003)));
    let pts = joindre(A, [...fixes, ...milieu], r, { de: fixes.length > 6 ? 0.25 : 0.12 });
    if (B) pts = joindre(B, pts.slice().reverse(), r).reverse();
    traces.set(nom, pts); bouts.set(nom, [A, B].filter(Boolean).map((a) => a.objet));
  }
  if (faisceau) {
    const f = serrerFaisceau(['A', 'drain', 'B'].map((n) => traces.get(n)));
    ['A', 'drain', 'B'].forEach((n, j) => traces.set(n, f.traces[j]));
    out.push(gaineRuban(f.gaine, 0.0535, 0.05));
    for (const { p, d } of f.colliers) { const c = S.ring(0.0605, 0.05, 0.055, 'rubber', { seg: 28 }); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); c.position.copy(p); out.push(c); }
  }
  for (const { nom, r, cable, prises, debut, fin, ...etiquettes } of liste) {
    // Câble de commande : modélisé d'un seul tenant avec la console (P026, repère 14) ; ici, seulement son étiquette.
    if (cable) { objets.cons.traverse((o) => { if (o.userData.grosCable) Object.assign(o.userData, etiquettes); }); continue; }
    const tete = Math.ceil((4 * r) / 0.03) + 1;
    let pts = deplier(redecouper(traces.get(nom), 0.03), r, tete, tete);
    const embouts = bouts.get(nom);
    if (!prises[1]) {
      // Eau : aucun raccord d'eau sur la foreuse au manuel ; le boyau débranché finit au sol sur un bouchon (l'audit le dit
      // LIBRE : exception voulue).
      const n = pts.length, p = pts[n - 1], d = pts[n - 6].clone().sub(p).setY(0).normalize(), e = raccord({ p, d }, r, { adapt: false });
      const b = S.group(S.at(S.cyl(1.05 * r, 0.018, 'zinc'), [0, 0.007, 0]), S.at(S.nut(2.6 * r, 0.018, 'zinc'), [0, 0.024, 0]));
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate()); b.position.copy(p); embouts.push(e.objet, b);
      pts = [...pts.slice(0, n - 9), ...[7, 5, 3.6].map((k) => p.clone().addScaledVector(d, (3.3 + k) * r)), e.p];
    }
    let L = 0;
    for (let k = 1; k < pts.length; k++) L += pts[k].distanceTo(pts[k - 1]);
    const t = S.tube(pts, r, 'hose', { seg: Math.ceil(L / (r > 0.015 ? 0.03 : 0.025)), radial: r > 0.02 ? 14 : r > 0.012 ? 12 : 10, ends: 'none' });
    t.userData.hose = { pts, r };
    const e = fondu(...embouts); e.userData.isTubeEnds = true; t.add(e);
    if (nom !== 'eau') gainer(t);
    out.push(Object.assign(t.userData, etiquettes) && t);
  }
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
