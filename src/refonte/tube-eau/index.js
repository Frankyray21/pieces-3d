// Tube à l'eau 1524010812, sa flotte 152042600, et la pompe Bean 420 (refaite dans src/refonte/pompe-bean-420/) posée
// dessus sans modifier le bac, avec son entraînement et son circuit d'eau. Voir RELEVE.md.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { usureCubex } from '../../viewer/usure.js';
import POMPE from '../pompe-bean-420/index.js';
import { patiner } from '../_eau/patine.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { IN } from '../_eau/outils.js';
import { T, L, D, BARRE, PIED, MANCHON, BRIDE, FLOTTE, POSE_FLOTTE, POSE_POMPE, TROUS_POMPE, BOULONS_BARRES } from './cotes.js';
import { NOIR_BAC, plaque1, bout, traverse, barre, pied, manchon, bride, embase, corpsFlotte, boulonFlotte, capuchon, boulonBarre, boulonPompe } from './bac.js';
import { P03, geometrieCircuit } from './circuit.js';

export * from './cotes.js';
export { P03, geometrieCircuit };
/** Gris de l'embase proposée, pour la distinguer du bac. */
const GRIS = withFinish(mat('grey').clone(), 'paintSatin', { env: 1.5 }); GRIS.name = 'embase-gris'; GRIS.color.set(0x868b90); GRIS.userData.patine = { vernis: 0.25, usure: 0.8, grain: 0.04 };

/** Flotte, dans la position de la vue du plan : cylindre selon X, bras à 45° au-dessus, capuchon vers +X. */
export function P02(api) {
  const k = Math.SQRT1_2, q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, k, -k), new THREE.Vector3(0, k, k), new THREE.Vector3(1, 0, 0)));
  const pose = (o) => { const g = S.group(o); g.quaternion.copy(q); return g; };
  api.part('1', pose(corpsFlotte()), [0, 0, 0]);
  [0, 1].forEach((i) => api.part('2', pose(boulonFlotte(i)), [0, 0.07, 0.07], { noLabel: i > 0 }));
  api.part('3', pose(capuchon()), [0.1, 0, 0]);
  return { view: { dir: [0.8, 0.55, 1] } };
}

export function P01(api) {
  const vu = new Set(), place = (o, x = 0, y = 0, z = 0) => S.at(S.group(o), [(x - L / 2) * IN, y * IN, (z - D / 2) * IN]);
  const put = (r, o, e) => { api.part(r, o, e, { noLabel: vu.has(r) }); vu.add(r); };
  const tb = [BRIDE.z, BRIDE.y, BRIDE.trou / 2];
  put('1', place(plaque1()), [0, 0, 0]);
  put('2', place(bout(-1, [tb])), [0.32, 0, 0]);
  put('3', place(bout(1, [tb, ...MANCHON.z.map((z) => [z, MANCHON.y, 0.6])])), [-0.32, 0, 0]);
  put('4', place(traverse()), [0, 0.3, 0]);
  for (const z of BARRE.z) put('5', place(barre(z)), [0, 0.7, 0]);
  for (const x of PIED.x) put('6', place(pied(x)), [0, -0.22, 0]);
  for (const z of MANCHON.z) put('7', place(manchon(z)), [-0.5, 0, 0]);
  for (const s of [-1, 1]) put('8', place(bride(s)), [s * 0.5, 0, 0]);
  for (const [x, z] of BOULONS_BARRES) put('9', place(boulonBarre(x, z)), [0, 0.82, 0]);
  // Flotte : bras à l'horizontale, vis-à-vis du premier raccord de 1 po (position supposée).
  const b = FLOTTE.bras, f = S.at(S.group(api.sub('P02')), [0, 0, 0], [Math.PI / 4, 0, 0]);
  put('10', place(f, T + POSE_FLOTTE.bout + b.len - b.avant, MANCHON.y - b.x, POSE_FLOTTE.z - b.y), [-0.25, 0.5, 0.4]);
  put('12', place(embase(GRIS)), [0, 0.52, 0]);
  for (const [x, z] of TROUS_POMPE) put('13', place(boulonPompe(x, z)), [0, 0.4, 0]);
  const pompe = S.group(api.sub('B01', { entrainement: true }));
  put('11', place(pompe, POSE_POMPE.x, POSE_POMPE.y, POSE_POMPE.z), [0, 1.05, 0]);
  const c = api.part('14', api.sub('P03'), [0, 0, 0]);
  // Neuf et un peu sale : boue au pied du bac et des boyaux, poussière sur les dessus, gras à la pompe.
  // Les grandes tôles ont leur propre saleté (patine.js) ; le reste reçoit d'abord l'usure commune du site.
  c.parent.children.forEach((o) => { let tole = false; o.traverse((q) => { tole ||= q.material === NOIR_BAC; }); if (!tole) usureCubex(o, { neuve: true, solY: -0.05, graisse: 0.12, reference: c.parent }); });
  patiner(pompe, { pas: 0.005 }); // la pompe à sa maille, puis le reste
  patiner(c.parent, { pas: 0.008, zone: new THREE.Box3(new THREE.Vector3(-0.62, 0, -0.5), new THREE.Vector3(0.6, 1.22, 0.5)) });
  return { view: { dir: [-0.75, 0.8, 1] } };
}

/** Assemblages de la pompe sous les noms que ce modèle insère (B01 à B03). */
const reprendre = (id) => (api, o) => POMPE[id]({ ...api, sub: (s, p) => api.sub(s.replace('P', 'B'), p) }, o);

export const refonte = {
  date: '2026-12-22',
  sources: 'Plans 1524010812 et 152042600 de Machines Roger International ; photo de la FMC L09-420 à moteur hydraulique (catalogue TIME Ltd) et figure 6 du manuel AL0918B pour le montage indicatif de la pompe',
};
export default { P01, P02, P03, B01: reprendre('P01'), B02: reprendre('P02'), B03: reprendre('P03') };
