// Clé à molette (Westcott) de 12 po, refaite à neuf par Opus 5.6 d'après les cotes de la page P001 et la photo de la clé
// dans son étui. Trois pièces, comme la liste : corps, mâchoire mobile, molette. Formes : forme.js ; relevé : RELEVE.md.
// L'axe de la molette et son ressort restent absents : la fiche dit qu'ils ne sont pas montrés.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { acier, atelier, projeter, rouiller } from '../_molette/matiere.js';
import { AME, D_MOLETTE, EPAIS, L, LARGEUR, OUVERTURE, OUVRE, VIS, corps, machoire, molette, tour, versUV } from './forme.js';
import { relief } from '../_molette/marque.js';

export const refonte = {
  date: '2026-12-22',
  sources: "Cotes de la page P001 (longueur, tête, épaisseurs, ouverture, angle de 22,5°) et photo de la clé dans son étui ; mécanisme et congés supposés",
};

const matieres = new Map(); let cartes = null;
/** Acier forgé chromé, un peu rayé et piqué (P001) ; la rouille se loge dans les creux, avec la crasse. */
export function chrome(nom = 'chrome_outil', params = {}) {
  if (!matieres.has(nom)) {
    if (!params.map) cartes ??= acier({ graine: 11, rayures: 170, piqures: 300, voile: 0.35, relief: 0.35 });
    const m = new THREE.MeshStandardMaterial({ color: 0xe6e7e7, metalness: 1, roughness: 0.24, envMap: atelier(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...cartes, ...params });
    m.name = nom;
    matieres.set(nom, rouiller(withFinish(m, 'chrome', { env: 1, fine: 0, wave: 0.0015, rough: 0.05, tint: 0.02, fs: 60, cs: 9, tache: 0.3 })));
  }
  return matieres.get(nom);
}

/** Cotes de la clé (mm). */
export const COTES = { L, LARGEUR, EPAIS, D_MOLETTE, OUVERTURE };

let GEO = null;
const geometries = () => (GEO ??= Object.fromEntries(Object.entries({ corps: corps(), machoire: machoire(), molette: molette(), grandeur: relief('12"-300mm', 8.6, 0.8), nom: relief('ToolMaster', 8.6, 0.8) }).map(([k, g], i) => [k, projeter(g, 102.4, [i * 0.37, i * 0.61])])));

/**
 * Les trois pièces de la clé, dans le repère du corps : à plat, manche le long de Z, tête vers −Z, épaisseur le long de
 * Y, milieu à l'origine, mètres. ouverture : écart des mâchoires en mètres. Géométries partagées entre les appels ; matiere :
 * autre fabrique de chrome (la clé rangée dans son étui a la sienne).
 */
export function pieces(ouverture = OUVERTURE / 1000, matiere = chrome) {
  const G = geometries(), g = ouverture * 1000;
  const piece = (nom, geo, m = matiere()) => { const o = new THREE.Mesh(geo, m); o.name = `cle_a_molette_${nom}`; return o; };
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
  const vis = piece('molette', G.molette, matiere('chrome_molette', { roughness: 0.32 })), [u, v] = versUV(VIS.p, VIS.q), ax = OUVRE;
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
