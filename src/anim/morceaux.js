// Découpe des pièces fondues des modèles refaits, pour les animations : un vérin dessiné d'un bloc se sépare en un corps
// et une tige, les raccords des boyaux en côté machine et côté mât. Rien n'est ajouté ni retiré : les triangles changent de groupe.
import * as THREE from 'three';

/**
 * Répartit les triangles des maillages de p selon classe(centre) : 0 = reste en place, 1, 2… = groupe rendu. Les centres
 * sont donnés dans le repère de p ; les groupes rendus sont des enfants de p, sans pose propre.
 */
export function repartir(p, classe, n = 1) {
  const groupes = Array.from({ length: n }, () => new THREE.Group());
  const versP = new THREE.Matrix4(), M = new THREE.Matrix4(), c = new THREE.Vector3(), v = new THREE.Vector3(), mailles = [];
  p.updateWorldMatrix(true, true);
  versP.copy(p.matrixWorld).invert();
  p.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) mailles.push(o); });
  for (const o of mailles) {
    M.multiplyMatrices(versP, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, tri = Array.from({ length: n + 1 }, () => []);
    for (let i = 0; i < g.attributes.position.count; i += 3) {
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(g.attributes.position, i + k));
      tri[classe(c.multiplyScalar(1 / 3).applyMatrix4(M))].push(i, i + 1, i + 2);
    }
    if (tri.slice(1).every((l) => !l.length)) continue;
    const morceau = (ix) => {
      const m = new THREE.BufferGeometry();
      for (const [nom, a] of Object.entries(g.attributes)) {
        const T = new a.array.constructor(ix.length * a.itemSize);
        ix.forEach((i, k) => { for (let j = 0; j < a.itemSize; j++) T[k * a.itemSize + j] = a.array[i * a.itemSize + j]; });
        m.setAttribute(nom, new THREE.BufferAttribute(T, a.itemSize, a.normalized));
      }
      m.userData = { ...o.geometry.userData };
      return m;
    };
    groupes.forEach((G, k) => {
      if (!tri[k + 1].length) return;
      const m = new THREE.Mesh(morceau(tri[k + 1]), o.material);
      Object.assign(m.userData, o.userData);
      M.decompose(m.position, m.quaternion, m.scale);
      G.add(m);
    });
    if (tri[0].length) o.geometry = morceau(tri[0]); else o.visible = false;
  }
  p.add(...groupes);
  return groupes;
}

/**
 * Poussière et coulures d'une machine patinée (src/refonte/_patine) : l'aspect lit la direction des faces dans la pose du
 * moment, et la poussière passerait d'une face à l'autre quand la pièce tourne. Les matières des objets donnés la lisent
 * ici dans la pose de repos. u : { value: Matrix4 } ramène la pièce à sa place de repos, à tenir à jour par l'appelant.
 */
export function tenirPatine(objets, u) {
  const faites = new Map();
  const tenue = (m) => {
    if (!m?.userData.patine) return m;
    if (!faites.has(m)) {
      const c = m.clone(), compiler = m.onBeforeCompile, cle = m.customProgramCacheKey; // ceux de m : la copie perd la finition
      Object.defineProperty(c, 'onBeforeCompile', { configurable: true, value: (s, r) => {
        compiler.call(m, s, r);
        s.uniforms.uRepos = u;
        s.vertexShader = `uniform mat4 uRepos;\n${s.vertexShader.replaceAll('modelMatrix * ( instanceMatrix', 'uRepos * modelMatrix * ( instanceMatrix').replaceAll('mat3( modelMatrix )', 'mat3( uRepos ) * mat3( modelMatrix )')}`;
      } });
      Object.defineProperty(c, 'customProgramCacheKey', { configurable: true, value: () => `${cle.call(m)}|repos` });
      faites.set(m, c);
    }
    return faites.get(m);
  };
  for (const o of objets) o.traverse((q) => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(tenue) : tenue(q.material); });
}
