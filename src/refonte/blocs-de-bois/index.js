// Blocs de bois pour boîte à carottes TIME 92-1500 refaits à neuf : 2 × 3/4 × 3/4 po (cotes publiées), les sept blocs de la
// fiche (P02), debout, vierges. Le sac n'est pas modélisé, à la demande du client.
// Bois résineux clair scié, comme sur la photo (P01) : cernes fins, un bloc à flamme large, un à nœud dans le coin, bleui
// et résine par endroits, bouts rugueux aux traits de scie obliques. Chaque bloc est débité dans le volume d'un tronc : les
// mêmes cernes se suivent des côtés aux bouts. Millimètres ; x à droite, y vers le haut (fil du bois), z vers l'avant.
import * as THREE from 'three';
import { NAVIGATEUR, suite, bruit, nuage, rampe, toile, texture, peindre, matiere, essence } from '../_racks/bois.js';

const MM = 0.001, LONG = 50.8, COTE = 19.05;
// Places de la fiche P02 (centre x, z ; angle en degrés).
const POSES = [[-30.3, -10.2, 2], [-9.9, -10.6, -3], [10.4, -11.4, 1.5], [34.6, -14.4, 25], [-13, 11.6, -2], [7.4, 12.2, 3], [27.7, 11.4, -1.5]];
// Débit de chaque bloc : largeur des cernes, distance et direction du cœur (0 : cernes debout sur la face avant).
const DEBIT = [
  { cerne: 1.45, coeur: 95, angle: 0.18, pale: [234, 209, 168], ete: [202, 165, 118] },
  { cerne: 3.4, coeur: 30, angle: 1.72, pale: [232, 213, 181], ete: [211, 172, 117] },
  { cerne: 1.3, coeur: 120, angle: 3.02, pale: [241, 217, 174], ete: [207, 166, 115] },
  { cerne: 1.7, coeur: 80, angle: -0.35, pale: [224, 198, 158], ete: [190, 152, 108], bleui: 0.35 },
  { cerne: 2.0, coeur: 62, angle: 0.42, pale: [244, 219, 172], ete: [212, 171, 116], bleui: 0.8 },
  { cerne: 1.75, coeur: 70, angle: 0.02, pale: [248, 220, 166], ete: [220, 171, 106], noeud: { z: 21, a: Math.PI - 0.1, r: 2.4, de: 72 } },
  { cerne: 1.55, coeur: 105, angle: 3.3, pale: [247, 223, 178], ete: [215, 174, 119], bleui: 0.3 },
];
const PX = 10, FL = Math.round(COTE * PX), FH = Math.round(LONG * PX), AW = 4 * FL + 20, AH = FH + FL + 10; // atlas : quatre côtés, deux bouts dessous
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

/** Relief et teinte des traits de scie d'un bout : arcs de lame obliques et fibres arrachées. */
function scie(i, bout, x, z) {
  const a = -0.55 + 0.35 * bruit(i * 3.7, bout + 5), u = x * Math.cos(a) + z * Math.sin(a), v = z * Math.cos(a) - x * Math.sin(a) + 0.006 * u * u;
  return 0.5 * bruit(v * 2.1 + i * 7, u * 0.09) + 0.3 * bruit(v * 5.3 + 9, u * 0.22 + i) + 0.2 * bruit(x * 4 + i, z * 4);
}
function cartes(i) {
  const c = toile(AW, AH), h = toile(AW, AH), x = c.getContext('2d'), y = h.getContext('2d'), E = essence(i + 7, { printemps: 0.5, ...DEBIT[i] });
  x.fillStyle = '#d8bd92'; x.fillRect(0, 0, AW, AH); y.fillStyle = '#808080'; y.fillRect(0, 0, AW, AH);
  FACES.forEach((f, k) => {
    const relief = new Float32Array(f.d[0] * f.d[1]);
    let q = 0;
    peindre(x, f.o[0], f.o[1], f.d[0], f.d[1], (s, w) => {
      const [X, Y, Z] = f.p(s, 1 - w), o = E(X, Z, Y, !!f.bout), b = Math.min(s, 1 - s) * COTE, sale = rampe(0.56, 0.8, nuage(X * 0.09 + Z * 0.13 + i * 5, Y * 0.06 + k, 4));
      let l;
      if (f.bout) {
        const g = scie(i, f.bout, X, Z), e = Math.min(b, Math.min(w, 1 - w) * COTE);
        l = (0.66 + 0.5 * g) * (0.9 + 0.1 * rampe(0, 0.9, e)); relief[q++] = g;
        for (let j = 0; j < 3; j++) o[j] += ([190, 170, 142][j] - o[j]) * 0.4;
      } else {
        // Face sciée au ruban : hachures fines en travers du fil, à peine visibles ; rives un peu mâchées.
        const g = bruit(X * 4.6 + Z * 4.6 + i * 3, Y * 0.09 + 30 * bruit((X + Z) * 1.9, i));
        l = 0.995 * (0.93 + 0.07 * rampe(0, 0.5, b)); relief[q++] = 0.42 + 0.16 * g;
        // Bas et haut : poussière prise dans les fibres du bout.
        l *= 0.93 + 0.07 * rampe(0, 1.6, Math.min(w, 1 - w) * LONG);
      }
      const t = 0.24 * sale;
      return o.map((v, j) => Math.min(255, (v + ([150, 138, 120][j] - v) * t) * l));
    });
    q = 0;
    peindre(y, f.o[0], f.o[1], f.d[0], f.d[1], () => { const v = 255 * relief[q++]; return [v, v, v]; });
  });
  return { map: texture(c), bumpMap: texture(h, false) };
}

/** Bloc : faces en grille, arêtes cassées irrégulières, bouts sciés un peu creusés et éclatés sur les rives. */
function bloc(i) {
  const P = [], U = [], I = [], r = suite(i + 1), demi = [H, Q, H], biais = [r(-0.012, 0.012), r(-0.012, 0.012)], eclat = i === 3 ? 1.6 : 0.6;
  const casser = (q) => {
    const bout = Math.abs(q[1]) > Q - 2.5, h = bruit(q[0] * 0.9 + 40 + i * 9, q[1] * 0.35 + q[2] * 0.9 + 40);
    const e = 0.1 + 0.22 * h * h + (bout ? eclat * 0.8 * Math.max(0, bruit(q[0] * 1.7 + i * 31 + 60, q[2] * 1.7 + 60 + Math.sign(q[1]) * 9) - 0.42) : 0);
    const c = q.map((v, k) => Math.max(-demi[k] + e, Math.min(demi[k] - e, v))), d = q.map((v, k) => v - c[k]), l = Math.hypot(...d) || 1, o = c.map((v, k) => v + (d[k] / l) * e);
    if (Math.abs(o[1]) > Q - 1) o[1] += Math.sign(o[1]) * (biais[o[1] > 0 ? 0 : 1] * o[0] * (o[1] > 0 ? 1 : 0) - 0.22 * (1 - scie(i, Math.sign(q[1]), q[0], q[2])));
    return o;
  };
  const pas = (n, bord) => [0, bord, 2 * bord, ...Array.from({ length: n - 1 }, (_, k) => (k + 1) / n), 1 - 2 * bord, 1 - bord, 1];
  for (const f of FACES) {
    const S = pas(14, 0.016), T = f.bout ? S : pas(22, 0.007), b0 = P.length / 3;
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
  return new THREE.Mesh(g, matiere(`bois-bloc-${i}`, { color: NAVIGATEUR ? 0xffffff : 0xdcc090, roughness: 0.82, metalness: 0, bumpScale: 0.8, ...c }, 'wood', { grain: 0, tint: 0.02, fine: 0.05, large: 0, craie: 0 }));
}
/** Normales lissées d'une face à l'autre (mêmes points le long des arêtes cassées). */
function souder(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), cle = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e6)).join();
  for (let i = 0; i < p.count; i++) { const k = cle(i), s = m.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); m.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = m.get(cle(i)), l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
}

export function P01(api) {
  POSES.forEach(([x, z, a], i) => {
    const g = new THREE.Group();
    g.add(bloc(i));
    g.position.set(x * MM, Q * MM, z * MM);
    g.rotation.y = (a * Math.PI) / 180;
    api.part('1', g, [(x - 3.8) * 1.3 * MM, z < 0 ? 0.03 : 0, z * 1.6 * MM], { noLabel: i !== 5 });
  });
  return { view: { dir: [0.38, 0.4, 0.83] } };
}

export const refonte = { date: '2026-12-22', sources: 'page du produit TIME 92-1500 (P01), fiche de cotes et de disposition (P02)' };
export default { P01 };
