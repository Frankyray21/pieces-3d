// Lot de sécurité de la place de travail (poste ITH Cubex), refait à neuf par Opus 5.6 d'après les six photos de places de
// travail (PH1 à PH6) et les cotes d'articles courants de data.json. Relevé : RELEVE.md. L'extincteur et la trousse sont
// ceux du nouveau poste de secours. Mètres, sol à y = 0 ; les pièces sont dessinées en pouces.
import { Lot, PO, RAD, pose, poseur, salir } from '../_racks/securite.js';
import { extincteur, trousse } from '../poste-secours/index.js';
import { RUBAN, AFFICHES, CARTE, CHARGES, PENDUES, affiche, affichePendue, carte, fil, noeud, ruban, yRuban } from './signalisation.js';
import { SORTIES, casing, cone, couvercle, monterie, solGalerie } from './sol.js';
import { boiteGroupe, cadenas, etiquette, lien, pince, trouBoite, trouPince } from './cadenassage.js';
import { blocRetractable, harnais, longe } from './antichute.js';
import { barrette, crochet, etrier, mur } from './paroi.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Photos PH1 à PH6 (casings, couvercle de trou, style des affiches, place de travail) ; cotes d\'articles courants du commerce ; monterie, cadenassage et antichute sans photo : formes supposées',
};
const po = (...p) => p.map((x) => x * PO);

/** Barricade : ruban noué à deux fils du grillage, carte d'identification. charges : ce qui pend au ruban (vue d'ensemble : les
 *  affiches aussi). */
export function P02(api, { charges = [CARTE] } = {}) {
  const put = poseur(api), D = RUBAN.demi;
  put('1', ruban(charges), [0, 0.25, 0]);
  put('2', noeud(-D, 1, 1), [-0.2, 0.1, 0.1]);
  put('2', noeud(D, -1, 2), [0.2, 0.1, 0.1]);
  const [x] = CARTE; put('3', pose(carte(), po(x, yRuban(x, charges) - 1.35 - 0.7, 0.25), [0, 0, 3]), [0, -0.15, 0.25]);
  for (const s of [-1, 1]) put('4', salir(fil(s * D)), [s * 0.35, 0, -0.1]);
  return { view: { dir: [0.2, 0.25, 1] } };
}

/** Affiches : accès interdit, forage en cours, forage à distance. */
export function P03(api) {
  const put = poseur(api);
  AFFICHES.forEach((_, i) => put(String(i + 1), pose(affiche(i).fin(), [(i - 1) * 0.36, 0, 0]), [(i - 1) * 0.1, 0, 0.05]));
  return { view: { dir: [0, 0.1, 1] } };
}

export function P04(api) { api.part('1', cone(), null); return { view: { dir: [0.6, 0.45, 1] } }; }

export function P05(api) {
  const put = poseur(api), C = [[0, 0], [0.34, 0.2], [-0.32, 0.13]];
  api.add(solGalerie([-0.78, 0.82], [-0.5, 0.7], C.map((c, k) => [...c, k]), { flaques: [[-0.02, 0.33, 0.15, 0.055, 0.05]], ep: 0.1, cailloux: 90 }));
  C.forEach(([x, z], i) => put('1', pose(casing(i), [x, 0, z], [0, i * 70, 0]), [x * 0.6, 0.25 + i * 0.05, 0]));
  return { view: { dir: [0.4, 0.8, 1] } };
}
export function P06(api) { api.part('1', couvercle(), null); return { view: { dir: [0.3, 1, 0.8] } }; }
export function P07(api) { api.part('1', monterie(), null); return { view: { dir: [0.5, 0.9, 1] } }; }

/** Cadenassage : pince dans le trou 3 de la patte, trois cadenas personnels rouges ; cadenas bleu dans le trou 8. */
export function P08(api) {
  const put = poseur(api), Y0 = 0.9 / PO, at = (p) => po(p[0], p[1] + Y0, p[2]);
  put('1', salir(pose(boiteGroupe(), at([0, 0, 0]))), [0, 0.12, -0.1]);
  // L'anneau passe dans les deux tôles : son bas de cercle intérieur porte sur le trou.
  const t = trouBoite(2), c = [t[0], t[1] - 0.63 + 0.07, t[2]], H = (k) => { const [a, b] = trouPince(k); return [c[0], c[1] + b, c[2] - a]; };
  put('2', pose(pince().fin(), at(c), [0, 90, 0]), [-0.05, -0.05, 0.15]);
  // Cadenas : devant en bas ; devant en haut, couché à gauche sur le premier ; derrière, couché à droite ; bleu dans la patte.
  // Chaque étiquette pend sous son cadenas, au bout de son lien : `et` = œillet (écart x, z au corps), rotation, brin d'anse.
  const b = trouBoite(7), pend = [
    { c: 'rouge', h: H(5), inc: 0, yaw: 0, s: 1, et: [0.5, 0.3], r: [0, -58, 2] },
    { c: 'rouge', h: H(1), inc: -46, yaw: 0, s: -1, et: [-0.42, -0.5], r: [0, 7, -3] },
    { c: 'rouge', h: H(4), inc: 42, yaw: 0, s: 1, et: [0.4, -0.5], r: [0, -9, 3] },
    { c: 'bleu', h: [b[0], b[1] - 0.005, b[2]], inc: 0, yaw: 72, s: 1, et: [0.42, -0.5], r: [0, -8, -2] },
  ];
  pend.forEach(({ c: coul, h, inc, yaw, s, et, r }, i) => {
    const g = [h[0], h[1] - 0.565, h[2]], m = new api.THREE.Matrix4().makeRotationFromEuler(new api.THREE.Euler(0, yaw * RAD, inc * RAD)).setPosition(...g), w = (...p) => new api.THREE.Vector3(...p).applyMatrix4(m), ec = [-0.05 + (i - 1) * 0.06, -0.08 - i * 0.02, 0.3];
    put('3', pose(cadenas(coul, i).fin(), at(g), [0, yaw, inc]), ec);
    // Bas du corps (coins) et milieu : l'œillet se place dessous, le lien passe derrière le corps ou le long de son flanc.
    const bas = Math.min(w(0.75, -2.9, 0).y, w(-0.75, -2.9, 0).y), mil = w(0, -2, 0), q = [mil.x + et[0], bas - 0.42, mil.z + et[1]], brin = w(s * 0.5, -0.8, 0), axe = w(s * 0.5, 0, 0).sub(brin).toArray();
    const via = inc ? [w(s * 0.35, -2.5, -0.5), w(s * 0.42, -1.3, -0.5)] : [w(s * 0.93, -2.3, 0), w(s * 0.9, -1.15, 0)];
    const G = new api.THREE.Group(); G.add(pose(etiquette(i).fin(), at(q), r), pose(lien(q, via, brin.toArray(), axe), at([0, 0, 0]))); put('4', G, [ec[0], ec[1] - 0.05, 0.42]);
  });
  return { view: { dir: [0.35, 0.15, 1] } };
}

/** Protection contre les chutes : harnais porté, longe à l'anneau dorsal, bloc rétractable. mur (vue d'ensemble) : place du
 *  bloc quand l'ensemble est accroché, dos à la paroi ; la longe s'étale alors vers l'avant. */
export function P09(api, { mur = null } = {}) {
  const put = poseur(api), h = harnais();
  put('1', h.sangles, [0, 0, 0]);
  put('2', salir(h.anneau), [0, 0.05, -0.18]);
  put('3', salir(h.boucles), [0, 0, 0.12]);
  put('4', salir(h.plaque), [0, 0.02, -0.1]);
  put('5', salir(longe(h, mur ? 1 : -1)), [0.1, 0, -0.35]);
  put('6', salir(pose(blocRetractable(), ...(mur ? [mur.bloc, [0, 90, 0]] : [[-0.62, 1.25, -0.1], [0, 180, 0]]))), [-0.3, 0.1, 0]);
  return { view: { dir: [0.45, 0.2, -1] } };
}

/** Le lot complet, disposé comme sur une place de travail : le ruban barre la galerie d'une paroi à l'autre ; ce qui pend
 *  tient au treillis de ces deux parois (décor hors liste), le reste est posé dans la boue. */
export function P01(api) {
  const put = poseur(api), D = RUBAN.demi * PO, zR = -0.8;
  // Parois : le fil du bord est celui du nœud ; gauche tournée de 45°, droite de −50°, vers la galerie.
  const G = { p: [-D, 0, zR], r: 45 }, R = { p: [D, 0, zR], r: -50 };
  const sur = (m, [x, y, z]) => { const a = m.r * RAD; return [m.p[0] + (x * Math.cos(a) + z * Math.sin(a)) * PO, y * PO, m.p[2] + (z * Math.cos(a) - x * Math.sin(a)) * PO]; };
  const xC = -11.81, xB = 20.6, xH = 40.2, dH = 8.9, yB = 49.21, dB = 5.6;   // boîte, bloc, harnais ; écart du harnais ; bloc
  // Plaques de roc grillagées et ferrures qui portent les objets.
  const pans = [[G, -21.6, 0.3, [[xC, 40, 7]], [[-16.6, 59.5, 38], [-5.6, 14, -9]], 1], [R, -0.3, 49, [[xB, 60, 4], [xH, 57, 7]], [[8.6, 60.8, 20], [30.2, 21, 47]], 2]];
  const fer = [(o) => barrette(o, xC, 0.9 / PO + 5.2), (o) => { crochet(o, xB, 15, yB + 11.03, dB); etrier(o, xH, dH); }];
  pans.forEach(([m, ...t], i) => { const f = new Lot(); fer[i](f); for (const q of [mur(...t), salir(f.fin(), { poussiere: 0.4 })]) api.add(pose(q, m.p, [0, m.r, 0])); });
  // Sol : casing 0 presque au ras et plein de boue, casing 1 dégagé, casing 2 sorti de terre et couché sur le flanc (PH1) ; le
  // couvercle de monterie est en place, son rebord dans l'ouverture ; le disque porte sur la boue d'un côté.
  const tubes = [[-0.72, 0.34, 0], [-0.24, 0.02, 1]], K = { p: [-0.5, -0.26], a: -62 * RAD }, dir = [Math.sin(K.a), Math.cos(K.a)], long = SORTIES[2] * PO, pan = (m, x, X) => { const a = sur(m, [x, 0, 0]), b = sur(m, [X, 0, 0]); return [a[0], a[2], b[0], b[2], 0.05]; };
  const flanc = [-1, 1].map((s) => { const e = 0.088 * s, q = (t) => [K.p[0] + dir[0] * t + dir[1] * e, K.p[1] + dir[1] * t - dir[0] * e]; return [...q(0.02), ...q(long - 0.03), 0.028]; });
  api.add(solGalerie([-2.66, 3.12], [-1.24, 1.42], tubes, {
    appuis: [[-1.08, 0.02, 0.128, 0.128], [0.02, 0.62, 0.372], [1.1, 0.02, 0.61, 0.61, -6 * RAD], [-1.86, 0.1, 0.05], [-1.46, 0.26, 0.121, 0.172, 75 * RAD]],
    flaques: [[-1.55, 0.88, 0.5, 0.17, 0.06], [0.95, 1.06, 0.6, 0.13, 0.06], [2.12, 0.6, 0.3, 0.17, 0.055], [-0.1, -0.64, 0.45, 0.13, 0.05]],
    ornieres: [[-2.2, 1.12, 2.6, 1, 0.06, 0.024], [-2.1, -0.62, 0.1, -0.74, 0.055, 0.02]], talus: [pan(G, -22, 2), pan(R, -2, 50), ...flanc], cailloux: 380,
  }));
  put('1', pose(api.sub('P02', { charges: CHARGES }), [0, 0, zR]), [0, 0.3, -0.6]);
  const S = new (api.THREE.Group)(); PENDUES.forEach((x, i) => S.add(affichePendue(i, x)));
  put('2', pose(S, [0, 0, zR]), [0, 0.4, 0.2]);
  put('3', pose(api.sub('P04'), [-1.08, 0, 0.02], [0, 14, 0]), [-0.3, 0.3, 0.3]);
  tubes.forEach(([x, z, k]) => put('4', pose(casing(k), [x, 0, z], [[1.5, 0, -2], [-1.2, 50, 2.5]][k]), [0, 0.35, 0.1]));
  { const c = pose(casing(2, { couche: true }), [K.p[0], 0.062, K.p[1]]); c.rotation.set(Math.PI / 2 - 0.13, 0, 0); const g = new api.THREE.Group(); g.add(c); c.position.set(0, 0, 0); put('4', pose(g, [K.p[0], 0.062, K.p[1]], [0, K.a / RAD, 0]), [0, 0.35, 0.1]); }
  put('5', pose(api.sub('P06'), [0.02, 0.0165, 0.62], [-2.6, 25, 0]), [0, 0.4, 0.3]);
  put('6', pose(api.sub('P07'), [1.1, -2 * PO, 0.02], [0, -6, 0]), [0.3, 0.3, 0.4]);
  put('7', pose(api.sub('P08'), sur(G, [xC, 0, 0.12]), [0, G.r, 0]), [-0.4, 0.2, 0.2]);
  put('9', pose(extincteur(), [-1.86, 0, 0.1], [0, 20, 0]), [-0.3, 0.2, 0.3]);
  put('10', pose(trousse(), [-1.46, 1.76 * PO, 0.26], [-90, 0, 75]), [-0.2, 0.3, 0.4]);
  put('8', pose(api.sub('P09', { mur: { bloc: po(xB - xH, yB, dB - dH) } }), sur(R, [xH, 0, dH]), [0, R.r, 0]), [0.5, 0.2, 0]);
  return { view: { dir: [0.15, 0.55, 1], cadre: { min: [-2.45, -0.05, -0.95], max: [2.85, 1.72, 1.2] } } };
}

export default { P01, P02, P03, P04, P05, P06, P07, P08, P09 };
