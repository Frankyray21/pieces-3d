// Blocs de bois pour boîte à carottes TIME 92-1500 refaits à neuf : 2 × 3/4 × 3/4 po (cotes publiées), les dix blocs que la
// photo montre à côté du sac (P01), vierges : quatre debout derrière ; devant, six couchés sur deux rangs de trois, bouts vers
// nous, le rang du dessous un peu avancé. Le sac n'est pas modélisé, à la demande du client.
// Bois résineux clair scié, comme sur la photo : cernes fins, un bloc à flamme, un à nœud dans le coin, bleui le long de
// quelques arêtes, bouts sciés, un seul éclaté (celui de droite, derrière). Chaque bloc est débité dans le volume d'un tronc : les mêmes cernes se suivent
// des côtés aux bouts. Millimètres ; repère du bloc : y le long du fil ; scène : x à droite, y vers le haut, z vers l'avant.
import * as THREE from 'three';
import { NAVIGATEUR, alea, suite, bruit, rampe, toile, texture, matiere } from '../_racks/bois.js';

const MM = 0.001, LONG = 50.8, COTE = 19.05;
// Places relevées sur la photo : [x, y, z du centre, angle vu de dessus en degrés, couché].
const BAS = COTE / 2, HAUT = 1.5 * COTE + 0.05;
const POSES = [
  [-33, LONG / 2, -11.5, 2], [-12.4, LONG / 2, -14.5, -3], [8, LONG / 2, -18.5, 1.5], [33.8, LONG / 2, -15.3, -22],
  [-21.4, HAUT, 24.4, 11, true], [0.9, HAUT, 23.6, 6.5, true], [23.2, HAUT, 24, 3, true],
  [-22.4, BAS, 28.2, 13, true], [0.6, BAS, 28.6, 7.5, true], [23.3, BAS, 28.8, 2.2, true],
];
// Débit de chaque bloc : largeur des cernes, distance et direction du cœur (0 : cernes debout sur la face avant). bleu : bleui
// le long d'une arête ; flamme : veine rousse ; coin : départ de nœud en V dans un coin ; eclat : bout arraché.
const DEBIT = [
  { cerne: 1.45, coeur: 95, angle: 0.42, pale: [228, 207, 170], ete: [192, 154, 110] },
  { cerne: 1.9, coeur: 58, angle: 0.62, pale: [227, 211, 183], ete: [198, 168, 128], flamme: true },
  { cerne: 1.3, coeur: 120, angle: 2.75, pale: [233, 212, 174], ete: [196, 154, 106], bleu: 0.35 },
  { cerne: 1.5, coeur: 80, angle: -0.5, pale: [216, 191, 154], ete: [180, 142, 100], bleu: 0.3, eclat: 1 },
  { cerne: 1.8, coeur: 62, angle: 0.5, pale: [240, 220, 180], ete: [206, 168, 118], bleu: 0.75 },
  { cerne: 1.7, coeur: 70, angle: 0.33, pale: [243, 218, 169], ete: [213, 165, 108], bleu: 0.45, coin: true },
  { cerne: 1.5, coeur: 105, angle: 3.6, pale: [243, 223, 183], ete: [211, 174, 124], bleu: 0.2 },
  { cerne: 1.4, coeur: 88, angle: 0.75, pale: [238, 216, 173], ete: [200, 159, 110] },
  { cerne: 1.65, coeur: 64, angle: 2.45, pale: [235, 212, 172], ete: [202, 162, 114], bleu: 0.3 },
  { cerne: 1.35, coeur: 110, angle: -0.7, pale: [241, 218, 175], ete: [204, 163, 113] },
];
const PX = 9.5, FL = Math.round(COTE * PX), FH = Math.round(LONG * PX), AW = 4 * FL + 20, AH = FH + FL + 10; // atlas : quatre côtés, deux bouts dessous
const H = COTE / 2, Q = LONG / 2;
// Faces : place dans l'atlas (pixels), point (s, t de 0 à 1, t vers le haut de l'image) et normale.
const FACES = [
  { o: [0, 0], d: [FL, FH], n: [0, 0, 1], p: (s, t) => [-H + s * COTE, -Q + t * LONG, H] },
  { o: [FL + 5, 0], d: [FL, FH], n: [1, 0, 0], p: (s, t) => [H, -Q + t * LONG, H - s * COTE] },
  { o: [2 * FL + 10, 0], d: [FL, FH], n: [0, 0, -1], p: (s, t) => [H - s * COTE, -Q + t * LONG, -H] },
  { o: [3 * FL + 15, 0], d: [FL, FH], n: [-1, 0, 0], p: (s, t) => [-H, -Q + t * LONG, -H + s * COTE] },
  { o: [0, FH + 5], d: [FL, FL], n: [0, 1, 0], bout: 1, p: (s, t) => [-H + s * COTE, Q, H - t * COTE] },
  { o: [FL + 5, FH + 5], d: [FL, FL], n: [0, -1, 0], bout: -1, p: (s, t) => [-H + s * COTE, -Q, -H + t * COTE] },
];

const tourne = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
/** Relief d'un bout scié (0 à 1) : fines passes de lame, toutes du même sens, grain des fibres coupées ; fibres arrachées au bout éclaté. */
function scie(i, bout, x, z) {
  const a = -0.5 + 0.5 * bruit(i * 3.7, bout + 5), [u, v0] = tourne(x, z, a), v = v0 + 1.2 * (bruit(u * 0.16 + i, v0 * 0.2) - 0.5) + 0.01 * u * u;
  const passe = 0.55 * bruit(v * 2.6 + i * 7, u * 0.16) + 0.45 * bruit(v * 6.3 + 30, u * 0.4 + i), grain = bruit(x * 6.7 + i * 9, z * 6.7 + bout * 3), gros = bruit(x * 0.5 + i * 3 + 20, z * 0.5 + bout * 7 + 20);
  const r = 0.18 + (0.3 + 0.35 * gros) * passe + 0.34 * grain;
  return DEBIT[i].eclat ? Math.max(0, r - 0.35 * rampe(0.55, 0.9, bruit(u * 0.9 + 50, v * 3.1 + i * 5))) : r;
}
/** Cernes d'un tronc le long du rayon, précalculées : montée douce du bois d'été, puis arrêt net avant le printemps suivant. */
const PASR = 0.02;
function cernes(D, g, r0, r1) {
  const L = new Float32Array(Math.ceil((r1 - r0) / PASR) + 2);
  for (let k = 0; k < L.length; k++) {
    const r = r0 + k * PASR, t = r / D.cerne + 0.9 * bruit((r / D.cerne) * 0.6 + 7, g * 13.7), c = Math.floor(t), f = t - c, large = 0.3 + 0.3 * alea(c, g + 3);
    L[k] = rampe(1 - large - 0.2, 0.9, f) * (1 - rampe(0.92, 1, f)) * (0.55 + 0.45 * alea(c, g));
  }
  return L;
}
function cartes(i) {
  const c = toile(AW, AH), h = toile(AW, AH), x = c.getContext('2d'), y = h.getContext('2d'), D = DEBIT[i], g0 = i + 7, o = g0 * 13.7;
  const cx = Math.cos(D.angle) * D.coeur, cz = Math.sin(D.angle) * D.coeur, r0 = D.coeur - 18, LUT = cernes(D, g0, r0, D.coeur + 18), dernier = LUT.length - 1;
  const [p0, p1, p2] = D.pale, [d0, d1, d2] = D.ete.map((v, k) => v - D.pale[k]);
  x.fillStyle = '#d8bd92'; x.fillRect(0, 0, AW, AH); y.fillStyle = '#808080'; y.fillRect(0, 0, AW, AH);
  let R = 0, G = 0, B = 0;
  const mel = (t, a, b, e) => { R += (a - R) * t; G += (b - G) * t; B += (e - B) * t; };
  for (const f of FACES) {
    const [w, l] = f.d, im = x.createImageData(w, l), jm = y.createImageData(w, l), P = im.data, Q2 = jm.data;
    const [ax, ay, az] = f.p(0, 0), [ux, uy, uz] = f.p(1, 0).map((v, q) => v - f.p(0, 0)[q]), [vx, vy, vz] = f.p(0, 1).map((v, q) => v - f.p(0, 0)[q]);
    let bx = 0, bz = 0, yb = NaN;
    for (let j = 0, n = 0; j < l; j++) for (let k = 0; k < w; k++, n += 4) {
      const s = (k + 0.5) / w, t = 1 - (j + 0.5) / l, X = ax + ux * s + vx * t, Y = ay + uy * s + vy * t, Z = az + uz * s + vz * t;
      // Le tronc n'est pas droit : le cœur se promène un peu le long du fil.
      if (Y !== yb) { yb = Y; bx = 2.2 * (bruit(Y * 0.022 + o, 3) - 0.5) - cx; bz = 2.2 * (bruit(Y * 0.022 + o, 9) - 0.5) - cz; }
      const dx = X + bx, dz = Z + bz;
      const fil = X + 1.37 * Z, r = Math.sqrt(dx * dx + dz * dz) + 0.22 * (bruit(fil * 0.7 + o, Y * 0.11) - 0.5);
      const e = LUT[Math.max(0, Math.min(dernier, ((r - r0) / PASR) | 0))], b = Math.min(s, 1 - s) * COTE;
      R = p0 + d0 * e; G = p1 + d1 * e; B = p2 + d2 * e;
      let lum, rel;
      if (f.bout) {
        rel = scie(i, f.bout, X, Z);
        // Bois de bout : à peine plus sourd que les côtés, cernes encore lisibles sous le grain de la scie.
        mel(D.eclat ? 0.36 : 0.3, 196, 176, 148);
        lum = (0.87 + 0.23 * rel) * (0.92 + 0.08 * rampe(0, 0.5, Math.min(b, Math.min(t, 1 - t) * COTE)));
      } else {
        // Fibres : traits de quelques millimètres, larges d'un dixième, décalés d'une fibre à l'autre.
        const k1 = fil * 8.3 + o, a1 = bruit(k1, Y * 0.42 + 40 * bruit(k1 * 0.31, o)), a2 = bruit(fil * 3.1 + o, Y * 0.09 + 20 * bruit(fil * 1.1, o + 9)), m = Math.min(t, 1 - t) * LONG;
        rel = 0.47 + 0.06 * a1;
        lum = (1 + 0.13 * (a1 - 0.5) + 0.09 * (a2 - 0.5) - 0.12 * rampe(0.78, 0.95, a1)) * (0.95 + 0.05 * rampe(0, 0.3, b));
        mel(0.12 * rampe(0.4, 0.8, a2) + (m < 3 ? 0.18 * Math.exp(-m / 0.6) : 0), 150, 140, 122);
      }
      // Bleui : le champignon suit les fibres, en traits gris fins serrés contre une arête du bloc.
      if (D.bleu) {
        const u = X - H * (i % 2 ? 1 : -1), v = Z - H, d2b = u * u + v * v;
        if (d2b < 330) { const q = 3 + 6 * bruit(Y * 0.06 + i * 5, 3); mel(D.bleu * 0.8 * rampe(0.42, 0.78, bruit(X * 3.1 + Z * 2.3 + i * 9, Y * 0.055) * 0.6 + bruit(X * 7.3 + Z * 6.1, Y * 0.12 + i) * 0.4) * Math.exp(-d2b / (q * q)), 128, 129, 124); }
      }
      // Veine rousse, sur la face avant seulement : filets serrés entre les cernes, qui s'effilent en suivant le fil.
      if (D.flamme && Z > 2) {
        const q = (X + 2.5 - 3 * (bruit(Y * 0.035, 7) - 0.5)) / (1 + 1.5 * bruit(Y * 0.05 + 3, 11));
        if (q * q < 6) mel(0.62 * Math.exp(-q * q) * rampe(0.3, 0.6, bruit(fil * 3.7, Y * 0.07)) * rampe(2, 8, Z), 193, 144, 86);
      }
      // Départ de nœud : deux traits roux en V, dans un coin du bout.
      if (D.coin && Q - Y < 14) {
        const p = Q - Y + 1.4 * (bruit(X * 0.8 + 3, Z * 0.7) - 0.5), z = Math.exp(-((H - Z) / 7)), a = X + H, larg = Math.max(0, 1 - p / 11);
        if (p < 13) { const ga = 2.7 - 2.3 * larg, dr = 2.7 + 3.1 * larg, d = Math.min(Math.abs(a - ga), Math.abs(a - dr)); mel(z * 0.85 * Math.exp(-((d / 0.45) ** 2)) * rampe(12.5, 9, p), 170, 98, 44); if (a > ga && a < dr) mel(z * 0.3, 210, 152, 90); }
      }
      P[n] = R * lum; P[n + 1] = G * lum; P[n + 2] = B * lum; P[n + 3] = 255;
      Q2[n] = Q2[n + 1] = Q2[n + 2] = 255 * rel; Q2[n + 3] = 255;
    }
    x.putImageData(im, f.o[0], f.o[1]); y.putImageData(jm, f.o[0], f.o[1]);
  }
  return { map: texture(c), bumpMap: texture(h, false) };
}

/** Bloc : faces en grille, arêtes cassées irrégulières, bouts sciés un peu creusés et éclatés sur les rives. */
function bloc(i) {
  const P = [], U = [], I = [], r = suite(i + 1), demi = [H, Q, H], biais = [r(-0.012, 0.012), r(-0.012, 0.012)], eclat = DEBIT[i].eclat ? 2.6 : 0.14, creux = DEBIT[i].eclat ? 0.38 : 0.1; // un seul bloc éclaté sur la photo ; les autres : arêtes de scie nettes
  const casser = (q) => {
    const bout = Math.abs(q[1]) > Q - 2.5, h = bruit(q[0] * 0.9 + 40 + i * 9, q[1] * 0.35 + q[2] * 0.9 + 40);
    const e = 0.1 + (DEBIT[i].eclat ? 0.22 : 0.1) * h * h + (bout ? eclat * Math.max(0, 0.55 * bruit(q[0] * 1.1 + i * 31 + 60, q[2] * 1.1 + 60 + Math.sign(q[1]) * 9) + 0.45 * bruit(q[0] * 2.9 + i * 7 + 60, q[2] * 2.9 + 60) - 0.38) : 0);
    const c = q.map((v, k) => Math.max(-demi[k] + e, Math.min(demi[k] - e, v))), d = q.map((v, k) => v - c[k]), l = Math.hypot(...d) || 1, o = c.map((v, k) => v + (d[k] / l) * e);
    if (Math.abs(o[1]) > Q - 1) o[1] += Math.sign(o[1]) * (biais[o[1] > 0 ? 0 : 1] * o[0] * (o[1] > 0 ? 1 : 0) - creux * (1 - scie(i, Math.sign(q[1]), q[0], q[2])));
    return o;
  };
  const pas = (n, bord) => [0, bord, 2 * bord, ...Array.from({ length: n - 1 }, (_, k) => (k + 1) / n), 1 - 2 * bord, 1 - bord, 1];
  for (const f of FACES) {
    const S = pas(28, 0.012), T = f.bout ? S : pas(22, 0.007), b0 = P.length / 3;
    for (const t of T) for (const s of S) { P.push(...casser(f.p(s, t)).map((v) => v * MM)); U.push((f.o[0] + 0.5 + s * (f.d[0] - 1)) / AW, 1 - (f.o[1] + 0.5 + (1 - t) * (f.d[1] - 1)) / AH); }
    for (let j = 0; j < T.length - 1; j++) for (let k = 0; k < S.length - 1; k++) { const q = b0 + j * S.length + k, w = q + S.length; I.push(q, q + 1, w + 1, q, w + 1, w); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  souder(g);
  g.userData.edgeAngle = 80;
  const c = NAVIGATEUR ? cartes(i) : {};
  return new THREE.Mesh(g, matiere(`bois-bloc-${i}`, { color: NAVIGATEUR ? 0xffffff : 0xdcc090, roughness: 0.86, metalness: 0, bumpScale: 0.5, ...c }, 'wood', { grain: 0, tint: 0, fine: 0.02, wave: 0, tache: 0, large: 0, craie: 0 }));
}
/** Normales lissées d'une face à l'autre (mêmes points le long des arêtes cassées). */
function souder(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), cle = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e6)).join();
  for (let i = 0; i < p.count; i++) { const k = cle(i), s = m.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); m.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = m.get(cle(i)), l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
}

export function P01(api) {
  POSES.forEach(([x, y, z, a, couche], i) => {
    const g = new THREE.Group(), o = bloc(i);
    // Couché : le bout haut du bloc part vers le fond ; sa face avant devient le dessus.
    if (couche) o.rotation.x = -Math.PI / 2;
    g.add(o);
    g.position.set(x * MM, y * MM, z * MM);
    g.rotation.y = (a * Math.PI) / 180;
    api.part('1', g, [x * 0.9 * MM, couche ? (y > 20 ? 0.03 : 0) : 0.012, (couche ? 0.03 : -0.02)], { noLabel: i !== 5 });
  });
  return { view: { dir: [-0.1, 0.62, 0.77] } };
}

export const refonte = { date: '2026-12-22', sources: 'page du produit TIME 92-1500 (P01), fiche de cotes (P02) ; disposition relevée sur la photo' };
export default { P01 };
