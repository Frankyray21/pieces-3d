// Chenilles qui défilent (DU311-T) : dans le modèle du manuel de pièces, chaque train de chenille (P336) porte sa
// chaîne dessinée à l'arrêt (repères 16 chaîne, 17 patins, 18 visserie des patins, 19 maillon de jonction). Pour le
// simulateur, ces pièces fixes sont remplacées par 35 maillons identiques par chenille, instanciés, qui suivent
// le tracé de la chaîne (CHAINE336) : brin inférieur immobile sur le sol quand la machine avance, demi-tour sur
// la roue folle et le barbotin, brin supérieur sur le galet porteur. Mêmes formes que le modèle (maillon336).
import * as THREE from 'three';
import { CHAINE336, maillon336 } from '../../models/du311/parts/P336.js';
import { TRACK } from '../../models/du311/parts/_porteur.js';

const FIXES = new Set(['16', '17', '18', '19']);

/**
 * Remplace les chaînes fixes des deux P336 de root par des maillons instanciés. À appeler avant l'usure et la
 * construction du rig. S : formes de la visionneuse (shapes.js).
 * Retourne { poser(dG, dD), coins } : poser place les maillons pour les chemins parcourus par la chenille gauche
 * (+Z) et la droite ; coins : points extrêmes des chenilles dans le repère de la machine (enveloppe du porteur).
 */
export function creerChenilles(root, S) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const trains = [];
  root.traverse((o) => { if (o.userData.assemblyId === 'P336') trains.push(o); });
  if (trains.length !== 2) throw new Error(`DU311-T : ${trains.length} train(s) de chenille au lieu de 2`);
  const { N, PITCH, s0, point } = CHAINE336;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
  const cotes = trains.map((train) => {
    // chaîne fixe du modèle : retirée (elle serait dessinée par-dessus les maillons qui défilent)
    for (const piece of [...train.userData.parts]) {
      if (!FIXES.has(piece.userData.partRef)) continue;
      piece.removeFromParent();
      piece.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    }
    train.userData.parts = train.userData.parts.filter((x) => !FIXES.has(x.userData.partRef));
    const gabarit = maillon336({ THREE, S });
    const instances = Object.entries(gabarit).map(([nom, g]) => {
      const im = new THREE.InstancedMesh(g.geometry, g.material, N);
      im.name = `chenille ${nom}`;
      im.castShadow = nom === 'patin' || nom === 'rails';
      im.receiveShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      train.add(im);
      return im;
    });
    const gauche = new THREE.Vector3().setFromMatrixPosition(train.matrixWorld).applyMatrix4(inv).z > 0;
    return { train, instances, gauche, d: NaN };
  });

  function placer(c, d) {
    if (c.d === d) return;
    c.d = d;
    for (let i = 0; i < N; i++) {
      // la machine avance de d : les maillons reculent d'autant le long du brin inférieur (ils restent au sol)
      const s = s0 + i * PITCH - d;
      const a = point(s), b = point(s + PITCH);
      p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
      q.setFromAxisAngle(Z, Math.atan2(b[1] - a[1], b[0] - a[0]));
      m.compose(p, q, un);
      for (const im of c.instances) im.setMatrixAt(i, m);
    }
    for (const im of c.instances) { im.instanceMatrix.needsUpdate = true; if (!im.boundingSphere) im.computeBoundingSphere(); }
  }
  /** dG, dD : chemins parcourus (m) par la chenille gauche (+Z) et la droite depuis le départ. */
  function poser(dG, dD) { for (const c of cotes) placer(c, c.gauche ? dG : dD); }
  poser(0, 0);

  // coins des chenilles (repère machine) : patins compris
  const coins = [];
  const e = 0.075; // demi-hauteur d'un maillon avec son patin
  for (const c of cotes) {
    const M = new THREE.Matrix4().multiplyMatrices(inv, c.train.matrixWorld);
    for (const x of [CHAINE336.barbotin.x - TRACK.pinR - e, CHAINE336.folle.x + TRACK.pinR + e]) {
      for (const y of [0, TRACK.height]) for (const z of [-TRACK.shoeW / 2, TRACK.shoeW / 2]) coins.push(...p.set(x, y, z).applyMatrix4(M).toArray());
    }
  }
  return { poser, coins };
}
