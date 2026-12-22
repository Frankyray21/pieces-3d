// Clé à molette (Westcott) de 12 po, refaite à neuf par Opus 5.6 d'après les cotes de la page P001 et la photo de la clé
// dans son étui. Trois pièces, comme la liste : corps, mâchoire mobile, molette. Formes : forme.js ; relevé : RELEVE.md.
// L'axe de la molette et son ressort restent absents : la fiche dit qu'ils ne sont pas montrés.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { AME, D_MOLETTE, EPAIS, L, LARGEUR, OUVERTURE, OUVRE, VIS, corps, machoire, molette, tour, versUV } from './forme.js';
import { relief } from '../_molette/marque.js';

export const refonte = {
  date: '2026-12-22',
  sources: "Cotes de la page P001 (longueur, tête, épaisseurs, ouverture, angle de 22,5°) et photo de la clé dans son étui ; mécanisme et congés supposés",
};

const acier = new Map();
/** Chrome satiné des outils forgés ; la couleur des sommets assombrit les creux, où la crasse reste. */
export function chrome(nom = 'chrome_outil', params = {}, fini = {}) {
  if (typeof document === 'undefined') return mat('zinc');
  if (!acier.has(nom)) {
    const m = new THREE.MeshStandardMaterial({ color: 0xd2d4d5, metalness: 1, roughness: 0.24, vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params });
    m.name = nom;
    acier.set(nom, withFinish(m, 'chrome', { env: 2.1, fine: 0.012, wave: 0.004, rough: 0.16, tint: 0.13, fs: 60, cs: 14, tache: 0.8, ...fini }));
  }
  return acier.get(nom);
}

/** Cotes de la clé (mm). */
export const COTES = { L, LARGEUR, EPAIS, D_MOLETTE, OUVERTURE };

let GEO = null;
const geometries = () => (GEO ??= { corps: corps(), machoire: machoire(), molette: molette(), grandeur: relief('12"-300mm', 8.6, 0.9), nom: relief('ToolMaster', 8.6, 0.9) });

/**
 * Les trois pièces de la clé, dans le repère du corps : à plat, manche le long de Z, tête vers −Z, épaisseur le long de
 * Y, milieu à l'origine, mètres. ouverture : écart des mâchoires en mètres. Géométries partagées entre les appels.
 */
export function pieces(ouverture = OUVERTURE / 1000) {
  const G = geometries(), g = ouverture * 1000;
  const piece = (nom, geo, m = chrome()) => { const o = new THREE.Mesh(geo, m); o.name = `cle_a_molette_${nom}`; return o; };
  const c = new THREE.Group(); c.name = 'cle_a_molette_corps';
  c.add(piece('forge', G.corps));
  // Marquage en relief dans la cuvette, sur les deux faces, lu le long du manche.
  for (const s of [1, -1]) for (const [geo, u] of [[G.grandeur, 145], [G.nom, 78]]) {
    const t = piece('marquage', geo), h = new THREE.Group();
    t.rotation.y = -Math.PI / 2; t.position.set(0, AME / 1000, (L / 2 - u) / 1000);
    h.add(t); if (s < 0) h.rotation.z = Math.PI;
    c.add(h);
  }
  const mo = piece('machoire', G.machoire); mo.position.copy(OUVRE).multiplyScalar(ouverture);
  const vis = piece('molette', G.molette, chrome('chrome_molette', { roughness: 0.3 })), [u, v] = versUV(VIS.p, VIS.q), ax = OUVRE;
  // Axe de la vis sur le sens de l'ouverture ; X local vers la crémaillère, pour que le filet tombe dans les dents.
  const y = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(y, ax);
  vis.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, ax));
  vis.rotateZ(tour(g) + (x.z < 0 ? 0 : Math.PI));
  vis.position.set(-v / 1000, 0, (L / 2 - u) / 1000);
  return { corps: c, machoire: mo, molette: vis };
}

/** La clé couchée à plat, mâchoires entrouvertes ; vue éclatée de ses trois pièces. */
export function P001(api) {
  const p = pieces(), W = LARGEUR / 1000;
  // Manche le long de X, tête à gauche, mâchoires vers l'avant.
  const pose = (o) => { const g = api.S.group(o); g.rotation.y = Math.PI / 2; g.position.y = D_MOLETTE / 2000; return g; };
  api.part('1', pose(p.corps), [0, 0, 0]);
  api.part('2', pose(p.machoire), [OUVRE.z * 0.8 * W, 0, -OUVRE.x * 0.8 * W]);
  api.part('3', pose(p.molette), [0, 0.75 * W, 0]);
  return { view: { dir: [0.25, 1, 0.8], section: { axis: 'y', pos: 0.5 } } };
}

export default { P001 };
