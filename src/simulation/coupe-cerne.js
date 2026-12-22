// Coupe du trou (coupe.js), casse de la carotte (étape 10, et en direct) : l'arrache-carotte (core lifter), la petite bague fendue qui fait tout.
//  - cerner(B, on, contours) : trait orange sur elle seule (et autour de sa section, sans « Transparent » : contours, coupe-tranches.js), pendant qu'elle serre (le tube et la carotte n'en ont pas : la grosse flèche dit qu'ils montent) ;
//  - repere(B, etat) : où elle est, et d'où elle est partie dans le cône de son boîtier (core lifter case), pour le pointillé et les flèches de
//    coupe-pedago.js. Ce n'est pas elle qui bouge : la carotte la tient, le boîtier monte autour d'elle (coupe-prise.js).
// B : piecesCoupe().bas (coupe.js, basCat) ; ses rayons sont ceux du catalogue (B.prise.arrache), sa place est mesurée dans la coupe.
import * as THREE from 'three';
import { BOUGE, LISERE_TRAIT } from './lisere.js';

const ORANGE = new THREE.Color(BOUGE);

/** etendueTrou(objet) : { x0, x1 } le long du trou (coupe.js) ; ALLONGE, AGRANDI : échelles de la coupe. */
export function creerCerne({ etendueTrou, ALLONGE, AGRANDI }) {
  let mats = [], de = null, allume = false; // (rien à allumer tant que les pièces du catalogue ne sont pas là)
  const L = { x0: 0, x1: 0, r0: 0, r1: 0, dx: 0, s: 1 }; // le même objet à chaque image
  return {
    cerner(B, on, contours) {
      if (de !== B) {
        de = B; mats = []; allume = false;
        B?.fixes[0].parts[1]?.traverse((o) => { if (o.isMesh && o.material.userData.lisere && !mats.includes(o.material)) mats.push(o.material); });
      }
      if (allume === !!on) return;
      allume = !!on;
      for (const m of mats) m.userData.lisere.value = on ? LISERE_TRAIT : 0;
      B?.fixes[0].parts[1]?.traverse((o) => { if (o.isMesh) contours.teinter(o, on ? ORANGE : null); });
    },
    /** x0, r0 : son bout épais (côté collet) ; x1, r1 : son bout mince (côté bit) ; dx : ce qu'elle a descendu dans son boîtier ; s : de combien
     *  elle était plus ouverte au départ. Unités, repère du trou. null si les pièces du catalogue ne sont pas là. */
    repere(B, etat) {
      const P = B?.prise, e = P?.arrache?.rOut && B.fixes[0].parts[1] ? etendueTrou(B.fixes[0].parts[1]) : null;
      if (!e) return null;
      const rel = P.course * (etat.prise?.serre ?? 0), s = P.echelle(rel), r = P.arrache.rOut;
      L.x0 = e.x0; L.x1 = e.x1; L.r0 = r[r.length - 1] * s * AGRANDI; L.r1 = r[0] * s * AGRANDI; L.dx = rel * ALLONGE; L.s = P.echelle(0) / s;
      return L;
    },
  };
}
