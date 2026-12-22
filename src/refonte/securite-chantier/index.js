// Lot de sécurité de la place de travail (poste ITH Cubex), refait à neuf par Opus 5.6 d'après les six photos de places de
// travail (PH1 à PH6) et les cotes d'articles courants de data.json. Relevé : RELEVE.md. L'extincteur et la trousse sont
// ceux du nouveau poste de secours. Mètres, sol à y = 0 ; les pièces sont dessinées en pouces.
import { PO, RAD, pose, poseur, salir } from '../_racks/securite.js';
import { extincteur, trousse } from '../poste-secours/index.js';
import { RUBAN, AFFICHES, affiche, affichePendue, carte, fil, noeud, ruban, yRuban } from './signalisation.js';
import { casing, cone, couvercle, monterie } from './sol.js';
import { boiteGroupe, cadenas, etiquette, pince, trouBoite, trouPince } from './cadenassage.js';
import { blocRetractable, harnais, longe } from './antichute.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Photos PH1 à PH6 (casings, couvercle de trou, style des affiches, place de travail) ; cotes d\'articles courants du commerce ; monterie, cadenassage et antichute sans photo : formes supposées',
};
const po = (...p) => p.map((x) => x * PO);

/** Barricade : ruban noué à deux fils du grillage, carte d'identification. */
export function P02(api) {
  const put = poseur(api), D = RUBAN.demi;
  put('1', ruban(), [0, 0.25, 0]);
  put('2', noeud(-D, 1, 1), [-0.2, 0.1, 0.1]);
  put('2', noeud(D, -1, 2), [0.2, 0.1, 0.1]);
  const x = 21.7; put('3', pose(carte(), po(x, yRuban(x) - 1.35 - 0.7, 0.25), [0, 0, 3]), [0, -0.15, 0.25]);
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

const SORTIES = [5.9, 3.94, 7.87];
export function P05(api) {
  const put = poseur(api);
  [[0, 0], [0.34, 0.2], [-0.32, 0.13]].forEach(([x, z], i) => put('1', pose(casing(SORTIES[i], i), [x, 0, z], [0, i * 70, 0]), [x * 0.6, 0.25 + i * 0.05, 0]));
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
  // Cadenas : devant en bas ; devant en haut, couché à gauche sur le premier ; derrière, couché à droite.
  // T : œillet de l'étiquette (écart x, —, z derrière le cadenas) et son inclinaison.
  const T = [[0.35, -1.35, -1.24, 3], [-0.85, -2.3, -0.46, -4], [0.6, -1.2, -0.6, 6]];
  // La colonne « impaire » de la pince est devant (z +) une fois la pince tournée.
  [[5, 5], [1, -46], [4, 42]].forEach(([k, inc], i) => {
    const h = H(k), g = [h[0], h[1] - 0.065 - 0.5 + 0.0, h[2]];
    put('3', pose(cadenas('rouge', i).fin(), at(g), [0, 0, inc]), [-0.05 + (i - 1) * 0.06, -0.08 - i * 0.02, 0.3]);
    const s = i === 1 ? -1 : 1, a = inc * RAD, jx = s * 0.5, jy = -0.45, w = [g[0] + jx * Math.cos(a) - jy * Math.sin(a), g[1] + jx * Math.sin(a) + jy * Math.cos(a), g[2]];
    const q = [w[0] + T[i][0] * 0.4, Math.min(w[1] - 0.75, c[1] - 3.38 - 0.62), g[2] + T[i][2]], rz = T[i][3], cz = Math.cos(-rz * RAD), sz = Math.sin(-rz * RAD), d = [w[0] - q[0], w[1] - q[1], w[2] - q[2]];
    put('4', pose(etiquette(i, [d[0] * cz - d[1] * sz, d[0] * sz + d[1] * cz, d[2]]).fin(), at(q), [0, 0, rz]), [-0.05 + (i - 1) * 0.06, -0.12 - i * 0.02, 0.42]);
  });
  const b = trouBoite(7), g = [b[0], b[1] - 0.07 - 0.5, b[2]];
  put('3', pose(cadenas('bleu', 3).fin(), at(g), [0, 72, 0]), [0.04, -0.08, 0.25]);
  put('4', pose(etiquette(3, [-0.12, 0.62, 0.2]).fin(), at([g[0] - 0.05, g[1] - 1.05, g[2] - 0.72]), [0, -8, -3]), [0.1, -0.12, 0.25]);
  return { view: { dir: [0.35, 0.15, 1] } };
}

/** Protection contre les chutes : harnais porté, longe à l'anneau dorsal, bloc rétractable. */
export function P09(api) {
  const put = poseur(api), h = harnais();
  put('1', h.sangles, [0, 0, 0]);
  put('2', salir(h.anneau), [0, 0.05, -0.18]);
  put('3', salir(h.boucles), [0, 0, 0.12]);
  put('4', salir(h.plaque), [0, 0.02, -0.1]);
  put('5', salir(longe(h)), [0.1, 0, -0.35]);
  put('6', salir(pose(blocRetractable(), [-0.62, 1.25, -0.1], [0, 180, 0])), [-0.3, 0.1, 0]);
  return { view: { dir: [0.45, 0.2, -1] } };
}

/** Le lot complet, disposé comme sur une place de travail. */
export function P01(api) {
  const put = poseur(api);
  put('1', pose(api.sub('P02'), [0, 0, -1.15]), [0, 0.3, -0.6]);
  const S = new (api.THREE.Group)(); [-45, 0, 45].forEach((x, i) => S.add(affichePendue(i, x, (i - 1) * 1.4)));
  put('2', pose(S, [0, 0, -1.15]), [0, 0.4, 0.2]);
  put('3', pose(api.sub('P04'), [-1.3, 0, 0.1]), [-0.3, 0.3, 0.3]);
  [[-0.55, 4.7, 0.35], [-0.1, 7.1, -0.25], [0.35, 3.94, 0.45]].forEach(([x, s, z], i) => put('4', pose(casing(s, i), [x, 0, z], [0, i * 50, 0]), [0, 0.35, 0.1]));
  put('5', pose(api.sub('P06'), [1.15, 0, 0.35], [0, 25, 0]), [0, 0.4, 0.3]);
  put('6', pose(api.sub('P07'), [2.3, 0, 0.35]), [0.3, 0.3, 0.4]);
  put('7', pose(api.sub('P08'), [-2.4, 0, -1.1]), [-0.4, 0.2, 0.2]);
  put('9', pose(extincteur(), [-2.55, 0, -0.35], [0, 20, 0]), [-0.3, 0.2, 0.3]);
  put('10', pose(trousse(), [-2.05, 1.76 * PO, -0.2], [-90, 0, 75]), [-0.2, 0.3, 0.4]);
  put('8', pose(api.sub('P09'), [2.6, 0, -1.0], [0, 155, 0]), [0.5, 0.2, 0]);
  return { view: { dir: [0.15, 0.55, 1] } };
}

export default { P01, P02, P03, P04, P05, P06, P07, P08, P09 };
