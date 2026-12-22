// Cubex MRI 5200, unité MRI 2500 : boyaux hydrauliques vus sur les photos et absents du modèle de type (ligne 14 de
// la vue d'ensemble ; docs/unites/cubex5200-2500.md). Le modèle de type ne relie que quelques orifices (raccords.js,
// ligne 9) ; sur la machine, chaque section des bancs de distributeurs porte ses deux boyaux, un gros faisceau va
// du châssis au mât, un gros boyau d'air noir pend jusqu'au joint tournant de la tête, et les boyaux du vérin d'avance
// longent le flanc du mât.
//
// Règle suivie (retours de François sur la BTI 4845) : un boyau ne fait jamais d'arche libre ; il repose sur les
// pièces ou pend entre ses deux bouts.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { flexReel as flex } from './boyau-reel.js';
import { TRAJETS } from '../cubex-mri-5200/raccords-trajets.js';
import { MAST } from '../cubex-mri-5200/mast.js';

// Bancs de distributeurs 16 (7 sections) et 20 (6 sections) de la plaque F09, posée en (-0,21 ; 0,975 ; 0) dans F04 :
// orifices de travail A / B sur la face +X, une paire par section (floor.js, valveBank).
const BANCS = [{ x: -0.62, n: 7 }, { x: -0.97, n: 6 }];
const orifice = (banc, i, cote) => [banc.x + 0.083, 1.0775 + i * 0.045, 0.395 + cote * 0.025];

let GRIS = null, BLANC = null;
const gaine = (nom, couleur) => { const m = mat('hose').clone(); m.color.setHex(couleur); m.name = nom; return m; };
export const gris = () => (GRIS ||= gaine('hoseGris', 0x7c807f));
const blanc = () => (BLANC ||= gaine('hoseBlanc', 0xc9c6b8));

/**
 * Boyaux des sections des deux bancs de distributeurs, des orifices libres au plancher.
 * faisceau : garde (sans les tracer) les orifices B des sections hautes du banc 16, rendus par la fonction.
 */
export function boyauxBancs(B, faisceau = false) {
  // Orifices déjà reliés par le modèle de type (banc 16 → mât).
  const pris = new Set(TRAJETS.filter((t) => t.nom.startsWith('banc')).map((t) => `${t.a[1].toFixed(3)}|${t.a[2].toFixed(3)}`));

  // 1 — Boyaux des sections : sortie vers +X, courbe vers le bas, plongée au plancher où ils traversent la plaque
  // (passe-cloisons) vers les vérins et les moteurs. Plus la section est haute, plus le boyau sort loin, pour passer
  // devant ceux du dessous (photo du banc : nappe de boyaux en arcs serrés).
  const libres = [];
  for (const banc of faisceau ? BANCS.slice(0, 1) : BANCS) {
    for (let i = 0; i < banc.n; i++) {
      for (const cote of [-1, 1]) {
        const a = orifice(banc, i, cote);
        if (pris.has(`${a[1].toFixed(3)}|${a[2].toFixed(3)}`)) { libres.push(null); continue; }
        if (faisceau && banc === BANCS[0] && i >= 3 && cote > 0) { libres.push(a); continue; } // gardés pour le faisceau du mât
        const sortie = 0.035 + 0.019 * i;
        const z = a[2] + cote * 0.004;
        const sol = [a[0] + sortie + 0.012, 0.985, z];
        flex(B, a, [1, 0, 0], sol, [0, 1, 0], [
          [a[0] + sortie * 0.75, a[1] - 0.01, z],
          [a[0] + sortie + 0.008, a[1] - 0.06, z],
          [a[0] + sortie + 0.012, (a[1] + 0.985) / 2, z],
        ], 0.0095, { ends: [true, false], k: 0.8 });
        // Passe-cloison au plancher.
        B.add('black', new THREE.CylinderGeometry(0.016, 0.016, 0.01, 14).translate(sol[0], 0.98, sol[2]));
      }
    }
  }
  return libres;
}

/**
 * @param B        sac de géométries (KIT.bag)
 * @param tourne   point du repère F04 au repos (mât debout) → point de la vue de l'unité (mât basculé et poussé)
 * @param tourneDir direction, même passage
 * @param dx       déplacement du chariot le long du mât (m)
 */
export function boyauxPhotos(B, tourne, tourneDir, dx) {
  // Point du repère du mât (F14 : X le long du mât depuis le pied, Y vers la tête, Z) → repère F04 au repos : le mât
  // y est posé en (2,05 ; 0,42 ; 0), son X vers le haut, son Y vers l'avant, son Z vers -Z (general.js, F04).
  const duMat = (x, y, z) => tourne([2.05 + y, 0.42 + x, -z]);
  const dirMat = (x, y, z) => tourneDir([y, x, -z]);

  // 1 — Boyaux des sections ; les orifices B des sections hautes du banc 16 sont gardés pour le faisceau du mât.
  const libres = boyauxBancs(B, true);

  // 2 — Faisceau du châssis au mât : quatre boyaux de plus que le modèle de type (orifices B des sections hautes du
  // banc 16), même chemin que ceux du manuel, décalés, jusqu'à la platine de jonction du mât.
  const modeles = TRAJETS.filter((t) => t.nom.startsWith('banc 16'));
  libres.filter(Boolean).forEach((a, k) => {
    const t = modeles[k % modeles.length];
    const d = [0, 0.018 * (k + 1), 0.022 * ((k % 2) ? 1 : -1)];
    const mid = t.mid.map((p) => {
      const q = [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
      return q[0] > 1.9 ? tourne(q) : q;
    });
    const b = [t.b[0], t.b[1] - 0.05 * (k + 1), t.b[2]];
    flex(B, a, [1, 0, 0], tourne(b), tourneDir(t.db), [[a[0] + 0.12, a[1] - 0.02, a[2]], ...mid], 0.011, { k: t.k });
  });

  // 3 — Gros boyau d'air noir (Ø 2 po) : de la sortie avant droite du châssis, il pend sous le support du mât puis
  // remonte jusqu'au joint tournant, au bout de la tête (photo de l'avant : grosse boucle noire devant le mât).
  const cx = MAST.carriageX + dx;
  const jt = duMat(cx + 0.553, MAST.rodY, 0); // bout du joint tournant (F18, 6) : le raccord y est vissé
  const A = [1.18, 1.02, 0.46];
  const As = new THREE.Vector3(...A), J = new THREE.Vector3(...jt);
  const m1 = As.clone().lerp(J, 0.35).add(new THREE.Vector3(0.05, -0.55, 0.32));
  const m2 = As.clone().lerp(J, 0.7).add(new THREE.Vector3(0.1, -0.75, 0.35));
  // Col de cygne au joint tournant : le boyau monte du raccord, tourne vers l'avant de la tête et redescend le long
  // de son flanc droit avant de pendre vers le châssis.
  const col = [
    duMat(cx + 0.77, MAST.rodY + 0.04, -0.03), duMat(cx + 0.82, MAST.rodY + 0.17, -0.1), duMat(cx + 0.74, MAST.rodY + 0.33, -0.2),
    duMat(cx + 0.5, MAST.rodY + 0.4, -0.29), duMat(cx + 0.15, MAST.rodY + 0.36, -0.36),
  ].reverse();
  flex(B, A, [1, 0, 0.3], jt, dirMat(1, 0, 0), [[A[0] + 0.3, A[1] - 0.1, A[2] + 0.13], m1.toArray(), m2.toArray(), ...col], 0.028, { k: 0.8 });

  // 4 — Boyaux du vérin d'avance (blancs de poussière sur les photos) : de la platine de jonction, ils longent le flanc
  // -Z du mât jusqu'aux orifices du fût, qui suit le chariot (orifices à 0,09 m des bouts du fût, mast.js F14).
  const xb0 = cx - 0.55, xb1 = cx + 0.55;
  const platine = (k) => [1.09 + 0.03 * k, -0.06, 0.2];
  for (const [k, xp] of [[0, xb1 - 0.09], [1, xb0 + 0.09]]) {
    const p = platine(k);
    const port = duMat(xp, 0.074 + 0.03, 0);
    const pts = xp > p[0]
      ? [[p[0] + 0.15, -0.09, 0.24], [xp - 0.25, -0.08, 0.22], [xp - 0.05, 0.02, 0.16], [xp, 0.16, 0.06]]
      : [[p[0] - 0.15, -0.09, 0.24], [xp + 0.25, -0.08, 0.22], [xp + 0.05, 0.02, 0.16], [xp, 0.16, 0.06]];
    flex(B, duMat(...p), dirMat(0, 0, 1), port, dirMat(0, 1, 0), pts.map((q) => duMat(...q)), 0.011, { cover: blanc(), k: 0.8 });
  }
  // Deux boyaux blancs de plus qui montent le long du flanc jusqu'au haut du mât (vérins des tables et centreurs,
  // raccords au sommet non visibles sur les photos : ils s'arrêtent à la cloison haute).
  for (const k of [0, 1]) {
    const p = [1.15 + 0.03 * k, -0.06, 0.22 + 0.02 * k];
    const fin = [2.78, -0.02, 0.2 + 0.02 * k];
    flex(B, duMat(...p), dirMat(1, 0, 0), duMat(...fin), dirMat(-1, 0, 0), [[1.6, -0.09, 0.24 + 0.02 * k], [2.2, -0.09, 0.24 + 0.02 * k]].map((q) => duMat(...q)), 0.01, { cover: blanc(), k: 0.8 });
  }

  // 5 — Boyaux des vérins des tables au pied du mât (mâchoires 6, centreurs 8 et vérins de tables 20, F15) : ils pendent
  // jusqu'au sol, puis remontent derrière le mât jusqu'à la platine de jonction (photo du
  // pied du mât : faisceau de boyaux qui pendent sous les tables). Tables ouvertes de 0,7 rad autour de leur charnière.
  const OUVERT = 0.7;
  const surTable = (s, [x, y, z]) => {
    const v = new THREE.Vector3(x, y, z).sub(new THREE.Vector3(0, 0.13, s * 0.2)).applyAxisAngle(new THREE.Vector3(1, 0, 0), s * OUVERT)
      .add(new THREE.Vector3(0, 0.13, s * 0.2));
    return v.toArray();
  };
  let k = 0;
  for (const s of [1, -1]) {
    const orifices = [];
    for (const xc of [-0.3, -0.07]) for (const zz of [0.25, 0.13]) orifices.push([surTable(s, [xc, 0.8, s * zz]), surTable(s, [0, 1, 0]).map((v, i) => v - [0, 0.13, s * 0.2][i])]);
    // Vérin de table 20 : orifices sur son fût (bas du vérin, entre la patte du bloc de pied et la table).
    for (const y of [-0.02, 0.1]) orifices.push([[-0.16 + 0.05, y, s * 0.33], [1, 0, 0]]);
    orifices.forEach(([a, d], j) => {
      const e = 0.018 * j;
      const b = [0.98 + 0.018 * (k % 6), -0.1, 0.2 - 0.03 * Math.floor(k / 6)];
      // Du raccord, le boyau tombe au sol, s'y couche, contourne les madriers du côté gauche (-Z) et remonte derrière le
      // mât : il ne traverse ni le bois ni le pied. (Repère de la vue : sol à y = 0, madriers de x = 1,49 à 2,69.)
      const A = duMat(...a), D = dirMat(...d), P = duMat(...b);
      const sol = (x, z, i) => [x, 0.012 + 0.006 * (i % 2), z];
      const loin = 0.022 * j;
      const pts = [
        [A[0] + D[0] * 0.09, A[1] + D[1] * 0.09 - 0.03, A[2] + D[2] * 0.09],
        [A[0] + D[0] * 0.1, Math.max(0.08, A[1] * 0.45), A[2] + D[2] * 0.1 - s * 0.03],
        ...(s > 0
          ? [sol(2.42 + loin * 0.5, -0.5 - loin, j)]
          : [sol(2.76 + loin, 0.2, j + 1), sol(2.64 + loin * 0.6, -0.26 - loin * 0.4, j + 1)]),
        sol(2.1, -0.36 - loin - (s > 0 ? 0.03 : 0), k),
        [1.86 - loin * 0.4, 0.05 + loin * 0.5, -0.31 - loin * 0.6],
        [P[0] + 0.05, P[1] - 0.5, P[2] - 0.12 - loin * 0.4],
        [P[0], P[1] - 0.17, P[2] - 0.01],
      ];
      flex(B, A, D, P, dirMat(0, -1, 0), pts, 0.0095, { k: 0.8, cover: j % 3 ? 'hose' : gris() });
      k++;
    });
  }
  return B;
}
