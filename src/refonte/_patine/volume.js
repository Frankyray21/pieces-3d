// Patine des foreuses : ce qui se lit dans l'espace et non sur les sommets.
//   bruit()  : texture 3D de bruit (une seule pour tout le site), lue en coordonnées de la machine, donc sans couture
//              ni reprise du même dessin d'une tôle à l'autre ;
//   Volume   : la machine en petits cubes. R = encombrement autour du point (plis, pieds de tôle, tours de boulon),
//              G = eau sale qui descend de ce qui dépasse (boulons, raccords, rebords).
// Rien ici ne demande de carte graphique : tout se calcule aussi dans node.
import * as THREE from 'three';

let BRUIT = null;
/** Bruit 3D 48³ périodique. R, G : nuages indépendants (3 octaves), B : taches moyennes, A : grain fin. */
export function bruit() {
  if (BRUIT) return BRUIT;
  const N = 48, N2 = N * N, d = new Uint8Array(N2 * N * 4);
  let s = 0x51f15e3;
  const alea = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const q = (t) => t * t * (3 - 2 * t);
  const couche = (p, sortie, poids) => {
    const L = new Float32Array(p * p * p).map(alea), ix = [], jx = [], tx = [];
    for (let i = 0; i < N; i++) { const f = (i / N) * p, k = Math.floor(f); ix.push(k); jx.push((k + 1) % p); tx.push(q(f - k)); }
    const plan = new Float32Array(p * p), ligne = new Float32Array(p);
    for (let z = 0; z < N; z++) {
      const a = ix[z] * p * p, b = jx[z] * p * p, t = tx[z];
      for (let i = 0; i < p * p; i++) plan[i] = L[a + i] + (L[b + i] - L[a + i]) * t;
      for (let y = 0; y < N; y++) {
        const c = ix[y] * p, e = jx[y] * p, u = tx[y], o = (z * N + y) * N;
        for (let i = 0; i < p; i++) ligne[i] = plan[c + i] + (plan[e + i] - plan[c + i]) * u;
        for (let x = 0; x < N; x++) sortie[o + x] += poids * (ligne[ix[x]] + (ligne[jx[x]] - ligne[ix[x]]) * tx[x]);
      }
    }
  };
  [[[3, 1], [6, 0.6], [12, 0.35]], [[4, 1], [8, 0.6], [16, 0.35]], [[8, 1], [16, 0.7]], [[24, 1], [48, 0.8]]].forEach((spec, k) => {
    const v = new Float32Array(N2 * N);
    for (const [p, w] of spec) couche(p, v, w);
    // Étalé sur sa moyenne et son écart type : les seuils du shader gardent le même sens pour chaque canal.
    let m = 0, e = 0;
    for (const x of v) m += x;
    m /= v.length;
    for (const x of v) e += (x - m) * (x - m);
    e = Math.sqrt(e / v.length);
    for (let i = 0; i < v.length; i++) d[i * 4 + k] = Math.max(0, Math.min(255, 127.5 + ((v[i] - m) / e) * 51));
  });
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return (BRUIT = t);
}

const CUBES = 2.2e6;   // au plus (2 octets par cube)
export class Volume {
  /** boite : THREE.Box3 de la machine, dans son repère. */
  constructor(boite) {
    const t = boite.getSize(new THREE.Vector3()).addScalar(0.24);
    this.pas = Math.max(0.022, Math.cbrt((t.x * t.y * t.z) / CUBES));
    this.min = boite.min.clone().addScalar(-0.12);
    this.nx = Math.ceil(t.x / this.pas) + 1; this.ny = Math.ceil(t.y / this.pas) + 1; this.nz = Math.ceil(t.z / this.pas) + 1;
    this.plein = new Uint8Array(this.nx * this.ny * this.nz);
  }
  point(x, y, z) {
    const i = ((x - this.min.x) / this.pas) | 0, j = ((y - this.min.y) / this.pas) | 0, k = ((z - this.min.z) / this.pas) | 0;
    if (i >= 0 && j >= 0 && k >= 0 && i < this.nx && j < this.ny && k < this.nz) this.plein[(k * this.ny + j) * this.nx + i] = 1;
  }
  /** Triangle : semé à un point par cube environ (un petit triangle : un seul point ; rare : une fois sur quatre). */
  triangle(p, a, b, c, rare) {
    const ax = p[a], ay = p[a + 1], az = p[a + 2], ux = p[b] - ax, uy = p[b + 1] - ay, uz = p[b + 2] - az, vx = p[c] - ax, vy = p[c + 1] - ay, vz = p[c + 2] - az;
    const h = this.pas * 0.9, m = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz)), n = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
    if (rare && m < h * 0.5 && n < h * 0.5) return;
    if (m < h && n < h) return this.point(ax + (ux + vx) / 3, ay + (uy + vy) / 3, az + (uz + vz) / 3);
    const nu = Math.min(500, Math.ceil(m / h)), nv = Math.min(500, Math.ceil(n / h));
    for (let i = 0; i <= nu; i++) {
      const s = i / nu, r = Math.ceil((1 - s) * nv) || 1;
      for (let j = 0; j <= r; j++) { const t = ((1 - s) * j) / r; this.point(ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t); }
    }
  }
  semer(p, ix, nt) {
    for (let t = 0, q = 0; t < nt; t++, q += 3) {
      const rare = nt > 200 && (t & 3) > 0;
      if (ix) this.triangle(p, ix[q] * 3, ix[q + 1] * 3, ix[q + 2] * 3, rare); else this.triangle(p, q * 3, q * 3 + 3, q * 3 + 6, rare);
    }
  }
  /** Texture RG : encombrement lissé, coulures. */
  texture() {
    const { nx, ny, nz, plein } = this, nxy = nx * ny, n = plein.length, d = new Uint8Array(n * 2);
    // Encombrement : moyenne sur 3 cubes dans chaque direction (sommes de 0 à 27).
    let a = plein, b = new Uint8Array(n);
    for (const pas of [1, nx, nxy]) {
      for (let i = pas; i < n - pas; i++) b[i] = a[i - pas] + a[i] + a[i + pas];
      a = b; b = new Uint8Array(n);
    }
    for (let i = 0; i < n; i++) d[i * 2] = a[i] * 9;
    // Coulures : de haut en bas, chaque cube libre sous un cube plein reçoit un filet, plus ou moins chargé, qui s'épuise.
    const perte = Math.exp(-this.pas / 0.34);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      let f = 0;
      for (let j = ny - 1; j >= 0; j--) {
        const o = k * nxy + j * nx + i;
        if (plein[o]) { f = ((((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) >>> 4) & 255) / 255; f = 0.65 + 0.35 * f; }
        else { f *= perte; d[o * 2 + 1] = f * 255; }
      }
    }
    const t = new THREE.Data3DTexture(d, nx, ny, nz);
    t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
    t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  }
}
