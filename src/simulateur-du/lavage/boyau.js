// boyau.js — boyau de lavage de la foreuse (1 po, 15 m) et pistolet de lavage.
//
// Le manuel de la DU311 parle du lavage de la machine au pistolet (« bouton marche/arrêt du pistolet de lavage »,
// « entrée d'eau / sortie d'eau de lavage », repère 17 de la vue d'ensemble) ; le livre de pièces donne la prise
// auxiliaire de l'arrivée d'eau (P474, rep. 4) et les deux supports de flexibles à crochets des coins arrière (P488,
// rep. 9). Le boyau part donc de cette prise, derrière la marque bleue de la tôle droite, et se range lové sur le
// crochet du bas du support arrière droit, le pistolet pendu au bout.
//
// C'est une corde de Verlet (longueur constante, gravité, frottement au sol). Rangé, tous ses points sont accrochés à
// la machine et la suivent. Quand le foreur prend le pistolet, les points se décrochent un à un, du pistolet vers la
// prise, à mesure qu'il tire : les spires quittent le crochet l'une après l'autre. Posé, le boyau reste où il est.
// Rien n'apparaît ni ne disparaît : c'est toujours le même boyau.
//
// Un boyau ne s'allonge pas. Après les contraintes souples (qui lui donnent sa raideur), deux passes le ramènent à sa
// longueur : de la main vers le crochet, puis du crochet vers la main, reprises tant qu'il manque quelque chose à la
// main. Le crochet donne la longueur qu'il faut pour traîner au sol jusqu'au foreur, selon l'endroit où est la main
// (et jamais selon sa vitesse). Tout déroulé, ce qui manque (manque, en mètres) retient le foreur, puis lui arrache
// le pistolet s'il insiste (lavage/index.js : TENDU, TENDU_LACHE).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const L_BOYAU = 15, PAS = 0.1, R_BOYAU = 0.0165;
const MOU = 1.04;        // mou que le crochet laisse toujours au boyau : 4 % de plus que la ligne droite jusqu'à la main
const TENDU_A = 1.03;    // tout déroulé, le boyau retient le foreur quand il ne lui reste que 3 % de mou
// Repère de la machine (châssis arrière : origine et axes de pieces-3d).
const PRISE = [-3.68, 1.159, 0.949];            // bout de la prise auxiliaire (JIC -16 mâle, tournée vers la tôle)
const Z_TOLE = 0.96;                            // face extérieure de la tôle droite
const Z_CROCHET = 0.93;                         // plan des crochets du support arrière droit (x = −4,46)
const R_TIGE = 0.0127;                          // tige des crochets : 1 po
// axe de la tige du crochet du bas (P488) : (x, y) dans le plan z = Z_CROCHET
const CROCHET = [[-4.4956, 1.48], [-4.58, 1.5], [-4.66, 1.57], [-4.67, 1.66]];
const LOVE = { a: 0.19, b: 0.24, pas: 0.033, tours: 8.25, queue: 0.28 };   // spires : demi-axes (m), pas le long du crochet

const liss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lin = (noeuds, t) => {   // interpolation linéaire dans une liste [t, v] croissante
  if (t <= noeuds[0][0]) return noeuds[0][1];
  for (let i = 1; i < noeuds.length; i++) if (t <= noeuds[i][0]) { const [t0, v0] = noeuds[i - 1], [t1, v1] = noeuds[i]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
  return noeuds[noeuds.length - 1][1];
};
// dessus de la tige du crochet à l'abscisse x (m) : le boyau y repose
const dessusCrochet = (x) => (x >= CROCHET[1][0]
  ? CROCHET[0][1] + (CROCHET[0][0] - x) * (CROCHET[1][1] - CROCHET[0][1]) / (CROCHET[0][0] - CROCHET[1][0])
  : CROCHET[1][1] + (CROCHET[1][0] - x) * (CROCHET[2][1] - CROCHET[1][1]) / (CROCHET[1][0] - CROCHET[2][0])) + R_TIGE;

// Catmull-Rom centripète simplifié (uniforme) : points intermédiaires entre les points de passage
function courbe(P, parTroncon = 12) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let s = 0; s < parTroncon; s++) {
      const t = s / parTroncon, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (-a[q] + c[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
const longueur = (T) => { let l = 0; for (let i = 1; i < T.length; i++) l += Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1], T[i][2] - T[i - 1][2]); return l; };

/**
 * Boyau rangé, dans le repère de la machine : n points espacés de PAS. De la prise (coude à 90° vers l'arrière), il
 * longe la tôle droite, passe dehors du support et monte sur le crochet du bas, où il est lové en trois couches (4, 3
 * et 2 spires, chacune dans le creux des deux d'en dessous) ; le bout descend derrière les spires, pistolet pendu.
 * La taille des spires est ajustée pour que la longueur tombe juste.
 */
export function tracerRepos(n) {
  const r = R_BOYAU, zB = Z_TOLE + r + 0.018, x0 = -4.52, d2 = 2 * r * 0.87;
  const depart = [PRISE[0] - 0.055, PRISE[1], zB];
  const amenee = courbe([
    depart, [depart[0] - PAS, depart[1] - 0.001, zB], [-4.0, PRISE[1] - 0.012, zB], [-4.16, PRISE[1] + 0.002, zB], [-4.3, 1.25, zB],
    [-4.42, 1.4, zB - 0.003], [-4.495, 1.505, zB - 0.012], [x0, dessusCrochet(x0) + r, Z_CROCHET],
  ]);
  const X = [[0, x0], [3, x0 - 3 * LOVE.pas], [4, x0 - 2.5 * LOVE.pas], [6, x0 - 0.5 * LOVE.pas], [7, x0 - LOVE.pas], [8, x0 - 2 * LOVE.pas], [9, x0 - 2 * LOVE.pas]];
  const C = [[0, 0], [3, 0], [4, 1], [6, 1], [7, 2], [9, 2]];
  const love = (k) => {
    const T = [], N = Math.round(LOVE.tours * 72);
    for (let i = 1; i <= N; i++) {
      const tours = i / 72, th = tours * 2 * Math.PI, x = lin(X, tours), d = lin(C, tours) * d2, yc = dessusCrochet(x) + r - LOVE.b * k;
      T.push([x, yc + (LOVE.b * k + d) * Math.cos(th), Z_CROCHET - (LOVE.a * k + d) * Math.sin(th)]);
    }
    return T;
  };
  const queue = (T) => { const f = T[T.length - 1], Q = []; for (let s = 1; s <= 14; s++) Q.push([f[0], f[1] - LOVE.queue * s / 14, f[2]]); return Q; };
  const trajet = (k) => { const T = love(k); return [...amenee, ...T, ...queue(T)]; };
  // taille des spires telle que le trajet fasse la longueur du boyau
  let a = 0.7, b = 1.5; const cible = (n - 1) * PAS;
  for (let it = 0; it < 40; it++) { const m = (a + b) / 2; if (longueur(trajet(m)) < cible) a = m; else b = m; }
  const T = trajet((a + b) / 2), P = new Float32Array(n * 3);
  // rééchantillonnage à pas constant
  let k = 0, fait = 0, i = 1; P.set(T[0], 0);
  let cur = T[0].slice();
  while (i < n && k < T.length - 1) {
    const c = T[k + 1], l = Math.hypot(c[0] - cur[0], c[1] - cur[1], c[2] - cur[2]);
    if (fait + l < PAS) { fait += l; cur = c.slice(); k++; continue; }
    const t = (PAS - fait) / l; cur = [cur[0] + (c[0] - cur[0]) * t, cur[1] + (c[1] - cur[1]) * t, cur[2] + (c[2] - cur[2]) * t];
    P.set(cur, i * 3); i++; fait = 0;
  }
  for (; i < n; i++) P.set([P[(i - 1) * 3], P[(i - 1) * 3 + 1] - PAS, P[(i - 1) * 3 + 2]], i * 3);
  return P;
}

// Maillages directs d'un groupe fondus par matériau (un appel de dessin chacun), dans le repère du groupe.
function fondre(groupe) {
  const par = new Map(), retires = [];
  for (const o of groupe.children) if (o.isMesh) {
    o.updateMatrix();
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrix)); retires.push(o);
  }
  for (const o of retires) { groupe.remove(o); o.geometry.dispose(); }
  for (const [m, geos] of par) { const mesh = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], m); mesh.receiveShadow = true; groupe.add(mesh); }
  return groupe;
}

/** Raccord de la prise (écrou tournant, coude à 90°, jupe sertie) : repère de la machine. */
export function creerRaccord() {
  const zinc = new THREE.MeshStandardMaterial({ color: 0xa9adb0, metalness: 0.85, roughness: 0.38 });
  const g = new THREE.Group(); g.name = 'Raccord_Boyau_Lavage';
  const zB = Z_TOLE + R_BOYAU + 0.018;
  const ecrou = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0235, 0.028, 6), zinc); ecrou.rotation.x = Math.PI / 2; ecrou.position.set(PRISE[0], PRISE[1], Z_TOLE - 0.006);
  const pts = []; const R = zB - (Z_TOLE + 0.006);   // coude : du bout de l'écrou à l'axe du boyau
  for (let s = 0; s <= 8; s++) { const a = s / 8 * Math.PI / 2; pts.push(new THREE.Vector3(PRISE[0] - R * (1 - Math.cos(a)), PRISE[1], Z_TOLE + 0.006 + R * Math.sin(a))); }
  const coude = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0125, 10), zinc);
  const jupe = new THREE.Mesh(new THREE.CylinderGeometry(0.0215, 0.0215, 0.05, 14), zinc); jupe.rotation.z = Math.PI / 2; jupe.position.set(PRISE[0] - R - 0.025, PRISE[1], zB);
  g.add(ecrou, coude, jupe);
  return fondre(g);
}

/**
 * Pistolet de lavage : corps droit gainé de caoutchouc, gâchette à levier dessous, buse fixe. Axe −z (la buse), origine
 * dans la main ; le boyau se visse à l'arrière (+z).
 */
export function creerPistolet() {
  const g = new THREE.Group(); g.name = 'Pistolet_Lavage';
  const gaine = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.82 });
  const laiton = new THREE.MeshStandardMaterial({ color: 0xa8873e, metalness: 0.85, roughness: 0.35 });
  const inox = new THREE.MeshStandardMaterial({ color: 0xb4b8bb, metalness: 0.9, roughness: 0.32 });
  const cyl = (r1, r2, l, m, z, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, l, seg), m); c.rotation.x = Math.PI / 2; c.position.z = z; g.add(c); return c; };
  cyl(0.0225, 0.0225, 0.13, gaine, 0);                    // corps gainé
  for (const z of [-0.045, -0.015, 0.015, 0.045]) cyl(0.0238, 0.0238, 0.008, gaine, z);   // bourrelets de la gaine
  cyl(0.019, 0.019, 0.022, laiton, 0.076, 6);             // écrou tournant du boyau
  cyl(0.0205, 0.0205, 0.04, inox, 0.107, 14);             // jupe sertie du boyau
  cyl(0.02, 0.016, 0.03, laiton, -0.08);                  // nez
  cyl(0.016, 0.011, 0.05, laiton, -0.12);                 // buse
  cyl(0.011, 0.012, 0.012, laiton, -0.151);               // lèvre de la buse
  // gâchette : levier articulé à l'avant, sous le corps ; serrée, elle remonte contre lui
  const gachette = new THREE.Group(); gachette.position.set(0, -0.024, -0.055);
  const levier = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.125), inox); levier.position.set(0, -0.003, 0.0625); gachette.add(levier);
  const bout = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.016, 10), inox); bout.rotation.z = Math.PI / 2; bout.position.set(0, -0.003, 0.125); gachette.add(bout);
  const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 8), inox); axe.rotation.z = Math.PI / 2; gachette.add(axe);
  gachette.rotation.x = -0.3;                             // relâchée : écartée du corps
  fondre(g); g.add(fondre(gachette));
  return { groupe: g, gachette, buse: 0.157, arriere: 0.127 };
}

export class Boyau {
  /**
   * racine : objet dont matrixWorld place le repère de la machine ; sol(x, z) → hauteur du sol (m) ;
   * plafond(x, z) → hauteur du dessous de la machine au-dessus de ce point (Infinity : rien), ou null.
   */
  constructor({ racine, sol, plafond = null, materiau = null }) {
    this.racine = racine; this.sol = sol; this.plafond = plafond;
    const n = this.n = Math.round(L_BOYAU / PAS) + 1;
    this.repos = tracerRepos(n);
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    this.FIXES = 3;                 // les premiers points restent dans la jupe du raccord
    this.libre = n;                 // premier point libre (n : tout est accroché)
    this.manque = 0;                // m : ce qui manque au boyau tout déroulé pour suivre la main (0 tant qu'il en reste sur le crochet)
    this.attente = 0;               // pas à attendre avant que le crochet lâche de nouveau ce qui manque
    this.dort = true; this.calme = 0; this.bouge = true;
    this._v = new THREE.Vector3();
    // tube : COT côtés par point, géométrie réécrite quand le boyau bouge
    this.COT = 7; this.na = 2 * n - 1; this.axe = new Float32Array(this.na * 3);   // axe lissé : un point de plus au milieu de chaque tronçon
    const g = new THREE.BufferGeometry(), nv = this.na * this.COT;
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); const uv = new Float32Array(nv * 2), idx = [];
    for (let i = 0; i < this.na; i++) for (let k = 0; k < this.COT; k++) { uv[(i * this.COT + k) * 2] = i * PAS / 2; uv[(i * this.COT + k) * 2 + 1] = k / this.COT; }
    for (let i = 0; i < this.na - 1; i++) for (let k = 0; k < this.COT; k++) { const a = i * this.COT + k, b = i * this.COT + (k + 1) % this.COT, c = a + this.COT, d = b + this.COT; idx.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.maille = new THREE.Mesh(g, materiau || new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.78 }));
    this.maille.name = 'Boyau_Lavage'; this.maille.frustumCulled = false; this.maille.receiveShadow = true;
    this.range();
  }

  // point i du boyau rangé, dans le monde
  _repos(i, o = this._v) { const R = this.repos; return o.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]).applyMatrix4(this.racine.matrixWorld); }
  // les points accrochés suivent la machine ; renvoie vrai s'ils ont bougé
  suit() {
    const { p, q } = this, fin = Math.min(this.libre, this.n); let d = 0;
    for (let i = 0; i < fin; i++) { const v = this._repos(i), k = i * 3; d = Math.max(d, Math.abs(v.x - p[k]) + Math.abs(v.y - p[k + 1]) + Math.abs(v.z - p[k + 2])); p[k] = q[k] = v.x; p[k + 1] = q[k + 1] = v.y; p[k + 2] = q[k + 2] = v.z; }
    if (d > 1e-5) { this.bouge = true; if (this.libre < this.n) this.reveille(); }
    return d > 1e-5;
  }
  /** Tout le boyau sur son crochet. */
  range() { this.libre = this.n; this.manque = 0; this.attente = 0; this.racine.updateWorldMatrix(true, false); this.suit(); this.dort = true; this.bouge = true; }
  /** Tout le boyau est-il sur son crochet ? */
  estRange() { return this.libre >= this.n; }
  /** Le foreur prend le pistolet : la queue du boyau (derrière les spires) se décroche. */
  decroche(points = 3) { if (this.libre >= this.n) this.libre = this.n - points; this.reveille(); }
  bout(o) { const k = (this.n - 1) * 3; return o.set(this.p[k], this.p[k + 1], this.p[k + 2]); }
  // direction du dernier tronçon (vers le bout)
  sens(o) { const k = (this.n - 1) * 3, j = (this.n - 4) * 3; return o.set(this.p[k] - this.p[j], this.p[k + 1] - this.p[j + 1], this.p[k + 2] - this.p[j + 2]).normalize(); }
  reveille() { this.dort = false; this.calme = 0; }
  /** Longueur de boyau décrochée (m). */
  deroule() { return (this.n - Math.min(this.n, this.libre)) * PAS; }
  /** Allongement de la partie libre (1 : au repos) : au-delà, le boyau est tendu. */
  tension() {
    const { p, n } = this, i0 = Math.max(0, this.libre - 1); let l = 0;
    for (let i = i0; i < n - 1; i++) { const a = i * 3; l += Math.hypot(p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2]); }
    return n - 1 > i0 ? l / ((n - 1 - i0) * PAS) : 1;
  }

  /**
   * main : Vector3 (le bout du boyau y est tenu) ou null (le bout est libre). lache : le boyau tiré quitte son crochet
   * (faux pendant qu'on le relove : le point que rembobine() ramène au crochet mène alors le reste, qui le suit en
   * traînant). sortie : Vector3 unitaire, sens dans lequel le boyau quitte le pistolet tenu (son premier tronçon est
   * alors tenu lui aussi : le boyau tombe de la main au lieu de passer devant les yeux). Renvoie vrai s'il a bougé.
   */
  avance(dt, main, lache = true, sortie = null) {
    this.suit();
    const { p, q, n } = this;
    if (this.libre >= n) return false;
    if (this.dort && !main) return false;
    const g = -9.81 * dt * dt, r = R_BOYAU;
    let L0 = this.libre, bouge = 0;
    const mene = !main && !lache ? L0 : -1;   // point ramené au crochet : placé par rembobine(), il ne tombe pas
    for (let i = L0; i < n; i++) { const k = i * 3;
      if (i === mene) { q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; continue; }
      const vx = (p[k] - q[k]) * 0.985, vy = (p[k + 1] - q[k + 1]) * 0.985, vz = (p[k + 2] - q[k + 2]) * 0.985;
      q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
      p[k] += vx; p[k + 1] += vy + g; p[k + 2] += vz;
    }
    const tenu = main ? n - 1 : -1, tenu2 = main && sortie && L0 < n - 2 ? n - 2 : -1, bout = tenu2 >= 0 ? tenu2 : tenu;   // bout : dernier point tenu, côté boyau
    const poids = (i) => (i < L0 || i === tenu || i === tenu2 || i === mene ? 0 : 1);
    const tient = () => { if (!main) return; const k = (n - 1) * 3; p[k] = main.x; p[k + 1] = main.y; p[k + 2] = main.z;
      if (tenu2 >= 0) { p[k - 3] = main.x + sortie.x * PAS; p[k - 2] = main.y + sortie.y * PAS; p[k - 1] = main.z + sortie.z * PAS; } };
    for (let it = 0; it < 14; it++) {
      tient();
      const sens = it & 1, i0 = L0 - 1, nb = n - 1 - i0;
      for (let s = 0; s < nb; s++) { const i = sens ? n - 2 - s : i0 + s, a = i * 3, b = a + 3;
        const wa = poids(i), wb = poids(i + 1), w = wa + wb; if (!w) continue;
        let ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2]; const l = Math.hypot(ex, ey, ez) || 1e-6, e = (l - PAS) / l;
        ex *= e; ey *= e; ez *= e; const fa = wa / w, fb = wb / w;
        p[a] += ex * fa; p[a + 1] += ey * fa; p[a + 2] += ez * fa; p[b] -= ex * fb; p[b + 1] -= ey * fb; p[b + 2] -= ez * fb;
      }
      // raideur : le boyau ne se plie pas plus serré qu'un rayon de 15 cm (cordes sur 2 et 3 tronçons)
      for (let saut = 2; saut <= 3; saut++) { const m = (saut === 2 ? 1.85 : 2.52) * PAS;
        for (let i = Math.max(0, L0 - saut); i + saut < n; i++) { const a = i * 3, b = a + saut * 3, wa = poids(i), wb = poids(i + saut), w = wa + wb; if (!w) continue;
          let ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2]; const l = Math.hypot(ex, ey, ez) || 1e-6;
          if (l < m) { const e = (l - m) / l * 0.8; ex *= e; ey *= e; ez *= e; const fa = wa / w, fb = wb / w; p[a] += ex * fa; p[a + 1] += ey * fa; p[a + 2] += ez * fa; p[b] -= ex * fb; p[b + 1] -= ey * fb; p[b + 2] -= ez * fb; } } }
    }
    // sol, machine (le boyau ne traverse ni les roues ni le châssis : il passe dessous ou les contourne), parois
    tient();
    const P = this.plafond, fin = main ? bout : n;
    const heurts = (frotte) => { for (let i = L0; i < fin; i++) { if (i === mene) continue; const k = i * 3;
      if (p[k + 2] < -2.62) p[k + 2] = -2.62; else if (p[k + 2] > 2.62) p[k + 2] = 2.62;
      if (P) {
        const pl = P(p[k], p[k + 2]);
        if (p[k + 1] + r > pl - 0.01) {
          const ox = q[k], oy = q[k + 1], oz = q[k + 2];
          if (oy + r <= P(ox, oz) - 0.01) {                       // il vient de dehors : il n'entre pas
            if (oy + r <= pl - 0.01 && oy < p[k + 1]) p[k + 1] = Math.min(p[k + 1], pl - r - 0.012);   // sous le châssis : il ne monte pas dedans
            else if (p[k + 1] + r <= P(p[k], oz) - 0.01) p[k + 2] = oz;                               // il glisse le long de x
            else if (p[k + 1] + r <= P(ox, p[k + 2]) - 0.01) p[k] = ox;                               // ou le long de z
            else { p[k] = ox; p[k + 2] = oz; }
          }
        }
      }
      const ys = this.sol(p[k], p[k + 2]) + r;
      if (p[k + 1] <= ys) { p[k + 1] = ys; if (frotte) { q[k] += (p[k] - q[k]) * 0.55; q[k + 2] += (p[k + 2] - q[k + 2]) * 0.55; } if (q[k + 1] < ys) q[k + 1] = ys; }   // frottement au sol
      if (frotte) { const d = Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]); if (d > bouge) bouge = d; }
    } };
    heurts(true);
    // Le boyau ne s'allonge pas. Deux passes ramènent chaque tronçon à sa longueur : de la main vers le crochet (le
    // boyau suit le pistolet le long de son propre tracé), puis du crochet vers la main (le crochet retient ce qui
    // pend, ou traîne le boyau quand la machine s'éloigne).
    const tire = (fixe, mobile) => { const a = fixe * 3, b = mobile * 3;
      const ex = p[a] - p[b], ey = p[a + 1] - p[b + 1], ez = p[a + 2] - p[b + 2], l = Math.hypot(ex, ey, ez);
      if (l > PAS * 1.001) { const e = (l - PAS) / l; p[b] += ex * e; p[b + 1] += ey * e; p[b + 2] += ez * e; } };
    const versCrochet = () => { for (let i = bout - 1; i >= L0; i--) tire(i + 1, i); };
    const versMain = () => { for (let i = mene >= 0 ? mene : Math.max(0, L0 - 1); i < fin - 1; i++) tire(i, i + 1); };
    const mesure = () => { const a = (bout - 1) * 3, b = a + 3; return Math.max(0, Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]) - PAS); };
    const etire = () => { let e = 0; for (let i = Math.max(0, L0 - 1); i < bout; i++) { const a = i * 3; e += Math.max(0, Math.hypot(p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2]) - PAS * 1.001); } return e; };
    let manque = 0;
    if (!main) versMain();
    else {
      const k = (n - 1) * 3, TOL = PAS * 0.02;
      // Ce que le crochet donne ne dépend que de l'endroit où est la main, pas de la vitesse du foreur ni du nombre
      // d'images par seconde : de quoi descendre du crochet, courir au sol jusqu'au foreur et remonter à sa main
      // (près de la machine, de quoi pendre en ventre entre le crochet et la main). Le crochet ne reprend rien : si
      // le foreur revient sur ses pas, le mou reste au sol, et il le retend avant d'en tirer du neuf.
      if (lache) {
        const hm = Math.max(0, p[k + 1] - this.sol(p[k], p[k + 2]));
        for (let c = 0; c < 8 && this.libre > this.FIXES; c++) {
          const a = (this.libre - 1) * 3, dh = Math.hypot(p[k] - p[a], p[k + 2] - p[a + 2]), d3 = Math.hypot(dh, p[k + 1] - p[a + 1]);
          const ha = Math.max(0, p[a + 1] - this.sol(p[a], p[a + 2]));
          if ((n - this.libre) * PAS >= Math.max(d3 * MOU + 0.1, Math.min(dh * 1.03 + ha + hm - 0.2, d3 * 1.6 + 0.3))) break;
          this.libre--;
        }
        L0 = this.libre;
      }
      // Les deux passes, reprises tant qu'il manque quelque chose à la main : entre deux, chaque point libre fait la
      // moitié du chemin vers le milieu de ses voisins (le boyau tiré se redresse, ses boucles se défont). Sans cette
      // reprise, un boyau qui a du mou paraissait tendu dès que la main allait vite.
      for (let it = 0; ; it++) {
        versCrochet(); versMain(); manque = mesure();
        if (manque <= TOL || it >= 8) break;
        for (let i = L0; i < bout; i++) { const a = i * 3; for (let s = 0; s < 3; s++) p[a + s] += 0.5 * (0.5 * (p[a - 3 + s] + p[a + 3 + s]) - p[a + s]); }
        heurts(false);
      }
    }
    heurts(false);
    if (main) {
      // Ce qui manque encore (le boyau contourne la machine : son chemin est plus long que la ligne droite) : le
      // crochet le lâche, puis laisse au boyau le temps de venir. Tout déroulé, le boyau retient le foreur avant
      // d'être raide comme une corde : il lui faut encore TENDU_A de mou pour traîner au sol.
      const e = Math.max(manque, etire());
      if (this.attente > 0) this.attente--;
      if (lache && e > PAS * 0.05 && this.libre > this.FIXES && !this.attente) { this.libre = Math.max(this.FIXES, this.libre - Math.ceil(e / PAS)); this.attente = 6; }
      const a = (this.libre - 1) * 3, kk = (n - 1) * 3;
      manque = this.libre > this.FIXES ? 0 : Math.max(e, Math.hypot(p[kk] - p[a], p[kk + 1] - p[a + 1], p[kk + 2] - p[a + 2]) * TENDU_A - (n - this.libre) * PAS);
    }
    this.manque = manque;
    if (!main && bouge < 0.0004) { if (++this.calme > 40) { this.dort = true; this.q.set(p); } } else this.calme = 0;
    this.bouge = true;
    return true;
  }

  /**
   * Le foreur relove le boyau sur son crochet : les points libres regagnent leur place un à un, à `vitesse` m/s de
   * boyau ; le reste suit en traînant au sol (avance). Renvoie vrai quand tout est accroché.
   */
  rembobine(dt, vitesse = 3.5) {
    const { p, q, n } = this; let reste = vitesse * dt;
    this.racine.updateWorldMatrix(true, false);
    while (this.libre < n && reste > 0) {
      const k = this.libre * 3, T = this._repos(this.libre), dx = T.x - p[k], dy = T.y - p[k + 1], dz = T.z - p[k + 2], d = Math.hypot(dx, dy, dz);
      if (d <= reste) { p[k] = q[k] = T.x; p[k + 1] = q[k + 1] = T.y; p[k + 2] = q[k + 2] = T.z; this.libre++; reste -= Math.max(d, PAS); }
      else { const f = reste / d; p[k] += dx * f; p[k + 1] += dy * f; p[k + 2] += dz * f; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; reste = 0; }
    }
    this.reveille(); this.bouge = true;
    return this.libre >= n;
  }

  /** Réécrit le tube si le boyau a bougé. */
  tube() {
    if (!this.bouge) return false;
    this.bouge = false;
    const P = this.p, np = this.n, p = this.axe, n = this.na, { COT, pos, nor } = this, r = R_BOYAU; let tx = 0, ty = 0, tz = 1, ux = 0, uy = 1, uz = 0;
    // axe lissé (Catmull-Rom au milieu de chaque tronçon) : le boyau s'arrondit au lieu de se plier en polygone
    for (let i = 0; i < np; i++) { const a = i * 3, o = i * 6; p[o] = P[a]; p[o + 1] = P[a + 1]; p[o + 2] = P[a + 2];
      if (i < np - 1) { const m = Math.max(0, i - 1) * 3, b = a + 3, c = Math.min(np - 1, i + 2) * 3; for (let s = 0; s < 3; s++) p[o + 3 + s] = (-P[m + s] + 9 * P[a + s] + 9 * P[b + s] - P[c + s]) / 16; } }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3;
      tx = p[b] - p[a]; ty = p[b + 1] - p[a + 1]; tz = p[b + 2] - p[a + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      // repère transporté : u reste perpendiculaire à la tangente sans tourner brusquement
      let d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; let lu = Math.hypot(ux, uy, uz);
      if (lu < 1e-4) { ux = Math.abs(ty) < 0.9 ? 0 : 1; uy = Math.abs(ty) < 0.9 ? 1 : 0; uz = 0; d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; lu = Math.hypot(ux, uy, uz); }
      ux /= lu; uy /= lu; uz /= lu;
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
      for (let k = 0; k < COT; k++) { const an = k / COT * 6.283185, c = Math.cos(an), s = Math.sin(an), o = (i * COT + k) * 3, nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; pos[o] = p[i * 3] + nx * r; pos[o + 1] = p[i * 3 + 1] + ny * r; pos[o + 2] = p[i * 3 + 2] + nz * r; }
    }
    const A = this.maille.geometry.attributes; A.position.needsUpdate = true; A.normal.needsUpdate = true;
    return true;
  }
}

export const REPERES = { PRISE, CROCHET, Z_CROCHET, liss };
