// Cubex MRI 5200 : boyaux des bancs de distributeurs du modèle de type (vue d'ensemble F04 de cubex-mri-5200), un par
// orifice de travail, d'après les photos de l'unité MRI 2500. L'unité elle-même a ses propres boyaux, d'orifice à orifice :
// boyaux-liste.js.
import * as THREE from 'three';
import { flexReel as flex } from './boyau-reel.js';
import { TRAJETS } from '../cubex-mri-5200/raccords-trajets.js';

// Bancs de distributeurs 16 (7 sections) et 20 (6 sections) de la plaque F09, posée en (-0,21 ; 0,975 ; 0) dans F04 :
// orifices de travail A / B sur la face +X, une paire par section (floor.js, valveBank).
const BANCS = [{ x: -0.62, n: 7 }, { x: -0.97, n: 6 }];
const orifice = (banc, i, cote) => [banc.x + 0.083, 1.0775 + i * 0.045, 0.395 + cote * 0.025];

/** Boyaux des sections des deux bancs de distributeurs, des orifices libres au plancher. */
export function boyauxBancs(B) {
  // Orifices déjà reliés par le modèle de type (banc 16 → mât).
  const pris = new Set(TRAJETS.filter((t) => t.nom.startsWith('banc')).map((t) => `${t.a[1].toFixed(3)}|${t.a[2].toFixed(3)}`));

  // Sortie vers +X, courbe vers le bas, plongée au plancher où ils traversent la plaque
  // (passe-cloisons) vers les vérins et les moteurs. Plus la section est haute, plus le boyau sort loin, pour passer
  // devant ceux du dessous (photo du banc : nappe de boyaux en arcs serrés).
  for (const banc of BANCS) {
    for (let i = 0; i < banc.n; i++) {
      for (const cote of [-1, 1]) {
        const a = orifice(banc, i, cote);
        if (pris.has(`${a[1].toFixed(3)}|${a[2].toFixed(3)}`)) continue;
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
}
