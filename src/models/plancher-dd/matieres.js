// Matières du chantier souterrain : bois brut sali par la boue, paroi de roc sautée, sol de roche concassée.
// Textures dessinées une fois sur des canevas (navigateur) ; dans Node (contrôles, exports), couleurs unies du même nom.
// Coordonnées de texture : position de la pièce dans le chantier (mètres), pour que rien ne se répète d'une pièce à l'autre.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { usureCubex } from '../../viewer/usure.js';

const NAVIGATEUR = typeof document !== 'undefined';
const hache = (a, b = 0, c = 0) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };
const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TB = 128;
let TABLE = null;
/** Bruit de valeur périodique (p cases sur la tuile, u et v de 0 à 1). */
function bruit(u, v, p, g = 0, q = p) {
  TABLE ??= Float32Array.from({ length: TB * TB }, (_, k) => hache(k % TB, Math.floor(k / TB), 5));
  const x = u * p, y = v * q, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), m = (n, d) => ((n % d) + d) % d;
  const at = (i, j) => TABLE[((m(j, q) + g * 17) % TB) * TB + ((m(i, p) + g * 31) % TB)];
  const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const somme = (u, v, p, g, n = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * bruit(u, v, p << i, g + i); t += a; a *= 0.5; } return s / t; };
/** Case la plus proche d'un semis irrégulier (n × n par tuile) : numéro, vecteur vers son centre (en cases), écart à la suivante. */
function cellule(u, v, n, g, out) {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
  let d1 = 9, d2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = (((ix + i) % n) + n) % n, b = (((iy + j) % n) + n) % n;
    const k = ((b * 53 + g * 7) % TB) * TB + ((a * 19 + b * 5 + g) % TB), k2 = (k + 4099) % (TB * TB);
    const dx = ix + i + TABLE[k] - x, dy = iy + j + TABLE[k2] - y, d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; out.id = k; out.dx = dx; out.dy = dy; } else if (d < d2) d2 = d;
  }
  out.bord = Math.sqrt(d2) - Math.sqrt(d1);
  out.r = Math.sqrt(d1);
  return out;
}

const toile = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
function texture(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
/** fn(u, v) → [r, g, b, hauteur (m)] : couleur et carte de normales (tuile : mètres). */
function cartes(n, tuile, fn, relief = 1) {
  const cc = toile(n), xc = cc.getContext('2d'), ic = xc.createImageData(n, n), H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const p = fn(i / n, j / n), k = j * n + i;
    ic.data[k * 4] = p[0]; ic.data[k * 4 + 1] = p[1]; ic.data[k * 4 + 2] = p[2]; ic.data[k * 4 + 3] = 255; H[k] = p[3];
  }
  xc.putImageData(ic, 0, 0);
  if (!relief) return { map: texture(cc, true) };
  const cn = toile(n), xn = cn.getContext('2d'), im = xn.createImageData(n, n), f = (relief * n) / (2 * tuile);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const h = (a, b) => H[((b + n) % n) * n + ((a + n) % n)];
    const dx = (h(i + 1, j) - h(i - 1, j)) * f, dy = (h(i, j + 1) - h(i, j - 1)) * f, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    im.data[k] = (-dx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  xn.putImageData(im, 0, 0);
  return { map: texture(cc, true), normalMap: texture(cn, false) };
}

export const TUILE = { roc: 3.2, sol: 2.4, bois: 3.4 };

/** Coordonnées de texture d'après la position (axe dominant de la normale), pos : place de la pièce dans le chantier. */
export function uvPosition(geo, tuile, [px, py, pz] = [0, 0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + px, y = p.getY(i) + py, z = p.getZ(i) + pz;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [x, -z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u / tuile; uv[i * 2 + 1] = v / tuile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

const CACHE = new Map();
function matiere(nom, params, fin, reglages, faire) {
  let m = CACHE.get(nom);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params, ...(NAVIGATEUR ? faire() : {}) });
  m.name = nom;
  CACHE.set(nom, withFinish(m, fin, reglages));
  return m;
}

// Bois brut (photos de la procédure, p. 6 à 13) : jaune à brun clair, assez semblable d'une pièce à l'autre, avec des
// traces de pas et des plages de boue.
const BOIS = [0xb0987a, 0xa68d6d, 0xb7a083, 0x9d8566, 0xad9372, 0xa99478];
let SALE = null;
/** Image de saleté à multiplier par la couleur du bois : plages de boue séchée, traces frottées (navigateur seulement). */
export function carteSale() {
  SALE ??= cartes(512, TUILE.bois, (u, v) => {
    const a = somme(u, v, 4, 1, 6), b = somme(u, v, 20, 6, 4), g = bruit(u, v, 128, 9), f = somme(u, v, 9, 14, 5);
    // Plages de boue séchée, traces frottées, petits points ; le reste du bois reste net.
    const pl = rampe(0.36, 0.72, a * 0.6 + f * 0.25 + g * 0.15), fr = rampe(0.5, 0.74, b) * rampe(0.4, 0.6, f), pt = rampe(0.88, 0.96, g);
    const t = Math.min(1, 0.04 + pl * (0.45 + 0.2 * g) + fr * 0.24 + pt * 0.2);
    return [255 + (128 - 255) * t, 255 + (126 - 255) * t, 255 + (128 - 255) * t, 0];
  }, 0);
  return SALE;
}
let PAS = null;
/**
 * Saleté du plancher de foreuse : carteSale adoucie, puis semelles crottées (photos), traînées, éclaboussures et points
 * de boue dessinés par-dessus à deux fois sa finesse. L'image se raccorde d'une tuile à l'autre.
 */
function carteChantier() {
  if (PAS) return PAS;
  const n = 1024, c = toile(n), x = c.getContext('2d');
  let k = 0;
  const r = () => hache(++k, 17, 3), BOUES = ['98,92,84', '84,78,70', '116,110,100'];
  x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  x.imageSmoothingQuality = 'high';
  x.globalAlpha = 0.58; x.drawImage(carteSale().map.image, 0, 0, n, n); x.globalAlpha = 1;
  /** Dessine f en (cx, cy) et sur les tuiles voisines que le rayon m déborde. */
  const autour = (cx, cy, m, f) => {
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      const X = cx + dx, Y = cy + dy;
      if (X > -m && X < n + m && Y > -m && Y < n + m) { x.save(); x.translate(X, Y); f(); x.restore(); }
    }
  };
  const tache = (cx, cy, rx, ry, t, al) => autour(cx, cy, rx, () => {
    x.scale(1, ry / rx);
    const d = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    d.addColorStop(0, `rgba(${t},${al})`); d.addColorStop(0.5, `rgba(${t},${al * 0.6})`); d.addColorStop(1, `rgba(${t},0)`);
    x.fillStyle = d; x.fillRect(-rx, -rx, 2 * rx, 2 * rx);
  });
  // Semelle de botte (30 cm) : crampons en chevrons, l'avant, puis le talon ; il en manque, l'empreinte est partielle.
  const semelle = (cx, cy, a, cote, al, g) => {
    const lug = [];
    for (let i = 0; i < 12; i++) {
      const v = -44 + i * 7.6; if (v > 7 && v < 21) continue; // cambrure
      const l = v < 8 ? 16.5 * Math.sqrt(Math.max(0.1, 1 - ((v + 17) / 31) ** 2)) : 11.5;
      for (const s of [-1, 1]) if (hache(i, s + g, 7) > 0.24) lug.push([s, v, l, 0.45 + 0.55 * hache(i, s, g)]);
    }
    autour(cx, cy, 60, () => {
      x.rotate(a); x.scale(cote, 1);
      for (const [s, v, l, f] of lug) { x.fillStyle = `rgba(${BOUES[g % 3]},${al * f})`; x.beginPath(); x.moveTo(s * 1.5, v); x.lineTo(s * l, v + 2.6); x.lineTo(s * l * 0.96, v + 7.4); x.lineTo(s * 1.5, v + 5); x.fill(); }
    });
  };
  for (let p = 0; p < 8; p++) {
    let cx = r() * n, cy = r() * n, a = r() * 6.283, cote = 1;
    const al = 0.2 + 0.26 * r();
    for (let i = 0; i < 5; i++) {
      const dx = Math.cos(a) * 27 * cote, dy = Math.sin(a) * 27 * cote;
      semelle((cx + dx + n) % n, (cy + dy + n) % n, a + cote * 0.14, cote, al * (1 - i * 0.16), p * 5 + i);
      cx = (cx + Math.sin(a) * 190 + n) % n; cy = (cy - Math.cos(a) * 190 + n) % n; a += (r() - 0.5) * 0.3; cote = -cote;
    }
  }
  // Traînées : pièces et tiges tirées sur les planches, bois éraflé (clair) ou noirci.
  for (let i = 0; i < 46; i++) {
    const cx = r() * n, cy = r() * n, a = r() * 6.283, l = 40 + 260 * r() ** 2, e = 0.8 + 2.4 * r() ** 2, clair = r() < 0.45, al = 0.12 + 0.24 * r();
    autour(cx, cy, l, () => { x.rotate(a); x.strokeStyle = clair ? `rgba(255,250,240,${al * 1.5})` : `rgba(70,62,54,${al})`; x.lineWidth = e; x.beginPath(); x.moveTo(-l / 2, 0); x.quadraticCurveTo(0, (r() - 0.5) * 26, l / 2, 0); x.stroke(); });
  }
  for (let i = 0; i < 80; i++) { const d = 5 + 20 * r() ** 2; tache(r() * n, r() * n, d, d * (0.6 + 0.4 * r()), BOUES[i % 3], 0.18 + 0.3 * r()); }
  for (let i = 0; i < 4200; i++) { x.fillStyle = `rgba(${BOUES[i % 3]},${0.15 + 0.45 * r()})`; const d = 0.5 + 2.6 * r() ** 5; x.beginPath(); x.ellipse(r() * n, r() * n, d * (0.8 + 0.7 * r()), d, 0, 0, 7); x.fill(); }
  return (PAS = { map: texture(c, true) });
}

export function boisChantier(k = 0) {
  k = Math.floor(k) % BOIS.length;
  return matiere(`bois-chantier-${k}`, { color: BOIS[k], roughness: 0.88 }, 'wood', { tint: 0.12 }, () => {
    return carteChantier();
  });
}

/** Paroi de roc sautée : éclats à faces planes, arêtes, poussière dans les creux, filets d'eau brunis (photos p. 2 à 5). */
export function roc() {
  return matiere('roc-saute', { color: NAVIGATEUR ? 0xffffff : 0x74736f, roughness: 0.93 }, 'rock', { fine: 0.12, wave: 0.02, tint: 0.16 }, () => {
    const c = {}, d = {};
    return cartes(1024, TUILE.roc, (u, v) => {
      const du = (somme(u, v, 6, 1, 4) - 0.5) * 0.12, dv = (somme(u, v, 6, 7, 4) - 0.5) * 0.12;
      cellule(u + du, v + dv * 1.4, 9, 2, c); cellule(u + du * 1.6, v + dv, 31, 5, d);
      const pente = (o, s) => (TABLE[(o.id + 777) % (TB * TB)] - 0.5) * o.dx * s + (TABLE[(o.id + 1555) % (TB * TB)] - 0.5) * o.dy * s;
      const h1 = TABLE[(c.id + 333) % (TB * TB)], h2 = TABLE[(d.id + 333) % (TB * TB)];
      const fin = somme(u, v, 48, 3, 3), g = bruit(u, v, 128, 11), gr = somme(u, v, 4, 13, 4);
      const h = 0.05 * h1 + pente(c, 0.11) + 0.014 * h2 + pente(d, 0.04) + 0.012 * fin;
      const fente = 1 - rampe(0, 0.05, c.bord), fente2 = 1 - rampe(0, 0.09, d.bord);
      let l = 104 + 26 * (h1 - 0.5) + 18 * (h2 - 0.5) + 44 * (fin - 0.5) + 26 * (g - 0.5) + 26 * (gr - 0.5);
      l *= 1 - 0.4 * fente * fin * 1.4 - 0.22 * fente2;
      const brun = rampe(0.56, 0.7, somme(u, v, 9, 21, 4)) * 0.35, poudre = rampe(0.55, 0.72, somme(u, v, 7, 29, 5)) * 0.3;
      l += (150 - l) * poudre;
      return [l * (1 + 0.16 * brun), l * (1 + 0.01 * brun), l * (1.02 - 0.26 * brun), h];
    }, 0.55);
  });
}

/** Sol de galerie : roche concassée tassée dans la boue, plus ou moins couverte. */
export function solRoc() {
  return matiere('sol-concasse', { color: NAVIGATEUR ? 0xffffff : 0x656460, roughness: 0.94 }, 'rock', { fine: 0.1, wave: 0.02, tint: 0.14 }, () => {
    const c = {}, d = {};
    return cartes(1024, TUILE.sol, (u, v) => {
      const w = (bruit(u, v, 64, 1) - 0.5) * 0.012;
      cellule(u + w, v - w, 38, 4, c); cellule(u - w, v + w, 97, 8, d);
      const boue = rampe(0.36, 0.66, somme(u, v, 5, 3, 5)), g = bruit(u, v, 128, 17), fin = somme(u, v, 40, 23, 3);
      const t1 = TABLE[(c.id + 333) % (TB * TB)], t2 = TABLE[(d.id + 333) % (TB * TB)];
      const gros = rampe(0.62, 0.7, t1) * rampe(0.03, 0.2, c.bord) * (1 - boue * 0.75), petit = rampe(0.45, 0.55, t2) * rampe(0.02, 0.22, d.bord) * (1 - boue * 0.7) * (1 - gros);
      const h = 0.02 * gros * (1 - c.r) + 0.007 * petit * (1 - d.r) + 0.004 * fin + 0.0015 * g;
      const l = 78 + 16 * (fin - 0.5) + 18 * (g - 0.5) + gros * (12 + 30 * (t1 - 0.62) / 0.38) + petit * (5 + 20 * (t2 - 0.5)) - boue * 8;
      return [l * 1.03, l, l * 0.95, h];
    }, 1);
  });
}

// Bille écorcée : un tour de fût (u) sur 2,4 m de long (v). Fentes de séchage dans le fil, nœuds et leur œil, restes de
// liber (écorce intérieure) en lanières, boue frottée.
const TEINTES_BILLE = [0xb09c80, 0xa39079, 0xb8a588, 0x9a8d7c];
let FUT = null;
export const LONG_FUT = 2.4;
export function fut(k = 0) {
  k = Math.floor(k) % TEINTES_BILLE.length;
  return matiere(`bille-fut-${k}`, { color: TEINTES_BILLE[k], roughness: 0.9 }, 'wood', { tint: 0.1, grain: 0 }, () => {
    const noeuds = Array.from({ length: 13 }, (_, i) => [hache(i, 1), hache(i, 2), 0.012 + 0.014 * hache(i, 3)]);
    FUT ??= cartes(1024, 1.2, (u, v) => {
      let dev = 0, oeil = 0, halo = 0;
      for (const [nu, nv, r] of noeuds) {
        let du = u - nu, dv = (v - nv) * 3; du -= Math.round(du); if (Math.abs(dv) > 1.5) dv -= Math.sign(dv) * 3;
        const d = Math.hypot(du, dv);
        if (d < r * 6) { const f = Math.exp(-((d / (r * 1.7)) ** 2)); dev += du * f * 0.9; oeil = Math.max(oeil, 1 - rampe(r * 0.55, r * 0.95, d)); halo = Math.max(halo, 1 - rampe(r, r * 2.6, d)); }
      }
      const uu = u - dev + (somme(u, v, 3, 41, 3) - 0.5) * 0.02;
      const fil = bruit(uu, v, 110, 3, 7), fil2 = bruit(uu, v, 48, 9, 4), gr = somme(u, v, 4, 17, 4);
      // Fentes : fines, longues, interrompues.
      const l1 = Math.abs(bruit(uu, v, 26, 23, 3) - 0.5), ou = rampe(0.52, 0.7, bruit(u, v, 13, 29, 5));
      const fente = (1 - rampe(0, 0.035, l1)) * ou;
      const liber = rampe(0.6, 0.66, bruit(uu, v, 17, 37, 5) * 0.6 + fil2 * 0.25 + gr * 0.2) ;
      const boue = rampe(0.5, 0.72, somme(u, v, 6, 51, 5)) * 0.4;
      let c = [255, 255, 255];
      const mel = (t, r, g, b) => { c = [c[0] + (r - c[0]) * t, c[1] + (g - c[1]) * t, c[2] + (b - c[2]) * t]; };
      mel(0.3 * (1 - fil) + 0.16 * (1 - fil2), 150, 128, 104);
      mel(liber * 0.42, 122, 96, 76); mel(halo * 0.45, 140, 100, 66); mel(oeil * 0.8, 84, 56, 38);
      mel(boue, 136, 134, 132); mel(fente * 0.85, 48, 38, 30);
      return [...c, 0.0014 * fil + 0.0012 * fil2 - 0.006 * fente + 0.0022 * liber + 0.004 * halo - 0.002 * oeil];
    }, 1);
    return FUT;
  });
}
// Bout de bille scié : cernes autour du cœur, fentes en étoile, aubier plus clair, grisaille et boue.
let BOUT = null;
export function boutBille(k = 0) {
  k = Math.floor(k) % TEINTES_BILLE.length;
  return matiere(`bille-bout-${k}`, { color: [0xbda686, 0xab957a, 0xc6b08e, 0xa39684][k], roughness: 0.92 }, 'wood', { tint: 0.08, grain: 0 }, () => {
    BOUT ??= cartes(512, 0.27, (u, v) => {
      const x = u - 0.5 + 0.03, y = v - 0.5 - 0.02, r = Math.hypot(x, y) * (1 + 0.1 * (somme(u, v, 4, 5, 3) - 0.5)), a = Math.atan2(y, x) / (2 * Math.PI) + 0.5;
      const ce = (r * 46 + 1.4 * bruit(u, v, 5, 8)) % 1, cerne = rampe(0.45, 0.9, ce) * (1 - rampe(0.92, 1, ce));
      const n = 7, id = Math.floor(a * n), h = hache(id, 77), ecart = Math.abs(a * n - id - 0.3 - 0.4 * h + 0.12 * (bruit(u, v, 14, 3) - 0.5)) / n * 2 * Math.PI * r;
      const lon = 0.16 + 0.3 * hache(id, 78), fente = r < lon ? 1 - rampe(0.001, 0.0035 + 0.012 * rampe(0, 0.4, r) * h, ecart) : 0;
      const scie = bruit(u * 0.94 + v * 0.34, v, 6, 12, 120), g = bruit(u, v, 128, 9);
      const coeur = 1 - rampe(0.17, 0.27, r), boue = rampe(0.46, 0.7, somme(u, v, 5, 31, 5)) * 0.5;
      let c = [255, 255, 255];
      const mel = (t, p, q, w) => { c = [c[0] + (p - c[0]) * t, c[1] + (q - c[1]) * t, c[2] + (w - c[2]) * t]; };
      mel(cerne * 0.42, 150, 108, 70); mel(coeur * 0.2, 176, 120, 78); mel(0.2 * scie + 0.12 * g, 150, 136, 120); mel(boue, 128, 126, 124);
      mel(rampe(0.44, 0.5, r) * 0.6, 100, 78, 58); mel(fente * 0.9, 40, 30, 24);
      return [...c, 0.0012 * scie - 0.004 * fente];
    }, 1);
    return BOUT;
  });
}

// Tôle d'aluminium ou galvanisée en service : grain de laminage, éraflures courtes, ternissures, coulures de boue séchée.
// Image à multiplier par la couleur du métal ; coordonnées par uvPosition(geo, 1.2, …).
let USEE = null;
function carteTole() {
  USEE ??= cartes(1024, 1.2, (u, v) => {
    const lam = bruit(u, v, 5, 3, 120) * 0.5 + bruit(u, v, 3, 8, 64) * 0.5, g = bruit(u, v, 128, 4);
    const terne = somme(u, v, 5, 11, 5), sale = rampe(0.52, 0.74, somme(u, v, 7, 27, 5) * 0.8 + g * 0.2), fine = rampe(0.8, 0.95, bruit(u, v, 128, 31)) * rampe(0.4, 0.6, somme(u, v, 9, 6, 3));
    // Éraflures : lignes de niveau d'un bruit étiré, seulement par endroits.
    const er = (p, q, gr, s) => (1 - rampe(0, 0.03, Math.abs(bruit(u + v * s, v, p, gr, q) - 0.5))) * rampe(0.62, 0.72, bruit(u, v, 11, gr + 3, 13));
    const ray = Math.max(er(34, 4, 15, 1), er(6, 30, 19, 0));
    let l = 226 + 18 * (lam - 0.5) + 44 * (terne - 0.5) + 10 * (g - 0.5) + 26 * ray, b = 0.3 * sale + 0.35 * fine;
    l = Math.min(255, l);
    return [l + (150 - l) * b, l + (147 - l) * b, l + (142 - l) * b, 0.0004 * lam + 0.0003 * sale];
  }, 0);
  return USEE;
}
/** Métal gris clair, terni et un peu sale : aluminium 6061 nu, acier galvanisé. nom : celui de la matière remplacée. */
export function metalTerni(nom = 'zinc', couleur = 0xb9bdbf, { rugosite = 0.55, metal = 0.55, image = true } = {}) {
  const cle = `metal-${nom}-${couleur}-${image}`;
  let m = CACHE.get(cle);
  if (!m) {
    m = withFinish(new THREE.MeshStandardMaterial({ color: couleur, metalness: metal, roughness: rugosite, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(image && NAVIGATEUR ? carteTole() : {}) }), 'cast', { fine: 0.02, wave: 0.006, tint: 0.05, env: 1.25 });
    m.name = nom;
    CACHE.set(cle, m);
  }
  return m;
}
let PANNEAU = null;
/** Plastique ou panneau peint blanc : éraflures grises, points de boue, voile sale. */
export function panneauSale(nom, couleur, params = {}) {
  return matiere(nom, { color: couleur, roughness: 0.5, ...params }, 'plastic', {}, () => {
    PANNEAU ??= cartes(1024, 0.6, (u, v) => {
      const er = (p, q, gr, s) => (1 - rampe(0, 0.022, Math.abs(bruit(u + v * s, v, p, gr, q) - 0.5))) * rampe(0.6, 0.7, bruit(u, v, 9, gr + 3, 8));
      const ray = Math.max(er(26, 3, 15, 1), er(4, 24, 19, 0), er(17, 4, 44, -1)), g = bruit(u, v, 128, 4);
      const voile = rampe(0.4, 0.75, somme(u, v, 4, 27, 6)), pts = rampe(0.93, 0.99, bruit(u, v, 116, 31)) * rampe(0.5, 0.7, somme(u, v, 5, 6, 4));
      const t = Math.min(1, 0.24 * voile * (0.8 + 0.4 * g) + 0.24 * ray * (0.3 + 0.7 * g) + 0.4 * pts);
      return [255 + (112 - 255) * t, 255 + (108 - 255) * t, 255 + (102 - 255) * t, 0];
    }, 0);
    return PANNEAU;
  });
}
// Contreplaqué : placage déroulé (flammes larges et irrégulières, fil le long de u), quelques nœuds, mains sales et boue
// frottée ; tranche rayée de plis.
let PLI = null, TRANCHE = null;
export const TUILE_PLI = 1.6;
export function contreplaque(tranche = false) {
  return matiere(tranche ? 'woodPlaned-tranche' : 'woodPlaned', { color: tranche ? 0xb39b78 : 0xc4ad89, roughness: 0.82 }, 'wood', { tint: 0.06, grain: 0 }, () => {
    if (tranche) return (TRANCHE ??= cartes(256, 0.1, (u, v) => { const k = Math.floor(v * 40), l = (k % 2 ? 176 : 250) - 34 * bruit(u, v, 40, 5, 40); return [l, l * 0.96, l * 0.9, 0]; }, 0));
    const noeuds = Array.from({ length: 6 }, (_, i) => [hache(i, 21), hache(i, 22), 0.006 + 0.007 * hache(i, 23)]);
    return (PLI ??= cartes(1024, TUILE_PLI, (u, v) => {
      let dev = 0, oeil = 0;
      for (const [nu, nv, r] of noeuds) {
        let du = u - nu, dv = v - nv; du -= Math.round(du); dv -= Math.round(dv);
        const d = Math.hypot(du * 0.35, dv);
        if (d < r * 7) { dev += dv * Math.exp(-((d / (r * 2)) ** 2)) * 0.8; oeil = Math.max(oeil, 1 - rampe(r * 0.5, r, Math.hypot(du * 0.8, dv))); }
      }
      const h = (v - dev) * 1 + 0.055 * (somme(u, v, 2, 61, 2) - 0.5) + 0.02 * (bruit(u, v, 5, 67, 9) - 0.5);
      // Placage : lignes de niveau d'un bruit très étiré (flammes), fibres courtes.
      const f = bruit(u * 1, h - Math.floor(h), 2, 71, 9) * 7 + h * 14, c1 = f - Math.floor(f), fl = rampe(0.35, 0.85, c1) * (1 - rampe(0.9, 1, c1));
      const fib = bruit(u, v, 24, 73, 128), fib2 = bruit(u, v, 60, 79, 128), gr = somme(u, v, 4, 83, 4);
      const sale = rampe(0.46, 0.76, somme(u, v, 5, 89, 6)) * 0.34, pts = rampe(0.95, 1, bruit(u, v, 128, 97)) * 0.3;
      let c = [255, 255, 255];
      const mel = (t, p, q, w) => { c = [c[0] + (p - c[0]) * t, c[1] + (q - c[1]) * t, c[2] + (w - c[2]) * t]; };
      mel(fl * (0.2 + 0.25 * gr), 186, 138, 92); mel(0.14 * fib + 0.1 * fib2, 160, 130, 100); mel(oeil * 0.75, 104, 70, 44); mel(sale + pts, 124, 118, 110);
      return [...c, 0];
    }, 0));
  });
}

const ORIGINE = new THREE.Object3D();
/**
 * Pièce neuve et un peu sale (poussière de roc sur les dessus, boue dans le bas) : usure de la visionneuse, sur les
 * seules matières sans image. L'objet est à sa place dans le modèle (Y vers le haut) ; solY : hauteur du sol (m).
 */
const TERNES = new Map();
/** Peinture de la bibliothèque ternie (couleur moins vive, moins de vernis) : clone, la matière commune ne change pas. */
function terne(m, hex) {
  const cle = `${m.uuid}|${hex}`;
  let t = TERNES.get(cle);
  if (!t) {
    t = m.clone(); t.name = m.name; t.color.setHex(hex); t.roughness = Math.max(m.roughness, 0.6);
    if ('clearcoat' in t) t.clearcoat = 0.12;
    if (m.userData.fin) withFinish(t, typeof m.userData.fin === 'string' ? m.userData.fin : 'paint', typeof m.userData.fin === 'object' ? m.userData.fin : undefined);
    TERNES.set(cle, t);
  }
  return t;
}

/** teintes : { nom de la matière : couleur ternie }. */
export function salir(objet, { poussiere = 0.25, solY = 0, graisse = 0.12, teintes = null } = {}) {
  if (teintes) objet.traverse((o) => { if (o.isMesh && teintes[o.material?.name] != null) o.material = terne(o.material, teintes[o.material.name]); });
  usureCubex(objet, { neuve: true, poussiere, solY, graisse, reference: ORIGINE });
  return objet;
}
