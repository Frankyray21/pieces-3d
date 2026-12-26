// Cadenassage : boîte de groupe, pince multi-lock (moraillon), cadenas personnels, étiquettes.
import * as THREE from 'three';
import { Lot, M, RAD, V, arc, arrondi, boite, chant, crasse, cyl, face, hasard, imprime, lignes, matiere, peint, plast, rect, rectR, rond, texte, tole, tour, tuyau } from '../_racks/securite.js';

export const BT = { w: 12, h: 9, d: 4, e: 0.075, patte: 1.5, n: 12, pas: 0.92, yT: -0.82, zP: 4.0 };
/** Centre du trou k (0 à 11) de la patte. */
export const trouBoite = (k) => [(k - (BT.n - 1) / 2) * BT.pas, BT.yT, BT.zP];

// ------------------------------------------------------------------ boîte
export function boiteGroupe() {
  const o = new Lot(), { w, h, d, e, patte, zP } = BT, r = M.rougeTole, W2 = w / 2;
  const trous = Array.from({ length: BT.n }, (_, k) => [trouBoite(k)[0], BT.yT, 0.1875]);
  // Caisson plié : dos, côtés, fond, dessus à fente ; patte du fond rabattue vers le bas.
  o.a(r, tole(rect(w, h, 0.05), e, [], 0.012), [0, h / 2, e / 2]);
  for (const s of [-1, 1]) o.a(r, boite(e, h, d - 0.1, 0.03), [s * (W2 - e / 2), h / 2, (d - 0.1) / 2]);
  o.a(r, boite(w, e, d - 0.1, 0.03), [0, e / 2, (d - 0.1) / 2]);
  o.a(r, tole(rect(w, d - 0.1, 0.03), e, [arrondi([[-1.7, -0.32], [1.7, -0.32], [1.7, 0.02], [-1.7, 0.02]], 0.15)], 0.012), [0, h - e / 2, (d - 0.1) / 2], [-90, 0, 0]);
  o.a(M.creux, face(rect(3.5, 0.4)), [0, h - e - 0.02, d / 2 + 0.1], [-90, 0, 0]);
  o.a(r, tole(arrondi([[-W2, -patte], [W2, -patte], [W2, 0.04], [-W2, 0.04]], [0.4, 0.4, 0, 0]), e, trous, 0.014), [0, 0, zP - e - 0.01]);
  // Couvercle à charnière : tôle avant pliée sur trois bords, fenêtre à coins ronds, patte percée en face de l'autre.
  const fen = arrondi([[-3.5, 2.5], [3.5, 2.5], [3.5, 6], [-3.5, 6]], 0.35), ct = arrondi([[-W2 - 0.06, -patte], [W2 + 0.06, -patte], [W2 + 0.06, h + 0.02], [-W2 - 0.06, h + 0.02]], [0.4, 0.4, 0.1, 0.1]);
  o.a(r, tole(ct, e, [fen, ...trous], 0.018), [0, 0, zP + e / 2 + 0.005]);
  for (const s of [-1, 1]) o.a(r, boite(0.06, h - 0.5, 0.55, 0.025), [s * (W2 + 0.03), h / 2, zP - 0.24]);
  // Fenêtre : cadre de caoutchouc et plastique transparent.
  const ex = arrondi([[-3.68, 2.32], [3.68, 2.32], [3.68, 6.18], [-3.68, 6.18]], 0.45), it = arrondi([[-3.36, 2.64], [3.36, 2.64], [3.36, 5.86], [-3.36, 5.86]], 0.26);
  o.a(M.gomme, tole(ex, 0.17, [it], 0.05, 2), [0, 0, zP + 0.06]);
  o.a(matiere('fenetre-boite', { color: 0xdfe6e6, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false }), face(it), [0, 0, zP + 0.06]);
  // Charnière : axe et cinq nœuds alternés, rivets.
  o.a(M.zinc, tuyau([[-W2 + 0.1, h + 0.05, zP - 0.02], [W2 - 0.1, h + 0.05, zP - 0.02]], 0.06, { seg: 1, radial: 10 }));
  for (let k = 0; k < 15; k++) o.a(k % 2 ? r : M.zinc, cyl(0.115, 0.74, 16, 0.02), [(k - 7) * 0.78, h + 0.05, zP - 0.02], [0, 0, 90]);
  // Vis murales, au fond, visibles par la fenêtre.
  for (const x of [-2.5, 2.5]) o.a(M.zinc, cyl(0.24, 0.12, 20), [x, 5.2, e + 0.05], [90, 0, 0]);
  const lettre = (nom, W, H, dess, x, y) => { const m = imprime(nom, 0xe9e8e2, [Math.round(W * 150), Math.round(H * 150)], (c, a, b) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, a, b); dess(c, a, b); crasse(c, a, b, { seed: W * 7, voile: 0.08, bas: 0.16, points: 24, traits: 9, coul: 1 }); }, { roughness: 0.42 }); o.a(m, face(rect(W, H, 0.12)), [x, y, zP + e + 0.014]); };
  lettre('boite-titre', 10.6, 1.75, (c, a, b) => { c.fillStyle = '#c4171d'; c.fillRect(0, 0, b * 1.02, b); c.strokeStyle = '#fff'; c.lineWidth = b * 0.085; c.beginPath(); c.arc(b * 0.51, b * 0.44, b * 0.17, Math.PI, 0); c.stroke(); c.fillStyle = '#fff'; rectR(c, b * 0.24, b * 0.44, b * 0.54, b * 0.38, b * 0.05); c.fill(); c.fillStyle = '#c4171d'; c.beginPath(); c.arc(b * 0.51, b * 0.6, b * 0.06, 0, 7); c.fill();
    texte(c, 'CADENASSAGE', b * 1.1 + (a - b * 1.1) / 2, b * 0.37, b * 0.36, a - b * 1.4, { couleur: '#c4171d', etire: 1 }); texte(c, 'BOÎTE DE GROUPE', b * 1.1 + (a - b * 1.1) / 2, b * 0.78, b * 0.16, a * 0.6); }, 0, 7.45);
  lettre('boite-consigne', 7.4, 1.05, (c, a, b) => { texte(c, 'CLÉS DE L\'ÉQUIPEMENT À L\'INTÉRIEUR', a / 2, b * 0.33, b * 0.19, a * 0.92); texte(c, 'CHACUN POSE SON CADENAS', a / 2, b * 0.7, b * 0.19, a * 0.92, { couleur: '#c4171d' }); }, 0, 1.25);
  return o.fin();
}

// ------------------------------------------------------------------ pince
/** Trou k (0 à 5) : colonne k % 2, rangée k >> 1 du haut vers le bas. */
export const trouPince = (k) => [(k % 2 ? -1 : 1) * 0.4, -1.42 - (k >> 1) * 0.72, 0];
/** Pince multi-lock de 1 po, plan XY, centre de l'anneau à l'origine, poignée vers le bas. */
export function pince() {
  const o = new Lot(), a = M.zinc, t = Array.from({ length: 6 }, (_, k) => [...trouPince(k).slice(0, 2), 0.19]);
  const v = matiere('vinyle-rouge', { color: 0xc2181d, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 }, 'plastic', { fine: 0.05 });
  for (const s of [-1, 1]) {
    // Deux mâchoires d'acier estampé qui se croisent au sommet, l'une devant l'autre.
    const p = [...arc(0, 0, 0.77, 268, 82, 28), ...arc(0, 0, 0.5, 82, 262, 28)].map(([x, y]) => [x * -s * -1, y]), q = s > 0 ? p.reverse() : p;
    o.a(a, tole(q, 0.115, [], 0.03, 2), [0, 0, s * 0.062]);
    o.a(a, tole(arrondi([[-0.62, -1.15], [0.62, -1.15], [0.46, -0.5], [-0.46, -0.5]].map(([x, y]) => [x + s * 0.05, y]), 0.12), 0.115, [], 0.03, 2), [0, 0, s * 0.062]);
    o.a(v, tole(arrondi([[-0.86, -3.38], [0.86, -3.38], [0.8, -1.0], [-0.8, -1.0]], [0.42, 0.42, 0.3, 0.3], 8), 0.135, t.map(([x, y, r]) => [x, y, r]), 0.045, 3), [s * 0.02, 0, s * 0.07]);
  }
  o.a(a, tour([[0, -0.2], [0.17, -0.2], [0.2, -0.16], [0.2, 0.16], [0.17, 0.2], [0, 0.2]], 24), [0.48, -0.86, 0], [90, 0, 0]);
  return o;
}

// ------------------------------------------------------------------ cadenas
const COUL = { rouge: 0xc01a1f, bleu: 0x1f57ac };
/** Cadenas à corps de nylon ; origine au centre de l'arrondi de l'anse, corps vers le bas, face vers +Z. */
export function cadenas(couleur, k) {
  const o = new Lot(), m = plast(`cadenas-${couleur}`, COUL[couleur], 0.36), h = 1.75, y1 = -1.125, y = y1 - h / 2;
  o.a(M.chrome, tuyau([[-0.5, y1 - 0.1, 0], [-0.5, -0.5, 0], [-0.5, 0, 0], ...arc(0, 0, 0.5, 180, 0, 20).slice(1, -1), [0.5, 0, 0], [0.5, -0.5, 0], [0.5, y1 - 0.1, 0]], 0.125, { brut: true, radial: 16 }));
  // Corps à arêtes rondes, flancs creusés de stries de prise, collets autour de l'anse.
  o.a(m, tole(rect(1.5, h, 0.2), 0.75, [], 0.1, 4), [0, y, 0]);
  for (const s of [-1, 1]) { o.a(m, tour([[0.13, 0], [0.21, 0], [0.21, 0.05], [0.18, 0.09], [0.13, 0.09]], 24), [s * 0.5, y1 - 0.01, 0]); for (let i = 0; i < 6; i++) o.a(m, boite(0.05, 0.07, 0.5, 0.025), [s * 0.755, y - 0.45 + i * 0.18, 0]); }
  // Barillet en dessous, entrée de clé.
  o.a(M.laiton, cyl(0.25, 0.06, 28, 0.015), [0, y1 - h - 0.005, 0]).a(M.creux, boite(0.05, 0.02, 0.28, 0.005), [0, y1 - h - 0.036, 0]);
  const et = imprime('cadenas-face', 0xefeee8, [360, 440], (x, W, H) => {
    x.fillStyle = '#f3f2ec'; x.fillRect(0, 0, W, H); x.fillStyle = '#c4171d'; x.fillRect(0, 0, W, H * 0.27); texte(x, 'DANGER', W / 2, H * 0.135, H * 0.13, W * 0.86, { couleur: '#fff' });
    texte(x, 'CADENASSÉ', W / 2, H * 0.4, H * 0.1, W * 0.88); texte(x, 'NE PAS ENLEVER', W / 2, H * 0.53, H * 0.066, W * 0.86, { couleur: '#c4171d' }); x.fillStyle = '#222'; x.fillRect(W * 0.08, H * 0.74, W * 0.84, 3); x.fillRect(W * 0.08, H * 0.9, W * 0.84, 3);
    const r = hasard(2); x.strokeStyle = '#26336e'; x.lineWidth = 6; x.beginPath(); let a = W * 0.14; x.moveTo(a, H * 0.68); while (a < W * 0.75) { a += 12 + 9 * r(); x.lineTo(a, H * 0.68 + (r() - 0.6) * 40); } x.stroke(); crasse(x, W, H, { seed: 6, voile: 0.08, bas: 0.12, points: 20, traits: 10, coul: 0 });
  }, { roughness: 0.36 });
  for (const s of [1, -1]) o.a(et, face(rect(1.12, 1.36, 0.09)), [0, y, s * 0.381], [0, s > 0 ? 0 : 180, 0]);
  return o;
}

// ------------------------------------------------------------------ étiquette
/** Étiquette de 3 × 5 3/4 po ; origine au centre de l'œillet. */
export function etiquette(k) {
  const o = new Lot(), w = 3, h = 5.75, yc = -h / 2 + 0.42;
  const c = arrondi([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], [0.16, 0.16, 0.5, 0.5], 5);
  const cintre = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (0.03 + 0.012 * k) * p.getX(i) ** 2 * (k % 2 ? 1 : -0.8) - 0.006 * (p.getY(i) - 2) ** 2); g.computeVertexNormals(); return g; };
  const faceE = (nom, dess, s) => { const g = cintre(new THREE.PlaneGeometry(w, h, 10, 14)); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.006 + 0.988 * u.getX(i), 0.004 + 0.992 * u.getY(i)); } if (s < 0) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
    const m = imprime(nom, 0xefeee6, [600, 1150], (x, W, H) => { x.clearRect(0, 0, W, H); const r = 0.5 / w * W; x.save(); x.beginPath(); x.moveTo(r, 0); x.lineTo(W - r, 0); x.lineTo(W, r); x.lineTo(W, H); x.lineTo(0, H); x.lineTo(0, r); x.closePath(); x.clip(); dess(x, W, H); crasse(x, W, H, { seed: 60 + s, voile: 0.09, bas: 0.25, points: 60, traits: 12, coul: 2 }); x.restore(); }, { roughness: 0.42, alphaTest: 0.5 }); o.a(m, g, [0, yc, s * 0.016]); return m; };
  faceE('etiquette-cadenasse', (x, W, H) => {
    x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, H); x.fillStyle = '#131415'; x.fillRect(0, 0, W, H * 0.33);
    x.fillStyle = '#f4f2ea'; x.beginPath(); x.ellipse(W / 2, H * 0.225, W * 0.45, H * 0.083, 0, 0, 7); x.fill(); x.fillStyle = '#cc1a20'; x.beginPath(); x.ellipse(W / 2, H * 0.225, W * 0.43, H * 0.074, 0, 0, 7); x.fill(); texte(x, 'DANGER', W / 2, H * 0.225, H * 0.066, W * 0.62, { couleur: '#fff', etire: 1 });
    texte(x, 'CADENASSÉ', W / 2, H * 0.4, H * 0.072, W * 0.88, { couleur: '#c4171d', etire: 1 }); texte(x, 'NE PAS FAIRE', W / 2, H * 0.49, H * 0.048, W * 0.86, { couleur: '#141414' }); texte(x, 'FONCTIONNER', W / 2, H * 0.555, H * 0.048, W * 0.86, { couleur: '#141414' });
    ['NOM', 'SERVICE', 'DATE'].forEach((t, i) => { const y = H * (0.655 + i * 0.105); texte(x, t, W * 0.07, y, H * 0.022, W * 0.3, { align: 'left' }); x.fillStyle = '#333'; x.fillRect(W * 0.07, y + H * 0.05, W * 0.86, 3); });
    const r = hasard(21); x.strokeStyle = '#26336e'; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; for (const [y, n] of [[0.69, 20], [0.795, 13], [0.9, 9]]) { let a = W * 0.24; x.beginPath(); x.moveTo(a, H * y); for (let i = 0; i < n; i++) { a += 9 + r() * 12; x.lineTo(a, H * y + (r() - 0.6) * 42); } x.stroke(); }
  }, 1);
  const dos = faceE('etiquette-dos', (x, W, H) => { x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c4171d'; x.lineWidth = 12; rectR(x, 24, H * 0.14, W - 48, H * 0.83, 20); x.stroke(); texte(x, 'REMARQUES', W / 2, H * 0.2, H * 0.036, W * 0.7, { couleur: '#c4171d' }); x.fillStyle = '#555'; for (let i = 0; i < 10; i++) x.fillRect(W * 0.1, H * (0.3 + i * 0.065), W * 0.8, 3); }, -1);
  // Chant de la carte entre ses deux faces, coins coupés compris ; il prend la couleur de la marge du dos.
  const cc = 0.464, coins = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - cc], [w / 2 - cc, h / 2], [cc - w / 2, h / 2], [-w / 2, h / 2 - cc]], q = 1.03;
  const tourC = coins.flatMap((a, i) => { const b = coins[(i + 1) % 6], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42); return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); });
  o.a(dos, cintre(chant(tourC, -0.016, 0.016, [(-w * q) / 2, (-h * q) / 2, w * q, h * q])), [0, yc, 0]);
  o.a(M.zinc, tour([[0.1, -0.035], [0.19, -0.03], [0.19, 0.03], [0.1, 0.035]], 24), [0, 0, 0], [90, 0, 0]);
  return o;
}
/** Lien de nylon blanc, boucle fermée : de l'œillet q, le long de `via`, autour du brin d'anse (centre c, axe t). */
export function lien(q, via, c, t) {
  const o = new Lot(), T = V(t).normalize(), C = V(c), r = 0.172, b = via.map((p) => V(p)), dec = (p, s) => p.clone().add(V(0.05 * s, 0, 0.03 * s));
  const un = [V(q).add(V(0, -0.09, 0.05)), V(q).add(V(0.03, 0.12, 0.07)), ...b.map((p) => dec(p, 1))], deux = [V(q).add(V(0, -0.09, -0.05)), V(q).add(V(-0.03, 0.12, -0.07)), ...b.map((p) => dec(p, -1))].reverse();
  const e = b[b.length - 1].clone().sub(C); e.addScaledVector(T, -e.dot(T)).normalize(); const f = T.clone().cross(e), anneau = [50, 90, 135, 180, 225, 270, 310].map((a) => C.clone().addScaledVector(e, r * Math.cos(a * RAD)).addScaledVector(f, r * Math.sin(a * RAD)));
  if (un[un.length - 1].distanceTo(anneau[0]) + deux[0].distanceTo(anneau[6]) > un[un.length - 1].distanceTo(anneau[6]) + deux[0].distanceTo(anneau[0])) anneau.reverse();
  o.a(plast('lien-nylon', 0xdcdbd2, 0.45), tuyau([...un, ...anneau, ...deux], 0.038, { ferme: true, seg: 110, radial: 8 }));
  return o.fin();
}
