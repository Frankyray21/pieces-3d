// Contrôle de l'usure des outils ITH, sans navigateur : leurs matières reprennent le programme d'usure des machines
// (src/viewer/usure-shader.js, materials.js) en y remplaçant quelques lignes (src/refonte/_ith/outils.js, RETOUCHES). Une
// de ces lignes réécrite là-bas, et la retouche ne s'applique plus, sans rien dire : ce contrôle échoue alors.
//
// Usage : node scripts/check-usure-ith.mjs
import * as THREE from 'three';
import { retoucher } from '../src/refonte/_ith/outils.js';
import { withFinish } from '../src/viewer/materials.js';

const { fragmentShader, vertexShader } = THREE.ShaderLib.physical;
let failed = false;
for (const fini of ['machined', 'oxide', 'cast', 'chrome']) {
  const m = withFinish(new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.4 }), fini, { usure: { v: [1, 0.3, 0, 0.55] } });
  const programme = { fragmentShader, vertexShader, uniforms: {}, defines: {} };
  m.onBeforeCompile(programme);
  const absentes = [];
  retoucher(programme.fragmentShader, (a) => absentes.push(a));
  if (absentes.length) failed = true;
  console.log(`${absentes.length ? '✕' : '✓'} fini « ${fini} » : ${absentes.length ? `retouches sans effet, lignes introuvables :\n    ${absentes.join('\n    ')}` : 'toutes les retouches trouvent leur ligne'}`);
}
process.exit(failed ? 1 : 0);
