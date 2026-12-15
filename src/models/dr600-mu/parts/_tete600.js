// Assistants du lot « tête, mandrin, serre-tiges, treuil » de la DR600-MU (P018 à P025).
//
// ADAPTATEUR `adapte` : plusieurs assemblages de la DR600-MU sont les mêmes pièces Usinage X-Spec / Boyles que
// celles déjà modélisées pour la DR1500-U et la LP12 MRI 4845 (mêmes numéros de pièce : mandrin et serre-tiges
// Boyles 12HH 55-xxxx, treuil wireline XW-900 et sa vis d'enroulement C3399), mais leurs listes sont numérotées
// autrement et regroupent les sous-ensembles. Plutôt que de recopier la géométrie, on appelle le builder d'origine
// avec une api mandataire qui :
//   - renumérote les repères (table `map` : repère d'origine → repère DR600) ;
//   - met à plat les sous-assemblages de l'origine (`subs`), dont les pièces prennent les repères de la liste DR600 ;
//   - repeint en jaune les pièces peintes en rouge (couleur des autres machines) ;
//   - pose le tout dans le repère local imposé par layout.js (`pose`).
// Une pièce d'origine sans ligne dans la liste DR600 est soit retirée (false), soit gardée hors liste (null :
// pièces montrées sur le dessin sans repère, ajoutées par api.add comme dans le modèle d'origine).
import * as THREE from 'three';
import { mat } from '../../../viewer/materials.js';

export const IN = 0.0254;

/** Remplace le matériau `de` par `vers` dans tout l'objet. */
export function repeint(obj, de = 'red', vers = 'yellow') {
  const a = mat(de), b = mat(vers);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map((m) => (m === a ? b : m));
    else if (o.material === a) o.material = b;
  });
  return obj;
}

/** Matrice de pose : rotation d'Euler `rot` puis translation `pos`. */
export function poseMat(pos = [0, 0, 0], rot = [0, 0, 0]) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
}

/**
 * Exécute `builder` (builder d'un autre équipement) et rend la liste de ses objets :
 * [{ ref (repère d'origine, null = hors liste), obj, explode (Vector3 ou null), opts, de (identifiant d'origine) }],
 * objets posés dans le repère du builder ; les sous-assemblages listés dans `subs` ({ Pxxx: builder }) sont mis à
 * plat (repère d'origine préfixé : « Pxxx:rep »), les autres appellent `sub(id)` (objet rendu tel quel).
 */
export function recolte(api, builder, { subs = {}, sub = null, opts = {}, de = '' } = {}) {
  const out = [];
  const prefix = de ? `${de}:` : '';
  const proxy = {
    S: api.S,
    THREE: api.THREE,
    part(ref, obj, explode = null, o = {}) {
      // Sous-assemblage mis à plat, éventuellement enveloppé dans des groupes de pose.
      let flat = null;
      obj.traverse((x) => { if (x.userData.aPlat) flat = x; });
      if (flat) {
        obj.updateMatrixWorld(true);
        const m = flat.matrixWorld.clone();
        const q = new THREE.Quaternion().setFromRotationMatrix(m);
        const ex0 = explode ? new THREE.Vector3(...explode) : new THREE.Vector3();
        for (const it of flat.userData.aPlat) {
          flat.remove(it.obj);
          it.obj.applyMatrix4(m);
          const ex = (it.explode ? it.explode.clone().applyQuaternion(q) : new THREE.Vector3()).add(ex0);
          out.push({ ...it, explode: ex });
        }
        return obj;
      }
      out.push({ ref: prefix + String(ref), obj, explode: explode ? new THREE.Vector3(...explode) : null, opts: o });
      return obj;
    },
    add(obj) {
      out.push({ ref: null, obj, explode: null, opts: {} });
      return obj;
    },
    sub(id, o = {}) {
      if (subs[id]) {
        const g = new THREE.Group();
        const items = recolte(api, subs[id], { subs, sub, opts: o, de: id });
        items.forEach((it) => g.add(it.obj));
        g.userData.aPlat = items;
        return g;
      }
      if (sub) return sub(id, o);
      throw new Error(`Sous-assemblage introuvable : ${id}`);
    },
  };
  builder(proxy, opts);
  return out;
}

/**
 * Appelle `builder` et inscrit ses pièces dans l'assemblage courant sous les repères de `map`.
 * map : { repère d'origine → repère DR600 | [repère, n] (les n premiers objets seulement, les autres retirés) |
 *         null (gardé hors liste) | false (retiré) } ; un repère d'origine absent de la table est retiré.
 * horsListe : sort des objets ajoutés par api.add dans l'origine (true = gardés).
 * Rend { parSource : Map(repère d'origine → objets inscrits) }.
 */
export function adapte(api, builder, { map, subs, sub, opts, pose = null, horsListe = true, eclate = 1, qualite = 1 } = {}) {
  // qualite < 1 : facettes allégées (un assemblage mis à plat porte les triangles de ses sous-ensembles).
  const prev = api.S.setQuality(1);
  api.S.setQuality(prev * qualite);
  let items;
  try {
    items = recolte(api, builder, { subs, sub, opts });
  } finally {
    api.S.setQuality(prev);
  }
  const q = pose ? new THREE.Quaternion().setFromRotationMatrix(pose) : null;
  const vus = new Map();
  const parSource = new Map();
  for (const it of items) {
    let cible = it.ref == null ? (horsListe ? null : false) : (it.ref in map ? map[it.ref] : false);
    if (Array.isArray(cible)) {
      const n = vus.get(it.ref) || 0;
      vus.set(it.ref, n + 1);
      cible = n < cible[1] ? cible[0] : false;
    }
    if (cible === false || cible === undefined) continue;
    repeint(it.obj);
    if (pose) it.obj.applyMatrix4(pose);
    const ex = it.explode ? it.explode.clone().multiplyScalar(eclate) : null;
    if (ex && q) ex.applyQuaternion(q);
    if (cible == null) api.add(it.obj);
    else api.part(cible, it.obj, ex ? ex.toArray() : null, it.opts);
    if (it.ref != null) {
      if (!parSource.has(it.ref)) parSource.set(it.ref, []);
      parSource.get(it.ref).push(it.obj);
    }
  }
  return { parSource };
}

/** Centre de la boîte englobante d'un objet (repère de l'assemblage). */
export function centre(obj) {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()).toArray();
}
