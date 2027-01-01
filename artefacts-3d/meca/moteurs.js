// Moteurs hydrauliques : orbital (rotor et anneau à rouleaux) et à pistons à axe brisé.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, borne, cercle, courbe, doux, en, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, nomMatiere, ouvert, plaque, polaire, revol, souder, stade, teinter, tuyau, voiler } from './outils.js';
import { arbre, bouchon, brideSAE, cannelures, conique, couronneVis, jointLevre, plaquette, ressortVif, semis, torique } from './quincaillerie.js';
import { bloc, cuire, foret, gradins, intersecter, pave, quartier, soustraire, unir } from './solide.js';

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
/** Maille dont les sommets sont réécrits à chaque image : nv sommets, triangles I. */
function mailleVive(nv, I, m) {
  const g = new THREE.BufferGeometry(); for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * t), t)); g.setIndex(I);
  const o = maille(g, m); o.frustumCulled = false; o.userData.vif = true; return o;
}
const noter = (t, k, x, y, z) => { t[3 * k] = x; t[3 * k + 1] = y; t[3 * k + 2] = z; };
/** Tranches hachurées dans l'autre sens, comme au dessin d'atelier : deux pièces voisines ne se confondent pas. Se fait une fois les pièces soudées. */
export function contreHachure(o) {
  o.traverse((q) => {
    if (!q.isMesh || q.material !== M.coupe) return; const g = q.geometry.clone().scale(-1, 1, 1), I = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; } g.setIndex(I); q.geometry = g; q.scale.x = -1;
  });
  return o;
}
/** Petite retouche de la vitesse d'une cage de roulement : en un tour d'arbre, elle avance d'un nombre entier de rouleaux, donc la boucle de l'étape se referme sans saut. */
const calage = (r) => { const n = 0.44 * r.roulants.children[0].count; return Math.round(n) / n; };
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
/** Rotor coupé par la même scie que le corps, pour voir les têtes des cardans dans ses cannelures. La scie reste en place et lui tourne : sa forme est donc réécrite à chaque image. regler(u, t). */
function rotorScie(z, x0, x1, { n = 12, r0 = 0.0146, r1 = 0.0176 } = {}) {
  const { ec } = TRAIN, S = 110, V = S + 1, prof = profilRotor(z, 320), N = prof.length, angle = new Float64Array(N + 1), rayon = new Float64Array(N + 1), pa = Math.PI - A0 * RAD, da = Math.PI + 2 * A0 * RAD, pas = TAU / n, I = [];
  const carreau = (a, b, c, d, envers) => I.push(...(envers ? [a, c, b, b, c, d] : [a, b, c, b, d, c])), bande = (b, envers) => { for (let k = 0; k < S; k++) carreau(b * V + k, (b + 1) * V + k, b * V + k + 1, (b + 1) * V + k + 1, envers); };
  bande(0, true); bande(2, false); bande(4, true); bande(6, false); // dehors, alésage, bout avant, bout arrière
  for (let i = 0; i < 5 * n; i++) { const b = 8 * V + 4 * i; carreau(b, b + 1, b + 2, b + 3, i % 5 === 2 || i % 5 === 4); } // dents du moyeu : dessus, deux flancs, deux bouts
  const acier = mailleVive(8 * V + 20 * n, I, M.acier), tranche = mailleVive(8, [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6], M.coupe), g = groupe(acier, tranche), [P, R, Q, U] = [acier, tranche].flatMap((o) => ['position', 'normal'].map((k) => o.geometry.attributes[k].array));
  tranche.scale.x = -1; for (const o of g.children) o.userData.net = true; // hachure inversée : abscisses de signe contraire, remises à l'endroit par l'échelle
  for (let k = 0; k < V; k++) for (let b = 4; b < 8; b++) noter(R, b * V + k, b < 6 ? -1 : 1, 0, 0);
  for (let k = 0; k < 8; k++) { const f = k < 4 ? pa + da : pa, e = k < 4 ? 1 : -1; noter(U, k, 0, -e * Math.sin(f), e * Math.cos(f)); }
  const K = new Float64Array(8), COINS = [[1, 1, 2, 2], [0, 0, 1, 1], [3, 3, 2, 2], [0, 1, 3, 2], [0, 1, 3, 2]]; let cy = 0, cz = 0;
  const rond = (r, c, s) => cy * c + cz * s + Math.sqrt(r * r - (cy * s - cz * c) ** 2); // de l'axe du moteur à un cercle centré sur le rotor, dans la direction (c, s)
  const vers = (r, f) => { const c = Math.cos(f), s = Math.sin(f), q = rond(r, c, s); return Math.atan2(q * s - cz, q * c - cy); }; // le même point, vu du centre du rotor
  const fond = (f, t) => { const q = (vers((r0 + r1) / 2, f) - t) / pas - 0.5; return rond(Math.abs(q - Math.round(q)) < 0.21 ? r0 : r1, Math.cos(f), Math.sin(f)); }; // la scie tombe sur une dent ou dans un creux
  const deux = (b, k, y, w, ny, nw) => { noter(P, b * V + k, x0, y, w); noter(P, (b + 1) * V + k, x1, y, w); noter(R, b * V + k, 0, ny, nw); noter(R, (b + 1) * V + k, 0, ny, nw); };
  g.regler = (u, t) => {
    cy = ec * Math.cos(u); cz = ec * Math.sin(u); const ct = Math.cos(t), st = Math.sin(t);
    for (let j = 0, a = 0; j <= N; j++) { const p = prof[j % N], y = cy + p[0] * ct - p[1] * st, w = cz + p[0] * st + p[1] * ct; let b = Math.atan2(w, y); if (j) while (b < a - 1) b += TAU; angle[j] = a = b; rayon[j] = Math.hypot(y, w); } // le profil, vu de l'axe du moteur
    for (let k = 0, j = 0; k < V; k++) {
      const f = pa + (da * k) / S, c = Math.cos(f), s = Math.sin(f), h = angle[0] + ((((f - angle[0]) % TAU) + TAU) % TAU); if (h < angle[j]) j = 0; while (j < N - 1 && angle[j + 1] <= h) j++;
      const r = rayon[j] + ((h - angle[j]) / (angle[j + 1] - angle[j])) * (rayon[j + 1] - rayon[j]), q = rond(r1, c, s); deux(0, k, r * c, r * s, 0, 0); deux(2, k, q * c, q * s, (cy - q * c) / r1, (cz - q * s) / r1);
      noter(P, 4 * V + k, x0, q * c, q * s); noter(P, 5 * V + k, x0, r * c, r * s); noter(P, 6 * V + k, x1, q * c, q * s); noter(P, 7 * V + k, x1, r * c, r * s);
    }
    for (let k = 0; k < V; k++) { const a = 3 * Math.max(0, k - 1), b = 3 * Math.min(S, k + 1), y = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2], l = Math.hypot(y, w); noter(R, k, 0, w / l, -y / l); noter(R, V + k, 0, w / l, -y / l); }
    // dents du moyeu, arrêtées au plan de coupe
    const a0 = vers(r0, pa) + 0.008, a1 = vers(r1, pa) + 0.008; let b0 = vers(r0, pa + da) - 0.008, b1 = vers(r1, pa + da) - 0.008; while (b0 < a0) b0 += TAU; while (b1 < a1) b1 += TAU;
    for (let i = 0; i < n; i++) {
      const m = (a0 + b0) / 2 - Math.PI, f = m + (((((i + 0.5) * pas + t - m) % TAU) + TAU) % TAU), c = Math.cos(f), s = Math.sin(f);
      for (let j = 0; j < 4; j++) { const haut = j === 1 || j === 2, v = f + (j < 2 ? -1 : 1) * pas * (haut ? 0.17 : 0.25), e = haut ? borne(v, a0, b0) : borne(v, a1, b1), r = haut ? r0 : r1; K[2 * j] = cy + r * Math.cos(e); K[2 * j + 1] = cz + r * Math.sin(e); }
      for (let j = 0; j < 5; j++) for (let e = 0; e < 4; e++) { const k = 8 * V + 20 * i + 4 * j + e, q = COINS[j][e]; noter(P, k, j === 3 || (j < 3 && !(e % 2)) ? x0 : x1, K[2 * q], K[2 * q + 1]); if (j === 0) noter(R, k, 0, -c, -s); else if (j < 3) noter(R, k, 0, j === 1 ? s : -s, j === 1 ? -c : c); else noter(R, k, j === 3 ? -1 : 1, 0, 0); }
    }
    for (let b = 0; b < 2; b++) { const f = b ? pa : pa + da, k = 3 * (b ? 0 : S), c = Math.cos(f), s = Math.sin(f), q = fond(f, t); noter(Q, 4 * b, -x0, q * c, q * s); noter(Q, 4 * b + 1, -x1, q * c, q * s); noter(Q, 4 * b + 2, -x0, P[k + 1], P[k + 2]); noter(Q, 4 * b + 3, -x1, P[k + 1], P[k + 2]); }
    for (const o of g.children) o.geometry.attributes.position.needsUpdate = o.geometry.attributes.normal.needsUpdate = true;
  };
  g.regler(0, 0); return g;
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
function orbitalCarre({ m, z, place = false }) {
  const clos = estFerme(), suivie = huileSuivie() && !clos, scie = clos ? null : quartier(A0, 180 - A0), cuit = (p, f) => cuire(`orbital carré|${p}|${z}|${nomMatiere(m)}|${clos ? 'fermé' : 'ouvert'}`, f);
  const xa = 0.1, xb = 0.1348, xd = 0.1548, xf = 0.2588, xA = 0.1728, xB = 0.2232, zP = 0.09 * Math.tan(A0 * RAD), aB = Math.atan2(-zP, 0.062) / RAD, n = z + 1, { ec } = TRAIN, demi = clos ? [1, -1] : [-1];
  const carre = (a, b, ch = 0.003) => bloc(a, b, -0.09, 0.09, -0.09, 0.09, 0.026, m, ch), coins = demi.flatMap((s) => [1, -1].map((p) => [p * 0.07, s * 0.07])), passe = (a, b, q = M.usine) => coins.map(([y, w]) => foret('x', a, b, 0.0105, y, w, q, 16));
  const gorge = (x, q = M.usine) => bague(x - 0.0036, x + 0.001, 0.0772, 0.0828, q), cordon = (x) => torique(x - 0.0018, 0.08, 0.0044, COUPE), pol = (r, a, x) => [x, ...polaire(r, a * RAD)];
  // Corps avant : bride à deux trous, centrage, logement du joint, logement des deux roulements, trou de drain
  const oreilles = [[0.0677, 0.0677], [-0.0677, -0.0677]], bride = enveloppe([...cercle(0.078, 48), ...oreilles.flatMap(([y, w]) => cercle(0.022, 24, y, w))]);
  const avant = cuit('avant', () => soustraire(unir(carre(-0.0292, 0.09), foret('x', -0.06, -0.02, 0.077, 0, 0, m, 48), plaque(bride, -0.0812, -0.0572, m), foret('x', -0.0932, -0.08, 0.0743, 0, 0, M.usine, 48)),
    foret('x', -0.1, -0.062, 0.052, 0, 0, M.usine, 40), ...(clos ? [] : gradins([[-0.07, -0.05, 0.037], [-0.057, 0.1, 0.062]])), ...oreilles.filter((q) => clos || q[1] < 0).map(([y, w]) => foret('x', -0.1, -0.05, 0.0125, y, w)), foret('y', 0.05, 0.1, 0.0105, 0.071, 0), clos ? null : gorge(0.09), scie));
  const entre = cuit('entre', () => soustraire(carre(0.09, xa, 0.002), ...(clos ? [] : [foret('x', 0.08, 0.0903, 0.062), foret('x', 0.08, 0.11, 0.022), ...passe(0.08, 0.11), gorge(xa)]), scie));
  const arriere = cuit('arrière', () => soustraire(carre(xd, xf, 0.004), ...(clos ? [] : gradins([[0.15, 0.184, 0.06], [0.18, 0.205, 0.044], [0.2, 0.236, 0.034]])), foret('y', 0.062, 0.11, 0.0165, xA, zP), foret('y', 0.062, 0.11, 0.0165, xB, -zP),
    ...(clos ? [] : [radial(0.05, 0.085, 0.011, xA, A0), radial(0.024, 0.078, 0.011, xB, aB)]), ...demi.map((s) => pave(0.209, 0.3, -0.038, 0.038, s > 0 ? 0.046 : -0.2, s > 0 ? 0.2 : -0.046, m)), scie));
  const boulons = semis(coins.map(([y, w]) => [xf, y, w]), [1, 0, 0], { d: 0.02, rondelle: false, m: M.usine }), cannele = cannelures(-0.176, -0.109, 0.0272, 14, 0.0046), levre = levres(-0.0785, -0.063, 0.034, 0.052, COUPE);
  if (clos) {
    const bout = souder(arbre([[-0.177, -0.107, 0.0272], [-0.107, -0.06, 0.034]]), cannele, levre);
    return { pieces: [['Corps avant, à bride', avant, entre], ['Anneau à rouleaux', carre(xa, xb, 0.002)], ['Plaque à canaux', carre(xb, xd, 0.002)], ['Corps arrière et ses quatre vis', souder(arriere, boulons), plaquette([0.03, 0, 0.0902], [0, 0, 1], 0.075, 0.042)], ["Arbre cannelé et joint à lèvre", bout],
      ['Orifices A et B', horsTaille(souder(adaptateur([xA, 0.09, zP], 0.0128), adaptateur([xB, 0.09, -zP], 0.0128)))], ['Drain', horsTaille(adaptateur([0.071, 0.09, 0], 0.0115))]], regler() {}, montrer() {} };
  }
  // Anneau, rouleaux, rotor, chambres ; l'anneau est ouvert en coupe, ou entier pour la vue de dos
  const bord = contourAnneau(n), vis4 = [1, -1].flatMap((s) => [1, -1].map((p) => cercle(0.0105, 20, p * 0.07, s * 0.07)));
  const ouverte = cuit('anneau', () => soustraire(carre(xa, xb, 0.002), plaque(bord, xa - 0.01, xb + 0.01, M.rectifie), ...passe(0.09, 0.15, M.rectifie), gorge(xb, M.rectifie), scie)), entiere = groupe(plaque(contourCarre(0.0893, 0.0253), xa + 0.0004, xb, M.sombre, [bord, ...vis4]), plaque(contourCarre(0.09, 0.026), xa, xb - 0.0012, m, [contourCarre(0.0892, 0.0252)]), ...vis4.map((c) => plaque(c, xa + 0.0002, xa + 0.0006, m)), torique(xb, 0.08, 0.0022, {}, m)); souder(entiere);
  const rouleaux = rouleauxAnneau(z, xa + 0.0006, xb - 0.0004), rotor = rotorDente(z, xa + 0.0004, xb - 0.0006), scieR = rotorScie(z, xa + 0.0004, xb - 0.0006), cases = chambresHuile(z, xa + 0.0008, xb - 0.0014);
  // Plaque à canaux : en métal dans la coupe, en verre pour la vue de dos
  const Lc = Math.hypot(xd - xb, 0.058 - LUM.r), bc = Math.atan2(0.058 - LUM.r, xb - xd), oblique = (i) => { const q = maille(new THREE.CylinderGeometry(LUM.trou, LUM.trou, Lc * 1.5, 18).rotateZ(bc - Math.PI / 2).translate((xb + xd) / 2, (0.058 + LUM.r) / 2, 0), M.usine); q.rotation.x = ((i + 0.5) * TAU) / n; return q; }, pleins = Array.from({ length: n }, (_, i) => i).filter((i) => !i || ((i + 0.5) * TAU) / n > Math.PI - A0 * RAD);
  const plaqueM = cuit('canaux', () => soustraire(carre(xb, xd, 0.002), foret('x', 0.12, 0.17, 0.02), ...pleins.map(oblique), ...passe(0.12, 0.17), gorge(xd), scie)), plaqueV = plaque(contourCarre(0.0895, 0.0255), xb + 0.0006, xd - 0.0006, M.verre, [cercle(0.02, 24)]);
  const canaux = huileCanaux(z, xd, LUM.r, xb, 0.058, LUM.trou), { disque, huile } = disqueDistributeur(z, xd + 0.0004, 0.1712);
  const equilibre = souder(revol(arrondir([[0.1716, 0.027], [0.1716, 0.0434, 0.001], [0.198, 0.0434, 0.001], [0.198, 0.027]], 0, 2), M.sombre, COUPE), torique(0.191, 0.0424, 0.003, COUPE), revol([[0.1983, 0.031], [0.1996, 0.0305], [0.2048, 0.0425], [0.2035, 0.043]], M.ressort, { ...COUPE, coupe: M.ressort }));
  // Arbre creux sur deux roulements coniques, joint à lèvre, cardans. Le moyeu est coupé comme le corps : c'est une pièce ronde, sa coupe ne tourne pas.
  const tourne = net(souder(arbre([[-0.177, -0.107, 0.0272], [-0.107, -0.03, 0.034], [-0.03, -0.008, 0.041], [-0.008, 0.018, 0.036]]), cannele)), moyeu = revol(arrondir([[0.018, 0.0178], [0.018, 0.0345], [0.056, 0.0345, 0.002], [0.056, 0.0178]], 0, 2), M.acier, COUPE);
  const dents = dentsMoyeu(0.0215, 0.054, 0.0147, 0.0182, 12, M.acier), r1 = conique(-0.056, -0.03, 0.034, 0.062, COUPE, -1), r2 = conique(-0.008, 0.018, 0.036, 0.062, COUPE, 1); for (const r of [r1, r2]) for (const q of r.roulants.children.slice(1)) { q.userData.vif = false; r.add(q); } // les cages, rondes, n'ont pas besoin de tourner
  const roulements = contreHachure(souder(groupe(r1, r2, bague(-0.03, -0.008, 0.0555, 0.062, M.sombre, COUPE), bague(0.0184, 0.0216, 0.056, 0.062, M.sombre, COUPE))));
  const c1 = cardan(0.075), c2 = cardan(-0.036, { l: 0.01, rb: 0.0082 }), k1 = calage(r1), k2 = calage(r2);
  // Huile des deux galeries du corps arrière, orifices et drain
  const verser = (l) => revol(l, M.pression, { ...COUPE, coupe: M.pression }), ga = verser([[0.1553, 0.0429], [0.1553, 0.0594], [0.1835, 0.0594], [0.1835, 0.0439], [0.1719, 0.0439], [0.1719, 0.0429]]), gb = verser([[0.1718, 0], [0.1718, 0.0265], [0.1985, 0.0265], [0.1985, 0.03], [0.205, 0.03], [0.205, 0.0335], [0.2355, 0.0335], [0.2355, 0]]);
  const boyau = (x, w, r, h) => horsTaille(souder(groupe(adaptateur([x, 0.09, w], r), ...(place ? [] : [boutDeBoyau(x, w, 0.09 + r * 2.2, h, r)])))), [h1, h2, h3] = place ? [0.118, 0.106, 0.11] : [0.167, 0.14, 0.137]; // sur la foreuse, les vrais boyaux sont déjà là
  const bA = boyau(xA, zP, 0.0128, 0.172), bB = boyau(xB, -zP, 0.0128, 0.172);
  const fa = suivie && flux([[xA, h1, zP], [xA, h2, zP], [xA, 0.094, zP], pol(0.074, A0, xA - 0.001), pol(0.0525, A0 - 7, 0.17), ...[-15, -60, -105, -150, -198].map((a) => pol(0.0515, a, 0.168))], M.pression, { n: 26, r: 0.006 });
  const fb = suivie && flux([[0.176, -0.006, -0.011], [0.204, -0.004, -0.011], pol(0.028, aB, xB - 0.006), pol(0.066, aB, xB), [xB, 0.094, -zP], [xB, h2, -zP], [xB, h1, -zP]], M.retour, { n: 18, r: 0.006 }), fd = suivie && flux([[0.071, 0.05, 0], [0.071, 0.095, 0], [0.071, h3, 0]], M.huile, { n: 7, r: 0.0042 });
  const vrai = (...l) => l.filter(Boolean), dos = contreHachure(souder(arriere, boulons, cordon(xb), cordon(xd))); contreHachure(ouverte);
  const pieces = [
    ['Corps avant, à bride', souder(avant, entre, cordon(0.09), cordon(xa))], ['Corps arrière, à deux orifices', dos], ['Arbre creux et joint à lèvre', groupe(tourne, souder(moyeu, levre), dents)], ['Roulements coniques', roulements], ['Cardan', c1], ['Rotor à six dents', rotor, scieR], ['Anneau à sept rouleaux', groupe(ouverte, entiere, rouleaux)],
    ["Chambres d'huile", cases], ['Plaque à canaux', groupe(plaqueM, ...(suivie ? [canaux] : []))], ['Plaque à canaux, en verre ici', plaqueV], ['Disque distributeur', disque], ['Petit cardan du disque', c2], ["Plaque d'équilibrage et rondelle ressort", equilibre], ['Huile des galeries', ga, gb],
    ['Orifice A', bA, ...vrai(fa)], ['Orifice B', bB, ...vrai(fb)], ['Drain', boyau(0.071, 0, 0.0095, 0.142), ...vrai(fd)],
  ];
  const scies = Array.from({ length: n }, (_, i) => i).filter((i) => !pleins.includes(i)); // chambres, canaux et rouleaux emportés par la scie
  return { pieces, montrer(vue) { // 'coupe' : tout le moteur, ouvert ; 'cardan' : le rotor est scié aussi ; 'disque' : vu de dos, sans le corps arrière ; 'rotor' : sans le disque non plus
    const coupe = vue === 'coupe' || vue === 'cardan'; voir(coupe, dos, equilibre, ga, gb, plaqueM, ouverte); voir(!coupe, entiere); voir(vue === 'disque', plaqueV); voir(vue !== 'rotor', disque, c2, canaux); voir(vue === 'rotor', rotor.children[1]); voir(vue !== 'cardan', rotor.children[0]); voir(vue === 'cardan', scieR); voir(coupe, bA, bB, fa, fb);
    cases.coupe = coupe; rouleaux.absents = canaux.absents = coupe ? scies : [];
  }, regler(t, sens) {
    const u = -z * t, A = sens > 0 ? M.pression : M.retour, B = sens > 0 ? M.retour : M.pression; rotor.position.set(0, ec * Math.cos(u), ec * Math.sin(u)); rotor.rotation.x = t; if (scieR.visible) scieR.regler(u, t); rouleaux.regler(u); cases.regler(u, sens); if (suivie) canaux.regler(u, sens);
    tourne.rotation.x = t; dents.regler(t); r1.tourner(t * k1); r2.tourner(t * k2); disque.rotation.x = t; pencher(c1, 0.036, 0.075, u, t); pencher(c2, 0.163, -0.036, u, t);
    for (const o of [ga, huile[0], fa]) if (o) teinter(o, A); for (const o of [gb, huile[1], fb]) if (o) teinter(o, B); if (suivie) { fa.avancer(((t / TAU) * 21) / 11); fb.avancer(((t / TAU) * 15) / 8); fd.avancer((sens * t) / TAU); } // un nombre entier de tronçons par tiers de tour : la boucle se referme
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

/** Leçon du moteur orbital. Fenêtres : l'ensemble en coupe [0, 12], le distributeur vu de dos [16, 20], le rotor seul [24, 36], le cardan [40, 52], le sens inverse [56, 68]. Un tour d'arbre dure 12 s, ou 6 s dans la première et la dernière : leur départ est calé pour que la chambre sciée soit en train de se remplir au quart, au milieu et aux trois quarts de la fenêtre, comme le texte le dit. */
export function orbital({ P, T }, { z = 6, place = false }) {
  const e = 2, mo = orbitalCarre({ m: M.noir, z, place });
  for (const [nom, ...l] of mo.pieces) { const g = groupe(...l); g.scale.setScalar(e); P(nom, g); }
  T((t) => { const vue = place || t < 14 || t >= 54 ? 'coupe' : t < 22 ? 'disque' : t < 38 ? 'rotor' : 'cardan', sens = !place && t >= 54 ? -1 : 1; mo.montrer(vue); mo.regler((place || (t >= 14 && t < 54) ? 30 * t : t < 14 ? 10 + 60 * t : 41.5 - 60 * (t - 56)) * RAD, sens); });
}
orbital.vue = [0.3, 0.42, 1]; orbital.ecorche = true;

/* ====================================================================================================================
   MOTEUR À PISTONS À AXE BRISÉ (Bosch Rexroth AA6VM). L'arbre et son plateau tournent sur l'axe X ; le barillet tourne sur un axe incliné qui passe
   par le pivot. Sept pistons coniques, à rotule dans le plateau, vont et viennent dans le barillet et l'entraînent par leur flanc : pas de denture.
   Course d'un piston : 2 r sin(inclinaison). La rotule d'angle a est à l'abscisse r cos(a) sin(inclinaison) le long du barillet : son logement grandit
   du côté sin(a) > 0 (vers +Z) quand l'arbre tourne dans le sens positif. La glace fixe a donc deux lumières, une de chaque côté, et deux pleins aux bouts de course.
   Tout est coupé dans un seul plan, celui des deux axes transversaux (y = 0 devant, y' = 0 dans le repère incliné) : il passe par les deux orifices.
   Cotes du dedans et angle minimal supposés ; 25 degrés : manuel Rexroth RE 90600. Dessiné à l'échelle 1, puis mis à la taille e.
   ==================================================================================================================== */
const BR = { piv: 0.022, n: 7, r: 0.05, rb: 0.0477, al: 0.0135, col: 0.0076, L: 0.12, R: 0.071, f0: 0.055, f1: 0.148, c0: 0.0118, c1: 0.007, xc: 0.116, g: 0.1555, Rs: 0.45, piste: 0.176, x: 0.201, max: 25 * RAD, min: 10 * RAD };
const MOITIE = ouvert(-90, 90), dosBarillet = (r) => BR.g + (r * r) / (2 * BR.Rs); // dos du barillet, légèrement creux, posé sur la glace bombée
/** Repère incliné d'un angle a, au pivot du moteur. */
const incline = (a, ...o) => { const g = groupe(...o); g.position.x = BR.piv; g.rotation.z = a; return g; };

/** Fonte du moteur : carter coudé et bloc arrière (orifices, piste de la glace, piston de réglage). Le barillet y balance de 25 à 10 degrés. fin : false pour la version allégée. */
function fontesBrise(peinture, fin = true) {
  const m = M.gris, habit = (g) => { for (const c of g.children) if (c.material === m) c.material = peinture; return g; };
  const { piv, piste, x, max, min } = BR, clos = estFerme(), U = M.usine, F = fin ? M.fonte : U, seg = (n) => (fin ? n : Math.round(n * 0.55)), tour = (a, b, r, q, n = 44) => foret('x', a, b, r, 0, 0, q, seg(n)), cuit = (p, f) => habit(cuire(`axe brisé|${p}|${clos ? 'fermé' : 'ouvert'}${fin ? '' : '|léger'}`, f));
  const boule = (r, q) => en(maille(new THREE.SphereGeometry(r, seg(36), seg(20)), q), piv), ovale = (r, a, b, q) => plaque(stade(r, r, [-0.036, 0], fin ? 28 : 16), a, b, q), trous = [1, -1].flatMap((a) => [1, -1].map((b) => [a * 0.078, b * 0.078]));
  const creux = () => intersecter(unir(boule(0.0755, F), incline(max, tour(-0.004, 0.2, 0.076, F)), incline(min, tour(-0.004, 0.2, 0.076, F))), foret('z', -0.2, 0.2, piste, piv, 0, U, seg(110)), pave(-0.006, 0.3, -0.2, 0.2, -0.2, 0.2, F)); // la cavité s'arrête au roulement
  const carter = cuit('carter', () => soustraire(unir(tour(-0.07, 0.03, 0.086, m), boule(0.0885, m), incline(max, tour(0, 0.16, 0.0895, m)), incline(min, tour(0, 0.19, 0.0895, m)), incline(max, ovale(0.098, 0.147, 0.172, m)), bloc(-0.09, -0.068, -0.1, 0.1, -0.1, 0.1, 0.024, m, 0.002), tour(-0.0985, -0.0895, 0.076, U)),
    incline(max, pave(0.1655, 0.4, -0.3, 0.3, -0.3, 0.3, m)), ...(fin ? [...trous.map(([y, z]) => foret('x', -0.1, -0.06, 0.0095, y, z, U, 18)), radial(0.06, 0.1, 0.0075, 0.012, 130)] : []), tour(-0.11, -0.078, clos ? 0.036 : 0.0225, U, 30),
    ...(clos ? [] : [creux(), tour(-0.006, 0.03, 0.072, F), tour(-0.066, 0.0, 0.0603, U), tour(-0.088, -0.06, 0.036, U, 30), pave(-0.0678, piv, 0.0003, 0.3, -0.3, 0.3, M.coupe), incline(max, pave(0, 0.3, 0.0003, 0.3, -0.3, 0.3, M.coupe))])));
  const fente = (s) => plaque(stade(0.0088, 0.0088, [-0.062, 0], fin ? 28 : 8).map(([y, z]) => [y + 0.012, z + s * BR.rb]), 0.15, x + 0.006, U);
  const arriere = cuit('arrière', () => soustraire(unir(bloc(0.1655, 0.226, -0.132, 0.086, -0.085, 0.085, 0.02, m, 0.003), ...[1, -1].map((s) => bloc(x - 0.0235, x + 0.0235, -0.037, 0.037, s > 0 ? 0.06 : -0.095, s > 0 ? 0.095 : -0.06, 0.007, m, 0.002)), bloc(x - 0.026, x + 0.022, 0.078, 0.107, -0.034, 0.034, 0.008, m, 0.002), bloc(x - 0.024, x + 0.02, 0.1066, 0.115, -0.032, 0.032, 0.006, m, 0.0015)),
    ...[1, -1].flatMap((s) => [foret('z', s > 0 ? 0.03 : -0.12, s > 0 ? 0.12 : -0.03, 0.0135, x, 0, U, seg(28)), ...(fin ? [1, -1] : []).flatMap((a) => [1, -1].map((b) => foret('z', s > 0 ? 0.07 : -0.12, s > 0 ? 0.12 : -0.07, 0.0032, x + a * 0.0128, b * 0.024, U, 12)))]),
    ...(clos ? [] : [((c) => { c.position.x = -piv; const g = groupe(c); g.rotation.z = -max; return g; })(creux()), fente(1), fente(-1), foret('y', -0.108, 0.1, 0.0149, x, 0, U, seg(28)), pave(0.16, x, -0.07, 0.016, -0.0062, 0.0062, U), pave(0.1, 0.4, 0.0003, 0.3, 0.0003, 0.3, M.coupe)])));
  return { carter, arriere: incline(max, arriere), trous };
}

/** Barillet coupé à mi-hauteur : son dehors est rond et ne change pas ; ses sept logements défilent pour de vrai dans la tranche et dans sa face avant. regler(angle). */
function barillet(m, bouches) {
  const { n, rb, al, col, R, f0, f1, c0, c1, xc } = BR, xr = 0.149, rr = 0.066, N = 12, G = [], piece = (nv, I, q) => { const o = mailleVive(nv, I, q), { position, normal } = o.geometry.attributes; G.push(o.geometry); return [o, position.array, normal.array]; }, met = noter;
  const dehors = revol([[f0 + 0.0015, c0], [f0, c0 + 0.0015], [f0, R - 0.002], [f0 + 0.002, R], [xr, R], [dosBarillet(rr), rr], [dosBarillet(0.05), 0.05], [dosBarillet(c1), c1], [xc, c1], [xc, c0]], m, { a0: Math.PI / 2, da: Math.PI, n: 52 }).children[0]; dehors.removeFromParent();
  // tranche : six rectangles de chaque côté, autour du logement que le plan traverse
  const [T, Tp, Tn] = piece(48, Array.from({ length: 12 }, (_, q) => [0, 2, 1, 0, 3, 2].map((k) => k + 4 * q)).flat(), M.coupe); T.scale.x = -1; for (let k = 0; k < 48; k++) met(Tn, k, 0, 1, 0); // hachure inversée, comme celle du bloc arrière
  // parois du logement traversé : tube, fond, passage vers la glace
  const tri = (b, k) => { const v = b + 2 * k; return [v, v + 2, v + 1, v + 1, v + 2, v + 3]; }, [A, Ap, An] = piece(12 * (N + 1), Array.from({ length: 6 }, (_, q) => Array.from({ length: N }, (_, k) => tri(q * 2 * (N + 1), k))).flat(2), M.usine);
  // bouches des logements sur la face avant
  const [B, Bp, Bn] = bouches ? piece(n * (N + 1), Array.from({ length: n }, (_, i) => Array.from({ length: N - 1 }, (_, k) => [i * (N + 1), i * (N + 1) + k + 2, i * (N + 1) + k + 1])).flat(2), M.noir) : []; if (B) for (let k = 0; k < n * (N + 1); k++) met(Bn, k, -1, 0, 0);
  const g = groupe(dehors, T, A, ...(B ? [B] : []));
  const rect = (q, s, xa, xb, za, zb) => { met(Tp, q, -xa, 0, s * za); met(Tp, q + 1, -xa, 0, s * zb); met(Tp, q + 2, -(xb ?? dosBarillet(zb)), 0, s * zb); met(Tp, q + 3, -(xb ?? dosBarillet(za)), 0, s * za); };
  g.regler = (t) => {
    const vu = [null, null];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t, y = rb * Math.cos(a), z = rb * Math.sin(a), f = Math.acos(borne(-y / al, -1, 1)); // en dessous du plan : angles de f à 2 pi - f
      if (B) for (let k = 0; k <= N; k++) { const h = f + ((TAU - 2 * f) * k) / N; met(Bp, i * (N + 1) + k, f0 - 0.0002, y + al * Math.cos(h), z + al * Math.sin(h)); }
      if (Math.abs(y) < al) vu[z > 0 ? 0 : 1] = [y, Math.abs(z), i, a];
    }
    for (const s of [0, 1]) {
      const b = vu[s], sg = s ? -1 : 1, zc = b ? b[1] : rb, y = b ? b[0] : 0, w = b ? Math.sqrt(al * al - y * y) : 0, k = Math.min(w, Math.sqrt(Math.max(0, col * col - y * y))), q = s * 24;
      rect(q, sg, f0, xc, c0, zc - w); rect(q + 4, sg, xc, null, c1, zc - w); rect(q + 8, sg, f0, null, zc + w, rr); rect(q + 20, sg, f0, xr, rr, R); met(Tp, q + 23, -dosBarillet(rr), 0, sg * rr); rect(q + 12, sg, f1, null, zc - w, zc - k); rect(q + 16, sg, f1, null, zc + k, zc + w);
      const o = s * 6 * (N + 1), f = b ? Math.acos(borne(-y / al, -1, 1)) : Math.PI, h = b ? Math.acos(borne(-y / col, -1, 1)) : Math.PI, xd = dosBarillet(zc);
      for (let j = 0; j <= N; j++) {
        const u = f + ((TAU - 2 * f) * j) / N, v = h + ((TAU - 2 * h) * j) / N, cu = Math.cos(u), su = Math.sin(u) * sg, cv = Math.cos(v), sv = Math.sin(v) * sg, z = sg * zc;
        const P = [[f0, al, cu, su], [f1, al, cu, su], [f1, al, cu, su], [f1, col, cv, sv], [f1, col, cv, sv], [xd, col, cv, sv]];
        P.forEach(([x, r, c, e], p) => { const k2 = o + (p >> 1) * 2 * (N + 1) + 2 * j + (p & 1); met(Ap, k2, x, y + r * c, z + r * e); if (p >> 1 === 1) met(An, k2, -1, 0, 0); else met(An, k2, 0, -c, -e); });
      }
    }
    for (const q of G) q.attributes.position.needsUpdate = q.attributes.normal.needsUpdate = true;
  };
  A.material = M.usine; g.regler(0); return g;
}
/** Barillet de verre, coupé court, pour voir la glace et l'huile à travers lui : un fin bord d'acier et la seule paroi du fond, qui ne pâlit pas les couleurs. */
function barilletVerre(x0 = 0.094) {
  const { R } = BR, x1 = dosBarillet(R), g = new THREE.CylinderGeometry(R, R, x1 - x0, 52, 1, true).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 0, 0), I = g.index.array, N = g.attributes.normal.array;
  for (let i = 0; i < I.length; i += 3) { const k = I[i]; I[i] = I[i + 1]; I[i + 1] = k; } for (let i = 0; i < N.length; i++) N[i] = -N[i];
  return groupe(maille(g, M.verre), net(bague(x0, x0 + 0.0016, R - 0.002, R, M.acier)));
}
/** Piston conique d'une pièce : rotule au zéro, tige qui s'évase, tête bombée à deux gorges. L'axe est X. */
function profilPiston(fin = true, { L = BR.L, rot = 0.0135, cou = 0.0072, tete = 0.0131 } = {}) {
  const x0 = Math.sqrt(rot * rot - cou * cou), k = Math.acos(x0 / rot), N = fin ? 8 : 4, P = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI - ((Math.PI - k) * i) / N; return [rot * Math.cos(a), rot * Math.sin(a)]; });
  if (!fin) return [...P, [x0 + 0.004, cou], [L - 0.024, tete - 0.0022], [L - 0.02, tete], [L - 0.002, tete], [L, tete - 0.002], [L, 0]];
  return [...P, [x0 + 0.004, cou], [L - 0.024, tete - 0.0022], [L - 0.022, tete - 0.0006], [L - 0.018, tete], [L - 0.0155, tete], [L - 0.0155, tete - 0.001], [L - 0.0135, tete - 0.001], [L - 0.0135, tete], [L - 0.0105, tete], [L - 0.0105, tete - 0.001], [L - 0.0085, tete - 0.001], [L - 0.0085, tete], [L - 0.003, tete - 0.0002], [L, tete - 0.002], [L, 0]];
}
const _m = new THREE.Matrix4(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1);
/** Glace fixe de bronze : bombée côté barillet, courbe côté piste, deux lumières en haricot et le trou du guide. */
const HARICOT = [15, 165]; // degrés ; l'autre est à l'opposé
function glace(fin = true) {
  const { rb, piste, g, Rs } = BR, R = 0.068, leger = fin ? '' : '|léger', lens = revol([[dosBarillet(0), 0], ...(fin ? [0.25, 0.5, 0.75, 1] : [0.5, 1]).map((k) => [dosBarillet(R * k), R * k]), [0.2, R], [0.2, 0]], M.bronze, { n: fin ? 56 : 28 });
  const haricot = (s, a = 0, b = 0.3, d = 0.008, m = M.bronze, j = 0) => plaque(secteur(rb - d, rb + d, (s > 0 ? HARICOT[0] + j : 180 + HARICOT[0] + j) * RAD, (s > 0 ? HARICOT[1] - j : 180 + HARICOT[1] - j) * RAD, fin ? 18 : 8), a, b, m);
  const dos = () => foret('z', -0.1, 0.1, piste - 0.0004, 0, 0, M.bronze, fin ? 110 : 60), plat = cuire(`axe brisé|glace${leger}`, () => soustraire(intersecter(lens, dos()), haricot(1), haricot(-1), foret('x', 0.1, 0.2, BR.c1, 0, 0, M.bronze, fin ? 20 : 10)));
  const huile = (s, nom, m) => cuire(`axe brisé|lumière ${nom}`, () => intersecter(haricot(s, g + 0.0035, 0.2, 0.0077, m, 1), ((q) => { q.material = m; return q; })(dos())));
  return { plat, huile: fin ? [huile(1, 'A', M.pression), huile(-1, 'B', M.retour)] : [] };
}
/** Huile des logements : une colonne pleine par piston, rouge ou bleue, et son passage vers la glace. Pleine, parce qu'un rouge clair devant un bleu donnerait du violet. regler(angle, tête d'un piston d'angle a, sens). */
function huileLogements(fin) {
  const { n, rb, al, col, f1 } = BR, geo = new THREE.CylinderGeometry(al * 0.975, al * 0.975, 1, fin ? 24 : 12).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), g = groupe(...[M.pression, M.retour].map((m) => exemplaires(geo, m, 2 * n))), e = new THREE.Vector3(), q = [0, 0];
  for (const o of g.children) { o.castShadow = false; o.userData.vif = o.userData.net = true; }
  g.regler = (t, tete, sens) => {
    q[0] = q[1] = 0;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t, c = Math.sin(a) * sens > 0 ? 0 : 1, y = rb * Math.cos(a), z = rb * Math.sin(a), x = tete(a), o = g.children[c]; o.placer(q[c]++, x, y, z, 0, e.set(f1 - x, 1, 1)); o.placer(q[c]++, f1, y, z, 0, e.set(dosBarillet(rb) - f1, col / al, col / al)); }
    for (let c = 0; c < 2; c++) { const o = g.children[c]; if (!q[c]) o.placer(0, f1, 0, 0, 0, RIEN); o.count = Math.max(1, q[c]); o.fini(); }
  };
  return g;
}

/** Toutes les pièces du moteur, à l'échelle 1. detail : roulements à cages, segments, ressort, réglage, huile en tronçons. bout : abscisse du bout d'arbre. ports : deux boyaux courts. */
function corpsBrise({ m, detail = false, bout = -0.12, ports = false, tilt = BR.max }) {
  const { piv, n, r, rb, L, x, max, xc } = BR, suivie = huileSuivie() && !estFerme(), { carter, arriere, trous } = fontesBrise(m, detail), out = { carter: groupe(carter), arriere: groupe(arriere) }, acier = detail ? M.sombre : M.acier;
  // Arbre, plateau à sept cuvettes et sa plaque de retenue
  const perce = Array.from({ length: n }, (_, i) => cercle(0.0131, detail ? 24 : 10, ...polaire(r, (i * TAU) / n)));
  const axe = souder(arbre([[bout, -0.092, 0.0174], [-0.092, -0.066, 0.0198], [-0.066, -0.006, 0.0205], [-0.006, 0, 0.034], [0, piv, 0.0675]], M.acier, { n: detail ? 44 : 20 }), cannelures(bout + 0.002, -0.0945, 0.0174, 13, 0.0034),
    ...(detail ? [...perce.map((c, i) => plaque(cercle(0.0152, 24, ...polaire(r, (i * TAU) / n)), piv, piv + 0.0003, M.sombre, [c])), plaque(secteur(0.0672, 0.0679, -0.07, 0.07, 4), 0.0015, piv - 0.0015, M.jaune), plaque(secteur(0.0635, 0.0664, -0.07, 0.07, 4), piv, piv + 0.0004, M.jaune)] : []));
  const retenue = souder(plaque(cercle(0.066, detail ? 56 : 24), piv + 0.0001, piv + 0.0042, acier, [...perce, cercle(0.0125, detail ? 20 : 8)]), ...(detail ? [couronneVis({ n, r: 0.0578, x: piv + 0.0042, a0: Math.PI / n, d: 0.0052, genre: 'chc', rondelle: false, m: M.sombre })] : [])); out.retenue = retenue;
  out.flasque = detail ? groupe(axe, retenue) : souder(groupe(axe, retenue)); if (detail) net(out.flasque);
  // Roulements coniques montés en opposition, joint à lèvre
  let roul;
  if (detail) { const a = conique(-0.064, -0.039, 0.0205, 0.0602, MOITIE, -1), b = conique(-0.031, -0.006, 0.0205, 0.0602, MOITIE, 1); for (const q of [a, b]) for (const c of q.roulants.children.slice(1)) { c.userData.vif = false; q.add(c); } const ka = calage(a), kb = calage(b); roul = { tourner(t) { a.tourner(t * ka); b.tourner(t * kb); } }; out.roulements = souder(groupe(a, b, bague(-0.039, -0.031, 0.05, 0.0602, M.sombre, MOITIE))); contreHachure(out.roulements); contreHachure(out.arriere); out.carter.add(souder(groupe(levres(-0.088, -0.074, 0.0198, 0.036, MOITIE)))); }
  else { const g = exemplaires(new THREE.CylinderGeometry(0.0062, 0.0062, 0.021, 8).rotateZ(Math.PI / 2), M.chrome, 26); for (let i = 0; i < 26; i++) g.placer(i, i % 2 ? -0.0185 : -0.0515, ...polaire(0.0395, (i * TAU) / 26)); g.fini(); g.userData.vif = true; roul = { tourner(t) { g.rotation.x = 0.44 * t; } }; out.carter.add(g); }
  out.carter.add(semis(trous.map(([y, z]) => [-0.068, y, z]), [1, 0, 0], { d: 0.0175, rondelle: detail, m: detail ? M.zingue : M.usine })); if (!detail) souder(out.carter);
  if (!detail && !estFerme()) { const pr = revol([[-0.036, 0], [-0.036, 0.0147], [0.036, 0.0147], [0.036, 0]], M.usine, { n: 10 }); pr.rotation.z = Math.PI / 2; out.arriere.add(incline(max, en(groupe(pr), x))); souder(out.arriere); } // piston de réglage, tout simple
  // Barillet, glace, axe central et son ressort : ils balancent ensemble autour du pivot
  const bar = barillet(detail ? M.sombre : M.sombre, detail), { plat, huile } = glace(detail), cols = huileLogements(detail); out.barillet = bar; out.glace = plat; out.lumieres = huile.map(net);
  const penche = []; out.penche = (...o) => { const g = incline(tilt, ...o); penche.push(g); return g; }; out.cols = cols; if (!detail) out.fut = out.penche(bar, plat, cols);
  if (detail) {
    const B = Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * 2.5; return [0.0105 * Math.cos(a), 0.0105 * Math.sin(a)]; }), tige = revol([...B, [0.05, 0.0063], [0.053, 0.0063], [0.053, 0.0108], [0.057, 0.0108], [0.057, 0.0063], [0.158, 0.0063], [0.159, 0.005], [0.159, 0]], M.acier, { n: 24 }), res = ressortVif(0.0091, 0.0014, 9); res.regler(0.057, xc); net(tige); out.axe = groupe(tige, res);
    // Piston de réglage : il descend dans le bloc arrière ; son doigt emmène la glace
    const pr = revol([[-0.036, 0], [-0.036, 0.0132], [-0.0345, 0.0147], [-0.027, 0.0147], [-0.027, 0.0138], [-0.025, 0.0138], [-0.025, 0.0147], [0.025, 0.0147], [0.025, 0.0138], [0.027, 0.0138], [0.027, 0.0147], [0.0345, 0.0147], [0.036, 0.0132], [0.036, 0]], M.chrome, { n: 32 }); pr.rotation.z = Math.PI / 2;
    const doigt = revol([[-0.0418, 0], [-0.0418, 0.0022], [-0.0395, 0.0048], [-0.036, 0.0058], [-0.0325, 0.0048], [-0.031, 0.0042], [-0.01, 0.0042], [-0.01, 0]], M.chrome, { n: 18 }); out.piston = en(net(souder(pr, doigt)), x);
    const com = revol([[0, 0], [0, 0.0146], [1, 0.0146], [1, 0]], M.pression, { n: 24 }); com.rotation.z = Math.PI / 2; com.position.x = x; com.userData.dense = true; out.commande = com; out.reglage = incline(max, out.piston, com);
  }
  // Pistons : une rotule dans le plateau, la tête dans son logement
  const geo = revol(profilPiston(detail), M.chrome, { n: detail ? 22 : 12 }).geometry, P = exemplaires(geo, M.chrome, n), S = detail && exemplaires(souder(...[0.0145, 0.0095].map((d) => bague(L - d - 0.0009, L - d + 0.0009, 0.0118, 0.01335, M.sombre, { n: 22 }))).children[0].geometry, M.sombre, n); out.pistons = groupe(P, ...(S ? [S] : [])); for (const q of out.pistons.children) { q.userData.vif = true; q.userData.net = true; }
  let inc = tilt; const tete = (a) => { const y = r * Math.cos(a), z = r * Math.sin(a), dy = rb * Math.cos(a) - y * Math.cos(inc), dz = rb * Math.sin(a) - z; return y * Math.sin(inc) + Math.sqrt(L * L - dy * dy - dz * dz); }; // abscisse de la tête, le long du barillet
  const rails = [];
  if (ports && suivie) { // deux boyaux courts et leurs écrous, en deux mailles ; deux longs tronçons d'huile par boyau
    const tubes = groupe(), tronc = new THREE.CapsuleGeometry(1, 1, 2, 8).rotateZ(Math.PI / 2), ecr = (r) => revol([[0, 0.0125], [0, r], [0.018, r], [0.018, 0.0125]], M.zingue, { n: 6 });
    for (const s of [1, -1]) { const l = [[x, 0.06, 0.3], [x, 0.04, 0.2], [x, 0, 0.125], [x, 0, 0.0955]].map(([a, h, w]) => [a, h, s * w]), f = flux([...l, [x, 0, s * 0.045]], M.pression, { n: 5, r: 0.0085 }), e1 = ecr(0.023), e2 = ecr(0.021); f.geometry = tronc; rails.push(horsTaille(f)); e1.rotation.y = -s * Math.PI / 2; e1.position.set(x, 0, s * 0.0955); e2.quaternion.setFromUnitVectors(_X, _c.set(0, -0.02, -s * 0.1).normalize()); e2.position.set(...l[0]); tubes.add(maille(new THREE.TubeGeometry(courbe(l), 12, 0.0135, 10), M.verre), e1, e2); }
    out.arriere.add(incline(max, horsTaille(souder(tubes)), ...rails));
  }
  /** t : angle de l'arbre ; sens : +1 quand la pression entre du côté +Z ; a : inclinaison ; q : quantité d'huile passée (par défaut, l'angle). */
  out.regler = (t, sens = 1, a = inc, q = t) => {
    inc = a; for (const g of penche) g.rotation.z = a; out.flasque.rotation.x = t; roul.tourner(t); bar.regler(t); cols.regler(t, tete, sens); const co = Math.cos(a), si = Math.sin(a);
    for (let i = 0; i < n; i++) { const f = (i / n) * TAU + t, y = r * Math.cos(f), z = r * Math.sin(f), h = tete(f), v = rb * Math.cos(f); _b.set(piv, y, z); _c.set(h * co - v * si, h * si + v * co - y, rb * Math.sin(f) - z).normalize(); _q.setFromUnitVectors(_X, _c); _m.compose(_b, _q, _1); for (const o of out.pistons.children) o.setMatrixAt(i, _m); }
    for (const o of out.pistons.children) { o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; o.boundingBox = null; }
    if (out.piston) { const y = -0.165 * Math.tan(max - a); out.piston.position.y = y; out.commande.position.y = y + 0.036; out.commande.scale.x = 0.1 - 0.036 - y; }
    const A = sens > 0 ? M.pression : M.retour, B = sens > 0 ? M.retour : M.pression; if (detail) { teinter(huile[0], A); teinter(huile[1], B); } rails.forEach((f, i) => { f.avancer((i ? -0.3 : 0.3) * q); teinter(f, i ? B : A); });
  };
  out.regler(0); return out;
}

/** Moteur à pistons à axe brisé, arbre vers -X à partir de x ; version allégée pour les autres mécanismes. tourner(angle, sens) ; incliner(angle) change la cylindrée ;
 *  orifices : bouches A (+Z) et B (-Z), dans le repère de celui qui appelle ; la conduite y arrive par le côté, le long de Z. */
export function moteurBrise(x, { e = 1, tilt = BR.max, m = M.gris, ports = false } = {}) {
  const mo = corpsBrise({ m, tilt, ports }), taille = (o) => { const g = groupe(o); g.scale.setScalar(e); g.position.x = x; return g; }, out = { k: (v) => x + v * e, orifices: [1, -1].map((s) => [x + e * (BR.piv + BR.x * Math.cos(BR.max)), e * BR.x * Math.sin(BR.max), s * e * 0.095]) }; let avant = null, a = tilt, passe = 0;
  for (const q of ['carter', 'arriere', 'flasque', 'fut', 'pistons']) out[q] = taille(mo[q]);
  out.incliner = (v) => { a = v; }; out.tourner = (t, sens = 1) => { if (avant != null) passe += borne(t - avant, -1, 1); avant = t; mo.regler(t, sens, a, passe); }; out.tourner(0); avant = null; return out;
}

const LENT = 45 * RAD; // vitesse de l'arbre à pleine inclinaison, radians par seconde
let _course = null;
/** Étape de l'inclinaison, 14 s : 25 degrés, descente à 10, maintien, retour. Le débit ne change pas : la vitesse suit sin(25) / sin(inclinaison). Le retour est calé pour finir sur trois tours entiers. */
function course() {
  if (_course) return _course; const D = 14, N = 700, { max, min } = BR, inc = (s, r) => max + (min - max) * (doux((s - 2.5) / 2) - doux((s - r) / 2)), somme = (r) => { const A = [0]; for (let i = 0; i < N; i++) A.push(A[i] + ((LENT * D) / N) * (Math.sin(max) / Math.sin(inc(((i + 0.5) * D) / N, r)))); return A; };
  const but = 3 * TAU; let a = 6, b = 12; for (let k = 0; k < 24; k++) { const c = (a + b) / 2; if (somme(c).at(-1) < but) a = c; else b = c; }
  const A = somme(a); _course = { D, inc: (s) => inc(s, a), angle: (s) => { const f = borne(s / D) * N, i = Math.min(N - 1, Math.floor(f)); return A[i] + (f - i) * (A[i + 1] - A[i]); } }; return _course;
}

/** Leçon du moteur à axe brisé. Fenêtres : l'ensemble [0, 8], la glace [10, 18], les rotules [20, 28], l'inclinaison [30, 44], les deux sens [46, 54]. */
export function brise({ P, T }, { place = false }) {
  const e = 1.8, { x, n, R, f0, c0, c1, max } = BR, clos = estFerme(), suivie = huileSuivie() && !clos, mo = corpsBrise({ m: M.noir, detail: true, bout: -0.158 }), poser = (nom, ...o) => { const g = groupe(...o.filter(Boolean)); g.scale.setScalar(e); P(nom, g); return g; };
  // Orifices à bride : coude de tube tenu par deux demi-brides, puis un bout de boyau clair
  const coude = (s) => { const z = s * 0.095, l = [[x, 0, z + s * 0.012], [x, 0, z + s * 0.034], [x + 0.008, 0, z + s * 0.052], [x + 0.026, 0, z + s * 0.061], [x + 0.046, 0, z + s * 0.062]], tube = maille(new THREE.TubeGeometry(courbe(l), 22, 0.0166, 18), M.zingue), fin = revol([[0, 0.0135], [0, 0.0205], [0.003, 0.022], [0.0145, 0.022], [0.0165, 0.0205], [0.0165, 0.0135]], M.zingue, { n: 6 }), g = fin.geometry.toNonIndexed(); g.computeVertexNormals(); fin.geometry = g; fin.position.set(x + 0.044, 0, z + s * 0.062);
    const q = groupe(brideSAE([x, 0, z], [0, 0, s], 0.0135), tube, fin); if (suivie && !place) { const v = maille(new THREE.CylinderGeometry(0.0135, 0.0135, 0.045, 20, 1, true).rotateZ(Math.PI / 2), M.verre), b = revol([[0.1155, 0.0125], [0.1155, 0.0162], [0.1215, 0.0162], [0.1215, 0.0125]], M.zingue, { n: 20 }); v.position.set(x + 0.095, 0, z + s * 0.062); b.position.set(x - 0.001, 0, z + s * 0.062); q.add(v, b); } return horsTaille(souder(q)); };
  const filet = (s) => suivie && flux([[x + (place ? 0.05 : 0.112), 0, s * 0.157], [x + 0.046, 0, s * 0.157], [x + 0.022, 0, s * 0.155], [x + 0.004, 0, s * 0.142], [x, 0, s * 0.12], [x, 0, s * 0.085], [x - 0.001, 0, s * 0.058], [x - 0.012, 0, s * 0.049], [0.179, 0, s * 0.0478]], M.pression, { n: 22, r: 0.0066 }), fa = filet(1), fb = filet(-1);
  const drain = groupe(adaptateur([0.012, 0.0875, 0], 0.0075), ...(place || clos ? [] : [boutDeBoyau(0.012, 0, 0.104, 0.138, 0.0075)])); drain.rotation.x = 130 * RAD; const fd = suivie && flux([[0.012, ...polaire(0.074, 130 * RAD)], [0.012, ...polaire(0.1, 130 * RAD)], [0.012, ...polaire(place ? 0.106 : 0.134, 130 * RAD)]], M.huile, { n: 6, r: 0.0036 });
  const visser = semis([...(clos ? [1, -1] : [-1]).flatMap((b) => [-0.018, 0.014].map((a) => [x + a, 0.115, b * 0.025]))], [0, 1, 0], { d: 0.008, genre: 'chc', rondelle: false, m: M.sombre }), dos = semis([[0.066, -0.06], [-0.112, 0.06], [-0.112, -0.06], ...(clos ? [[0.066, 0.06]] : [])].map(([y, z]) => [0.226, y, z]), [1, 0, 0], { d: 0.011, genre: 'chc', rondelle: false, m: M.sombre }); mo.arriere.add(incline(max, souder(visser, dos, bouchon([x, -0.1318, 0], [0, -1, 0], 0.024))));
  if (clos) {
    poser('Carter coudé', mo.carter, plaquette([-0.022, 0, 0.0862], [0, 0, 1], 0.05, 0.028)); poser('Carter arrière à deux orifices', mo.arriere); poser('Arbre cannelé', mo.flasque); poser('Orifices A et B', incline(max, coude(1), coude(-1))); poser('Drain', horsTaille(drain)); return;
  }
  const verre = barilletVerre(), demi = (o) => { const q = revol([[f0, c0], [f0, R], [0.149, R], [dosBarillet(0.066), 0.066], [dosBarillet(c1), c1]], M.sombre, { n: 48, ...o }), d = q.isMesh ? q : q.children[0]; d.removeFromParent(); voiler(d); delete d.userData.opaque; return net(d); }, dessus = demi({ a0: -Math.PI / 2, da: Math.PI }), barG = mo.penche(mo.barillet, verre, dessus), axeG = mo.penche(mo.axe);
  poser('Carter coudé', mo.carter); poser('Carter arrière à deux orifices', mo.arriere); poser('Arbre et plateau', mo.flasque); poser('Roulements coniques', mo.roulements); poser('Pistons à rotule', mo.pistons); poser('Barillet', barG); poser('Glace à deux lumières', mo.penche(mo.glace, ...mo.lumieres)); poser('Axe central et ressort', axeG);
  poser('Huile des logements', mo.penche(mo.cols)); poser('Piston de réglage', mo.reglage); poser('Orifice A', incline(max, coude(1), ...(fa ? [fa] : []))); poser('Orifice B', incline(max, coude(-1), ...(fb ? [fb] : []))); poser('Drain', horsTaille(drain), fd);
  const c = course();
  T((t) => {
    const vue = !place && t >= 9 && t < 19 ? 'glace' : 'coupe', coupe = vue === 'coupe'; let a = t * LENT, inc = max, q = a, sens = 1, d = t / 24;
    if (!place && t >= 29 && t < 45) { const s = borne(t - 30, 0, c.D); a = c.angle(s); inc = c.inc(s); q = ((s / c.D) * TAU * 16) / 9; d = s / 21; } // débit constant : l'huile avance toujours au même pas
    else if (!place && t >= 45) { const s = borne(t - 46, 0, 8); sens = s < 4 ? 1 : -1; a = Math.PI * doux(s < 4 ? s / 4 : (8 - s) / 4); q = a; }
    voir(coupe, mo.carter, mo.flasque, mo.roulements, mo.pistons, mo.barillet, dessus, mo.axe, drain, fd); voir(!coupe, verre); voir(coupe && (place || t < 19 || t >= 29), mo.retenue); mo.regler(a, sens, inc, q);
    const A = sens > 0 ? M.pression : M.retour, B = sens > 0 ? M.retour : M.pression; if (suivie) { fa.avancer(q / TAU); teinter(fa, A); fb.avancer(-q / TAU); teinter(fb, B); fd.avancer(d); }
  });
}
brise.vue = [0.12, 0.8, 1]; brise.ecorche = true;
