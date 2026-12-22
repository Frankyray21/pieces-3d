// Boyaux posés au sol entre la foreuse, la console et le groupe d'une STM-1500 : routeur commun à la vue P002 du modèle
// de type (index.js) et aux vues des unités réelles (ensemble-unite.js).
//
// Un vrai boyau ne fait ni coude vif ni marche d'escalier, n'est jamais tout à fait droit ni parallèle à son voisin, et
// repose sur ce qu'il rencontre (photos des unités : faisceaux en vrac, boyaux qui se croisent et se chevauchent). Le
// tracé donné par les raccords est donc lissé, serpente un peu (tirage amorcé par ses deux bouts : le même à chaque
// chargement), puis il est posé comme une corde raide : il descend jusqu'au plancher, s'écarte des boyaux déjà posés
// qu'il longe et passe par-dessus ceux qu'il croise.
//
// État : « machine neuve et un peu sale » ; la poussière de roc se dépose sur le dessus des boyaux et la boue sèche au
// ras du plancher (couleurs par sommet, matière propre à ces boyaux : la matière commune « hose » ne change pas).
import * as THREE from 'three';
import { tirage, spirale, spiraleMat } from '../cubex5200-2500/boyau-reel.js';
import { raccord } from '../../refonte/_commun/raccords.js';
import { fondu } from './boyaux-machine.js';

const PAS = 0.02; // échantillonnage des tracés (m)
const GARDE = 0.002; // jeu entre le boyau et le plancher
const adouci = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

function echantillonner(pts) {
  const out = [pts[0].clone()];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(a.distanceTo(b) / PAS));
    for (let j = 1; j <= n; j++) out.push(a.clone().lerp(b, j / n));
  }
  return out;
}

/** Boyaux déjà posés, rangés par cases de 8 cm : [x, y, z, tangente, rayon] tous les 2 cm. */
class Pile {
  constructor() { this.cases = new Map(); }
  cle(x, z) { return Math.floor(x / 0.08) * 100003 + Math.floor(z / 0.08); }
  ajouter(P, n, r, seul = null) {
    for (let k = seul ?? 0; k < (seul == null ? n : seul + 1); k++) {
      const a = Math.max(0, k - 1) * 3, b = Math.min(n - 1, k + 1) * 3, i = k * 3;
      let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2];
      const l = Math.hypot(tx, ty, tz) || 1;
      const c = this.cle(P[i], P[i + 2]);
      if (!this.cases.has(c)) this.cases.set(c, []);
      this.cases.get(c).push([P[i], P[i + 1], P[i + 2], tx / l, ty / l, tz / l, r]);
    }
  }
  /** Écarte le point k du tracé P des boyaux déjà posés (de côté s'il les longe, par-dessus s'il les croise). */
  ecarter(P, k, n, r) {
    const i = k * 3, a = Math.max(0, k - 1) * 3, b = Math.min(n - 1, k + 1) * 3;
    const tl = Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]) || 1;
    for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 1; cz++) {
      const liste = this.cases.get(this.cle(P[i] + cx * 0.08, P[i + 2] + cz * 0.08));
      if (!liste) continue;
      for (const q of liste) {
        let dx = P[i] - q[0], dy = P[i + 1] - q[1], dz = P[i + 2] - q[2];
        const s = dx * q[3] + dy * q[4] + dz * q[5];
        if (s > 0.012 || s < -0.012) continue;
        dx -= s * q[3]; dy -= s * q[4]; dz -= s * q[5];
        const R = r + q[6] + 0.001, d = Math.hypot(dx, dy, dz);
        if (d >= R) continue;
        const h = Math.hypot(dx, dz);
        const angle = Math.abs((P[b] - P[a]) * q[3] + (P[b + 1] - P[a + 1]) * q[4] + (P[b + 2] - P[a + 2]) * q[5]) / tl;
        if (angle < 0.85 || h < 0.5 * R) P[i + 1] = Math.max(P[i + 1], q[1] + Math.sqrt(Math.max(0, R * R - h * h)));
        else { P[i] += (dx / d) * (R - d); P[i + 1] += Math.max(0, dy / d) * (R - d); P[i + 2] += (dz / d) * (R - d); }
      }
    }
  }
}

/**
 * Pose un tracé (points THREE.Vector3, d'un raccord à l'autre) : lissage, ondulation, chute sur le plancher et sur les
 * boyaux de la pile. Les 8 premiers et derniers centimètres (embouts sertis, sortie droite) ne bougent pas.
 * coudes : tours de lissage des coudes au sol (moins : le tracé serre de plus près celui qui contourne une pièce) ; mou :
 * ampleur de l'ondulation (1 par défaut) ;
 * libre : le dernier bout n'est pas un raccord mais traîne au sol (il se pose comme le reste) ;
 * tenir : { p, d, l, net } tronçon tenu droit (raccord de cloison) ; net(point) vrai : tracé à garder presque tel quel ;
 * soi : le boyau est lové, il repose aussi sur ses propres tours (points posés plus de 40 cm avant lui).
 */
function poser(pts, r, pile, { mou = 1, fixe = 0.08, libre = false, coudes = 260, soi = false, tenir = null } = {}) {
  const ech = echantillonner(pts), n = ech.length;
  const P = new Float64Array(n * 3), Q = new Float64Array(n * 3);
  ech.forEach((q, k) => q.toArray(P, k * 3));
  const s = new Float64Array(n);
  for (let k = 1; k < n; k++) s[k] = s[k - 1] + ech[k].distanceTo(ech[k - 1]);
  // Bout droit dans l'axe du raccord jusqu'au bout de la douille (7 rayons) : le boyau tourne après, jamais dedans.
  const tete = Math.max(fixe, 6.9 * r), dA = pts[1].clone().sub(pts[0]).normalize(), dB = pts[pts.length - 2].clone().sub(pts[pts.length - 1]).normalize();
  // tenir { p, d, l } : tronçon tenu droit sur l'axe (p, d) à ± l (union de cloison d'une plaque à raccords).
  const pris = new Set();
  if (tenir) ech.forEach((q, k) => { const v = q.clone().sub(tenir.p), u = v.dot(tenir.d); if (Math.abs(u) <= tenir.l && v.addScaledVector(tenir.d, -u).length() < 0.05) { q.copy(tenir.p).addScaledVector(tenir.d, u); pris.add(k); } });
  const L = s[n - 1], tenu = (k) => s[k] <= tete || (!libre && s[k] >= L - tete) || pris.has(k);
  for (let k = 1; k < n - 1; k++) {
    if (s[k] <= tete) ech[k].copy(pts[0]).addScaledVector(dA, s[k]);
    else if (!libre && s[k] >= L - tete) ech[k].copy(pts[pts.length - 1]).addScaledVector(dB, L - s[k]);
    ech[k].toArray(P, k * 3);
  }
  const bas = r + GARDE;
  const sol = ech.map((q, k) => !tenu(k) && q.y < r + 0.06);
  // tenir.net(q) : tracé déjà courbe à cet endroit (demi-tour), lissé dix fois moins que le reste, qui l'écraserait.
  const net = new Set(); if (tenir?.net) ech.forEach((q, k) => { if (tenir.net(q)) net.add(k); });
  let passe = 0;
  const lisser = (tours, cond) => {
    for (let t = 0; t < tours; t++) {
      passe++;
      Q.set(P);
      for (let k = 1; k < n - 1; k++) {
        if (tenu(k) || (cond && !cond(k)) || (passe % 10 && net.has(k))) continue;
        for (let c = 0; c < 3; c++) { const i = k * 3 + c; P[i] = 0.5 * Q[i] + 0.25 * (Q[i - 3] + Q[i + 3]); }
        if (P[k * 3 + 1] < bas) P[k * 3 + 1] = bas;
      }
    }
  };
  for (let k = 0; k < n; k++) if (sol[k]) P[k * 3 + 1] = bas;
  // Distance (le long du boyau) au bout de la portée au sol : l'ondulation y est nulle.
  const w = new Float64Array(n).fill(1e9);
  for (let k = 0, d = 0; k < n; k++) { d = sol[k] ? d + PAS : 0; w[k] = d; }
  for (let k = n - 1, d = 0; k >= 0; k--) { d = sol[k] ? d + PAS : 0; w[k] = Math.min(w[k], d); }
  // Coudes au sol plus amples (rayon d'environ 25 cm) que dans les descentes, dont le tracé contourne des pièces.
  lisser(coudes, (k) => w[k] > 0.12);
  lisser(70);
  const rnd = tirage(pts[0].toArray(), pts[n > 1 ? pts.length - 1 : 0].toArray());
  let Ls = 0;
  for (let k = 0; k < n; k++) if (sol[k]) Ls += PAS;
  const amp = mou * Math.min(0.13, 0.02 + 0.028 * Ls);
  const o = [[1, 2.8 + 2 * rnd(), rnd() * 6.283], [0.22, 1.1 + 0.6 * rnd(), rnd() * 6.283]];
  Q.set(P);
  for (let k = 5; k < n - 5; k++) {
    if (w[k] <= 0.15) continue;
    const i = k * 3, tx = Q[i + 15] - Q[i - 15], tz = Q[i + 17] - Q[i - 13], l = Math.hypot(tx, tz) || 1;
    let d = 0;
    for (const [a, lam, ph] of o) d += a * Math.sin((s[k] / lam) * 6.283 + ph);
    d *= amp * adouci((w[k] - 0.15) / 0.9);
    P[i] += (-tz / l) * d; P[i + 2] += (tx / l) * d;
  }
  for (let t = 0; t < 110; t++) {
    for (let k = 1; k < n - 1; k++) if (!tenu(k) && P[k * 3 + 1] < r + 0.12) P[k * 3 + 1] = Math.max(bas, P[k * 3 + 1] - 0.0003);
    lisser(1);
    for (let k = 1; k < (libre ? n : n - 1); k++) if (!tenu(k)) pile.ecarter(P, k, n, r);
    if (soi) {
      // Tours déjà posés du même boyau, ajoutés au fur et à mesure avec 40 cm de retard.
      const tours = new Pile(), retard = Math.round(0.4 / PAS);
      for (let k = 1; k < (libre ? n : n - 1); k++) {
        if (k > retard) tours.ajouter(P, n, r, k - retard);
        if (!tenu(k)) tours.ecarter(P, k, n, r);
      }
    }
  }
  sortir(P, n, r, tenu, 1); if (!libre) sortir(P, n, r, tenu, -1);
  deplier(P, n, r, tenu, bas);
  pile.ajouter(P, n, r);
  return Array.from({ length: n }, (_, k) => new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]));
}

/** Bout libre, posé au sol : droit sur la longueur de l'embout, sinon le boyau lové perce sa douille ; elle repose au sol. */
function boutDroit(pts, r) {
  const n = pts.length, m = Math.ceil((8 * r) / PAS), c = n - 1 - m;
  if (c < 4) return;
  const t = pts[c].clone().sub(pts[c - 3]).normalize(), E = pts[c].clone().addScaledVector(t, m * PAS);
  E.y = Math.max(pts[c].y, 1.45 * r + GARDE);
  for (let j = 1; j <= m; j++) pts[c + j].copy(pts[c]).lerp(E, j / m);
}

/** Quitte la douille dans l'axe : cubique entre le bout tenu et le boyau 18 rayons plus loin (sens 1 : départ, -1 : arrivée). */
function sortir(P, n, r, tenu, sens) {
  let i = sens > 0 ? 0 : n - 1; while (i > 0 && i < n - 1 && tenu(i + sens)) i += sens;
  if (sens > 0 && i === 0) i = 1; if (sens < 0 && i === n - 1) i = n - 2;
  const W = Math.min(Math.floor(n / 3), Math.max(6, Math.round((18 * r) / PAS))), f = i + sens * W;
  if (f < 4 || f > n - 5) return;
  const g = (k) => new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
  const a = g(i), b = g(f), da = a.clone().sub(g(i - sens)).normalize(), db = g(f + 3 * sens).sub(g(f - 3 * sens)).normalize();
  // Longueur des tangentes : celle d'un arc de cercle qui tourne du même angle (virage régulier, sans pointe au départ).
  const th = Math.max(0.2, da.angleTo(db)), L = a.distanceTo(b) * Math.min(1.6, (2 * Math.tan(th / 4)) / Math.sin(th / 2));
  for (let k = 1; k < W; k++) {
    const t = k / W, t2 = t * t, t3 = t2 * t, j = (i + sens * k) * 3;
    a.clone().multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(da, (t3 - 2 * t2 + t) * L).addScaledVector(b, 3 * t2 - 2 * t3).addScaledVector(db, (t3 - t2) * L).toArray(P, j);
    if (P[j + 1] < r + GARDE) P[j + 1] = r + GARDE;
  }
}

/**
 * Efface les plis : là où la courbe serre plus de 6,5 rayons, les points voisins prennent la forme d'une poutre qui fléchit
 * (différences quatrièmes), encastrée dans l'axe du raccord quand il est proche.
 */
function deplier(P, n, r, tenu, bas) {
  const lim = Math.min(0.5, PAS / (6.5 * r)), a = new THREE.Vector3(), b = new THREE.Vector3();
  const m = Math.max(5, Math.round((9 * r) / PAS));
  for (let t = 0; t < 500; t++) {
    let plis = 0;
    for (let k = 1; k < n - 1; k++) {
      const i = k * 3;
      a.set(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1]); b.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]);
      if (a.angleTo(b) < lim) continue;
      plis++;
      for (let j = Math.max(2, k - m); j <= Math.min(n - 3, k + m); j++) {
        if (tenu(j)) continue;
        for (let c = 0; c < 3; c++) { const q = j * 3 + c; P[q] += 0.85 * ((4 * (P[q - 3] + P[q + 3]) - P[q - 6] - P[q + 6]) / 6 - P[q]); }
        if (P[j * 3 + 1] < bas) P[j * 3 + 1] = bas;
      }
    }
    if (!plis) break;
  }
}

/** Routeur de boyaux : chaque boyau est posé par-dessus les précédents. */
export function routeur(api) {
  const { tube } = api.S;
  const V = (a) => new THREE.Vector3(...a);
  const pile = new Pile();
  // Côté d'un boyau : sortie dans l'axe du raccord, puis descente jusqu'au sol (ou tracé imposé « via », du sol
  // jusqu'au raccord, pour contourner une pièce).
  const bout = (p, n, r, out = 0.4) => {
    const g = p.clone().addScaledVector(n, out).setY(r);
    const pts = [p, p.clone().addScaledVector(n, Math.min(0.18, out * 0.45))];
    if (pts[1].y > r + 0.3) pts.push(g.clone().setY(r + 0.2));
    pts.push(g);
    return pts;
  };
  /** Boyau suivant un tracé complet (points d'un bout à l'autre). */
  const suivre = (trace, r, options) => {
    const pts = poser(trace, r, pile, options);
    if (options?.libre) boutDroit(pts, r);
    const L = pts.length * PAS;
    // Embouts : écrou tournant vissé sur le raccord de la pièce, col, douille sertie où entre le boyau (outil commun).
    // options.serti = [début, fin] : le coupleur de la pièce porte déjà la douille du boyau (coupleur(), console-arriere.js),
    // le boyau y entre de 8 mm, sans second embout à la suite.
    const n = pts.length, axe = (i, j) => pts[j].clone().sub(pts[i]).normalize();
    const [a, b] = [[0, 4], [n - 1, n - 5]].map(([i, j], k) => {
      const d = axe(i, j);
      return options?.serti?.[k] ? { objet: null, p: pts[i].clone().addScaledVector(d, -0.008), d } : raccord({ p: pts[i].clone().addScaledVector(d, -0.35 * r), d }, r, { adapt: false });
    });
    // Un point de courbe tous les 4 cm (2 cm près des bouts, où le boyau tourne le plus) : la courbe reste lisse. Le boyau
    // commence dans ses douilles.
    const dedans = (q, k) => (k < 12 && q.clone().sub(a.p).dot(a.d) < 0.012) || (k > n - 13 && q.clone().sub(b.p).dot(b.d) < 0.012);
    const pc = [a.p, ...pts.filter((q, k) => (k % 2 === 0 || k < 24 || k > n - 25) && !dedans(q, k)), b.p];
    const t = tube(pc.map((q) => q.toArray()), r, 'hose', { seg: Math.ceil(L / (r < 0.012 ? 0.025 : 0.03)), radial: r < 0.012 ? 12 : 18, ends: 'none' });
    const embouts = [a.objet, b.objet].filter(Boolean);
    if (embouts.length) { const e = fondu(...embouts); e.userData.isTubeEnds = true; t.add(e); }
    t.userData.hose = { pts, r };
    return t;
  };
  /** Boyau entre deux raccords { p, n } ou deux tracés imposés { via }. */
  const run = (A, B, r, options) => {
    const a = A.via ? A.via.slice().reverse() : bout(A.p, A.n, r, A.out);
    const b = B.via ? B.via : bout(B.p, B.n, r, B.out).reverse();
    return suivre([...a, ...b], r, { libre: B.via?.length === 1, ...options });
  };
  return { run, suivre, V };
}

// ---- Habillage : inscription du fabricant, spirale de protection, poussière et boue ----

let INSCRIPTION = null;
/** Inscription blanche du fabricant le long du boyau (photo : « HHS-160  MSHA IC-293/1 »). */
function inscription() {
  if (INSCRIPTION) return INSCRIPTION;
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 32;
  const c = cv.getContext('2d');
  c.font = "700 26px 'Arial Narrow', Arial, sans-serif";
  c.textBaseline = 'middle'; c.fillStyle = '#fff';
  c.fillText('HHS-160', 6, 17);
  c.fillText('MSHA IC-293/1', 200, 17);
  // Usure de l'encre : petits manques.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 260; k++) { c.globalAlpha = 0.6; c.fillRect((k * 197.3) % 512, (k * 61.7) % 32, 2 + (k % 5), 1 + (k % 2)); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  INSCRIPTION = new THREE.MeshStandardMaterial({ map: t, color: 0xb9b4a8, transparent: true, roughness: 0.75, metalness: 0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  INSCRIPTION.name = 'inscription-boyau';
  return INSCRIPTION;
}

/** Bandes de texte posées sur le boyau : [debut] en mètres, longueur long. */
function bandes(curve, L, r, debuts, long, phi) {
  const pos = [], nor = [], uv = [], idx = [];
  const n = 200, F = curve.computeFrenetFrames(n, false), larg = Math.min(0.5, 0.012 / r) * 1.3;
  for (const d of debuts) {
    const m = 10, base = pos.length / 3;
    for (let i = 0; i <= m; i++) {
      const u = (d + (long * i) / m) / L, f = u * n, j = Math.min(n - 1, Math.floor(f)), e = f - j;
      const C = curve.getPointAt(u);
      const N = F.normals[j].clone().lerp(F.normals[j + 1], e).normalize(), B = F.binormals[j].clone().lerp(F.binormals[j + 1], e).normalize();
      for (let q = 0; q <= 2; q++) {
        const a = phi + (q - 1) * larg, dir = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        pos.push(C.x + dir.x * r * 1.02, C.y + dir.y * r * 1.02, C.z + dir.z * r * 1.02);
        nor.push(dir.x, dir.y, dir.z); uv.push(i / m, 1 - q / 2);
      }
      if (i < m) for (let q = 0; q < 2; q++) { const a = base + i * 3 + q; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function habiller(t) {
  const { pts, r } = t.userData.hose;
  const curve = new THREE.CatmullRomCurve3(pts.filter((_, k) => k % 4 === 0 || k === pts.length - 1), false, 'catmullrom', 0.5);
  curve.arcLengthDivisions = 400;
  const L = curve.getLength();
  if (L < 0.8) return;
  const rnd = tirage(pts[0].toArray(), pts[pts.length - 1].toArray());
  const poseAccessoire = (g, m) => { const o = new THREE.Mesh(g, m); o.userData.habillage = true; o.userData.noEdges = true; t.add(o); };
  let spi = null; // portée de la spirale (m)
  if (L > 1 && rnd() < 0.33) {
    const n = Math.max(16, Math.min(400, Math.round(L / 0.01))), F = curve.computeFrenetFrames(n, false);
    const len = Math.min(0.45, L * 0.25) / L, s0 = rnd() < 0.5 ? 0.08 / L + 0.01 : 1 - 0.08 / L - len - 0.01;
    spi = [s0 * L, (s0 + len) * L];
    poseAccessoire(spirale(curve, F, n, s0, s0 + len, r), spiraleMat());
  }
  // Inscription tous les 90 cm environ, sur le caoutchouc nu seulement (la gaine tressée la cache).
  if (!t.userData.gaine && r > 0.012 && typeof document !== 'undefined') {
    const debuts = [];
    for (let d = 0.3 + 0.4 * rnd(); d < L - 0.5; d += 0.8 + 0.25 * rnd()) if (!spi || d + 0.3 < spi[0] || d > spi[1]) debuts.push(d);
    if (debuts.length) poseAccessoire(bandes(curve, L, r, debuts, 0.27, rnd() * 6.283), inscription());
  }
}

// Bruit de valeur 3D (0 à 1), indépendant du maillage.
const hache = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function bruit(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = adouci(x - X), v = adouci(y - Y), w = adouci(z - Z);
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hache(X, Y, Z), hache(X + 1, Y, Z), u), m(hache(X, Y + 1, Z), hache(X + 1, Y + 1, Z), u), v),
    m(m(hache(X, Y, Z + 1), hache(X + 1, Y, Z + 1), u), m(hache(X, Y + 1, Z + 1), hache(X + 1, Y + 1, Z + 1), u), v), w);
}

const SALES = new Map();
function matiereSale(m, teinte) {
  if (!SALES.has(m)) {
    const c = m.clone();
    if (!m.map && (m.name === 'hose' || teinte)) c.color.setHex(0xffffff);
    c.vertexColors = true;
    c.roughness = 0.86;
    if (c.clearcoat) c.clearcoat = 0.06;
    // Saleté déjà peinte : l'usure générale des unités (usure.js) laisse de côté les matières qui émettent, si peu que ce soit.
    c.emissive.setHex(0x010101);
    c.name = `${m.name}-sali`;
    if (m.userData.fin) { c.userData.fin = m.userData.fin; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
    SALES.set(m, c);
  }
  return SALES.get(m);
}
const NOIR = [0.0125, 0.0128, 0.0135]; // caoutchouc (linéaire)
const POUSSIERE = [0.115, 0.098, 0.08], BOUE = [0.105, 0.068, 0.04];

/** Poussière et boue séchée sur un boyau (maillage de tube noir ou gainé), force 0 à 1 ; matrices monde à jour. */
function salir(o, force, teinte = null) {
  const g = o.geometry, p = g.attributes.position, N = g.attributes.normal;
  if (!p || !N) return;
  const gaine = !!o.material.map || o.material.name === 'gaine-tressee';
  const fond = teinte || NOIR; // couleur du boyau (linéaire)
  const col = new Float32Array(p.count * 3), v = new THREE.Vector3(), n = new THREE.Vector3();
  const mn = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
    n.fromBufferAttribute(N, i).applyMatrix3(mn).normalize();
    const g1 = bruit(v.x * 3.1, v.y * 5, v.z * 3.1), g2 = bruit(v.x * 17, v.y * 40, v.z * 17), g3 = bruit(v.x * 60, v.y * 60, v.z * 60);
    // Poussière : sur le dessus, par plages, usée par endroits ; boue : au ras du plancher.
    const pous = force * adouci((n.y + 0.35) / 1.2) * (0.05 + 0.8 * adouci((g1 * 0.65 + g2 * 0.35 - 0.42) / 0.36)) * (0.7 + 0.5 * g3);
    const boue = force * adouci((0.085 - v.y) / 0.07) * adouci((0.45 - n.y) / 1) * (0.25 + 0.75 * adouci((g2 * 0.6 + g1 * 0.4 - 0.3) / 0.3));
    for (let c = 0; c < 3; c++) {
      let x = fond[c] + (POUSSIERE[c] - fond[c]) * Math.min(1, pous * 0.62);
      x += (BOUE[c] - x) * Math.min(1, boue * 0.8);
      col[i * 3 + c] = gaine ? x / 0.02 : x;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  o.material = matiereSale(o.material, teinte);
}

/**
 * Finition des boyaux posés (tubes de routeur) : inscription, spirale sur un long boyau sur trois environ, saleté.
 * Un boyau de couleur porte sa teinte (userData.teinte, linéaire) ; userData.sansHabillage : ni inscription ni spirale.
 * machines : objets dont les boyaux noirs du modèle (matière « hose ») reçoivent la même saleté.
 */
export function finirBoyaux(tubes, { salete = 0.7, machines = [] } = {}) {
  tubes.forEach((t) => { if (t.userData.hose) { salir(t, salete * (t.userData.saleteTeinte || 1), t.userData.teinte); if (!t.userData.sansHabillage) habiller(t); } });
  machines.forEach((m) => {
    m.updateMatrixWorld(true);
    m.traverse((o) => { if (o.isMesh && o.material?.name === 'hose' && !o.isInstancedMesh) salir(o, salete); });
  });
}
