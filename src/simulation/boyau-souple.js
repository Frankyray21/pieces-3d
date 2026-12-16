// Boyau souple entre un point fixe et une pièce qui bouge (tête de forage, émerillon) : tracé refait à chaque image.
// Le boyau garde sa longueur : entre ses deux bouts (chacun avec sa direction de sortie du raccord), une courbe de Bézier
// cubique, à laquelle on ajoute un mou qui pend (poids du boyau) ; la flèche du mou est cherchée (dichotomie) pour que
// la longueur de la courbe soit celle du boyau. Quand la pièce s'approche, le mou grandit et l'excédent se couche sur
// le plancher ; quand elle s'éloigne, le boyau se tend. Le tube est un maillage dont on réécrit les sommets.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();

export class BoyauSouple {
  /** rayon (m), materiau, longueur (m, sinon fixée au premier tracé : longueur sans mou × mou), sol (y du plancher),
   *  cote : direction vers laquelle le mou s'écarte un peu (loin de la machine), raccord : embout serti au bout mobile. */
  constructor({ rayon, materiau, longueur = null, mou = 1.08, sol = 0, cote = null, segments = 56, cotes = 10, raccord = null }) {
    this.r = rayon; this.L = longueur; this.mou = mou; this.sol = sol + rayon;
    this.cote = cote ? cote.clone().normalize() : null;
    this.n = segments; this.m = cotes;
    this.pts = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
    const nv = (segments + 1) * (cotes + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    const ix = [];
    for (let i = 0; i < segments; i++) for (let j = 0; j < cotes; j++) {
      const a = i * (cotes + 1) + j, b = a + cotes + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
    g.setIndex(ix);
    this.objet = new THREE.Group();
    this.mesh = new THREE.Mesh(g, materiau);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.objet.add(this.mesh);
    if (raccord) {
      // embout serti (acier) : cylindre un peu plus gros que le boyau, posé dans l'axe du raccord
      const e = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 1.35, rayon * 1.35, raccord.longueur, 14).translate(0, raccord.longueur / 2, 0), raccord.materiau);
      e.castShadow = true;
      e.matrixAutoUpdate = false;
      this.embout = e;
      this.objet.add(e);
      this.lEmbout = raccord.longueur;
    }
  }

  // point s de la courbe pour la flèche h (bouts : A, B ; poignées : A1, B1)
  _point(s, h, out) {
    const u = 1 - s;
    out.copy(this.A).multiplyScalar(u * u * u)
      .addScaledVector(this.A1, 3 * u * u * s).addScaledVector(this.B1, 3 * u * s * s).addScaledVector(this.B, s * s * s);
    const w = 16 * s * s * u * u; // nul et plat aux deux bouts
    out.y -= h * w;
    if (this.cote) out.addScaledVector(this.cote, 0.25 * h * w);
    if (out.y < this.sol) out.y = this.sol;
    return out;
  }

  _longueur(h) {
    let l = 0;
    this._point(0, h, _a);
    for (let i = 1; i <= 40; i++) { this._point(i / 40, h, _b); l += _a.distanceTo(_b); _a.copy(_b); }
    return l;
  }

  /** Longueur du boyau tendu (sans mou) entre ces bouts : pour fixer la longueur d'après la pose la plus éloignée. */
  tendu(A, tA, B, tB) { this._prep(A, tA, B, tB); return this._longueur(0); }

  /** A, tA : bout fixe et direction dans laquelle le boyau en sort ; B, tB : bout mobile (raccord) et direction de sortie. */
  maj(A, tA, B, tB) {
    this._prep(A, tA, B, tB);
    if (this.L === null) this.L = this._longueur(0) * this.mou;
    // flèche : dichotomie sur h (la longueur croît avec h)
    let h = 0;
    if (this._longueur(0) < this.L) {
      let lo = 0, hi = 0.5;
      while (this._longueur(hi) < this.L && hi < 6) hi *= 2;
      for (let it = 0; it < 18; it++) { const mi = (lo + hi) / 2; if (this._longueur(mi) < this.L) lo = mi; else hi = mi; }
      h = (lo + hi) / 2;
    }
    for (let i = 0; i <= this.n; i++) this._point(i / this.n, h, this.pts[i]);
    this._tube();
  }

  _prep(A, tA, B, tB) {
    let Bb = B;
    if (this.embout) {
      // l'embout prolonge le raccord ; le boyau part du bout de l'embout
      _c.copy(tB).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(_d.set(0, 1, 0), _c);
      this.embout.matrix.compose(B, q, _d.set(1, 1, 1));
      this.embout.matrixWorldNeedsUpdate = true;
      Bb = (this._Bb ||= new THREE.Vector3()).copy(B).addScaledVector(_c, this.lEmbout);
    }
    const corde = A.distanceTo(Bb);
    const k = Math.min(0.45, 0.4 * corde);
    this.A = (this._A ||= new THREE.Vector3()).copy(A); this.B = (this._B ||= new THREE.Vector3()).copy(Bb);
    this.A1 = (this._A1 ||= new THREE.Vector3()).copy(A).addScaledVector(_c.copy(tA).normalize(), k);
    this.B1 = (this._B1 ||= new THREE.Vector3()).copy(Bb).addScaledVector(_c.copy(tB).normalize(), k);
  }

  // anneaux du tube : repère transporté le long de la courbe (pas de vrille)
  _tube() {
    const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal;
    const t = new THREE.Vector3(), nrm = (this._n ||= new THREE.Vector3(0, 1, 0)), bin = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= this.n; i++) {
      const p0 = this.pts[Math.max(0, i - 1)], p1 = this.pts[Math.min(this.n, i + 1)];
      t.subVectors(p1, p0).normalize();
      if (i === 0) { // normale de départ : perpendiculaire à la tangente, la plus proche de la précédente
        if (Math.abs(nrm.dot(t)) > 0.95) nrm.set(t.y, -t.x, 0);
      }
      nrm.addScaledVector(t, -nrm.dot(t)).normalize();
      bin.crossVectors(t, nrm);
      for (let j = 0; j <= this.m; j++) {
        const a = (j / this.m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        v.copy(nrm).multiplyScalar(c).addScaledVector(bin, s);
        const k = i * (this.m + 1) + j;
        N.setXYZ(k, v.x, v.y, v.z);
        P.setXYZ(k, this.pts[i].x + v.x * this.r, this.pts[i].y + v.y * this.r, this.pts[i].z + v.z * this.r);
      }
    }
    P.needsUpdate = true; N.needsUpdate = true;
  }
}

/** Tube fixe le long d'une suite de points (même allure que les boyaux souples). */
export function tubeFixe(points, rayon, materiau) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, points.length * 3), rayon, 10, false), materiau);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Retire d'un maillage indexé (repère du monde de « racine ») les triangles dont un sommet tombe dans la boîte. */
export function retirerDans(mesh, boite) {
  const g = mesh.geometry, I = g.index, P = g.attributes.position;
  if (!I) return 0;
  mesh.updateWorldMatrix(true, false);
  const v = new THREE.Vector3(), dedans = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) dedans[i] = boite.containsPoint(v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld)) ? 1 : 0;
  const garde = [];
  for (let k = 0; k < I.count; k += 3) {
    const a = I.getX(k), b = I.getX(k + 1), c = I.getX(k + 2);
    if (!dedans[a] && !dedans[b] && !dedans[c]) garde.push(a, b, c);
  }
  const n = (I.count - garde.length) / 3;
  if (n) g.setIndex(garde);
  return n;
}
