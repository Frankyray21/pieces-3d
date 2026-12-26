// Sous-assemblages détaillés insérés dans la vue d'ensemble du châssis (P186) : mêmes formes que leur fiche,
// préparées pour une machine entière. Fichier partagé (préfixe « _ ») : pas un assemblage.
//  - les pièces qu'on ne peut pas voir une fois la machine montée (pistons, vilebrequin, joints, éléments de
//    filtres…) et celles qui n'ont pas leur place dans la vue sont retirées : elles restent sur la fiche ;
//  - les pièces identiques d'une même ligne (patins, vis) et les maillages d'un même matériau sont fondus.
// Les repères (partRef) et les sous-assemblages (userData.parts) restent en place : on ouvre et on éclate toujours.

/** Chemin d'une pièce dans son assemblage : repères séparés par « > » (ex. « 10>6>11>3 »). */
export const cle = (chemin, p) => (chemin ? `${chemin}>` : '') + p.userData.partRef;

/** Fond les maillages d'une pièce (hors sous-assemblages) par matériau, dans son repère. */
function fondre(THREE, objets, cible) {
  cible.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(cible.matrixWorld).invert(), lots = new Map(), m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const vus = [];
  for (const o of objets) {
    o.updateWorldMatrix(true, true);
    o.traverse((x) => {
      if (!x.isMesh || x.isInstancedMesh || Array.isArray(x.material)) return;
      const g = x.geometry;
      if (!g.attributes.normal || (g.groups?.length ?? 0) > 1) return;
      const k = `${x.material.uuid}|${g.userData.edgeAngle ?? ''}|${g.userData.fin ?? ''}|${Object.keys(g.attributes).sort().join()}`;
      if (!lots.has(k)) lots.set(k, []);
      lots.get(k).push(x);
      vus.push(x);
    });
  }
  const neufs = [];
  for (const liste of lots.values()) {
    if (liste.length === 1 && objets.length === 1) continue;
    const noms = Object.keys(liste[0].geometry.attributes);
    let nv = 0, ni = 0;
    for (const x of liste) { nv += x.geometry.attributes.position.count; ni += (x.geometry.index ?? x.geometry.attributes.position).count; }
    const tab = Object.fromEntries(noms.map((a) => [a, new Float32Array(nv * liste[0].geometry.attributes[a].itemSize)]));
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let ov = 0, oi = 0;
    for (const x of liste) {
      const g = x.geometry, c = g.attributes.position.count;
      m.multiplyMatrices(inv, x.matrixWorld);
      n3.getNormalMatrix(m);
      const miroir = m.determinant() < 0;
      for (const a of noms) {
        const at = g.attributes[a], s = at.itemSize, d = tab[a];
        for (let i = 0; i < c; i++) {
          if (a === 'position' || a === 'normal') {
            v.fromBufferAttribute(at, i);
            if (a === 'position') v.applyMatrix4(m); else v.applyMatrix3(n3).normalize();
            d[(ov + i) * 3] = v.x; d[(ov + i) * 3 + 1] = v.y; d[(ov + i) * 3 + 2] = v.z;
          } else for (let j = 0; j < s; j++) d[(ov + i) * s + j] = at.getComponent(i, j);
        }
      }
      const nt = (g.index ?? g.attributes.position).count, q = (t) => (g.index ? g.index.getX(t) : t) + ov;
      for (let t = 0; t < nt; t += 3) {
        idx[oi + t] = q(t); idx[oi + t + 1] = q(miroir ? t + 2 : t + 1); idx[oi + t + 2] = q(miroir ? t + 1 : t + 2);
      }
      ov += c; oi += nt;
    }
    const geo = new THREE.BufferGeometry();
    for (const a of noms) geo.setAttribute(a, new THREE.BufferAttribute(tab[a], liste[0].geometry.attributes[a].itemSize));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    Object.assign(geo.userData, liste[0].geometry.userData);
    const mesh = new THREE.Mesh(geo, liste[0].material);
    mesh.castShadow = liste[0].castShadow; mesh.receiveShadow = liste[0].receiveShadow;
    neufs.push(mesh);
    for (const x of liste) x.removeFromParent();
  }
  for (const x of neufs) cible.add(x);
}

/**
 * Prépare un sous-assemblage pour la vue d'ensemble. sans : Set de chemins de pièces à retirer (voir cle) ou
 * fonction (chemin, pièce) → vrai pour retirer. Retourne l'assemblage.
 */
export function pourEnsemble(THREE, asm, sans = new Set()) {
  const retirer = typeof sans === 'function' ? sans : (k) => sans.has(k);
  const passe = (a, chemin) => {
    const restent = [], groupes = new Map();
    for (const p of a.userData.parts) {
      const k = cle(chemin, p);
      if (retirer(k, p)) { p.removeFromParent(); continue; }
      if (p.userData.isAssembly) { passe(p, k); if (p.userData.parts.length) restent.push(p); else p.removeFromParent(); continue; }
      const contientSous = p.children.some((c) => { let s = false; c.traverse((x) => { if (x.userData.isAssembly) s = true; }); return s; });
      if (contientSous) { restent.push(p); p.traverse((x) => { if (x.userData.isAssembly && x !== p) passe(x, k); }); continue; }
      const e = p.userData.explode, g = `${p.userData.partRef}|${e ? e.toArray().map((x) => x.toFixed(3)).join() : ''}`;
      if (groupes.has(g)) groupes.get(g).push(p); else { groupes.set(g, [p]); restent.push(p); }
    }
    for (const l of groupes.values()) {
      if (globalThis.CUISSON_DU311 || globalThis.CONTROLE_DU311) { restent.push(...l.slice(1)); continue; } // cuisson des tracés : chaque boyau à part
      if (l[0].isMesh && l.length === 1) continue;
      if (l[0].isMesh) { // pièce faite d'un seul maillage : enveloppée pour recevoir ses semblables
        const p = l[0], enveloppe = new THREE.Group();
        enveloppe.userData = { ...p.userData, basePos: enveloppe.position.clone() };
        p.parent.add(enveloppe);
        restent[restent.indexOf(p)] = enveloppe;
        fondre(THREE, l, enveloppe);
        for (const x of l) if (x.parent && x !== enveloppe) x.removeFromParent();
      } else {
        fondre(THREE, l, l[0]);
        for (const x of l.slice(1)) { x.traverse((y) => { if (y.isMesh) l[0].attach(y.clone()); }); x.removeFromParent(); }
      }
    }
    a.userData.parts = restent;
  };
  passe(asm, '');
  return asm;
}

/**
 * Tasse les détails plus fins que tol (m) : filets, chanfreins de vis, petits congés. Les sommets voisins de moins
 * de tol sont réunis et les triangles devenus nuls retirés ; les autres sommets ne bougent pas, les normales restent.
 * Un gros cylindre garde donc toutes ses facettes. sauf(objet) → vrai : sous-arbre laissé tel quel. Les boyaux et
 * raccords de _boyaux.js (geometry.userData.fin), déjà économes, restent tels quels : tassés, leurs six-pans et leurs
 * douilles sertis ne se touchaient plus.
 */
export function tasser(THREE, racine, tol, sauf = () => false) {
  const faits = new Map();
  const visite = (o) => {
    if (sauf(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.geometry.userData.fin && !Array.isArray(o.material) && !((o.geometry.groups?.length ?? 0) > 1)) {
      const g = o.geometry;
      if (!faits.has(g)) faits.set(g, tasse(THREE, g, tol));
      o.geometry = faits.get(g);
    }
    for (const c of o.children) visite(c);
  };
  visite(racine);
  return racine;
}

function tasse(THREE, g, tol) {
  const P = g.attributes.position, n = P.count, I = g.index, nt = (I ?? P).count;
  if (nt < 150) return g; // déjà léger
  const rep = new Int32Array(n), cases = new Map(), c = (v) => Math.round(v / tol) + 5e4;
  for (let i = 0; i < n; i++) {
    const k = (c(P.getX(i)) * 1e5 + c(P.getY(i))) * 1e5 + c(P.getZ(i));
    const r = cases.get(k);
    if (r === undefined) { cases.set(k, i); rep[i] = i; } else rep[i] = r;
  }
  const garde = [];
  for (let t = 0; t < nt; t += 3) {
    const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, d = I ? I.getX(t + 2) : t + 2;
    if (rep[a] !== rep[b] && rep[b] !== rep[d] && rep[a] !== rep[d]) garde.push(a, b, d);
  }
  if (garde.length > nt * 0.93 || garde.length < 12) return g;
  const neuf = new Int32Array(n).fill(-1), anciens = [];
  for (let i = 0; i < garde.length; i++) { const v = garde[i]; if (neuf[v] < 0) { neuf[v] = anciens.length; anciens.push(v); } garde[i] = neuf[v]; }
  const out = new THREE.BufferGeometry();
  for (const [nom, at] of Object.entries(g.attributes)) {
    const s = at.itemSize, d = new Float32Array(anciens.length * s);
    anciens.forEach((v, i) => { const q = nom === 'position' ? rep[v] : v; for (let j = 0; j < s; j++) d[i * s + j] = at.getComponent(q, j); });
    out.setAttribute(nom, new THREE.BufferAttribute(d, s));
  }
  out.setIndex(new THREE.BufferAttribute(anciens.length > 65535 ? new Uint32Array(garde) : new Uint16Array(garde), 1));
  Object.assign(out.userData, g.userData);
  return out;
}

/**
 * Retire les pièces internes (qu'on ne voit dans aucune position : pistons, joints, engrenages, clavettes) des
 * assemblages mobiles, sans rien fondre : les simulateurs y repèrent encore chaque pièce extérieure par son repère.
 */
const INTERNES = {
  P164: ['1', '3', '6', '8'], // stinger : pistons, écrous, entretoises
  P028: ['2', '3', '4', '6', '7', '8', '9', '10', '11'], // vérin d'extension : piston, joints, bagues
  P172: ['2', '7', '8', '9', '10', '24', '25', '27', '28', '29'], // actionneur rotatif : engrenages, roulements, joints
};
export function sansInternes(racine) {
  racine.traverse((a) => {
    const l = a.userData.isAssembly && INTERNES[a.userData.assemblyId];
    if (!l) return;
    a.userData.parts = a.userData.parts.filter((p) => {
      if (!l.includes(p.userData.partRef)) return true;
      p.removeFromParent();
      return false;
    });
  });
  return racine;
}
