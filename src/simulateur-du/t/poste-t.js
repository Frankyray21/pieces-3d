// Galerie du poste de forage de la DU311-T, tirée de la machine elle-même : le mât, boyaux de la tête compris, doit
// passer en se dressant avec l'avance que demande la consigne (AVANCE, scenarios-t.js). Le chemin du mât est mesuré sur
// son enveloppe, de couché à dressé, et la voûte est relevée juste assez : quand le modèle change (déflecteur P036,
// boucle de boyaux P156), la galerie suit et les consignes restent faisables. Même calcul pour la page (main-t.js) et
// pour son contrôle (scripts/check-guide-du-t.mjs).
import * as THREE from 'three';
import { AVANCE, TOIT_POSTE } from './scenarios-t.js';
import { hauteurVoute } from '../decor/galerie.js';

const DEG = Math.PI / 180;
const MAT = ['roll', 'ext', 'stingUp', 'stingDn'];
/** Du mât à la voûte nominale (m) : le mât s'arrête à 2 cm du toit (pilote-t.js) et le treillis pend à la voûte
 *  nominale, à 1 ou 2 cm près. Pas plus : avance rentrée, le mât doit encore toucher le toit, comme le dit la consigne. */
const JEU = 0.05;
/** La foreuse peut être arrêtée à côté du marquage (départs de t/main-t.js, ± 21 cm) : la voûte descend vers les parois. */
const COTE = 0.21;

/**
 * Voûte et toit calé du poste de forage : { releve, calages } pour construireDecor (scene.js) et construitGalerie.
 * rig, env : machine et enveloppe de ses corps ; axeX : axe de forage dans le repère de la machine ; cible : marquage
 * { x, z } ; elindes : bouts des élindes supérieures (repère de la machine) ; PROFIL : galerie nominale. Le rig retrouve
 * ses valeurs à la sortie.
 */
export function galerieDuPoste({ rig, env, axeX, cible, elindes, PROFIL }) {
  const avant = ['tilt', 'shift', ...MAT].map((b) => [b, rig.get(b)]);
  for (const [b] of avant) rig.set(b, 0);
  rig.set('ext', -AVANCE);
  let releve = 0;
  const p = new THREE.Vector3();
  for (let d = 90; d >= 0; d--) {
    rig.set('tilt', d * DEG); rig.computeJ();
    for (const corps of MAT) {
      const pts = env.get(corps), J = rig.bodies.get(corps).J;
      for (let i = 0; pts && i < pts.length; i += 3) {
        p.fromArray(pts, i).applyMatrix4(J);
        releve = Math.max(releve, p.y + JEU - hauteurVoute(Math.abs(p.z) + COTE, PROFIL));
      }
    }
  }
  for (const [b, v] of avant) rig.set(b, v);
  rig.computeJ();
  // toit calé sur l'appui des deux élindes supérieures (à 0,465 m derrière l'axe de forage, à ± 0,4 m)
  const x = cible.x + (elindes.length ? elindes[0][0] - axeX : -0.465), z = elindes.length ? Math.max(...elindes.map((e) => Math.abs(e[2]))) : 0.4;
  return { releve, calages: [{ x0: x - 0.25, x1: x + 0.25, z0: cible.z - z - 0.25, z1: cible.z + z + 0.25, y: TOIT_POSTE + releve, fondu: 0.3 }] };
}
