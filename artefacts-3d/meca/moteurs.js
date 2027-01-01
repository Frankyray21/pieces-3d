// Moteurs hydrauliques : orbital (rotor et anneau à rouleaux) et à pistons à axe brisé.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, cercle, courbe, en, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, nomMatiere, ouvert, plaque, polaire, raccord, revol, roulement, souder, teinter, tuyau, volume } from './outils.js';
import { coule, revolHex } from './commun.js';
import { arbre, cannelures, conique, couronneVis, jointLevre, plaquette, semis, torique } from './quincaillerie.js';
import { bloc, cuire, foret, gradins, pave, quartier, soustraire, unir } from './solide.js';

/* ====================================================================================================================
   MOTEUR ORBITAL. Le rotor a z dents, l'anneau z + 1 rouleaux. Quand l'arbre a tourné de t, le centre du rotor est à la distance ec de l'axe,
   dans la direction u = -z t : z orbites par tour. La chambre de direction a (milieu de deux rouleaux) est la plus petite quand u = a ; elle grandit
   quand sin(a - u) et le sens de rotation ont le même signe. Un disque percé de 2 z lumières tourne avec l'arbre devant un canal par chambre :
   sin(z (a - t)) = sin(a + z t), donc la bonne lumière est toujours devant la bonne chambre, et le canal se ferme quand le volume est extrême.
   Tout est dessiné à l'échelle 1, puis mis à la taille e.
   ==================================================================================================================== */
const TRAIN = { R: 0.062, ec: 0.0062, rr: 0.0125, Rb: 0.0632 }; // centres des rouleaux, excentration, rayon d'un rouleau, alésage de l'anneau
const A0 = 360 / 14, COUPE = ouvert(A0, 180 - A0); // la coupe passe par le milieu de la première chambre, son canal et l'orifice A ; en bas, par l'axe d'un rouleau

/** Contour du rotor à z dents : le chemin des rouleaux vu du rotor, rentré d'un rayon de rouleau. Il touche donc ses z + 1 rouleaux à tout instant. */
function profilRotor(z, N = 240) {
  const { R, ec, rr } = TRAIN, f = (u) => { const c = Math.cos(u / z), s = Math.sin(u / z), y = R - ec * Math.cos(u), w = -ec * Math.sin(u); return [y * c - w * s, y * s + w * c]; };
  return Array.from({ length: N }, (_, i) => {
    const u = (i / N) * TAU * z, p = f(u), q = f(u + 1e-3), l = Math.hypot(q[0] - p[0], q[1] - p[1]); let ny = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    if (ny * p[0] + nz * p[1] > 0) { ny = -ny; nz = -nz; } return [p[0] + ny * rr, p[1] + nz * rr];
  });
}
/** Alésage de l'anneau : un demi-logement par rouleau, relié au suivant par l'arc où passent les pointes du rotor. */
function contourAnneau(n, m = 10, q = 5) {
  const { R, rr, Rb } = TRAIN, rs = rr * 1.01, b = Math.acos((Rb * Rb + R * R - rs * rs) / (2 * Rb * R)), g = Math.atan2(Rb * Math.sin(b), Rb * Math.cos(b) - R), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j <= m; j++) { const f = -g + (2 * g * j) / m, y = R + rs * Math.cos(f), w = rs * Math.sin(f); out.push([y * c - w * s, y * s + w * c]); }
    for (let j = 1; j < q; j++) out.push(polaire(Rb, a + b + ((TAU / n - 2 * b) * j) / q));
  }
  return out;
}
const tables = new Map();
/** Forme vraie d'une chambre pour P directions du rotor : N rayons entre ses deux points de contact, du rotor (r) jusqu'au rouleau ou à l'alésage (q). Angles a comptés depuis le milieu de la chambre ; bords : K rayons sur chaque rouleau. */
export function tableChambres(z, N = 21, P = 72) {
  const cle = [z, N, P].join(); if (tables.has(cle)) return tables.get(cle);
  const n = z + 1, { R, ec, rr, Rb } = TRAIN, b = Math.PI / n, rase = b - Math.asin(rr / R), K = Math.round(N * 0.3), C = N - 2 * K, prof = profilRotor(z, 720), T = [];
  const rouleau = (a) => { const s = R * Math.sin(b - Math.abs(a)), c = R * Math.cos(b - Math.abs(a)); return c - Math.sqrt(Math.max(0, rr * rr - s * s)); };
  for (let p = 0; p < P; p++) {
    const f = (p / P) * TAU, t = -(f + Math.PI) / z, c = Math.cos(t), s = Math.sin(t), [cy, cz] = polaire(ec, f), [iy, iz] = polaire(n * ec, f); // iy, iz : centre instantané de rotation du rotor
    const bord = prof.map(([y, w]) => { const a = cy + y * c - w * s, d = cz + y * s + w * c; return [Math.atan2(d, a), Math.hypot(a, d)]; }).sort((q, k) => q[0] - k[0]);
    const rotor = (a) => { let i = 0, j = bord.length - 1; while (j - i > 1) { const q = (i + j) >> 1; if (bord[q][0] > a) j = q; else i = q; } const k = (a - bord[i][0]) / (bord[j][0] - bord[i][0]); return bord[i][1] + k * (bord[j][1] - bord[i][1]); };
    const [g, d] = [-b, b].map((a) => { const [y, w] = polaire(R, a), l = Math.hypot(iy - y, iz - w); return Math.atan2(w + (rr * (iz - w)) / l, y + (rr * (iy - y)) / l); }); // le contact est sur la droite qui joint le rouleau au centre instantané
    const L = { a: [], r: [], q: [], aire: 0 }, mettre = (a, q, bout) => { L.a.push(a); L.q.push(q); L.r.push(bout ? q : Math.min(q, rotor(a))); };
    for (let j = 0; j < K; j++) { const a = g + ((-rase - g) * j) / (K - 1); mettre(a, rouleau(a), j === 0); }
    for (let j = 0; j < C; j++) mettre(-rase + (2 * rase * j) / (C - 1), Rb);
    for (let j = 0; j < K; j++) { const a = rase + ((d - rase) * j) / (K - 1); mettre(a, rouleau(a), j === K - 1); }
    for (let j = 1; j < N; j++) L.aire += ((L.a[j] - L.a[j - 1]) * (L.q[j] ** 2 - L.r[j] ** 2 + L.q[j - 1] ** 2 - L.r[j - 1] ** 2)) / 4;
    T.push(L);
  }
  const A = T.map((l) => l.aire); T.min = Math.min(...A); T.max = Math.max(...A); tables.set(cle, T); return T;
}

/** Huile des chambres, à leur vraie forme : deux mailles, une rouge et une bleue ; une chambre passe de l'une à l'autre quand elle change de côté. coupe = true : ce que la scie a enlevé n'est pas dessiné. */
function chambresHuile(z, x0, x1, N = 21) {
  const n = z + 1, T = tableChambres(z, N), P = T.length, nv = 6 * N + 4, I = [], o = A0 * RAD, co = Math.cos(o), so = Math.sin(o), dir = (i) => ((i + 0.5) * TAU) / n;
  for (let i = 0; i < n; i++) { // par chambre : face arrière (rotor, bord), face avant (rotor, bord), paroi du dehors (avant, arrière), tranche de la coupe
    const [r1, q1, r0, q0, w0, w1, c] = [0, 1, 2, 3, 4, 5, 6].map((k) => i * nv + k * N);
    for (let j = 0; j < N - 1; j++) I.push(r1 + j, q1 + j, q1 + j + 1, r1 + j, q1 + j + 1, r1 + j + 1, r0 + j, q0 + j + 1, q0 + j, r0 + j, r0 + j + 1, q0 + j + 1, w0 + j, w0 + j + 1, w1 + j, w1 + j, w0 + j + 1, w1 + j + 1);
    if (!i) I.push(c, c + 1, c + 2, c, c + 2, c + 3);
  }
  const faire = (m) => {
    const g = new THREE.BufferGeometry(), nor = new Float32Array(n * nv * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < nv; j++) { const k = (i * nv + j) * 3, [b, c] = j < 6 * N ? polaire(1, dir(i)) : [-so, co]; if (j < 4 * N) nor[k] = j < 2 * N ? 1 : -1; else { nor[k + 1] = b; nor[k + 2] = c; } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * nv * 2), 2)); g.setIndex(I);
    const q = maille(g, m); q.frustumCulled = false; q.castShadow = false; Object.assign(q.userData, { net: true, vif: true }); return q;
  };
  const G = groupe(faire(M.pression), faire(M.retour)), tab = G.children.map((c) => c.geometry.attributes.position.array), absente = (i) => G.coupe && dir(i) > o + 1e-3 && dir(i) < Math.PI - o;
  const mettre = (t, k, x, y, w) => { t[k] = x; t[k + 1] = y; t[k + 2] = w; }, vider = (t, i) => { const y = TRAIN.Rb * Math.cos(dir(i)), w = TRAIN.Rb * Math.sin(dir(i)); for (let j = 0; j < nv; j++) mettre(t, (i * nv + j) * 3, x1, y, w); };
  /** u : direction du rotor ; sens : +1 ou -1, sens de rotation. Rouge : la chambre grandit ; bleu : elle rapetisse. */
  G.regler = (u, sens) => {
    for (let i = 0; i < n; i++) {
      const a = dir(i), f = (((((u - a) / TAU) % 1) + 1) % 1) * P, p = Math.floor(f) % P, A = T[p], B = T[(p + 1) % P], k = f - Math.floor(f), g = Math.sin(a - u) * sens > 0 ? 0 : 1, t = tab[g], b = i * nv * 3;
      vider(tab[1 - g], i); if (absente(i)) { vider(t, i); continue; }
      let va = 0, vr = 0, vq = 0;
      for (let j = 0; j < N; j++) {
        let e = A.a[j] + k * (B.a[j] - A.a[j]), r = A.r[j] + k * (B.r[j] - A.r[j]), q = A.q[j] + k * (B.q[j] - A.q[j]);
        if (G.coupe && !i && e > 0) { const d = va < 0 ? va / (va - e) : 0; r = vr + d * (r - vr); q = vq + d * (q - vq); e = 0; } // arrêtée au plan de coupe
        va = e; vr = r; vq = q; const c = Math.cos(a + e), s = Math.sin(a + e), w = b + j * 3, l = N * 3;
        mettre(t, w, x1, r * c, r * s); mettre(t, w + l, x1, q * c, q * s); mettre(t, w + 2 * l, x0, r * c, r * s); mettre(t, w + 3 * l, x0, q * c, q * s); mettre(t, w + 4 * l, x0, q * c, q * s); mettre(t, w + 5 * l, x1, q * c, q * s);
      }
      if (!i) { const w = b + 18 * N; if (!G.coupe) vq = vr; mettre(t, w, x0, vr * co, vr * so); mettre(t, w + 3, x1, vr * co, vr * so); mettre(t, w + 6, x1, vq * co, vq * so); mettre(t, w + 9, x0, vq * co, vq * so); }
    }
    for (const c of G.children) c.geometry.attributes.position.needsUpdate = true;
  };
  G.regler(0, 1); return G;
}

/* ---------- Pièces communes aux deux corps ---------- */
/** Contour de cannelures à flancs droits : n dents de r0 à r1, larges d'une part k du pas. */
const contourCannele = (n, r0, r1, k = 0.5) => Array.from({ length: n }, (_, i) => [[-k / 2 - 0.05, r0], [-k / 2 + 0.03, r1], [k / 2 - 0.03, r1], [k / 2 + 0.05, r0]].map(([f, r]) => polaire(r, ((i + f) * TAU) / n))).flat();
/** Tête cannelée bombée, centrée en x : elle reste engagée quand la barre penche. */
function teteBombee(x, l, r0, r1, n, m) {
  const s = new THREE.Shape(contourCannele(n, r0, r1).map(([y, z]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, steps: 6 }); g.rotateY(Math.PI / 2); g.translate(x - l / 2, 0, 0);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 - 0.16 * ((2 * (P.getX(i) - x)) / l) ** 2; P.setY(i, P.getY(i) * k); P.setZ(i, P.getZ(i) * k); }
  return maille(g, m);
}
/** Cardan : barre d'acier à deux têtes cannelées bombées, de longueur L entre leurs centres ; l'origine est au centre de la tête qui reste dans l'axe. */
function cardan(L, { l = 0.02, r0 = 0.0142, r1 = 0.017, rb = 0.0098, n = 12, m = M.sombre, detail = true } = {}) {
  const e = l / 2, d = Math.sign(L), c = revol(arrondir([[d * e * 0.6, 0], [d * e * 0.6, r0 * 0.96], [d * e * 1.1, rb, 0.004], [L - d * e * 1.1, rb, 0.004], [L - d * e * 0.6, r0 * 0.96], [L - d * e * 0.6, 0]], 0, 2), m, { n: detail ? 28 : 16 });
  const g = souder(c, ...(detail ? [teteBombee(0, l, r0, r1, n, m), teteBombee(L, l, r0, r1, n, m)] : [0, L].map((x) => plaque(contourCannele(n, r0, r1), x - e, x + e, m)))); g.traverse((o) => { o.userData.net = true; }); return g;
}
/** Dents intérieures d'un moyeu coupé : elles tournent avec lui et disparaissent dans l'ouverture, comme si la scie les emportait. regler(angle). */
function dentsMoyeu(x0, x1, r0, r1, n, m, a = A0, b = 180 - A0) {
  const k = 0.4, s = new THREE.Shape([[-k / 2, r1], [-k / 2, r0], [k / 2, r0], [k / 2, r1]].map(([f, r]) => { const [y, w] = polaire(r, (f * TAU) / n); return new THREE.Vector2(-w, y); })), g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  const o = exemplaires(g, m, n), bord = (TAU / n) * k * 0.5; o.userData.vif = true; o.userData.net = true;
  o.regler = (t) => { let c = 0; for (let i = 0; i < n; i++) { const f = ((((i * TAU) / n + t) % TAU) + TAU) % TAU; if (f < a * RAD - bord || f > b * RAD + bord) o.placer(c++, 0, 0, 0, f); } o.count = c; o.fini(); }; o.regler(0); return o;
}
const _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0);
/** Penche une barre de longueur L (signée) posée en x : son bout libre suit le centre du rotor, et elle tourne avec lui de t. */
function pencher(o, x, L, u, t) {
  const k = TRAIN.ec * Math.sign(L); _a.set(Math.abs(L), k * Math.cos(u), k * Math.sin(u)).normalize(); o.position.set(x, 0, 0); o.quaternion.setFromUnitVectors(_X, _a).multiply(_q.setFromAxisAngle(_X, t));
}
/** Rotor denté, alésage cannelé pour le cardan, une dent marquée à la peinture jaune. */
function rotorDente(z, x0, x1, { N = 240, n = 12, r0 = 0.0146, r1 = 0.0176, marque = true } = {}) {
  const corps = maille(plaque(profilRotor(z, N), x0, x1, M.acier, [contourCannele(n, r0, r1, 0.56)]).geometry, M.acier), g = groupe(corps); corps.userData.net = true;
  if (marque) { const [y, w] = polaire(0.0478, Math.PI / z), p = plaque(cercle(0.0036, 20, y, w), x1, x1 + 0.0003, M.jaune); p.userData.net = true; g.add(p); }
  return g;
}
const spin = new Map();
/** Angle dont un rouleau a tourné quand la direction du rotor, vue de lui, vaut f : il roule sans glisser sur le rotor. Trois quarts de tour par orbite, à 4 % près. */
function roule(z, f) {
  if (!spin.has(z)) { const { R, ec, rr } = TRAIN, P = 90, L = [0]; for (let p = 0; p < P; p++) { const a = ((p + 0.5) / P) * TAU, [y, w] = polaire((z + 1) * ec, a); L.push(L[p] + (Math.hypot(y - R, w) - rr) / rr); } spin.set(z, L.map((v) => (v / L[P]) * 1.5 * Math.PI)); }
  const L = spin.get(z), P = L.length - 1, q = Math.floor(f / TAU), k = (f / TAU - q) * P, p = Math.min(P - 1, Math.floor(k)); return q * 1.5 * Math.PI + L[p] + (k - p) * (L[p + 1] - L[p]);
}
/** Les rouleaux de l'anneau, chacun avec un trait sur son bout pour voir qu'il tourne. regler(u) ; montrer(liste des absents). */
function rouleauxAnneau(z, x0, x1, { N = 24, trait = true } = {}) {
  const n = z + 1, { R, rr } = TRAIN, c = rr * 0.08, o = exemplaires(revol([[x0, 0], [x0, rr - c], [x0 + c, rr], [x1 - c, rr], [x1, rr - c], [x1, 0]], M.chrome, { n: N }).geometry, M.chrome, n), g = groupe(o), p = Array.from({ length: n }, (_, i) => polaire(R, (i * TAU) / n));
  const t = trait && exemplaires(new THREE.BoxGeometry(0.0004, rr * 1.5, rr * 0.16).translate(x1, 0, 0), M.noir, n); if (t) g.add(t); for (const q of g.children) { q.userData.vif = true; q.userData.net = true; }
  g.absents = []; const rien = new THREE.Vector3(1e-6, 1e-6, 1e-6);
  g.regler = (u) => { for (const q of g.children) { for (let i = 0; i < n; i++) q.placer(i, 0, p[i][0], p[i][1], roule(z, u - (i * TAU) / n), g.absents.includes(i) ? rien : undefined); q.fini(); } };
  g.regler(0); return g;
}
/** Enveloppe convexe d'un nuage de points [y, z] : contour d'une bride à oreilles. */
function enveloppe(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), tour = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const moitie = (l) => { const h = []; for (const q of l) { while (h.length > 1 && tour(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...moitie(p), ...moitie([...p].reverse())];
}
/** Secteur d'anneau [y, z] entre deux rayons et deux angles. */
const secteur = (r0, r1, a0, a1, n = 5) => [...Array.from({ length: n + 1 }, (_, i) => polaire(r1, a0 + ((a1 - a0) * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => polaire(r0, a1 - ((a1 - a0) * i) / n))];
/** Perçage qui vise l'axe, à l'angle a (degrés), entre deux rayons. */
const radial = (r0, r1, r, x, a, m = M.usine) => { const q = foret('y', r0, r1, r, x, 0, m, 24); q.rotation.x = a * RAD; return q; };
/** Raccord vissé dans un orifice du dessus : six pans et collet ; p : centre de l'orifice sur la face, r : rayon de passage. */
function adaptateur(p, r, m = M.zingue) {
  const pan = revol([[0, r * 0.86], [0, r * 2.1], [r * 0.14, r * 2.2], [r * 1.05, r * 2.2], [r * 1.2, r * 2.08], [r * 1.2, r * 0.86]], m, { n: 6 }), g = pan.geometry.toNonIndexed(); g.computeVertexNormals();
  const q = groupe(maille(g, m), revol([[r * 1.2, r * 0.86], [r * 1.2, r * 1.3], [r * 2.3, r * 1.3], [r * 2.5, r * 1.12], [r * 2.5, r * 0.86]], m, { n: 24 })); q.rotation.z = Math.PI / 2; q.position.set(...p); return q;
}
/** Bout de boyau clair, debout au-dessus d'un raccord (vers +Y), fini par une bague. */
function boutDeBoyau(x, w, y0, y1, r) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 20, 1, true); g.translate(x, (y0 + y1) / 2, w);
  const c = revol([[y1 - r * 0.45, r * 0.92], [y1 - r * 0.45, r * 1.2], [y1, r * 1.2], [y1, r * 0.92]], M.zingue, { n: 20 }); c.rotation.z = Math.PI / 2; c.position.set(x, 0, w); return groupe(maille(g, M.verre), c);
}
/** Joint à lèvre dessiné avec deux matières seulement : carcasse d'acier et caoutchouc. */
const levres = (x0, x1, r0, r1, o) => { const g = jointLevre(x0, x1, r0, r1, o); g.traverse((q) => { if (q.isMesh && (q.material === M.coupe || q.material === M.acier)) q.material = M.sombre; }); return g; };
/** Pièce qui garde sa vraie matière en vue translucide. */
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
/** Montre ou cache un organe ; caché, il ne répond plus au doigt. */
const voir = (oui, ...objets) => { for (const o of objets) if (o && o.userData.vu !== oui) { o.userData.vu = oui; o.visible = oui; o.traverse((q) => { q.layers.mask = oui ? 1 : 0; }); } };

/* ---------- Distributeur à disque ---------- */
const LUM = { r: 0.034, trou: 0.0042, bord: 0.0425, haut: 0.0215 }; // cercle des lumières, rayon d'un canal, bord du disque, fond des fenêtres
/** Disque qui tourne avec l'arbre : z encoches ouvertes sur son bord (orifice A) et z fenêtres (orifice B), en alternance. Entre deux, le plein a la largeur d'un canal : il le ferme juste au volume extrême. Son moyeu cannelé est borgne. */
function disqueDistributeur(z, x0, x1) {
  const { r, trou, bord, haut } = LUM, pas = TAU / z, d = pas / 4 - Math.asin(trou / r), r0 = r - trou, r1 = r + trou, c = [], A = [], B = [];
  for (let k = 0; k < z; k++) {
    const a = pas * (k + 0.25), b = pas * (k + 0.75); c.push(polaire(bord, a - d), polaire(r0, a - d), polaire(r0, a - d / 3), polaire(r0, a + d / 3), polaire(r0, a + d), ...Array.from({ length: 8 }, (_, i) => polaire(bord, a + d + ((pas - 2 * d) * i) / 8)));
    A.push(secteur(r0 * 1.01, bord * 0.994, a - d * 0.97, a + d * 0.97)); B.push(secteur(haut, r1, b - d, b + d));
  }
  const xm = x1 - (x1 - x0) * 0.24, acier = souder(plaque(c, x0, xm, M.bronze, [...B, contourCannele(12, 0.0146, 0.0176, 0.56)]), plaque(c, xm, x1, M.bronze, B)), huile = [A, B].map((l, i) => souder(...l.map((q) => plaque(q, x0 + 0.0003, x1 - 0.0003, i ? M.retour : M.pression))));
  for (const q of [acier, ...huile]) q.traverse((o) => { o.userData.net = true; }); return { disque: groupe(acier, ...huile), huile };
}
/** Huile des canaux percés en biais, un par chambre, du disque (x0, r0) à la chambre (x1, r1). Les tronçons avancent comme le volume de leur chambre. */
function huileCanaux(z, x0, r0, x1, r1, rc) {
  const n = z + 1, T = tableChambres(z), P = T.length, L = Math.hypot(x1 - x0, r1 - r0), b = Math.atan2(r1 - r0, x1 - x0), K = 3, coucher = (g) => g.rotateZ(b - Math.PI / 2), deux = [M.pression, M.retour];
  const tige = coucher(new THREE.CylinderGeometry(rc * 0.94, rc * 0.94, L * 0.98, 14)), grain = coucher(new THREE.CapsuleGeometry(rc * 0.7, L * 0.14, 3, 10));
  const tiges = deux.map((m) => exemplaires(tige, m, n)), grains = deux.map((m) => exemplaires(grain, m, n * K)), g = groupe(...tiges, ...grains);
  for (const o of g.children) { o.castShadow = false; o.userData.vif = true; } for (const o of tiges) o.userData.dense = true; for (const o of grains) o.userData.flux = true;
  g.absents = [];
  g.regler = (u, sens) => {
    const nt = [0, 0], ng = [0, 0];
    for (let i = 0; i < n; i++) {
      if (g.absents.includes(i)) continue; const a = ((i + 0.5) * TAU) / n, f = (((((u - a) / TAU) % 1) + 1) % 1) * P, p = Math.floor(f) % P, v = T[p].aire + (f - Math.floor(f)) * (T[(p + 1) % P].aire - T[p].aire), q = (2 * (v - T.min)) / (T.max - T.min), c = Math.sin(a - u) * sens > 0 ? 0 : 1, y = Math.cos(a), w = Math.sin(a), rm = (r0 + r1) / 2;
      tiges[c].placer(nt[c]++, (x0 + x1) / 2, rm * y, rm * w, a); for (let j = 0; j < K; j++) { const s = (q + j / K) % 1, r = r0 + (r1 - r0) * s; grains[c].placer(ng[c]++, x0 + (x1 - x0) * s, r * y, r * w, a); }
    }
    for (const c of [0, 1]) for (const [o, k] of [[tiges[c], nt[c]], [grains[c], ng[c]]]) { if (!k) o.placer(0, x1, 0, 0, 0, RIEN); o.count = Math.max(1, k); o.fini(); }
  };
  return g;
}
const RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6);

/* ---------- Moteur détaillé, le sujet de la leçon ----------
   Carré : Danfoss OMS (Cubex 5200, F07 repère 2) ; cotes du dehors d'après le catalogue OMS 100 et la feuille, à raison de 0,002 pour 1 mm ; ordre des pièces d'après la notice de réparation.
   Les cotes intérieures, le nombre de dents et celui des cannelures sont supposés. */
const contourCarre = (h, r, n = 5) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], k) => Array.from({ length: n + 1 }, (_, i) => { const f = ((k + i / n) * Math.PI) / 2; return [a * (h - r) + r * Math.cos(f), b * (h - r) + r * Math.sin(f)]; }));
function orbitalCarre({ m, z }) {
  const clos = estFerme(), suivie = huileSuivie() && !clos, scie = clos ? null : quartier(A0, 180 - A0), cuit = (p, f) => cuire(`orbital carré|${p}|${z}|${nomMatiere(m)}|${clos ? 'fermé' : 'ouvert'}`, f);
  const xa = 0.1, xb = 0.1348, xd = 0.1548, xf = 0.2588, xA = 0.1728, xB = 0.2232, zP = 0.09 * Math.tan(A0 * RAD), aB = Math.atan2(-zP, 0.062) / RAD, n = z + 1, { ec } = TRAIN, demi = clos ? [1, -1] : [-1];
  const carre = (a, b, ch = 0.003) => bloc(a, b, -0.09, 0.09, -0.09, 0.09, 0.026, m, ch), coins = demi.flatMap((s) => [1, -1].map((p) => [p * 0.07, s * 0.07])), passe = (a, b, q = M.usine) => coins.map(([y, w]) => foret('x', a, b, 0.0105, y, w, q, 16));
  const gorge = (x, q = M.usine) => bague(x - 0.0036, x + 0.001, 0.0772, 0.0828, q), cordon = (x) => torique(x - 0.0018, 0.08, 0.0044, COUPE), pol = (r, a, x) => [x, ...polaire(r, a * RAD)];
  // Corps avant : bride à deux trous, centrage, logement du joint, logement des deux roulements, trou de drain
  const oreilles = [[0.0677, 0.0677], [-0.0677, -0.0677]], bride = enveloppe([...cercle(0.078, 48), ...oreilles.flatMap(([y, w]) => cercle(0.022, 24, y, w))]);
  const avant = cuit('avant', () => soustraire(unir(carre(-0.0292, 0.09), foret('x', -0.06, -0.02, 0.077, 0, 0, m, 48), plaque(bride, -0.0812, -0.0572, m), foret('x', -0.0932, -0.08, 0.0743, 0, 0, M.usine, 48)),
    foret('x', -0.1, -0.062, 0.052, 0, 0, M.usine, 40), ...(clos ? [] : gradins([[-0.07, -0.05, 0.037], [-0.057, 0.1, 0.062]])), ...oreilles.filter((q) => clos || q[1] < 0).map(([y, w]) => foret('x', -0.1, -0.05, 0.0125, y, w)), foret('y', 0.05, 0.1, 0.0105, 0.071, 0), clos ? null : gorge(0.09), scie));
  const entre = cuit('entre', () => soustraire(carre(0.09, xa, 0.002), ...(clos ? [] : [foret('x', 0.08, 0.11, 0.022), ...passe(0.08, 0.11), gorge(xa)]), scie));
  const arriere = cuit('arrière', () => soustraire(carre(xd, xf, 0.004), ...(clos ? [] : gradins([[0.15, 0.184, 0.06], [0.18, 0.205, 0.044], [0.2, 0.236, 0.034]])), foret('y', 0.062, 0.11, 0.0165, xA, zP), foret('y', 0.062, 0.11, 0.0165, xB, -zP),
    ...(clos ? [] : [radial(0.05, 0.085, 0.011, xA, A0), radial(0.024, 0.078, 0.011, xB, aB)]), ...demi.map((s) => pave(0.209, 0.3, -0.038, 0.038, s > 0 ? 0.046 : -0.2, s > 0 ? 0.2 : -0.046, m)), scie));
  const boulons = semis(coins.map(([y, w]) => [xf, y, w]), [1, 0, 0], { d: 0.02, rondelle: false }), cannele = cannelures(-0.176, -0.109, 0.0272, 14, 0.0046), levre = levres(-0.0785, -0.063, 0.034, 0.052, COUPE);
  if (clos) {
    const bout = souder(arbre([[-0.177, -0.107, 0.0272], [-0.107, -0.06, 0.034]]), cannele, levre);
    return { pieces: [['Corps avant, à bride', avant, entre], ['Anneau à rouleaux', carre(xa, xb, 0.002)], ['Plaque à canaux', carre(xb, xd, 0.002)], ['Corps arrière et ses quatre vis', souder(arriere, boulons), plaquette([0.03, 0, 0.0902], [0, 0, 1], 0.075, 0.042)], ["Arbre cannelé et joint à lèvre", bout],
      ['Orifices A et B', horsTaille(souder(adaptateur([xA, 0.09, zP], 0.0128), adaptateur([xB, 0.09, -zP], 0.0128)))], ['Drain', horsTaille(adaptateur([0.071, 0.09, 0], 0.0115))]], regler() {}, montrer() {} };
  }
  // Anneau, rouleaux, rotor, chambres ; l'anneau est ouvert en coupe, ou entier pour la vue de dos
  const bord = contourAnneau(n), vis4 = [1, -1].flatMap((s) => [1, -1].map((p) => cercle(0.0105, 20, p * 0.07, s * 0.07)));
  const ouverte = cuit('anneau', () => soustraire(carre(xa, xb, 0.002), plaque(bord, xa - 0.01, xb + 0.01, M.rectifie), ...passe(0.09, 0.15, M.rectifie), gorge(xb, M.rectifie), scie)), entiere = groupe(plaque(contourCarre(0.0893, 0.0253), xa + 0.0004, xb, M.sombre, [bord, ...vis4]), plaque(contourCarre(0.09, 0.026), xa, xb - 0.0012, m, [contourCarre(0.0892, 0.0252)]), ...vis4.map((c) => plaque(c, xa + 0.0002, xa + 0.0006, m)), torique(xb, 0.08, 0.0022, {}, m)); souder(entiere);
  const rouleaux = rouleauxAnneau(z, xa + 0.0006, xb - 0.0004), rotor = rotorDente(z, xa + 0.0004, xb - 0.0006), cases = chambresHuile(z, xa + 0.0008, xb - 0.0014);
  // Plaque à canaux : en métal dans la coupe, en verre pour la vue de dos
  const Lc = Math.hypot(xd - xb, 0.058 - LUM.r), bc = Math.atan2(0.058 - LUM.r, xb - xd), oblique = (i) => { const q = maille(new THREE.CylinderGeometry(LUM.trou, LUM.trou, Lc * 1.5, 18).rotateZ(bc - Math.PI / 2).translate((xb + xd) / 2, (0.058 + LUM.r) / 2, 0), M.usine); q.rotation.x = ((i + 0.5) * TAU) / n; return q; }, pleins = Array.from({ length: n }, (_, i) => i).filter((i) => !i || ((i + 0.5) * TAU) / n > Math.PI - A0 * RAD);
  const plaqueM = cuit('canaux', () => soustraire(carre(xb, xd, 0.002), foret('x', 0.12, 0.17, 0.02), ...pleins.map(oblique), ...passe(0.12, 0.17), gorge(xd), scie)), plaqueV = plaque(contourCarre(0.0895, 0.0255), xb + 0.0006, xd - 0.0006, M.verre, [cercle(0.02, 24)]);
  const canaux = huileCanaux(z, xd, LUM.r, xb, 0.058, LUM.trou), { disque, huile } = disqueDistributeur(z, xd + 0.0004, 0.1712);
  const equilibre = souder(revol(arrondir([[0.1716, 0.027], [0.1716, 0.0434, 0.001], [0.198, 0.0434, 0.001], [0.198, 0.027]], 0, 2), M.sombre, COUPE), torique(0.191, 0.0424, 0.003, COUPE), revol([[0.1983, 0.031], [0.1996, 0.0305], [0.2048, 0.0425], [0.2035, 0.043]], M.ressort, { ...COUPE, coupe: M.ressort }));
  // Arbre creux sur deux roulements coniques, joint à lèvre, cardans. Le moyeu est coupé comme le corps : c'est une pièce ronde, sa coupe ne tourne pas.
  const tourne = net(souder(arbre([[-0.177, -0.107, 0.0272], [-0.107, -0.03, 0.034], [-0.03, -0.008, 0.041], [-0.008, 0.018, 0.036]]), cannele)), moyeu = revol(arrondir([[0.018, 0.0178], [0.018, 0.0345], [0.056, 0.0345, 0.002], [0.056, 0.0178]], 0, 2), M.acier, COUPE);
  const dents = dentsMoyeu(0.0215, 0.054, 0.0147, 0.0182, 12, M.acier), r1 = conique(-0.056, -0.03, 0.034, 0.062, COUPE, -1), r2 = conique(-0.008, 0.018, 0.036, 0.062, COUPE, 1); for (const r of [r1, r2]) for (const q of r.roulants.children.slice(1)) { q.userData.vif = false; r.add(q); } // les cages, rondes, n'ont pas besoin de tourner
  const roulements = souder(groupe(r1, r2, bague(-0.03, -0.008, 0.0555, 0.062, M.sombre, COUPE), bague(0.0184, 0.0216, 0.056, 0.062, M.sombre, COUPE)));
  const c1 = cardan(0.075), c2 = cardan(-0.036, { l: 0.01, rb: 0.0082 });
  // Huile des deux galeries du corps arrière, orifices et drain
  const verser = (l) => revol(l, M.pression, { ...COUPE, coupe: M.pression }), ga = verser([[0.1553, 0.0429], [0.1553, 0.0594], [0.1835, 0.0594], [0.1835, 0.0439], [0.1719, 0.0439], [0.1719, 0.0429]]), gb = verser([[0.1718, 0], [0.1718, 0.0265], [0.1985, 0.0265], [0.1985, 0.03], [0.205, 0.03], [0.205, 0.0335], [0.2355, 0.0335], [0.2355, 0]]);
  const boyau = (x, w, r, h) => horsTaille(souder(groupe(adaptateur([x, 0.09, w], r), boutDeBoyau(x, w, 0.09 + r * 2.2, h, r))));
  const bA = boyau(xA, zP, 0.0128, 0.172), bB = boyau(xB, -zP, 0.0128, 0.172);
  const fa = suivie && flux([[xA, 0.167, zP], [xA, 0.14, zP], [xA, 0.094, zP], pol(0.074, A0, xA - 0.001), pol(0.0525, A0 - 7, 0.17), ...[-15, -60, -105, -150, -198].map((a) => pol(0.0515, a, 0.168))], M.pression, { n: 26, r: 0.006 });
  const fb = suivie && flux([[0.176, -0.006, -0.011], [0.204, -0.004, -0.011], pol(0.028, aB, xB - 0.006), pol(0.066, aB, xB), [xB, 0.094, -zP], [xB, 0.14, -zP], [xB, 0.167, -zP]], M.retour, { n: 18, r: 0.006 }), fd = suivie && flux([[0.071, 0.05, 0], [0.071, 0.1, 0], [0.071, 0.137, 0]], M.huile, { n: 7, r: 0.0042 });
  const vrai = (...l) => l.filter(Boolean), dos = souder(arriere, boulons, cordon(xb), cordon(xd));
  const pieces = [
    ['Corps avant, à bride', souder(avant, entre, cordon(0.09), cordon(xa))], ['Corps arrière, à deux orifices', dos], ['Arbre creux et joint à lèvre', groupe(tourne, souder(moyeu, levre), dents)], ['Roulements coniques', roulements], ['Cardan', c1], ['Rotor à six dents', rotor], ['Anneau à sept rouleaux', groupe(ouverte, entiere, rouleaux)],
    ["Chambres d'huile", cases], ['Plaque à canaux', groupe(plaqueM, plaqueV, ...(suivie ? [canaux] : []))], ['Disque distributeur', disque], ['Petit cardan du disque', c2], ["Plaque d'équilibrage et rondelle ressort", equilibre], ['Huile des galeries', ga, gb],
    ['Orifice A', bA, ...vrai(fa)], ['Orifice B', bB, ...vrai(fb)], ['Drain', boyau(0.071, 0, 0.0095, 0.142), ...vrai(fd)],
  ];
  const scies = Array.from({ length: n }, (_, i) => i).filter((i) => !pleins.includes(i)); // chambres, canaux et rouleaux emportés par la scie
  return { pieces, montrer(vue) { // 'coupe' : tout le moteur, ouvert ; 'disque' : vu de dos, sans le corps arrière ; 'rotor' : sans le disque non plus
    const coupe = vue === 'coupe'; voir(coupe, dos, equilibre, ga, gb, plaqueM, ouverte); voir(!coupe, entiere); voir(vue === 'disque', plaqueV); voir(vue !== 'rotor', disque, c2, canaux); voir(coupe, bA, bB, fa, fb);
    cases.coupe = coupe; rouleaux.absents = canaux.absents = coupe ? scies : [];
  }, regler(t, sens) {
    const u = -z * t, A = sens > 0 ? M.pression : M.retour, B = sens > 0 ? M.retour : M.pression; rotor.position.set(0, ec * Math.cos(u), ec * Math.sin(u)); rotor.rotation.x = t; rouleaux.regler(u); cases.regler(u, sens); if (suivie) canaux.regler(u, sens);
    tourne.rotation.x = t; dents.regler(t); r1.tourner(t); r2.tourner(t); disque.rotation.x = t; pencher(c1, 0.036, 0.075, u, t); pencher(c2, 0.163, -0.036, u, t);
    for (const o of [ga, huile[0], fa]) if (o) teinter(o, A); for (const o of [gb, huile[1], fb]) if (o) teinter(o, B); if (suivie) { fa.avancer(t * 0.3); fb.avancer(t * 0.3); fd.avancer(Math.abs(t) * 0.03); }
  } };
}

/* ---------- Moteur rond, allégé : il sert dans le treuil, la chenille, la tête, la vis, le carrousel et la pompe à eau ---------- */
function orbitalRond({ m, z, sortie, coupe }) {
  const O = ouvert(...coupe), suivie = huileSuivie() && !estFerme(), { ec, rr, R } = TRAIN, n = z + 1, xa = 0.1, xb = 0.145, clef = (x) => [[x, 0.046], [x, 0.062], [x + 0.007, 0.062], [x + 0.007, 0.076], [x - 0.007, 0.076], [x - 0.007, 0.062], [x, 0.062], [x, 0.046]]; // clef : galerie fermée, creusée dans l'épaisseur
  const carter = revol([[0, 0.0305], [0, 0.06], [0.012, 0.092], [0.0995, 0.092], [0.0995, 0.046], ...clef(0.071), ...clef(0.047), [0.012, 0.046], [0.012, 0.0305]], m, { ...O, n: 40 });
  const bagues = [[0.014, 0.03, 0.0172], [0.034, 0.05, 0.0172]].map(([a, b, r]) => groupe(bague(a, b, r, 0.0265, M.rectifie, { n: 24 }), bague(a, b, 0.037, 0.0458, M.rectifie, { ...O, n: 32 })));
  const corps = souder(groupe(carter, ...bagues, bague(0.0008, 0.0112, 0.0172, 0.0303, M.joint, { ...O, n: 24, coupe: M.joint })));
  const galets = exemplaires(new THREE.CylinderGeometry(0.0052, 0.0052, 0.013, 8).rotateZ(Math.PI / 2), M.chrome, 26); for (let i = 0; i < 26; i++) galets.placer(i, i < 13 ? 0.022 : 0.042, ...polaire(0.0317, (i * TAU) / 13)); galets.fini(); galets.userData.vif = true; corps.add(galets);
  // Deux orifices du côté qui n'est pas coupé, chacun au-dessus de sa galerie ; l'huile fait le tour de la galerie
  const cote = coupe[0] + coupe[1] > 0 ? [-1, coupe[0] - 12] : [1, coupe[1] + 12], ports = [[0.047, 0], [0.071, 34]].map(([x, d]) => { const g = groupe(adaptateur([x, 0.0895, 0], 0.0075), ...(suivie ? [boutDeBoyau(x, 0, 0.106, 0.142, 0.0075)] : [])); g.rotation.x = (cote[1] + cote[0] * d) * RAD; return g; });
  const rails = suivie ? [[0.047, 0], [0.071, 34]].map(([x, d]) => { const a = cote[1] + cote[0] * d, p = (r, b) => [x, ...polaire(r, b * RAD)]; return flux([p(0.14, a), p(0.11, a), p(0.073, a), ...[45, 90, 140].map((b) => p(0.069, a + cote[0] * b))], M.pression, { n: 7, r: 0.0036 }); }) : [];
  corps.add(horsTaille(souder(groupe(...ports))), ...rails.map(horsTaille));
  const fond = souder(groupe(revol([[xb, 0], [xb, 0.092], [0.196, 0.0905], [0.2, 0.086], [0.2, 0]], m, { ...O, n: 40 }), couronneVis({ n, r: 0.078, x: 0.2, a0: Math.PI / n, o: O, d: 0.0115, rondelle: false })));
  const rouleaux = rouleauxAnneau(z, xa + 0.001, xb + 0.0006, { N: 12, trait: false }), anneau = groupe(plaque(cercle(0.092, 48), xa, xb, M.sombre, [contourAnneau(n, 6, 3)]), rouleaux); anneau.children[0].userData.pale = true;
  const rotor = groupe(plaque(profilRotor(z, 132), xa + 0.001, xb - 0.001, M.acier, [cercle(0.0176, 20)])), cases = chambresHuile(z, xa + 0.001, xb - 0.0018, 13); rotor.children[0].userData.net = true;
  const L = 0.06, c = cardan(L, { detail: false, l: 0.018 }), axe = revol([[-sortie, 0], [-sortie, 0.016], [-sortie + 0.001, 0.017], [0.052, 0.017], [0.052, 0.031], [0.078, 0.031], [0.078, 0.0178], [0.056, 0.0178], [0.056, 0]], M.acier, { n: 24 });
  return { corps, fond, anneau, rotor, cases, arbre: groupe(axe, c), regler(t, sens) {
    const u = -z * t; rotor.position.set(0, ec * Math.cos(u), ec * Math.sin(u)); rotor.rotation.x = t; rouleaux.regler(u); cases.regler(u, sens); axe.rotation.x = t; galets.rotation.x = 0.44 * t; pencher(c, 0.066, L, u, t);
    rails.forEach((f, i) => { f.avancer((i ? -0.3 : 0.3) * t); teinter(f, (i ? -sens : sens) > 0 ? M.pression : M.retour); });
  }, montrer() {} };
}

/** Moteur orbital de x à x + 0,20 e : arbre lent vers -X. Rend les groupes corps, fond, anneau, rotor, cases, arbre ; tourner(angle de l'arbre) ; le sens se lit dans la variation de l'angle. coupe : ouverture du corps en degrés ; un moteur retourné (rotation.y = Math.PI) prend [-110, 25] pour que l'ouverture regarde l'œil. */
export function moteurOrbital(x, { e = 1, m = M.noir, z = 6, sortie = 0.09, coupe = [-25, 110] } = {}) {
  const mo = orbitalRond({ m, z, sortie, coupe }), taille = (o) => { const g = groupe(o); g.scale.setScalar(e); g.position.x = x; return g; }, out = { k: (v) => x + v * e }; let avant = null, sens = 1;
  for (const q of ['corps', 'fond', 'anneau', 'rotor', 'cases', 'arbre']) out[q] = taille(mo[q]);
  out.tourner = (t) => { const d = avant == null ? 0 : t - avant; if (Math.abs(d) > 1e-7 && Math.abs(d) < 2) sens = Math.sign(d); avant = t; mo.regler(t, sens); }; // un grand saut est une reprise de la boucle, pas un changement de sens
  out.tourner(0); avant = null; return out;
}
export const poserOrbital = (P, mo, nom = 'Moteur orbital') => {
  P(`${nom} : corps`, mo.corps, mo.fond); P(`${nom} : stator et rouleaux`, mo.anneau); P(`${nom} : rotor`, mo.rotor); P(`${nom} : chambres d'huile`, mo.cases); P(`${nom} : arbre`, mo.arbre);
};

/** Leçon du moteur orbital. Chaque étape a sa fenêtre : tout le moteur en coupe, le distributeur vu de dos, le rotor seul, le cardan, puis le sens inverse. */
export function orbital({ P, T }, { z = 6, place = false }) {
  const e = 2, mo = orbitalCarre({ m: M.noir, z });
  for (const [nom, ...l] of mo.pieces) { const g = groupe(...l); g.scale.setScalar(e); P(nom, g); }
  T((t) => { const vue = place || t < 11 || t >= 39 ? 'coupe' : t < 23 ? 'disque' : 'rotor', sens = !place && t >= 51 ? -1 : 1, a = (sens > 0 ? t : 102 - t) * 30 * RAD; mo.montrer(vue); mo.regler(a, sens); });
}
orbital.vue = [0.3, 0.42, 1]; orbital.ecorche = true;

const O = ouvert(-25, 110);
/** Moteur à pistons à axe brisé, arbre vers −X à partir de x ; tourner(angle). */
export function moteurBrise(x, { e = 1, tilt = 25 * RAD, m = M.gris, ports = false } = {}) {
  const n = 7, r = 0.05 * e, L = 0.11 * e, k = (v) => x + v * e, fut = groupe(), flasque = groupe(barre(k(-0.12), k(0), 0.02 * e, M.acier), bague(k(0), k(0.022), 0, 0.066 * e, M.acier));
  const c = en(groupe(), k(0.022)); c.rotation.z = tilt;
  fut.add(plaque(Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * TAU, q = Math.cos(n * a); return polaire((0.066 - 0.012 * Math.max(0, q) ** 0.5) * e, a); }), 0.075 * e, 0.16 * e, M.sombre));
  c.add(fut, bague(0.16 * e, 0.17 * e, 0, 0.07 * e, M.bronze));
  const pistons = groupe(), liste = [], huile = [];
  for (let i = 0; i < n; i++) { const p = groupe(barre(0, L, 0.0125 * e, M.chrome), maille(new THREE.SphereGeometry(0.0165 * e, 14, 10), M.bronze)); pistons.add(p); liste.push(p); const h = volume(0, 0.0135 * e, M.pression); fut.add(h); huile.push(h); }
  const carter = groupe(revol([[k(-0.09), 0.022 * e], [k(-0.09), 0.09 * e], [k(0.03), 0.09 * e], [k(0.03), 0.072 * e], [k(-0.07), 0.072 * e], [k(-0.07), 0.022 * e]], m, O));
  const arriere = en(groupe(revol([[0.172 * e, 0], [0.172 * e, 0.078 * e], [0.21 * e, 0.075 * e], [0.21 * e, 0]], m, O), revol([[0.0, 0.076 * e], [0, 0.09 * e], [0.21 * e, 0.09 * e], [0.21 * e, 0.076 * e]], m, ouvert(-60, 150))), k(0.022)); arriere.rotation.z = tilt;
  // deux roulements coniques portent l'arbre ; un joint à lèvre retient l'huile
  const p1 = roulement(k(-0.064), k(-0.04), 0.0205 * e, 0.06 * e, O), p2 = roulement(k(-0.032), k(-0.008), 0.0205 * e, 0.06 * e, O), nez = bague(k(-0.09), k(-0.074), 0.0203 * e, 0.032 * e, M.caoutchouc); carter.add(p1, p2, nez, ...[40, 90, 270, 320].map((a) => en(plaque(cercle(0.008 * e, 6), k(-0.1), k(-0.09), M.acier), 0, ...polaire(0.074 * e, a * RAD))));
  fut.children[0].userData.pale = true;
  const cols = ports && huileSuivie() ? [1, -1].map((s) => { const l = [[0.2, 0.06, 0.3], [0.2, 0.04, 0.2], [0.195, 0, 0.1], [0.178, 0, 0.05]].map(([a, h, w]) => [a * e, h * e, s * w * e]), f = flux(l, M.pression, { n: 10, r: 0.0085 * e }); arriere.add(horsTaille(groupe(tuyau(l.slice(0, 3), 0.014 * e, M.verre), f))); return f; }) : [];
  let avant = null, coule = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), ux = new THREE.Vector3(1, 0, 0);
  return { carter, arriere, flasque, fut: c, pistons, k, tourner(t, sens = 1) {
    flasque.rotation.x = t; fut.rotation.x = t; p1.tourner(t); p2.tourner(t);
    if (avant != null) coule += Math.min(1, Math.abs(t - avant)); avant = t;
    cols.forEach((f, i) => { const p = (i ? -1 : 1) * sens > 0; f.avancer((p ? 1 : -1) * coule * 0.3); teinter(f, p ? M.pression : M.retour); });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t, [y, z] = polaire(r, a);
      A.set(k(0.022), y, z);
      const xb = A.x - k(0.022), xl = Math.cos(tilt) * xb + Math.sin(tilt) * y; // abscisse de la rotule le long du fût
      B.set(xl + L, y, z).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt); B.x += k(0.022);
      liste[i].position.copy(A); liste[i].quaternion.setFromUnitVectors(ux, B.sub(A).normalize());
      const [hy, hz] = polaire(r, (i / n) * TAU); huile[i].position.y = hy; huile[i].position.z = hz;
      huile[i].regler(Math.max(0.08 * e, xl + L * 0.98), 0.16 * e, Math.sin(a) * sens > 0 ? M.pression : M.retour);
    }
  } };
}

/** Moteur à pistons à axe brisé seul. */
export function brise({ P, T }, { dehors = false, place = false }) {
  const m = moteurBrise(0, { e: 1.8 }), c = Math.cos(25 * RAD), s = Math.sin(25 * RAD), at = (d, h) => [0.0396 + d * c - h * s, d * s + h * c];
  P('Carter coudé', m.carter, m.arriere); P('Arbre et flasque', m.flasque); P('Barillet', m.fut); P('Pistons', m.pistons);
  if (dehors) P('Bride et vis', plaque([[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]].map(([y, z]) => [y * 0.95, z * 0.95]), -0.165, -0.13, M.gris), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => en(revolHex(-0.18, -0.165, 0.02, M.acier), 0, a * 0.155, b * 0.155)));
  const [ax, ay] = at(0.35, 0), A = [[ax, ay, 0.09], [ax + 0.03, ay + 0.02, 0.24], [ax + 0.2, ay + 0.1, 0.32]], B = [[ax, ay, -0.09], [ax + 0.03, ay + 0.02, -0.24], [ax + 0.2, ay + 0.1, -0.32]];
  if (place) for (const l of [A, B]) l.pop();
  const f = [A, B].map((l, i) => flux(l, i ? M.retour : M.pression, { n: place ? 5 : 9, r: 0.014 })), av = f.map(coule);
  P('Orifice A : pression', horsTaille(groupe(tuyau(A, 0.024, dehors ? M.caoutchouc : M.verre), f[0]))); P('Orifice B : retour', horsTaille(groupe(tuyau(B, 0.024, dehors ? M.caoutchouc : M.verre), f[1])));
  T((t) => { m.tourner(t * 1.4, 1); av[0](t, -0.5); av[1](t, 0.5); });
}

brise.vue = [0.1, 0.55, 1];
