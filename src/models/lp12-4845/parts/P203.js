// P203 — Verrou de cassette 625-8217 (manuel 2011076, pages 178 et 179) : goupille à pointe conique, plaque
// de bout et oreille de préhension soudées, épingle « R » retenue par un câble d'avion serti.
// Composant : origine sur l'axe du verrou, au milieu de la goupille ; z le long de l'axe (pointe vers -z,
// tête vers +z), y vers le haut (oreille de préhension au-dessus), x en travers.
// Hors tout ≈ 0,06 (x) × 0,17 (y, câble pendant compris) × 0,17 (z) m.
// Cotes : goupille Ø 1 po × 5-1/2 po (cote reprise du porteur P028, repère 22) ; épingle 5/32 po et câble
// 1/8 po (désignations), câble de 1,25 pi = 0,38 m (quantité de la liste) ; plaque et oreille 1/4 po, trou de
// préhension Ø 1 po — estimés à l'échelle du dessin (page 178).
// Pose dans le porteur (repère 22, ×4) : à [x, RAIL - 1,6 po, s × 19,7 po] pour x = PIONS.x, s = ±1 ; côté
// droit (s = +1) sans rotation, côté gauche tourné de π autour de y (tête toujours vers l'extérieur).
import * as THREE from 'three';
import { inch } from '../dim.js';

const I = inch;

export default function P203(api) {
  const { S } = api;
  const { at, group, lathe, extrude, tube, torus, cyl } = S;
  const r = I(0.5), L = I(5.5);
  const zt = -L / 2, zh = L / 2; // pointe, tête
  const zc = zt + I(1.1); // trou de l'épingle

  // 1 — goupille soudée : pointe conique, trou transversal, plaque de bout à lobe percé, oreille de préhension.
  {
    const g = group();
    const prof = [[0, 0], [r * 0.45, 0], [r, I(0.9)], [r, L - I(0.04)], [r - I(0.04), L], [0, L]];
    g.add(at(lathe(prof, 'zinc', { axis: 'z', seg: 32 }), [0, 0, zt]));
    g.add(at(cyl(I(0.09), 2 * r + 0.001, 'blackOxide', { axis: 'x', seg: 12 }), [0, 0, zc]));
    // Plaque de bout (dans le plan xy) : disque autour de l'axe et lobe vers le bas, trou du câble.
    const lobe = [];
    for (let k = 0; k <= 20; k++) { const a = -Math.PI * 0.15 + (k / 20) * Math.PI * 1.3; lobe.push([I(0.75) * Math.cos(a), I(0.75) * Math.sin(a)]); }
    for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; lobe.push([I(0.5) * Math.cos(a), -I(1.1) + I(0.5) * Math.sin(a)]); }
    g.add(at(extrude(lobe, I(0.25), 'zinc', { holes: [[0, -I(1.1), I(0.2)]] }), [0, 0, zh + I(0.125)]));
    // Oreille de préhension (plan yz) soudée sur la goupille et la plaque, trou de doigt Ø 1 po.
    const contour = [[zh + I(0.25), r * 0.6], [zh + I(0.25), I(1.5)]];
    for (let k = 1; k <= 16; k++) { const a = (k / 16) * Math.PI; contour.push([zh - I(0.55) + I(0.8) * Math.cos(a), I(1.5) + I(0.8) * Math.sin(a)]); }
    contour.push([zh - I(1.6), r * 0.6]);
    // Profil donné en (z, y) : extrudé selon x puis tourné pour que la première coordonnée suive z.
    const tab = extrude(contour.map(([z, y]) => [-z, y]), I(0.25), 'zinc', { holes: [[-(zh - I(0.55)), I(1.5), I(0.5)]] });
    g.add(at(tab, [0, 0, 0], [0, Math.PI / 2, 0]));
    g.add(S.weld([[I(0.13), r * 0.9, zh - I(1.55)], [I(0.13), r * 0.9, zh]], 0.004, 'zinc'));
    g.add(S.weldRing(r + 0.001, 0.004, 'zinc', { axis: 'z', pos: [0, 0, zh] }));
    api.part('1', g, [0, 0, 0.06]);
  }

  // 2 — épingle « R » 5/32 po : branche droite dans le trou, boucle, branche ondulée qui enserre la goupille.
  const rw = I(5 / 64);
  const boucle = [I(0.95), I(-0.05)];
  {
    const pts = [[-I(0.85), 0, zc], [I(0.6), 0, zc], [I(0.9), I(0.0), zc], [boucle[0], boucle[1] - I(0.2), zc], [I(0.75), -I(0.5), zc], [I(0.3), -I(0.62), zc], [0, -I(0.56), zc], [-I(0.35), -I(0.62), zc], [-I(0.75), -I(0.45), zc], [-I(0.9), -I(0.25), zc]];
    api.part('2', tube(pts, rw, 'zinc', { seg: 60, radial: 8 }), [0.05, -0.02, 0]);
  }

  // 3 — sertissage du câble (manchons des deux boucles).
  const yA = -I(1.1), zA = zh + I(0.125);
  const cA = [0, yA - I(0.75), zA + I(0.05)];
  const cB = [boucle[0] + I(0.25), -I(0.75), zc + I(0.15)];
  const manchon = (p, dir) => {
    const m = S.lathe([[0, -I(0.22)], [I(0.12), -I(0.22)], [I(0.14), -I(0.18)], [I(0.14), I(0.18)], [I(0.12), I(0.22)], [0, I(0.22)]], 'zinc', { seg: 16 });
    const g = group(m);
    g.position.set(...p);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
    return g;
  };
  api.part('3', group(manchon(cA, [0, 1, -0.1]), manchon(cB, [0.3, 1, -0.2])), [0.03, -0.04, 0]);

  // 4 — câble d'avion 1/8 po (1,25 pi) : boucle dans le trou de la plaque, brin pendant, boucle dans l'épingle.
  {
    const rc = I(1 / 16);
    const bA = at(torus(I(0.32), rc, 'steel', { axis: 'x' }), [0, yA - I(0.2), zA]);
    const bB = at(torus(I(0.25), rc, 'steel', { axis: 'z' }), [boucle[0] + I(0.12), boucle[1] - I(0.35), zc]);
    const brin = tube([
      [cA[0], cA[1] - I(0.22), cA[2]], [I(0.3), -I(2.6), zh - I(0.2)], [I(0.9), -I(3.6), I(0.4)],
      [I(1.4), -I(3.2), zc + I(0.6)], [cB[0], cB[1] - I(0.6), cB[2]], [cB[0], cB[1] - I(0.22), cB[2]],
    ], rc, 'steel', { seg: 60, radial: 8 });
    const queues = [
      tube([[cA[0], cA[1] + I(0.22), cA[2]], [0, yA - I(0.5), zA]], rc, 'steel', { seg: 4, radial: 8 }),
      tube([[cB[0], cB[1] + I(0.22), cB[2]], [boucle[0] + I(0.2), boucle[1] - I(0.55), zc]], rc, 'steel', { seg: 4, radial: 8 }),
    ];
    api.part('4', group(bA, bB, brin, ...queues), [0.05, -0.08, 0]);
  }
  return { view: { dir: [1, 0.5, 1.2] } };
}
