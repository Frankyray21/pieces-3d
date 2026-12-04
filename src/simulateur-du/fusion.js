// Regroupement des pièces de la foreuse pour l'affichage. Le modèle de pieces-3d garde une pièce du manuel par
// objet : environ 11 500 maillages pour le DU311, donc 11 500 appels de dessin par image (et autant pour chaque
// carte d'ombre), ce qui rend la scène saccadée sur un portable. Les maillages qui suivent le même corps du rig et
// portent le même matériau sont fondus en un seul maillage, posé à la racine du modèle et lié au même corps : le
// rig le déplace exactement comme les pièces d'origine. Environ 700 appels de dessin.
//
// Les pièces d'origine restent dans la hiérarchie (repères du manuel, boîtes englobantes, cinématique), mais ne
// sont plus dessinées (couches vides) et leurs sommets sont libérés (la boîte englobante est gardée).
// Restent à part : flexibles (refaits quand ils bougent), objets cachés. Les pièces d'un vérin sont fondues à part,
// par partie mobile (fût, tige, pièces côté tige) et par matériau, dans le repère de cette partie : elles coulissent
// comme avant. Une géométrie à groupes portant un seul matériau se fond comme les autres (three.js la dessine déjà en
// un seul appel).
// Les petites pièces (moins de 15 cm) sont fondues à part et ne portent pas d'ombre : la carte d'ombre ne dessine
// que les grandes formes de la machine.
import * as THREE from 'three';

const _v = new THREE.Vector3();
const _n = new THREE.Matrix3();
const _m = new THREE.Matrix4();

/** Signature des attributs d'une géométrie (noms, tailles, types) : seules des géométries semblables se fondent. */
function signature(g) {
  const a = Object.keys(g.attributes).sort().map((k) => {
    const x = g.attributes[k];
    return `${k}:${x.itemSize}:${x.array.constructor.name}:${x.normalized ? 1 : 0}:${x.isInterleavedBufferAttribute ? 'i' : ''}`;
  });
  return `${a.join(',')}|${g.index ? 'I' : 'N'}|${g.morphAttributes && Object.keys(g.morphAttributes).length ? 'M' : ''}`;
}

/** Fond une liste de { geo, mat } (matrices vers le repère de la racine au repos) en une géométrie. */
function fondre(items) {
  const g0 = items[0].geo, noms = Object.keys(g0.attributes), indexe = !!g0.index;
  let nv = 0, ni = 0;
  for (const { geo } of items) { nv += geo.attributes.position.count; if (indexe) ni += geo.index.count; }
  const tab = {};
  for (const k of noms) tab[k] = new g0.attributes[k].array.constructor(nv * g0.attributes[k].itemSize);
  const idx = indexe ? (nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni)) : null;
  let ov = 0, oi = 0;
  for (const { geo, mat } of items) {
    const c = geo.attributes.position.count, miroir = mat.determinant() < 0;
    _n.getNormalMatrix(mat);
    for (const k of noms) {
      const a = geo.attributes[k], s = a.itemSize, d = tab[k];
      if (k === 'position') {
        for (let i = 0; i < c; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(mat); d[(ov + i) * 3] = _v.x; d[(ov + i) * 3 + 1] = _v.y; d[(ov + i) * 3 + 2] = _v.z; }
      } else if (k === 'normal') {
        for (let i = 0; i < c; i++) { _v.fromBufferAttribute(a, i).applyMatrix3(_n).normalize(); d[(ov + i) * 3] = _v.x; d[(ov + i) * 3 + 1] = _v.y; d[(ov + i) * 3 + 2] = _v.z; }
      } else {
        d.set(a.array.subarray(0, c * s), ov * s);
      }
    }
    if (indexe) {
      const ix = geo.index.array;
      for (let t = 0; t < ix.length; t += 3) {
        idx[oi + t] = ix[t] + ov;
        idx[oi + t + 1] = ix[miroir ? t + 2 : t + 1] + ov;
        idx[oi + t + 2] = ix[miroir ? t + 1 : t + 2] + ov;
      }
      oi += ix.length;
    } else if (miroir) {
      // pièce en miroir : l'ordre des sommets de chaque triangle est inversé (faces avant gardées)
      for (const k of noms) {
        const s = geo.attributes[k].itemSize, d = tab[k];
        for (let t = ov; t + 2 < ov + c; t += 3) for (let q = 0; q < s; q++) { const x = d[(t + 1) * s + q]; d[(t + 1) * s + q] = d[(t + 2) * s + q]; d[(t + 2) * s + q] = x; }
      }
    }
    ov += c;
  }
  const out = new THREE.BufferGeometry();
  for (const k of noms) out.setAttribute(k, new THREE.BufferAttribute(tab[k], g0.attributes[k].itemSize, g0.attributes[k].normalized));
  if (idx) out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/** Pièce d'origine fondue : plus dessinée, sommets libérés, boîte englobante gardée (repères, contacts au toit). */
function vider(o, g) {
  o.layers.disableAll();
  if (!g.boundingBox) g.computeBoundingBox();
  if (!g.boundingSphere) g.computeBoundingSphere();
  const vide = new THREE.BufferGeometry();
  vide.boundingBox = g.boundingBox;
  vide.boundingSphere = g.boundingSphere;
  o.geometry = vide;
  g.dispose();
}

/** Maillage qui peut se fondre : un seul matériau, des sommets, dessiné en entier. */
const fusible = (o) => !!o.geometry?.attributes?.position && o.geometry.drawRange.start === 0 && o.geometry.drawRange.count === Infinity;

/**
 * Fond les maillages de la machine par corps du rig et par matériau. À appeler après la construction du rig
 * (buildRams compris) et avant la première image. Retourne { avant, apres, maillages } (nombres de maillages dessinés).
 * petit : taille (diagonale de la boîte, m) sous laquelle une pièce ne porte pas d'ombre.
 * pause : fonction asynchrone appelée entre deux groupes (chargement par tranches) ; la fonction est alors à attendre.
 */
export function fusionnerMachine(root, rig, { petit = 0.15, pause = null } = {}) {
  const etapes = fusionEtapes(root, rig, { petit });
  if (!pause) { let r = etapes.next(); while (!r.done) r = etapes.next(); return r.value; }
  return (async () => { let r = etapes.next(); while (!r.done) { await pause(); r = etapes.next(); } return r.value; })();
}

function* fusionEtapes(root, rig, { petit }) {
  root.updateMatrixWorld(true);
  const parObjet = new Map(rig.objects.map((e) => [e.obj, e]));
  const exclus = new Set();
  for (const r of rig.rams) { exclus.add(r.obj); if (r.visual) exclus.add(r.visual); }
  for (const f of rig.flexes) exclus.add(f.mesh);
  const versRacine = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groupes = new Map();
  let avant = 0;
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    let visible = true, exclu = false, porteur = null;
    for (let a = o; a && a !== root; a = a.parent) {
      if (!a.visible) visible = false;
      if (exclus.has(a)) exclu = true;
      if (!porteur && parObjet.has(a)) porteur = parObjet.get(a);
    }
    if (!visible) return;
    avant++;
    if (exclu || !fusible(o)) return;
    // matrice du maillage dans le repère de la racine, machine au repos (corps à leur valeur de construction)
    const mat = new THREE.Matrix4();
    if (porteur) mat.copy(porteur.rest).multiply(_m.copy(porteur.obj.matrixWorld).invert().multiply(o.matrixWorld));
    else mat.multiplyMatrices(versRacine, o.matrixWorld);
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const grand = g.boundingBox.getSize(_v).applyMatrix3(_n.setFromMatrix4(mat)).length() >= petit;
    const corps = porteur ? porteur.body : 'chassis';
    const cle = `${JSON.stringify(corps)}|${o.material.uuid}|${signature(g)}|${grand ? 1 : 0}`;   // toutes reçoivent l'ombre
    let G = groupes.get(cle);
    if (!G) groupes.set(cle, (G = { corps, materiau: o.material, grand, recoit: o.receiveShadow, items: [] }));
    G.items.push({ o, geo: g, mat });
  });

  const fondus = [];
  for (const G of groupes.values()) {
    if (G.items.length < 2) continue;   // pièce seule : rien à gagner
    const geo = fondre(G.items);
    const m = new THREE.Mesh(geo, G.materiau);
    m.name = `fusion ${Array.isArray(G.corps) ? G.corps.join('+') : G.corps} ${G.materiau.name || ''}`.trim();
    m.castShadow = G.grand;
    m.receiveShadow = true;
    m.userData.fusion = true;
    root.add(m);
    if (G.corps !== 'chassis') rig.objects.push({ obj: m, body: G.corps, rest: new THREE.Matrix4(), depth: 1 });
    fondus.push(m);
    for (const { o, geo: g } of G.items) vider(o, g);
    yield;
  }
  // vérins : chaque partie mobile (fût, tige, pièces côté tige) garde ses pièces, fondues par matériau dans son repère.
  // Les pièces côté tige d'un vérin détaillé qui ont le même parent glissent ensemble (même sortie de tige) : elles
  // sont fondues dans un groupe commun, ajouté aux pièces côté tige du vérin (le rig le fait glisser comme elles).
  for (const r of rig.rams) {
    let parties = r.visual ? [r.visual, r.rod] : [];
    if (r.detailed) {
      const parParent = new Map();
      for (const p of r.rods) { const l = parParent.get(p.obj.parent) || []; l.push(p); parParent.set(p.obj.parent, l); }
      parties = [r.obj];
      for (const [P, l] of parParent) {
        if (l.length < 2 || !l.every((p) => p.dir.distanceTo(l[0].dir) < 1e-9)) { parties.push(...l.map((p) => p.obj)); continue; }
        const Gr = new THREE.Group();
        Gr.name = `tige ${r.id}`;
        Gr.position.copy(l[0].dir).multiplyScalar(r.L - r.L0);
        P.add(Gr);
        Gr.updateMatrixWorld(true);
        r.rods.push({ obj: Gr, pos: new THREE.Vector3(), dir: l[0].dir.clone() });
        parties.push({ noeud: Gr, sources: l.map((p) => p.obj) });
      }
    }
    const autres = new Set(parties.flatMap((x) => (x?.noeud ? [x.noeud, ...x.sources] : [x])));
    for (const X of parties) {
      if (!X) continue;
      const N = X.noeud || X, sources = X.sources || [X];
      const inv = new THREE.Matrix4().copy(N.matrixWorld).invert();
      const gr = new Map();
      const visiter = (o, src) => {
        if (!o.visible || o.userData.flex) return;   // flexible : refait par le rig
        if (o !== src && autres.has(o)) return;   // autre partie mobile : fondue à part
        if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.layers.mask !== 0 && fusible(o)) {
          const mat = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
          const g = o.geometry;
          if (!g.boundingBox) g.computeBoundingBox();
          const grand = g.boundingBox.getSize(_v).applyMatrix3(_n.setFromMatrix4(o.matrixWorld)).length() >= petit;
          const cle = `${o.material.uuid}|${signature(g)}|${grand ? 1 : 0}`;
          let G = gr.get(cle);
          if (!G) gr.set(cle, (G = { materiau: o.material, grand, items: [] }));
          G.items.push({ o, geo: g, mat });
        }
        for (const c of o.children) visiter(c, src);
      };
      for (const src of sources) visiter(src, src);
      for (const G of gr.values()) {
        if (G.items.length < 2) continue;
        const m = new THREE.Mesh(fondre(G.items), G.materiau);
        m.name = `fusion vérin ${r.id} ${G.materiau.name || ''}`.trim();
        m.castShadow = G.grand;
        m.receiveShadow = true;
        m.userData.fusion = true;
        N.add(m);
        fondus.push(m);
        for (const { o, geo: g } of G.items) vider(o, g);
      }
    }
    yield;
  }
  // pièces restées seules (vérins, flexibles, pièces uniques) : ombre selon la taille
  root.traverse((o) => {
    if (!o.isMesh || o.userData.fusion || o.layers.mask === 0) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    o.castShadow = o.geometry.boundingBox.getSize(_v).length() >= petit;
    o.receiveShadow = true;
  });
  rig.dirty = true;
  let apres = 0;
  root.traverse((o) => { if (o.isMesh && o.layers.mask !== 0) { let vis = true; for (let a = o; a && a !== root; a = a.parent) if (!a.visible) vis = false; if (vis) apres++; } });
  return { avant, apres, maillages: fondus };
}

/**
 * Matrices locales figées sous la racine, une fois la machine fondue : le rendu ne les recalcule plus à chaque image.
 * Le rig (updateMatrix à chaque objet qu'il pose) et le train de tiges (matrices posées) restent seuls à les changer ;
 * la racine, posée par le pilote, garde sa mise à jour automatique.
 */
export function figerMatrices(root) {
  root.traverse((o) => {
    if (o === root) return;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
}

/**
 * Niveaux de qualité moyen et bas : tableaux JS des maillages fondus libérés une fois envoyés au processeur
 * graphique (mémoire des tablettes et des téléphones). Les boîtes englobantes sont calculées avant. Après une perte du
 * contexte WebGL, ces maillages ne peuvent plus être renvoyés : la page est alors à recharger (main.js le propose).
 */
export function libererApresEnvoi(root) {
  const liberer = function () { this.array = null; };
  root.traverse((o) => {
    if (!o.userData.fusion || !o.geometry?.attributes?.position) return;
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    if (!g.boundingSphere) g.computeBoundingSphere();
    for (const a of Object.values(g.attributes)) a.onUpload(liberer);
    g.index?.onUpload(liberer);
  });
}
