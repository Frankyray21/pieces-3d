// P024 — Treuil wireline 900M, 206-100 (page 24 : éclaté et liste de 31 repères), P016 rep. 10. Vis d'enroulement
// C3399 : P025 (rep. 8).
//
// MÊME TREUIL que le XW-900 / XW-1300 206-100 de la LP12 MRI 4845 (Usinage X-Spec, même numéro 206-100 ; paliers
// MFC-2, pignon 40BS14, ressort 9657K338 et vis d'enroulement C3399 communs) : la géométrie est celle de
// src/models/lp12-4845/parts/P012.js (cotes tirées des poids et du dessin X-Spec C2942), reprise par l'adaptateur de
// _tete600.js avec les repères de la page 24 (numéros C-xxxx de DR Fabrication) :
//   plaque d'ancrage 6 (base) et ses 8 boulons 1/2 × 1 1/4 (rep. 9) ; plaques de côté 3 (côté chaîne, −Z) et 4 (côté
//   moteur, +Z) ; tambour 21 ; 4 arbres d'entretoise 23 ; paliers à bride MFC 2 (rep. 10), leurs 8 boulons et les 4
//   vis du moteur (rep. 18, 12 en tout) et 8 rondelles 3/8 (rep. 19) ; support de moteur 13, bague du capteur 15,
//   moteur hydraulique 25 ; pignon 40BS14 (rep. 12) sur le tambour, pignon de la vis 16, chaîne 31, tendeur 11 et son
//   pignon 27 ; volant 26, rondelle 22, ressort 20 et vis à épaulement 17 ; garde du dessus 1 et sa doublure Linatex
//   28, garde du bas 2 (côté vis), garde du dessus n° 2 (rep. 29), garde de côté 5, couvercle de côté 7 (sur la
//   chaîne) ; 2 goupilles cylindriques 24 (tétons des plaques).
// Ajoutés ici : capteur de rotation EF-053 (rep. 14) sur le support de moteur, devant la bague 15 ; goupille 5/16 × 2
// (rep. 30) dans le moyeu du pignon de la vis.
// Sans ligne à la page 24, retirés : petite visserie 3/8 des gardes et ses rondelles, clavette, joncs, vis de
// pression, plaque de maintien de la doublure. Peinture jaune (rouge sur la LP12).
//
// REPÈRE LOCAL (layout.js, TREUIL) : origine au centre de la plaque d'ancrage, sur sa face d'appui (y = 0) ; Y vers
// le haut du treuil ; Z = axe du tambour (moteur côté +Z, chaîne et volant côté −Z) ; X vers la vis d'enroulement
// et la sortie du câble. Plaque d'ancrage : 0,38 (X) × 0,41 (Z) ; hors tout : x −0,19 à 0,43, y 0 à 0,37,
// z −0,35 (volant) à +0,40 (moteur).
import P012src from '../../lp12-4845/parts/P012.js';
import { adapte, centre, IN } from './_tete600.js';
import { enJaune } from '../peinture.js';

const MAP = {
  3: '6', 26: '9', 4: '3', 5: '4', 6: '21', 9: '23', 36: '10', 24: '18', 27: '18', 30: '19', 15: '13', 16: '15', 39: '25',
  1: '12', 21: '16', 20: '31', 38: '11', 37: '27', 7: '26', 2: '22', 22: '20', 29: '17', 12: '1', 13: '28', 11: '2',
  18: '29', 19: '5', 10: '7', 17: '24', 8: '8',
};

export default enJaune(P024);
function P024(api, opts = {}) {
  const { S } = api;
  const { parSource } = adapte(api, P012src, { map: MAP, sub: (id, o) => api.sub('P025', o), opts, qualite: 0.6 });

  // 14 — capteur de rotation EF-053 (détecteur inductif M12) vissé dans le support de moteur, face à la bague 15.
  const [mx, my, mz] = centre(parSource.get('15')[0]);
  api.part('14', S.at(S.group(
    S.cyl(0.006, 0.05, 'steel', { seg: 16 }),
    S.at(S.nut(0.017, 0.005, 'zinc'), [0, -0.012, 0]),
    S.at(S.cyl(0.004, 0.02, 'black', { seg: 10 }), [0, 0.035, 0]),
  ), [mx, my + 3.5 * IN + 0.012, mz - 0.02]), [0, 0.15, 0.25]);

  // 30 — goupille cylindrique 5/16 × 2 au travers du moyeu du pignon de la vis (rep. 16).
  const [sx, sy, sz] = centre(parSource.get('21')[0]);
  api.part('30', S.at(S.cyl(0.156 * IN, 2 * IN, 'steel', { seg: 12 }), [sx, sy, sz + 0.02]), [0, 0.12, -0.3]);

  return { view: { dir: [0.9, 0.6, -1] } };
}
