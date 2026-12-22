// Boyau souple entre un point fixe et une pièce qui bouge (tête de forage, émerillon), refait à chaque image.
//
// Le boyau est une corde pesante de longueur fixe, comme le « Cable Component » d'Unreal Engine : une chaîne de points
// (intégration de Verlet) tenus à distance constante les uns des autres, tirés par leur poids, posés sur le plancher
// (frottement), et raides en flexion (rayon de courbure minimal d'un boyau de 1 po). Les deux points de chaque bout sont
// tenus par les raccords : le boyau sort dans l'axe du raccord. Quand la tête avance, le boyau suit avec un peu de
// retard, se balance un peu puis se pose ; quand elle recule, il se tend.
//
// Au premier tracé, et quand un bout saute (reprise d'une étape, changement de vue de la simulation), la forme de
// départ est une courbe de Bézier cubique entre les raccords, avec un mou qui pend, dont la flèche est cherchée pour que
// la longueur soit celle du boyau ; la corde est ensuite laissée se poser un instant avant d'être montrée.
// Le tube est un maillage dont on réécrit les sommets : la corde est lissée (spline de Catmull-Rom, plusieurs anneaux
// entre deux points de la corde) et la section a assez de côtés pour que le boyau reste rond, sans coudes ni facettes.
import * as THREE from 'three';
import { PAS_GAINE, uvTube } from './gaine.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const PAS = 1 / 120; // pas de la simulation (s)
const ITERATIONS = 14; // passes de contraintes par pas
const G = 9.81;
const ACC_VUE = 40; // m/s² : accélération des points dessinés (_suivre ; valeur d'aspect)

/** Tient a et b à la distance l (poids inverses wa, wb : 0 = point tenu). min : seulement s'ils sont plus près. */
function distance(a, b, l, wa, wb, min) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (d < 1e-9 || (min && d >= l)) return;
  const w = wa + wb;
  if (!w) return;
  const k = (d - l) / (d * w);
  if (wa) { a.x += dx * k * wa; a.y += dy * k * wa; a.z += dz * k * wa; }
  if (wb) { b.x -= dx * k * wb; b.y -= dy * k * wb; b.z -= dz * k * wb; }
}

export class BoyauSouple {
  /** rayon (m), materiau, longueur (m, sinon fixée au premier tracé : longueur sans mou × mou), sol (y du plancher),
   *  cote : direction vers laquelle le mou de départ s'écarte un peu (loin de la machine), raccord : embout serti au
   *  bout mobile, courbure : rayon de courbure minimal (m), obstacles : fonctions qui repoussent un point hors d'un
   *  volume (poutre, table…), physique : false pour garder la courbe calculée sans simulation. */
  constructor({ rayon, materiau, longueur = null, mou = 1.08, sol = 0, cote = null, segments = 56, cotes = 16, lissage = 4, raccord = null,
    courbure = 0.2, amorti = 0.985, obstacles = null, physique = true, contact = false }) {
    this.r = rayon; this.L = longueur; this.mou = mou; this.sol = sol + rayon;
    this.cote = cote ? cote.clone().normalize() : null;
    this.n = segments; this.m = cotes; this.k = lissage; // anneaux du tube par segment de la corde
    this.courbure = courbure; this.amorti = amorti; this.obstacles = obstacles || []; this.physique = physique;
    this.pts = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
    this.prev = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
    this.pret = false;
    this.contact = contact; // le boyau ne se traverse pas lui-même : là où il se croise, il passe par-dessus
    /** Col de cygne au bout mobile, { courbure } (m) : le boyau sort du raccord dans son axe puis tourne vers le bas en
     *  arc de ce rayon avant de pendre (le poids du boyau qui pend ne le casse pas net au raccord). Peut être changé
     *  à chaque image ; null = aucun. */
    this.boutRaide = null;
    this._A0 = new THREE.Vector3(); this._B0 = new THREE.Vector3(); // bouts au tracé précédent
    this._dA = new THREE.Vector3(); this._dB = new THREE.Vector3(); // directions de sortie des raccords
    const na = segments * lissage + 1; // anneaux du tube
    const nv = na * (cotes + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); // u le long, v autour (motifs de gaine)
    const ix = [];
    for (let i = 0; i < na - 1; i++) for (let j = 0; j < cotes; j++) {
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
      const e = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 1.35, rayon * 1.35, raccord.longueur, 16).translate(0, raccord.longueur / 2, 0), raccord.materiau);
      e.castShadow = true;
      e.matrixAutoUpdate = false;
      this.embout = e;
      this.objet.add(e);
      this.lEmbout = raccord.longueur;
    }
  }

  // point s de la courbe de départ pour la flèche h (bouts : A, B ; poignées : A1, B1). Avec un passage imposé (via) :
  // ligne droite de B au passage, puis courbe pendante du passage à A.
  _point(s, h, out) {
    let B = this.B, B1 = this.B1;
    if (this._via) {
      const f = 0.8;
      if (s > f) return out.lerpVectors(this._via, this.B, (s - f) / (1 - f));
      s /= f; B = this._via; B1 = this._V1;
    }
    const u = 1 - s;
    out.copy(this.A).multiplyScalar(u * u * u)
      .addScaledVector(this.A1, 3 * u * u * s).addScaledVector(B1, 3 * u * s * s).addScaledVector(B, s * s * s);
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
  tendu(A, tA, B, tB) { this._prep(A, tA, B, tB); this._via = null; return this._longueur(0); }

  /** A, tA : bout fixe et direction dans laquelle le boyau en sort ; B, tB : bout mobile (raccord) et direction de
   *  sortie ; dt : temps écoulé depuis le tracé précédent (s ; 0 en pause : le boyau ne bouge pas) ; via : passage de la
   *  forme de départ (le boyau va droit de B à via, puis pend jusqu'à A), par exemple par-dessus un guide. */
  maj(A, tA, B, tB, dt = 0, via = null) {
    this._prep(A, tA, B, tB);
    this._via = via;
    if (via) (this._V1 ||= new THREE.Vector3()).subVectors(via, this.B).normalize().multiplyScalar(0.3).add(via);
    if (this.L === null) this.L = this._longueur(0) * this.mou;
    if (!this.physique) { this._courbe(); this._tube(); return; }
    const saut = !this.pret || this._A0.distanceTo(this.A) > 0.3 || this._B0.distanceTo(this.B) > 0.3;
    // col de cygne : il se forme et se défait en une demi-seconde (pas de saut quand il est mis ou retiré)
    if (this.boutRaide) this._rCol = this.boutRaide.courbure;
    const cible = this.boutRaide ? 1 : 0, kc = this._kCol || 0;
    this._kCol = saut ? cible : kc + Math.max(-dt / 0.5, Math.min(dt / 0.5, cible - kc));
    if (saut) {
      // forme de départ, puis la corde se pose (mouvement fortement amorti) avant d'être montrée
      this._courbe();
      for (let i = 0; i <= this.n; i++) this.prev[i].copy(this.pts[i]);
      this._A0.copy(this.A); this._B0.copy(this.B);
      this.pret = true;
      this._simuler(1.2, 0.9);
    } else if (dt > 0) this._simuler(Math.min(dt, 0.1), this.amorti);
    else if (this._traceKCol === this._kCol && this._A0.equals(this.A) && this._B0.equals(this.B)) return; // en pause, rien n'a bougé : tube déjà tracé
    else if (this._A0.distanceToSquared(this.A) > 1e-6 || this._B0.distanceToSquared(this.B) > 1e-6) {
      this._simuler(0.15, 0.85); // en pause, un bout a bougé (reprise d'étape, réglage) : la corde se replace
    }
    this._A0.copy(this.A); this._B0.copy(this.B);
    this._suivre(saut ? 0 : dt);
    const corde = this.pts;
    this.pts = this.vus; this._tube(); this.pts = corde;
    this._traceKCol = this._kCol;
    this.trace = (this.trace || 0) + 1; // change quand la corde a bougé (obstacleBoyau)
  }

  // Points dessinés : ils suivent ceux de la corde, avec une accélération bornée (ACC_VUE). Une boucle qui passe d'un coup
  // d'un côté à l'autre d'une pièce (hose d'eau de la STM-1500 au diabolo : 21 à 36 cm d'une image à l'autre) glisse en
  // un cinquième de seconde ; un boyau qui bouge normalement est dessiné exactement où est sa corde. (valeur d'aspect)
  _suivre(dt) {
    const P = this.pts, n = this.n;
    this.vus ||= P.map((p) => p.clone()); this.vuV ||= P.map(() => new THREE.Vector3()); this.vuP ||= P.map((p) => p.clone());
    const libre = dt > 0 && dt < 0.1;
    for (let i = 0; i <= n; i++) {
      const p = this.vus[i], v = this.vuV[i], c = this.vuP[i];
      if (!libre || i < 2 || i > n - 2) { if (libre) v.subVectors(P[i], p).divideScalar(dt); else v.set(0, 0, 0); p.copy(P[i]); c.copy(P[i]); continue; }
      _a.subVectors(P[i], p);
      const d = _a.length(), vc = c.distanceTo(P[i]) / dt; // (chemin qui reste, vitesse de la corde)
      if (d > 1e-9) _a.multiplyScalar(Math.min(d / dt, Math.sqrt(ACC_VUE * d) + vc) / d); else _a.set(0, 0, 0);
      _b.subVectors(_a, v);
      const dv = _b.length(), max = ACC_VUE * dt;
      if (dv > max) _a.copy(v).addScaledVector(_b, max / dv);
      v.copy(_a); p.addScaledVector(v, dt); c.copy(P[i]);
    }
  }

  // courbe de départ : flèche cherchée par dichotomie (la longueur croît avec h)
  _courbe() {
    let h = 0;
    if (this._longueur(0) < this.L) {
      let lo = 0, hi = 0.5;
      while (this._longueur(hi) < this.L && hi < 6) hi *= 2;
      for (let it = 0; it < 18; it++) { const mi = (lo + hi) / 2; if (this._longueur(mi) < this.L) lo = mi; else hi = mi; }
      h = (lo + hi) / 2;
    }
    for (let i = 0; i <= this.n; i++) this._point(i / this.n, h, this.pts[i]);
  }

  // corde pesante sur la durée T (s), en pas fixes ; les bouts glissent de leur place précédente à la nouvelle
  _simuler(T, amorti) {
    const n = this.n, P = this.pts, Q = this.prev, l0 = this.L / n;
    const N = Math.max(1, Math.min(96, Math.ceil(T / PAS - 1e-6))), h = T / N, chute = G * h * h;
    // distance minimale entre deux points séparés d'un point : rayon de courbure minimal
    const th = Math.min(1.2, l0 / Math.max(this.courbure, 1e-3)), dmin = 2 * l0 * Math.cos(th / 2);
    // même rayon minimal sur de plus longues portées (4 et 8 segments) : le boyau résiste à la flexion comme du
    // caoutchouc armé, le mou se couche en grandes boucles au lieu de se tasser en nœud
    const Rc = Math.max(this.courbure, 1e-3), corde = (k) => (k * l0 < Math.PI * Rc ? 2 * Rc * Math.sin((k * l0) / (2 * Rc)) : 0);
    const d4 = corde(4), d8 = corde(8);
    const w = (i) => (i <= 1 || i > n - nf ? 0 : 1);
    const col = this._kCol > 0.01, pasCol = col ? l0 / Math.max(this._rCol, 1e-3) : 0;
    let nf = 2; // points tenus au bout mobile (raccord, puis col de cygne)
    const sol = this.sol, obs = this.obstacles, frot = 0.5;
    for (let s = 1; s <= N; s++) {
      for (let i = 2; i <= n - nf; i++) {
        const p = P[i], q = Q[i];
        const vx = (p.x - q.x) * amorti, vy = (p.y - q.y) * amorti, vz = (p.z - q.z) * amorti;
        q.copy(p);
        p.x += vx; p.y += vy - chute; p.z += vz;
      }
      // raccords : bout et point suivant tenus dans l'axe de sortie
      const k = s / N;
      _a.lerpVectors(this._A0, this.A, k); _b.lerpVectors(this._B0, this.B, k);
      P[0].copy(_a); P[1].copy(_a).addScaledVector(this._dA, l0);
      P[n].copy(_b); P[n - 1].copy(_b).addScaledVector(this._dB, l0);
      nf = 2;
      if (col) {
        // col de cygne : la direction tourne vers le bas d'un pas d'angle par segment, jusqu'à la verticale
        _c.copy(this._dB);
        const max = 2 + Math.round(this._kCol * (Math.min(n >> 1, Math.ceil(Math.PI / pasCol) + 2) - 2)); // le col se forme peu à peu
        while (nf < max) {
          const reste = _c.angleTo(_d.set(0, -1, 0));
          if (reste < 1e-3) break;
          _d.crossVectors(_c, _d);
          if (_d.lengthSq() < 1e-10) _d.set(0, 0, 1);
          _c.applyAxisAngle(_d.normalize(), Math.min(pasCol, reste)).normalize();
          const q = P[n - nf].copy(P[n - nf + 1]).addScaledVector(_c, l0);
          if (q.y < this.sol) { q.y = this.sol; nf++; break; } // swivel posée au plancher : le col s'arrête au sol
          nf++;
        }
      }
      Q[0].copy(P[0]); Q[1].copy(P[1]);
      for (let i = n - nf + 1; i <= n; i++) Q[i].copy(P[i]);
      for (let it = 0; it < ITERATIONS; it++) {
        // aller et retour : la longueur se répartit des deux côtés
        if (it & 1) for (let i = n - 1; i >= 0; i--) distance(P[i], P[i + 1], l0, w(i), w(i + 1), false);
        else for (let i = 0; i < n; i++) distance(P[i], P[i + 1], l0, w(i), w(i + 1), false);
        for (let i = 0; i < n - 1; i++) distance(P[i], P[i + 2], dmin, w(i), w(i + 2), true);
        if (d4) for (let i = 0; i < n - 3; i++) distance(P[i], P[i + 4], d4, w(i), w(i + 4), true);
        if (d8) for (let i = 0; i < n - 7; i++) distance(P[i], P[i + 8], d8, w(i), w(i + 8), true);
        if (this.contact && it >= ITERATIONS - 2) {
          // croisement du boyau sur lui-même (boucle du mou au plancher) : les deux brins s'écartent d'un diamètre
          const dm = 2 * this.r, saut = Math.max(6, Math.ceil((4 * this.r) / l0) + 2);
          for (let i = 2; i <= n - nf; i++) for (let j = i + saut; j <= n - nf; j++) {
            const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= dm * dm) continue;
            if (Math.abs(dy) < 0.3 * dm) { const e = (dm - Math.abs(dy)) / 2; if (dy >= 0) { b.y += e; a.y -= e; } else { a.y += e; b.y -= e; } } // l'un monte sur l'autre
            else { const d = Math.sqrt(d2), k = (dm - d) / (2 * d); a.x -= dx * k; a.y -= dy * k; a.z -= dz * k; b.x += dx * k; b.y += dy * k; b.z += dz * k; }
          }
        }
        for (let i = 2; i <= n - nf; i++) {
          const p = P[i];
          for (const f of obs) f(p, this.r);
          if (p.y < sol) p.y = sol;
        }
      }
      // frottement sur le plancher : la partie couchée glisse peu
      for (let i = 2; i <= n - nf; i++) {
        if (P[i].y <= sol + 1e-4) { Q[i].x += (P[i].x - Q[i].x) * frot; Q[i].z += (P[i].z - Q[i].z) * frot; }
      }
    }
  }

  _prep(A, tA, B, tB) {
    let Bb = B;
    this._dB.copy(tB).normalize();
    if (this.embout) {
      // l'embout prolonge le raccord ; le boyau part du bout de l'embout
      const q = new THREE.Quaternion().setFromUnitVectors(_d.set(0, 1, 0), this._dB);
      this.embout.matrix.compose(B, q, _d.set(1, 1, 1));
      this.embout.matrixWorldNeedsUpdate = true;
      Bb = (this._Bb ||= new THREE.Vector3()).copy(B).addScaledVector(this._dB, this.lEmbout);
    }
    this._dA.copy(tA).normalize();
    const corde = A.distanceTo(Bb);
    const k = Math.min(0.45, 0.4 * corde);
    this.A = (this._A ||= new THREE.Vector3()).copy(A); this.B = (this._B ||= new THREE.Vector3()).copy(Bb);
    this.A1 = (this._A1 ||= new THREE.Vector3()).copy(A).addScaledVector(this._dA, k);
    this.B1 = (this._B1 ||= new THREE.Vector3()).copy(Bb).addScaledVector(this._dB, k);
  }

  // anneaux du tube : la corde est lissée par une spline de Catmull-Rom (k anneaux par segment), et le repère de chaque
  // anneau est transporté le long de la courbe (pas de vrille)
  _tube() {
    const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal;
    const n = this.n, k = this.k, na = n * k + 1, C = (this._C ||= Array.from({ length: na }, () => new THREE.Vector3()));
    const pts = this.pts;
    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
      for (let j = 0; j < k; j++) {
        const u = j / k, u2 = u * u, u3 = u2 * u;
        const a0 = -0.5 * u3 + u2 - 0.5 * u, a1 = 1.5 * u3 - 2.5 * u2 + 1, a2 = -1.5 * u3 + 2 * u2 + 0.5 * u, a3 = 0.5 * u3 - 0.5 * u2;
        C[i * k + j].set(0, 0, 0).addScaledVector(p0, a0).addScaledVector(p1, a1).addScaledVector(p2, a2).addScaledVector(p3, a3);
      }
    }
    C[na - 1].copy(pts[n]);
    const m = this.m, r = this.r, n0 = (this._n ||= new THREE.Vector3(0, 1, 0)), nrm = _c.copy(n0), t = _a, bin = _b;
    const cs = (this._cs ||= Float64Array.from({ length: 2 * (m + 1) }, (_, i) => (i & 1 ? Math.sin : Math.cos)(((i >> 1) / m) * Math.PI * 2)));
    const PA = P.array, NA = N.array;
    for (let i = 0; i < na; i++) {
      t.subVectors(C[Math.min(na - 1, i + 1)], C[Math.max(0, i - 1)]);
      if (t.lengthSq() < 1e-12) continue;
      t.normalize();
      if (i === 0) { // normale de départ : perpendiculaire à la tangente, la plus proche de la précédente
        if (Math.abs(nrm.dot(t)) > 0.95) nrm.set(t.y, -t.x, 0);
      }
      nrm.addScaledVector(t, -nrm.dot(t)).normalize();
      // normale de départ gardée d'un tracé à l'autre : reprendre celle du dernier anneau faisait tourner la gaine sur
      // elle-même à chaque image, boyau immobile compris
      if (i === 0) n0.copy(nrm);
      bin.crossVectors(t, nrm);
      // (écrit directement dans les tableaux, sinus et cosinus gardés : trois fois plus rapide)
      const nx = nrm.x, ny = nrm.y, nz = nrm.z, bx = bin.x, by = bin.y, bz = bin.z, cx = C[i].x, cy = C[i].y, cz = C[i].z;
      for (let j = 0, q = i * (m + 1) * 3; j <= m; j++, q += 3) {
        const c = cs[2 * j], s = cs[2 * j + 1], x = nx * c + bx * s, y = ny * c + by * s, z = nz * c + bz * s;
        NA[q] = x; NA[q + 1] = y; NA[q + 2] = z;
        PA[q] = cx + x * r; PA[q + 1] = cy + y * r; PA[q + 2] = cz + z * r;
      }
    }
    P.needsUpdate = true; N.needsUpdate = true;
    if (this._uvL !== this.L) { // coordonnées de texture : fixées par la longueur du boyau (le tissage ne glisse pas)
      const U = this.mesh.geometry.attributes.uv, ka = Math.max(1, Math.round((2 * Math.PI * this.r) / PAS_GAINE));
      for (let i = 0; i < na; i++) for (let j = 0; j <= this.m; j++) U.setXY(i * (this.m + 1) + j, ((i / (na - 1)) * this.L) / PAS_GAINE, (j / this.m) * ka);
      U.needsUpdate = true;
      this._uvL = this.L;
    }
  }
}

/** Obstacle en boîte orientée pour les boyaux : matrice (monde) de la boîte, demi-tailles dans son repère. Un point du
 *  boyau entré dans la boîte (agrandie du rayon du boyau) en ressort par la face la plus proche. La matrice peut être
 *  changée à chaque image (boîte qui suit la poutre ou la table). faces : sorties permises, par exemple
 *  [['y', 1], ['x', -1]] = dessus et arrière seulement (un boyau couché dessus ne glisse jamais par le côté).
 *  arrondi : rayon (m) de l'arête entre les deux premières sorties permises. */
export function obstacleBoite(matrice, demi, faces = null, arrondi = 0.1) {
  const inv = new THREE.Matrix4(), p = new THREE.Vector3(), h = new THREE.Vector3();
  let version = -1;
  const f = (pt, r) => {
    if (f.version !== version) { inv.copy(f.matrice).invert(); version = f.version; }
    p.copy(pt).applyMatrix4(inv);
    h.set(demi.x + r, demi.y + r, demi.z + r);
    if (Math.abs(p.x) >= h.x || Math.abs(p.y) >= h.y || Math.abs(p.z) >= h.z) return;
    if (faces) {
      // arête entre deux sorties permises : arrondie (le boyau s'y enroule en courbe au lieu de plier sur le coin)
      if (arrondi > 0 && faces.length >= 2 && faces[0][0] !== faces[1][0]) {
        const [[a0, s0], [a1, s1]] = faces;
        const q0 = s0 * p[a0] - (h[a0] - arrondi), q1 = s1 * p[a1] - (h[a1] - arrondi);
        if (q0 > 0 && q1 > 0) {
          const d = Math.hypot(q0, q1);
          if (d >= arrondi) return;
          const k = arrondi / Math.max(d, 1e-6);
          p[a0] = s0 * (h[a0] - arrondi + q0 * k); p[a1] = s1 * (h[a1] - arrondi + q1 * k);
          pt.copy(p.applyMatrix4(f.matrice));
          return;
        }
      }
      let best = Infinity, axe = 'y', signe = 1;
      for (const [a, sg] of faces) { const d = h[a] - sg * p[a]; if (d < best) { best = d; axe = a; signe = sg; } }
      p[axe] = signe * h[axe];
    } else {
      const ex = h.x - Math.abs(p.x), ey = h.y - Math.abs(p.y), ez = h.z - Math.abs(p.z);
      if (ex < ey && ex < ez) p.x = Math.sign(p.x || 1) * h.x;
      else if (ey < ez) p.y = Math.sign(p.y || 1) * h.y;
      else p.z = Math.sign(p.z || 1) * h.z;
    }
    pt.copy(p.applyMatrix4(f.matrice));
  };
  f.matrice = matrice;
  f.version = 0;
  /** À appeler quand la matrice a changé. */
  f.changer = () => { f.version++; };
  return f;
}

/** Canal pour les boyaux : dans la boîte (matrice du monde, demi-tailles dans son repère), un point du boyau est ramené
 *  entre les deux parois z = ±demi.z (montants d'un guide, flasques d'une poulie) : le boyau ne peut pas en sortir par
 *  le côté, seulement par les bouts ou par le dessus. portee : au-delà de cette distance des parois (|z|), le point est
 *  laissé libre (boyau qui passe loin à côté). */
export function obstacleCanal(matrice, demi, portee = Infinity) {
  const inv = new THREE.Matrix4(), p = new THREE.Vector3();
  let version = -1;
  const f = (pt, r) => {
    if (f.version !== version) { inv.copy(f.matrice).invert(); version = f.version; }
    p.copy(pt).applyMatrix4(inv);
    if (Math.abs(p.x) > demi.x || Math.abs(p.y) > demi.y) return;
    const hz = Math.max(0, demi.z - r);
    if (Math.abs(p.z) <= hz || Math.abs(p.z) > portee) return;
    p.z = Math.sign(p.z) * hz;
    pt.copy(p.applyMatrix4(f.matrice));
  };
  f.matrice = matrice;
  f.version = 0;
  f.changer = () => { f.version++; };
  return f;
}

/** Relief pour les boyaux : hauteur du dessus de maillages fixes couchés au plancher (boyaux du décor), relevée une
 *  fois sur une grille (zone : [x0, z0, x1, z1] du monde, pas en m ; seuls les sommets sous yMax comptent). Un point
 *  de boyau qui passe au-dessus monte dessus au lieu de passer au travers. */
export function obstacleRelief(meshes, zone, pas, yMax) {
  const [x0, z0, x1, z1] = zone, nx = Math.ceil((x1 - x0) / pas) + 1, nz = Math.ceil((z1 - z0) / pas) + 1;
  let H = new Float32Array(nx * nz).fill(-Infinity);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  const poser = (q) => {
    if (q.y > yMax) return;
    const i = Math.round((q.x - x0) / pas), k = Math.round((q.z - z0) / pas);
    if (i < 0 || k < 0 || i >= nx || k >= nz) return;
    if (q.y > H[k * nx + i]) H[k * nx + i] = q.y;
  };
  for (const m of meshes) {
    const P = m.geometry.attributes.position, I = m.geometry.index;
    if (!P) continue;
    m.updateWorldMatrix(true, false);
    const nt = (I ? I.count : P.count) / 3;
    for (let t = 0; t < nt; t++) {
      a.fromBufferAttribute(P, I ? I.getX(3 * t) : 3 * t).applyMatrix4(m.matrixWorld);
      if (a.x < x0 - 1 || a.x > x1 + 1 || a.z < z0 - 1 || a.z > z1 + 1 || a.y > yMax + 0.5) continue;
      b.fromBufferAttribute(P, I ? I.getX(3 * t + 1) : 3 * t + 1).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(P, I ? I.getX(3 * t + 2) : 3 * t + 2).applyMatrix4(m.matrixWorld);
      // triangle semé de points à moins d'un demi-pas les uns des autres
      const n = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (pas * 0.5)));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        p.copy(a).multiplyScalar(1 - (u + v) / n).addScaledVector(b, u / n).addScaledVector(c, v / n);
        poser(p);
      }
    }
  }
  // grille élargie d'une case : le boyau commence à monter un peu avant le bord
  const D = new Float32Array(H.length);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    let h = -Infinity;
    for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, kk = k + dk;
      if (ii >= 0 && kk >= 0 && ii < nx && kk < nz && H[kk * nx + ii] > h) h = H[kk * nx + ii];
    }
    D[k * nx + i] = h;
  }
  H = D;
  return (pt, r) => {
    const fx = (pt.x - x0) / pas, fz = (pt.z - z0) / pas, i = Math.floor(fx), k = Math.floor(fz);
    if (i < 0 || k < 0 || i >= nx - 1 || k >= nz - 1) return;
    const h = Math.max(H[k * nx + i], H[k * nx + i + 1], H[(k + 1) * nx + i], H[(k + 1) * nx + i + 1]);
    if (pt.y < h + r) pt.y = h + r;
  };
}

/** Un autre boyau souple comme obstacle : un point qui le touche s'en écarte d'un rayon chacun (il passe par-dessus). */
export function obstacleBoyau(autre) {
  const ab = new THREE.Vector3(), ap = new THREE.Vector3(), boite = new THREE.Box3();
  let trace = -1;
  return (pt, r) => {
    const Q = autre.pts, dm = r + autre.r;
    if (!autre.pret) return;
    // loin de l'autre boyau (boîte refaite quand il bouge) : rien à faire, ses points ne sont pas parcourus
    if (trace !== autre.trace) { boite.setFromPoints(Q).expandByScalar(0.3); trace = autre.trace; }
    if (!boite.containsPoint(pt)) return;
    for (let i = 0; i < Q.length - 1; i++) {
      const a = Q[i], dx = pt.x - a.x, dy = pt.y - a.y, dz = pt.z - a.z;
      if (dx > 0.3 || dx < -0.3 || dy > 0.3 || dy < -0.3 || dz > 0.3 || dz < -0.3) continue;
      ap.set(dx, dy, dz);
      ab.subVectors(Q[i + 1], a);
      const t = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(ab.lengthSq(), 1e-9)));
      ap.addScaledVector(ab, -t); // du point le plus proche du segment vers pt
      const d = ap.length();
      if (d >= dm) continue;
      if (ap.y < 0.3 * d || d < 1e-6) pt.y += dm - Math.max(ap.y, 0); // à côté ou dessous : il monte dessus
      else pt.addScaledVector(ap, (dm - d) / d);
    }
  };
}

/** Tube fixe le long d'une suite de points (même allure que les boyaux souples). */
export function tubeFixe(points, rayon, materiau) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, points.length * 6), rayon, 16, false), materiau);
  uvTube(m.geometry, c.getLength(), rayon);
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

/** Capsules mobiles pour les boyaux (membres d'un personnage) : liste de { a, b, r } (bouts de l'axe et rayon, même
 *  repère que le boyau), réécrite par l'appelant à chaque image ; centre et portee : sphère qui les contient toutes (un
 *  point plus loin est laissé tout de suite). Un point du boyau entré dans une capsule (agrandie du rayon du boyau) en
 *  ressort à la perpendiculaire de l'axe ; s'il est sous l'axe, seulement à l'horizontale (le boyau glisse de côté, il
 *  ne passe jamais sous un pied ou une jambe, où le plancher le renverrait dedans). */
export function obstacleCapsules(capsules, centre, portee) {
  const ab = new THREE.Vector3(), ap = new THREE.Vector3();
  const f = (pt, r) => {
    if (!f.actif || pt.distanceToSquared(centre) > (f.portee + r) * (f.portee + r)) return;
    for (const c of capsules) {
      ab.subVectors(c.b, c.a);
      ap.subVectors(pt, c.a);
      const t = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(ab.lengthSq(), 1e-9)));
      ap.addScaledVector(ab, -t); // de l'axe vers le point
      const dm = c.r + r;
      if (ap.lengthSq() >= dm * dm) continue;
      // sous l'axe : la part verticale reste, le point s'écarte à l'horizontale jusqu'à la distance dm de l'axe
      const v = Math.min(0, ap.y);
      ap.y -= v;
      const d = ap.length(), cible = Math.sqrt(Math.max(0, dm * dm - v * v));
      if (d < 1e-6) { ap.set(ab.z, 0, -ab.x); if (ap.lengthSq() < 1e-12) ap.set(1, 0, 0); ap.normalize(); pt.addScaledVector(ap, cible); continue; }
      pt.addScaledVector(ap, (cible - d) / d);
    }
  };
  f.actif = true;
  f.portee = portee;
  return f;
}
