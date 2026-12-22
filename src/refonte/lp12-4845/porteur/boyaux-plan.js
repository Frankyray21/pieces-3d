// Plan des boyaux entre la cassette, le bras et la tête, d'après le schéma DR600-MU-HYD-114 (pages P001 et P002 du manuel) :
// orifices de départ et d'arrivée, circuits, passages. Les orifices sont recalculés pour chaque position de la machine ;
// les tracés, eux, sont calculés d'avance (boyaux-calcul.mjs → traces-tete.js) et posés par boyaux.js.
import { S, G, C, THREE, BRAS, POSE_MAT, COUETTE, prise, prisePosee, raccordPose } from '../commun.js';
import { PRISES as K } from '../cassette/prises.js';
import { PRISES as TETE, MALES } from '../mat/prises.js';
import { prisesP004 } from '../bras/prises.js';

/** Rayon de courbure minimal, en rayons de boyau. */
export const RC = 8.5;
export const GAINE = { r: 0.066, ep: 0.0035 };

/** Axe de la couette. Forage : tracé accepté par le client (COUETTE), départ recalé devant la plaque ; transport : passée par-dessus le mât. */
export function axeCouette(ch) {
  if (ch) {
    // Du bas du support jusqu'à son dessus : l'axe accepté, abaissé de 18 mm pour poser sur le support refait. Sur la tête, la
    // gaine passe sur l'oreille du boîtier (1,80 m) et se couche derrière elle.
    const i = COUETTE.findIndex((p) => p[1] > 1.9), f = COUETTE.findIndex((p) => p[2] < -0.6);
    return [[4.69, 1.045, 0.86], [4.79, 1.04, 0.795], [4.885, 1.075, 0.695], [4.95, 1.16, 0.57], [4.97, 1.31, 0.435], [4.978, 1.49, 0.31], [5.0, 1.68, 0.185], ...COUETTE.slice(i, f).map(([x, y, z]) => [x, y - 0.018, z]), [5.545, 1.91, -0.689], [5.622, 1.858, -0.83], [5.712, 1.84, -0.97], [5.82, 1.852, -1.11], [5.92, 1.876, -1.21], [6.02, 1.886, -1.275], [6.1, 1.882, -1.308]];
  }
  // Transport : le mou pend sous le mât, frotte au pied du stabilisateur droit, remonte entre le bras et le mât et se couche sur
  // le mât puis sur le boîtier de rotation. Corde pesante relâchée sur les pièces (Ø 143 mm, courbure d'au moins 0,25 m).
  return [[4.69, 1.035, 0.87], [4.825, 0.982, 0.806], [4.902, 0.872, 0.722], [4.904, 0.751, 0.62], [4.861, 0.669, 0.491], [4.781, 0.638, 0.357], [4.678, 0.672, 0.242], [4.593, 0.777, 0.16], [4.549, 0.926, 0.125], [4.528, 1.084, 0.111], [4.515, 1.243, 0.102], [4.504, 1.403, 0.095], [4.496, 1.563, 0.09], [4.489, 1.723, 0.085], [4.483, 1.883, 0.084], [4.485, 2.035, 0.13], [4.498, 2.136, 0.25], [4.529, 2.148, 0.404], [4.597, 2.098, 0.539], [4.699, 2.028, 0.641], [4.808, 1.979, 0.745], [4.906, 1.926, 0.859], [4.95, 1.9, 0.92]];
}

const h = (p, d) => prise(p, d);
/** Té de pilotage vissé sur un orifice : { objet, bout (suite de la ligne), pilote }. */
function te(q, r, cote) {
  const c = q.p.clone().addScaledVector(q.d, 2.9 * r), f = c.clone().addScaledVector(cote, 1.9 * r), g = G(
    S.rod(q.p.clone().addScaledVector(q.d, -0.1 * r), q.p.clone().addScaledVector(q.d, 1.1 * r), 1.25 * r, 'zinc', 6),
    S.rod(q.p.clone().addScaledVector(q.d, 1.05 * r), q.p.clone().addScaledVector(q.d, 4.9 * r), 1.12 * r, 'zinc', 14), S.rod(c, f, 1.0 * r, 'zinc', 12));
  return { objet: g, bout: h(q.p.clone().addScaledVector(q.d, 4.85 * r), q.d), pilote: h(f, cote) };
}
/** Tête d'eau au bout arrière de la broche creuse XHS (alésage du chapeau 91-117 : Ø 79 mm) : manchon, corps, orifice. */
function teteEau(q) {
  const o = S.lathe([[0, -0.03], [0.0385, -0.03], [0.0392, -0.027], [0.0392, 0], [0.046, 0], [0.046, 0.012], [0.044, 0.014], [0.034, 0.014], [0.034, 0.034], [0.036, 0.036], [0.036, 0.05], [0.031, 0.055], [0.021, 0.055], [0.021, 0.063], [0, 0.063]], 'steel', { seg: 28 }), g = G(o);
  g.position.copy(q.p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d); return { objet: g, bout: h(q.p.clone().addScaledVector(q.d, 0.0628), q.d) };
}
/** Traversée de cloison dans un trou de la plaque percée : corps, deux écrous, bouchon derrière. */
function cloison(q, r) {
  const P = (t) => q.p.clone().addScaledVector(q.d, t);
  return { objet: G(S.rod(P(-0.022), P(0.011), 0.0125, 'zinc', 14), S.rod(P(-0.0195), P(-0.01), 0.0185, 'zinc', 6), S.rod(P(-0.0005), P(0.0095), 0.0185, 'zinc', 6), S.rod(P(-0.033), P(-0.0205), 0.0145, 'zinc', 6)), bout: h(P(0.0108), q.d) };
}

/**
 * Liaisons : nom: { A, B (prises), r, circuit, optA, optB (options de raccordPose), via, gaine, fam (nappe), mou (longueur en plus), plus }.
 * gaine : boyau pris dans la couette (dehors : lié contre elle) ; de, a : abscisses en part de sa longueur.
 */
export function liaisons(ch) {
  const M = ch ? ch.mat.clone().multiply(POSE_MAT) : POSE_MAT, m4 = new THREE.Matrix4().makeTranslation(...BRAS), L = {};
  const t = (n) => { const q = prisePosee(TETE.P014[n], M); if (MALES.includes(n)) q.p.addScaledVector(q.d, -0.004); return q; }, // l'écrou couvre le bout du mâle
    male = (n) => (MALES.includes(n) ? { adapt: false } : {}), pose = (q) => (Array.isArray(q) ? q.map(pose) : q.p ? prisePosee(q, m4) : Object.fromEntries(Object.entries(q).map(([k, x]) => [k, pose(x)])));
  const pb = prisesP004(ch), b = Object.fromEntries(Object.entries(pb).map(([k, q]) => [k, pose(q)])), pl = K.plaqueAvant, bc = K.banc16, b6 = K.bloc6;
  // ------------------------------------------------------------- tête, dans la couette ; [u, w] : place dans la gaine
  const dans = (n, de, vers, r, u, w, circuit, o = {}, viaF = null, viaT = null) => { L[n] = { A: pl[de], B: t(vers), r, circuit, optB: { ...male(vers), ...(o.versB ? { vers: o.versB } : {}) }, gaine: { de: 0, a: 1, u, w }, fam: 'tete', mou: ch ? 1.3 : 1.25, ...(ch ? viaF && { viaB: viaF } : viaT && { viaB: viaT }), ...o }; };
  const F = !!ch;
  dans('rotA', 'rotF', 'rotationA', 0.019, -0.018, -0.0195, ['rotation', 'Rotation de la tête', 'Plaque, ROTATION (femelle)', 'Moteur de rotation, A'], {}, [[6.36, 1.9, -1.5], [6.52, 1.78, -1.64]]);
  dans('rotB', 'rotM', 'rotationB', 0.019, -0.018, 0.0195, ['rotation', 'Rotation de la tête', 'Plaque, ROTATION (mâle)', 'Moteur de rotation, B'], {}, [[6.38, 1.91, -1.13], [6.63, 1.92, -1.07]]);
  dans('drain', 't3', 'drain', 0.011, 0.012, 0.024, ['retour-forage', 'Drain du moteur de rotation (T3)', 'Moteur de rotation, carter', 'Plaque, DRAIN T3'], { versB: [-1, 0, 0] }, [[6.34, 1.9, -1.4]]);
  dans('serre', 'clamp', 'serreTiges', 0.009, 0.03, 0, ['mandrin', 'Serre-tiges', 'Plaque, CLAMP', 'Serre-tiges Boyles'], {}, [[6.4, 1.92, -1.52], [6.8, 1.75, -1.62]], [[5.05, 1.9, 1.05], [5.28, 1.45, 1.04], [5.46, 1.28, 0.94]]);
  dans('mandrin', 'chuck', 'mandrin', 0.009, 0.0105, 0.0015, ['mandrin', 'Mandrin', 'Plaque, CHUCK', 'Mandrin'], {}, [[6.3, 1.86, -1.58], [6.4, 1.6, -1.65]], [[5.09, 1.76, 1.08], [5.09, 1.5, 1.13], [5.0, 1.38, 1.01]]);
  dans('hs1', 'hsF', 'headspeed1', 0.007, 0.014, -0.0175, ['mandrin', 'Vitesse de la tête (headspeed)', 'Plaque, HEADSPEED (femelle)', 'Moteur de rotation, X1'], {}, [[6.5, 1.94, -1.34], [6.85, 1.85, -1.42]]);
  dans('hs2', 'hsM', 'headspeed2', 0.007, 0.03, -0.0185, ['mandrin', 'Vitesse de la tête (headspeed)', 'Plaque, HEADSPEED (mâle)', 'Moteur de rotation, X2'], {}, [[6.5, 1.94, -1.27], [6.85, 1.85, -1.26]]);
  // Avance et eau : liées contre la couette dans les deux positions (mêmes boyaux) ; elles la quittent au-dessus du support ou du mât.
  const hors = (n, de, vers, r, circuit, g, gT, viaT) => { L[n] = { A: pl[de], B: t(vers), r, circuit, mou: F ? 1.25 : 1.35, ...(viaT && !F ? { viaB: viaT } : {}), optB: male(vers), gaine: { dehors: true, rad: GAINE.r + GAINE.ep + r + 0.0015, ...(F ? g : gT) }, fam: n === 'eau' ? 'eau' : 'avance' }; };
  hors('avanceA', 'feedM', 'avanceA', 0.015, ['avance', 'Avance', 'Plaque, FEED (mâle)', 'Vérin d’avance, avant'], { de: 0.09, a: 0.56, ang: [[0, 95], [0.3, 118], [1, 118]] }, { de: 0.09, a: 0.62, ang: [[0, 100], [0.3, 180], [1, 180]] }, [[4.3, 2.1, 0.18], [4.02, 2.12, 0.42], [3.84, 1.96, 0.68]]);
  hors('avanceB', 'feedF', 'avanceB', 0.015, ['avance', 'Avance', 'Plaque, FEED (femelle)', 'Vérin d’avance, fond'], { de: 0.09, a: 0.54, ang: [[0, 116], [0.3, 139], [1, 139]] }, { de: 0.09, a: 0.6, ang: [[0, 122], [0.3, 203], [1, 203]] }, [[4.26, 2.09, 0.16], [3.96, 2.11, 0.4], [3.77, 1.96, 0.68]]);
  hors('eau', 'eau', 'eau', 0.015, ['eau-forage', 'Eau de forage', 'Plaque, eau (pompe triplex)', 'Tête d’eau de la broche'], { de: 0.09, a: 0.86, ang: [[0, 55], [0.3, 75], [0.6, 85], [0.8, 140], [1, 140]] }, { de: 0.09, a: 0.65, ang: [[0, 78], [0.3, 157], [1, 157]] }, [[4.35, 2.12, 0.28], [4.17, 2.08, 0.55], [4.1, 1.88, 0.71]]);
  const TEAU = teteEau(t('eau')); Object.assign(L.eau, { B: TEAU.bout, plus: TEAU.objet });
  // ------------------------------------------------------------- banc à leviers 16 : fonctions du bras
  const banc = (n, i, cote, B, circuit, o = {}) => { L[n] = { A: bc[`${cote}${i}`], B, r: 0.009, circuit, mou: 1.1, fam: `banc${o.nappe ?? i}`, ...o }; };
  const deux = (id, nom, i, p, versP, o = {}) => ['a', 'b'].forEach((c, k) => banc(`${id}${c.toUpperCase()}`, i, c, p[k], [`bras-${id}`, nom, `Banc à leviers 16, tranche ${i} (${c.toUpperCase()})`, versP], { ...o, ...(o.k?.[k] || {}) }));
  const cl = [4, 6, 0, 2].map((i) => cloison(b.passeGlissiere[i])), acc = [];
  deux('longitudinal', 'Longitudinal (glissière du mât)', 1, [cl[0].bout, cl[1].bout], 'Plaque percée de la glissière', { nappe: 'g', k: [{ plus: cl[0].objet }, { plus: cl[1].objet }] });
  const bas = b.freinSupport.d.clone().cross(b.ygiSupport[0].d).normalize(), TE = te(b.ygiSupport[0], 0.009, bas), basL = b.freinL.p.clone().sub(b.ygiL[0].p).projectOnPlane(b.ygiL[0].d).normalize(), TL = te(b.ygiL[0], 0.009, basL);   // bas : sous le bloc YGI
  deux('dip', 'Inclinaison latérale (première couronne)', 2, [TE.bout, b.ygiSupport[1]], 'Bloc anti-choc YGI du support IMO', { optB: { vers: [-1, 0, 0] }, k: [{ plus: TE.objet }, {}] });
  deux('levee', 'Levée du bras', 3, [b.levee.fond, b.levee.tige], 'Vérin de levée', { optB: { vers: [0.8, -0.6, 0] } });
  deux('table', 'Rotation de la table', 4, [cl[2].bout, cl[3].bout], 'Plaque percée de la glissière', { nappe: 'g', k: [{ plus: cl[2].objet }, { plus: cl[3].objet }] });
  deux('inclinaison', 'Inclinaison du mât', 5, [b.inclinaison.fond, b.inclinaison.tige], 'Vérin d’inclinaison', {});
  deux('stinger', 'Stingers et extension du mât', 6, b.selecteurBanc, 'Sélecteur 6/2', {});
  deux('mast', 'Rotation du mât (seconde couronne)', 7, [TL.bout, b.ygiL[1]], 'Bloc anti-choc YGI de la seconde couronne', { k: [{ plus: TL.objet }, {}] });
  // Sélecteur → swivel → glissière : quatre voies (repères 3 et 13 du plan). Les deux des stingers entre sélecteur et swivel sont posées dans P004.
  ['A', 'B'].forEach((c, k) => { L[`ext${c}`] = { A: b.selecteurExtension[k], B: b.swivelSupport[2 + k], r: 0.007, circuit: ['bras-extension', 'Extension du mât', `Sélecteur 6/2, extension ${c}`, `Swivel GA068, voie ${3 + k}`], fam: 'ext', mou: 1.1, optB: k ? { vers: [ch ? 1 : -1, 0.3, 0] } : {} }; });
  [1, 3, 5, 7].forEach((i, k) => { const x = cloison(b.passeGlissiere[i]), e = k > 1; L[`tour${k + 1}`] = { A: b.swivelTournant[k], B: x.bout, r: 0.007, plus: x.objet, circuit: e ? ['bras-extension', 'Extension du mât', `Swivel GA068, voie ${k + 1}`, 'Plaque percée de la glissière'] : ['bras-stinger', 'Stingers', `Swivel GA068, voie ${k + 1}`, 'Plaque percée de la glissière'], fam: 'tour', mou: 1.15, via: ch ? [] : [[], [], [[5.7, 1.41, -0.27], [5.73, 1.46, -0.08]], [[5.67, 1.47, -0.19]]][k] }; });
  // ------------------------------------------------------------- desserrage des freins White (pilotage, trait pointillé du plan)
  L.freinS = { A: TE.pilote, B: b.freinSupport, r: 0.007, circuit: ['frein-couronnes', 'Desserrage des freins des couronnes', 'Bloc anti-choc YGI (té de pilotage)', 'Frein White, première couronne'], fam: 'frein', via: [TE.pilote.p.clone().add(b.freinSupport.p).multiplyScalar(0.5).addScaledVector(b.freinSupport.d, -0.01).addScaledVector(bas, 0.2)], optB: { vers: bas } };
  L.freinL = { A: TL.pilote, B: b.freinL, r: 0.007, circuit: ['frein-couronnes', 'Desserrage des freins des couronnes', 'Bloc anti-choc YGI (té de pilotage)', 'Frein White, seconde couronne'], fam: 'frein' };
  // ------------------------------------------------------------- stabilisateurs (bloc 6)
  const st = b6, patte = (n, i, B, nom, arriere) => ['A', 'B'].forEach((c, k) => { L[`${i}${c}`] = { A: st[`${i}${c}`], B: B[k], r: 0.009, circuit: [`patte-${i}`, `Stabilisateur ${nom}`, `Bloc 6 des pattes, ${n}${c}`, `Vérin du stabilisateur ${nom}`], fam: arriere ? 'pattesAr' : i, arriere, optB: arriere ? { vers: [1, 0, 0] } : {} }; });
  patte('1', 'avG', [b.stabilisateurG.fond, b.stabilisateurG.tige], 'avant gauche'); patte('2', 'avD', [b.stabilisateurD.fond, b.stabilisateurD.tige], 'avant droit');
  const sr = K.stabilisateurs;
  patte('3', 'arG', [sr.gaucheBas, sr.gaucheHaut], 'arrière gauche', true); patte('4', 'arD', [sr.droitBas, sr.droitHaut], 'arrière droit', true);
  return L;
}
/** Raccords posés aux deux bouts d'une liaison. */
export const bouts = (l) => ({ a: raccordPose(l.A, l.r, l.optA || {}), b: raccordPose(l.B, l.r, l.optB || {}), plus: l.plus || null });
