// Blocs de bois pour boîte à carottes TIME 92-1500 refaits à neuf : 2 × 3/4 × 3/4 po (cotes publiées), les dix blocs que la
// photo montre à côté du sac (P01), vierges : quatre debout derrière ; devant, six couchés sur deux rangs de trois, bouts vers
// nous, le rang du dessous un peu avancé. Le sac n'est pas modélisé, à la demande du client.
// Bois résineux clair scié, comme sur la photo : cernes fins, un bloc à flamme, un à nœud dans le coin, bleui le long de
// quelques arêtes, bouts rugueux et arrachés. Chaque bloc est débité dans le volume d'un tronc : les mêmes cernes se suivent
// des côtés aux bouts. Millimètres ; repère du bloc : y le long du fil ; scène : x à droite, y vers le haut, z vers l'avant.
import * as THREE from 'three';
import { NAVIGATEUR, suite, bruit, nuage, rampe, toile, texture, peindre, matiere, essence } from '../_racks/bois.js';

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
  { cerne: 1.5, coeur: 95, angle: 0.18, pale: [226, 203, 164], ete: [190, 146, 98] },
  { cerne: 2.6, coeur: 58, angle: 1.45, pale: [226, 210, 180], ete: [206, 168, 118], flamme: true },
  { cerne: 1.35, coeur: 120, angle: 3.02, pale: [232, 209, 168], ete: [192, 144, 94], bleu: 0.35 },
  { cerne: 1.6, coeur: 80, angle: -0.35, pale: [214, 188, 150], ete: [178, 136, 92], bleu: 0.3, eclat: 1 },
  { cerne: 2.1, coeur: 62, angle: 0.3, pale: [240, 218, 174], ete: [208, 164, 108], bleu: 0.75 },
  { cerne: 2.0, coeur: 70, angle: 0.06, pale: [244, 216, 162], ete: [216, 160, 96], bleu: 0.45, coin: true },
  { cerne: 1.7, coeur: 105, angle: 3.3, pale: [243, 221, 178], ete: [214, 172, 116], bleu: 0.2 },
  { cerne: 1.5, coeur: 88, angle: 0.7, pale: [238, 214, 168], ete: [200, 154, 100] },
  { cerne: 1.9, coeur: 64, angle: 2.4, pale: [234, 210, 168], ete: [202, 158, 106], bleu: 0.3 },
  { cerne: 1.45, coeur: 110, angle: -0.8, pale: [241, 216, 170], ete: [204, 158, 104] },
];
const PX = 8.5, FL = Math.round(COTE * PX), FH = Math.round(LONG * PX), AW = 4 * FL + 20, AH = FH + FL + 10; // atlas : quatre côtés, deux bouts dessous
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
/** Relief d'un bout scié (0 à 1) : passes de lame obliques et inégales, fibres arrachées par touffes, trous. */
function scie(i, bout, x, z) {
  const a = -0.5 + 0.5 * bruit(i * 3.7, bout + 5), [u, v0] = tourne(x, z, a), v = v0 + 1.6 * (bruit(u * 0.22 + i, v0 * 0.3) - 0.5) + 0.008 * u * u;
  const [p, q] = tourne(x, z, a + 0.33), [r, s] = tourne(x, z, a - 0.6);
  const passe = 0.42 * bruit(v * 1.35 + i * 7, u * 0.07) + 0.33 * bruit(q * 3.3 + 9, p * 0.24 + i) + 0.25 * bruit(s * 5.3 + 30, r * 0.6 + i);
  const touffe = rampe(0.45, 0.75, nuage(x * 0.33 + i * 3 + 20, z * 0.33 + bout * 7 + 20, 3)), trou = rampe(0.66, 0.95, bruit(p * 0.9 + 50, q * 3.7 + i * 5));
  return Math.min(1, Math.max(0, 0.1 + 0.95 * passe * (0.85 + 0.25 * touffe) + 0.2 * (bruit(p * 6.1, q * 7.7 + i) - 0.5) - 0.25 * trou));
}
function cartes(i) {
  const c = toile(AW, AH), h = toile(AW, AH), x = c.getContext('2d'), y = h.getContext('2d'), D = DEBIT[i], E = essence(i + 7, { printemps: 0.35, onde: 0.45, pas: 0.012, ...D });
  x.fillStyle = '#d8bd92'; x.fillRect(0, 0, AW, AH); y.fillStyle = '#808080'; y.fillRect(0, 0, AW, AH);
  FACES.forEach((f, k) => {
    const relief = new Float32Array(f.d[0] * f.d[1]);
    let q = 0;
    peindre(x, f.o[0], f.o[1], f.d[0], f.d[1], (s, w) => {
      const [X, Y, Z] = f.p(s, 1 - w), o = E(X, Z, Y, !!f.bout), b = Math.min(s, 1 - s) * COTE;
      const mel = (t, col) => { for (let j = 0; j < 3; j++) o[j] += (col[j] - o[j]) * t; };
      // Bleui : le champignon suit les fibres, en traits gris fins serrés contre une arête du bloc.
      if (D.bleu) {
        const d = Math.hypot(X - H * (i % 2 ? 1 : -1), Z - H), fil = bruit(X * 3.1 + Z * 2.3 + i * 9, Y * 0.055), fin = bruit(X * 7.3 + Z * 6.1, Y * 0.12 + i);
        mel(D.bleu * 0.8 * rampe(0.42, 0.78, fil * 0.6 + fin * 0.4) * Math.exp(-((d / (3 + 6 * bruit(Y * 0.06 + i * 5, 3))) ** 2)), [128, 129, 124]);
      }
      // Veine rousse : large au bout, qui s'effile en suivant le fil, bords fondus dans les cernes.
      if (D.flamme) { const cx = -2.5 + 3 * (bruit(Y * 0.035, 7) - 0.5) + 0.6 * bruit(Y * 0.3, 2), l = 1.1 + 1.6 * bruit(Y * 0.05 + 3, 11), r = Math.abs(X - cx + 0.12 * Z) / l; mel(0.6 * Math.exp(-r * r) * (0.55 + 0.6 * bruit(X * 4.2 + Z * 3, Y * 0.09)), [200, 142, 74]); }
      // Départ de nœud : deux traits roux en V, dans un coin du bout.
      if (D.coin) {
        const p = Q - Y + 1.4 * (bruit(X * 0.8 + 3, Z * 0.7) - 0.5), z = Math.exp(-((H - Z) / 7)), x0 = X + H, larg = Math.max(0, 1 - p / 11);
        if (p < 13) { const g = 2.7 - 2.3 * larg, dr = 2.7 + 3.1 * larg, d = Math.min(Math.abs(x0 - g), Math.abs(x0 - dr)); mel(z * 0.85 * Math.exp(-((d / 0.55) ** 2)) * rampe(12.5, 9, p), [176, 92, 34]); if (x0 > g && x0 < dr) mel(z * 0.35, [214, 146, 74]); }
      }
      let l;
      if (f.bout) {
        const g = scie(i, f.bout, X, Z), e = Math.min(b, Math.min(w, 1 - w) * COTE);
        // Bois de bout : gris-brun dans les creux, fibres claires en saillie.
        mel(0.5, [176, 156, 130]); l = (0.7 + 0.5 * g) * (0.88 + 0.12 * rampe(0, 0.7, e)); relief[q++] = g;
      } else {
        const m = Math.min(w, 1 - w) * LONG;
        l = 0.94 + 0.06 * rampe(0, 0.35, b) + 0.035 * (bruit(X * 5.1 + Z * 4.7 + i, Y * 0.2) - 0.5); relief[q++] = 0.5 + 0.05 * (bruit(X * 5.6 + Z * 5.6 + i * 3, Y * 0.14) - 0.5);
        // Poussière frottée, très légère ; plus grise dans les fibres ouvertes, près des bouts.
        mel(0.16 * rampe(0.4, 0.8, bruit(X * 2.2 + Z * 2.7, Y * 0.045 + i * 3)) + 0.22 * Math.exp(-m / 0.9), [150, 140, 122]);
      }
      return o.map((v) => Math.min(255, v * l));
    });
    q = 0;
    peindre(y, f.o[0], f.o[1], f.d[0], f.d[1], () => { const v = 255 * relief[q++]; return [v, v, v]; });
  });
  return { map: texture(c), bumpMap: texture(h, false) };
}

/** Bloc : faces en grille, arêtes cassées irrégulières, bouts sciés un peu creusés et éclatés sur les rives. */
function bloc(i) {
  const P = [], U = [], I = [], r = suite(i + 1), demi = [H, Q, H], biais = [r(-0.012, 0.012), r(-0.012, 0.012)], eclat = DEBIT[i].eclat ? 2.6 : 0.95;
  const casser = (q) => {
    const bout = Math.abs(q[1]) > Q - 2.5, h = bruit(q[0] * 0.9 + 40 + i * 9, q[1] * 0.35 + q[2] * 0.9 + 40);
    const e = 0.1 + 0.22 * h * h + (bout ? eclat * Math.max(0, 0.55 * bruit(q[0] * 1.1 + i * 31 + 60, q[2] * 1.1 + 60 + Math.sign(q[1]) * 9) + 0.45 * bruit(q[0] * 2.9 + i * 7 + 60, q[2] * 2.9 + 60) - 0.38) : 0);
    const c = q.map((v, k) => Math.max(-demi[k] + e, Math.min(demi[k] - e, v))), d = q.map((v, k) => v - c[k]), l = Math.hypot(...d) || 1, o = c.map((v, k) => v + (d[k] / l) * e);
    if (Math.abs(o[1]) > Q - 1) o[1] += Math.sign(o[1]) * (biais[o[1] > 0 ? 0 : 1] * o[0] * (o[1] > 0 ? 1 : 0) - 0.38 * (1 - scie(i, Math.sign(q[1]), q[0], q[2])));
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
  return new THREE.Mesh(g, matiere(`bois-bloc-${i}`, { color: NAVIGATEUR ? 0xffffff : 0xdcc090, roughness: 0.86, metalness: 0, bumpScale: 0.75, ...c }, 'wood', { grain: 0, tint: 0, fine: 0.02, wave: 0, tache: 0, large: 0, craie: 0 }));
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
