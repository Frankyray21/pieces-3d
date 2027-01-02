// Groupes moteurs : moteur électrique et ses pompes, moteur diesel et ses pompes, d'un bout à l'autre de la ligne d'arbre.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, borne, boite, cercle, courbe, denture, en, engrene, estFerme, exemplaires, groupe, horsTaille, maille, ouvert, plaque, polaire, revol, souder, stade, teinter } from './outils.js';
import { cannelures, clavette, plaquette } from './quincaillerie.js';
import { bloc, cuire, devantPlan, foret, pave, quartier, soustraire, unir } from './solide.js';
import { COULEURS } from './electricite.js';
import { pompeAxiale } from './pompes.js';

/* ================= Plusieurs matières, une seule maille ================= */
// Un groupe porte des dizaines de petites pièces, et chaque matière coûte un appel de dessin. Ici, la couleur, l'éclat et le grain passent dans les sommets :
// une pièce nommée ne coûte qu'un appel. Les corps peints gardent leur matière de M : la page peut ainsi les passer en verre quand on regarde de dos.
const GRAINS = new Map([...['gris', 'rouge', 'jaune', 'bleu', 'noir', 'fonte', 'alu', 'peinture'].map((k) => [M[k], 1]), ...['acier', 'sombre', 'bronze', 'cuivre', 'usine', 'laiton'].map((k) => [M[k], 2]), [M.coupe, 3]]);
const teintes = new Map();
/** Matière de dessin d'une pièce fondue : couleur, rugosité, métal, grain (0 lisse, 1 fonte, 2 tourné, 3 scié, 4 tôles empilées le long de X). */
function teinte(hex, rugueux = 0.5, metal = 0, grain = 0) {
  const k = [hex, rugueux, metal, grain].join(); if (!teintes.has(k)) { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: rugueux, metalness: metal }); m.userData.grain = grain; teintes.set(k, m); } return teintes.get(k);
}
const TOUT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
TOUT.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aFini; varying vec3 vFini, vPiece;\nvoid main() {\n vFini = aFini; vPiece = position;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vFini, vPiece;
float hG(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bG(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hG(i), hG(i + vec3(1, 0, 0)), f.x), mix(hG(i + vec3(0, 1, 0)), hG(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hG(i + vec3(0, 0, 1)), hG(i + vec3(1, 0, 1)), f.x), mix(hG(i + vec3(0, 1, 1)), hG(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
{ float w = length(fwidth(vPiece)), wx = fwidth(vPiece.x), d = dot(vPiece, vec3(1.0, 0.8, 0.8)) * 110.0, wd = fwidth(d), l = vPiece.x * 130.0, wl = fwidth(l), g = bG(vPiece * 30.0);
  roughnessFactor = vFini.x; metalnessFactor = vFini.y;
  if (vFini.z > 3.5) { diffuseColor.rgb *= 1.0 - 0.42 * (1.0 - smoothstep(0.35, 0.9, wl)) * smoothstep(0.55, 0.85, abs(fract(l) * 2.0 - 1.0)); diffuseColor.rgb *= 0.92 + 0.14 * g; }
  else if (vFini.z > 2.5) { diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.25, 0.7, wd)) * smoothstep(0.62, 0.8, abs(fract(d) * 2.0 - 1.0)); diffuseColor.rgb *= 0.93 + 0.14 * g; }
  else if (vFini.z > 1.5) { float n = bG(vec3(vPiece.x * 900.0, 1.5, 2.5)), v = 1.0 - smoothstep(0.35, 1.2, wx * 900.0); diffuseColor.rgb *= 0.9 + 0.12 * g + (n - 0.5) * 0.2 * v; roughnessFactor = clamp(roughnessFactor + (n - 0.5) * 0.18 * v + (g - 0.5) * 0.16, 0.05, 1.0); }
  else if (vFini.z > 0.5) { diffuseColor.rgb *= 0.86 + 0.2 * g + (bG(vPiece * 420.0) - 0.5) * 0.16 * (1.0 - smoothstep(0.3, 1.1, w * 420.0)); roughnessFactor = clamp(roughnessFactor + (g - 0.5) * 0.3, 0.05, 1.0); } }`);
};
TOUT.customProgramCacheKey = () => 'groupes-tout';
/** Réunit des pièces qui bougent ensemble, quelles que soient leurs matières, en une seule maille. Les exemplaires sont dépliés. */
function fondre(...objets) {
  const g = groupe(...objets), L = [], m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(); let nv = 0, ni = 0; g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh || !o.visible) return; const q = o.geometry, n = o.isInstancedMesh ? o.count : 1;
    for (let i = 0; i < n; i++) { const t = o.matrixWorld.clone(); if (o.isInstancedMesh) { o.getMatrixAt(i, m4); t.multiply(m4); } L.push([q, t, o.material]); nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
  });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), F = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
  for (const [q, t, m] of L) {
    const p = q.attributes.position.array, r = q.attributes.normal.array, x = q.index?.array, n = p.length / 3, e = t.elements, c = m.color, grain = m.userData.grain ?? GRAINS.get(m) ?? 0, k = n3.getNormalMatrix(t).elements, deja = m === TOUT;
    for (let i = 0, j = a * 3; i < n * 3; i += 3, j += 3) {
      const X = p[i], Y = p[i + 1], Z = p[i + 2], u = r[i], v = r[i + 1], w = r[i + 2], A = k[0] * u + k[3] * v + k[6] * w, B = k[1] * u + k[4] * v + k[7] * w, D = k[2] * u + k[5] * v + k[8] * w, l = Math.hypot(A, B, D) || 1;
      P[j] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[j + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[j + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14];
      N[j] = A / l; N[j + 1] = B / l; N[j + 2] = D / l; C[j] = c.r; C[j + 1] = c.g; C[j + 2] = c.b; F[j] = m.roughness; F[j + 1] = m.metalness; F[j + 2] = grain;
    }
    if (deja) { C.set(q.attributes.color.array, a * 3); F.set(q.attributes.aFini.array, a * 3); } // une maille déjà fondue garde ses couleurs
    const s = x ? x.length : n, miroir = t.determinant() < 0; for (let i = 0; i < s; i++) { const h = miroir ? (i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i) : i; I[b + i] = a + (x ? x[h] : h); } a += n; b += s;
  }
  const s = new THREE.BufferGeometry(), A = (q) => new THREE.BufferAttribute(q, 3);
  s.setAttribute('position', A(P)); s.setAttribute('normal', A(N)); s.setAttribute('color', A(C)); s.setAttribute('aFini', A(F)); s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); s.setIndex(new THREE.BufferAttribute(I, 1));
  return maille(s, TOUT);
}
/** Adoucit les facettes d'un contour courbe : deux faces qui se suivent à moins de trente degrés partagent leur éclairage, les vraies arêtes restent vives. */
function lisser(o, seuil = 0.86) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), p = g.attributes.position.array, nt = p.length / 9, N = new Float32Array(nt * 3), n = new Float32Array(p.length), coins = new Map();
  for (let i = 0; i < nt; i++) { const k = i * 9, ax = p[k + 3] - p[k], ay = p[k + 4] - p[k + 1], az = p[k + 5] - p[k + 2], bx = p[k + 6] - p[k], by = p[k + 7] - p[k + 1], bz = p[k + 8] - p[k + 2]; N[i * 3] = ay * bz - az * by; N[i * 3 + 1] = az * bx - ax * bz; N[i * 3 + 2] = ax * by - ay * bx; }
  for (let v = 0; v < nt * 3; v++) { const c = `${Math.round(p[v * 3] * 1e5)},${Math.round(p[v * 3 + 1] * 1e5)},${Math.round(p[v * 3 + 2] * 1e5)}`, l = coins.get(c); if (l) l.push(v); else coins.set(c, [v]); }
  for (const l of coins.values()) for (const v of l) { const f = Math.floor(v / 3) * 3, lf = Math.hypot(N[f], N[f + 1], N[f + 2]) || 1; let x = 0, y = 0, z = 0;
    for (const w of l) { const q = Math.floor(w / 3) * 3, lq = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; if ((N[f] * N[q] + N[f + 1] * N[q + 1] + N[f + 2] * N[q + 2]) / (lf * lq) > seuil) { x += N[q]; y += N[q + 1]; z += N[q + 2]; } }
    const d = Math.hypot(x, y, z) || 1; n[v * 3] = x / d; n[v * 3 + 1] = y / d; n[v * 3 + 2] = z / d; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.geometry = g; return o;
}
/** Corps peint en m et tout ce qui tient à lui : la peinture à part (elle devient du verre vue de dos), le reste en une maille. La fonte brute du dedans prend la teinte du corps. */
function enveloppe(m, ...objets) {
  const g = groupe(...objets), peints = [], reste = []; g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.isMesh) return; const p = o.material === m || o.material === M.fonte, q = maille(o.geometry, p ? m : o.material); if (o.isInstancedMesh) { reste.push(o); return; } q.applyMatrix4(o.matrixWorld); (p ? peints : reste).push(q); });
  const P = peints.length ? [...souder(groupe(...peints)).children] : []; const k = m === M.alu ? 30 : 16; for (const q of P) { q.geometry.scale(k, k, k); q.scale.setScalar(1 / k); } // le grain de la peinture suit les cotes de la maille : plus fin, il ne fait pas de carreaux de près
  return groupe(...P, ...(reste.length ? [fondre(...reste)] : []));
}
/** Copies à leur place des mailles de racine que garde le test. */
function prendre(racine, test) { const L = []; racine.updateWorldMatrix(true, true); racine.traverse((o) => { if (!o.isMesh || !test(o)) return; const q = maille(o.geometry, o.material); q.applyMatrix4(o.matrixWorld); L.push(q); }); return L; }

/* ================= Moteur électrique ================= */
// Cotes en mètres, proportions d'un moteur NEMA 444TC à quatre pôles (125 HP). La coupe va du plan vertical à 120 degrés vers l'œil : elle se prolonge dans la cloche et dans les pompes.
const COUPE = ouvert(0, 120), A1 = 120, A2 = 160; // A2 : côté ventilateur, le stator est ouvert plus bas, pour montrer ses encoches en bout
const FACE = -0.235, FER = [-0.76, -0.43], MARCHE = -0.69; // face du moteur où se visse la cloche ; tôles du stator et du rotor ; marche de la coupe du stator
const RA = 0.15, RF = 0.196, RS = 0.236, RC = 0.254, RR = 0.147; // rayons : alésage, fond d'encoche, dehors des tôles, carcasse, rotor
const ENC = 36, POLES = 4, GLISSE = 0.1; // encoches (nombre supposé), pôles ; glissement du dessin, neuf fois le vrai pour qu'on le voie
const ang = (r, a) => polaire(r, a * RAD);
const TOLE = teinte(0xa4abb2, 0.4, 0.8, 4), TOLES = teinte(0x6b737b, 0.45, 0.8, 4), ISOLANT = teinte(0xe6dcbc, 0.85), CORDON = teinte(0xf1ead6, 0.9), ALU = teinte(0xcfd5da, 0.38, 0.85), JAUNE = teinte(0xf2b416, 0.55), NOIR = teinte(0x1c1f23, 0.62, 0.1);
const CUIVRES = [0xc06a2c, 0xc8902f, 0x9c6068]; // trois teintes de cuivre voisines, une par phase ; la lueur a la couleur de la phase (celles de la leçon d'alimentation)

/** Tôles du stator de x0 à x1, de l'angle a (degrés) au plan vertical : encoches demi-fermées, les deux plans de coupe passent au milieu de la leur. */
function toles(x0, x1, a) {
  const P = [], n = Math.round((360 - a) / 6); for (let i = 0; i <= n; i++) P.push(ang(RS, a + ((360 - a) * i) / n));
  for (let c = 360; c >= a; c -= 360 / ENC) {
    if (c < 360) P.push(ang(RA, c + 0.9), ang(RA + 0.006, c + 0.9), ang(RA + 0.007, c + 2.5), ang(RF, c + 2.9)); else P.push(ang(RF, c));
    if (c > a) P.push(ang(RF, c - 2.9), ang(RA + 0.007, c - 2.5), ang(RA + 0.006, c - 0.9), ang(RA, c - 0.9)); else P.push(ang(RF, c));
  }
  return plaque(P, x0, x1, TOLE);
}
/** Matière du bobinage : chaque brin s'allume quand sa phase porte du courant. angle.value : angle électrique, en tours. */
function cuivreVif() {
  const angle = { value: 0 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAngle = angle; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aLueur; varying vec4 vLueur;\nvoid main() {\n vLueur = aLueur;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uAngle; varying vec4 vLueur;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float q = smoothstep(0.45, 1.0, abs(cos(6.2831853 * (uAngle - vLueur.w)))); diffuseColor.rgb *= 0.72 + 0.28 * q; totalEmissiveRadiance += vLueur.rgb * q * 0.62;');
  };
  m.customProgramCacheKey = () => 'groupes-cuivre'; return { m, angle };
}
/** Brins balayés le long de leurs points, réunis en une maille : brin(points, rayon, pans, teinte, lueur, phase, bouts pleins). */
function filage() {
  const P = [], N = [], C = [], O = [], I = [], a = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), b = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color();
  return {
    brin(pts, r, n, hex, lueur, ph, bouts = true) {
      const Q = pts.map((p) => new THREE.Vector3(...p)), K = Q.length, t0 = P.length / 3; c1.set(hex); c2.set(lueur); u.set(0, 0, 0);
      const som = (p, v) => { P.push(p.x, p.y, p.z); N.push(v.x, v.y, v.z); C.push(c1.r, c1.g, c1.b); O.push(c2.r, c2.g, c2.b, ph); };
      for (let i = 0; i < K; i++) {
        d.copy(Q[Math.min(K - 1, i + 1)]).sub(Q[Math.max(0, i - 1)]).normalize(); if (!i) u.set(...(Math.abs(d.x) > 0.9 ? [0, 1, 0] : [1, 0, 0])); u.addScaledVector(d, -u.dot(d)).normalize(); b.crossVectors(d, u);
        for (let j = 0; j <= n; j++) { const g = (j / n) * TAU, v = new THREE.Vector3().addScaledVector(u, Math.cos(g)).addScaledVector(b, Math.sin(g)); som(a.copy(Q[i]).addScaledVector(v, r), v); }
        if (i) for (let j = 0; j < n; j++) { const A = t0 + (i - 1) * (n + 1) + j, B = A + n + 1; I.push(A, A + 1, B, A + 1, B + 1, B); }
      }
      if (bouts) for (const [i, s] of [[0, -1], [K - 1, 1]]) { d.copy(Q[Math.min(K - 1, i + 1)]).sub(Q[Math.max(0, i - 1)]).normalize().multiplyScalar(s); const e = P.length / 3, l = t0 + i * (n + 1); for (let j = 0; j < n; j++) { a.fromArray(P, (l + j) * 3); som(a, d.clone()); } for (let j = 1; j < n - 1; j++) I.push(e, e + (s > 0 ? j : j + 1), e + (s > 0 ? j + 1 : j)); }
    },
    fini(mat) { const g = new THREE.BufferGeometry(), A = (l, k) => new THREE.Float32BufferAttribute(l, k); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 3)); g.setAttribute('aLueur', A(O, 4)); g.setAttribute('uv', A(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, mat); },
  };
}
/** Bobinage de quatre pôles à pas entier : ceintures de trois encoches, une phase après l'autre. Chaque brin va d'une encoche à celle qui est un pôle plus loin. */
function bobinage(mat) {
  const F = filage(), ceinture = (c) => Math.floor((((c % 360) + 360) % 360) / 30 + 1e-6), phase_ = (k) => [CUIVRES[[0, 2, 1][k % 3]], COULEURS.phases[[0, 2, 1][k % 3]], (2 * (30 * k + 10)) / 360];
  for (const s of [-1, 1]) {
    const bout = s < 0 ? FER[0] : FER[1], a = s < 0 ? A2 : A1; // côté ventilateur, les têtes sont ouvertes plus bas, comme les tôles
    for (let i = 0; i < ENC; i++) for (const tour of [0, 360]) {
      const c = (i * 360) / ENC, u0 = Math.max(0, (a - tour - c) / 90), u1 = Math.min(1, (360 - tour - c) / 90); if (u1 - u0 < 0.015) continue;
      const n = Math.max(2, Math.ceil((u1 - u0) * 10)), Q = []; for (let j = 0; j <= n; j++) { const u = u0 + ((u1 - u0) * j) / n; Q.push([bout + s * (0.004 + 0.066 * Math.sin(Math.PI * u) ** 0.62), ...ang(0.1895 - 0.027 * u + 0.006 * Math.sin(TAU * u), c + 90 * u)]); }
      F.brin(Q, 0.0063, 5, ...phase_(ceinture(c)));
    }
  }
  // encoches ouvertes par la coupe : les fils d'une bobine d'un bout à l'autre ; et, sur la marche, les encoches vues en bout
  for (const [c, x0] of [[360, FER[0]], [A1, MARCHE], [A2, FER[0]]]) for (const r of [0.1625, 0.17, 0.1775, 0.185, 0.1915]) F.brin([[x0 - 0.012, ...ang(r, c)], [(c === A2 ? MARCHE : FER[1]) + 0.012, ...ang(r, c)]], 0.0034, 6, ...phase_(ceinture(c)));
  for (let c = A1 + 10; c < A2; c += 10) for (let j = 0; j < 4; j++) for (const e of [-1, 1]) F.brin([[MARCHE - 0.007, ...ang(0.1625 + j * 0.0092, c + e * (1.15 + j * 0.06))], [MARCHE + 0.01, ...ang(0.1625 + j * 0.0092, c + e * (1.15 + j * 0.06))]], 0.0036, 7, ...phase_(ceinture(c)));
  return F.fini(mat);
}
/** Champ qui tourne : quatre pôles dans l'entrefer, nord et sud l'un après l'autre, comme un aimant autour du rotor. */
function champTournant() {
  const P = [], N = [], C = [], I = [], r = (RA + RR) / 2 + 0.0004, c = new THREE.Color(), quad = (x0, x1, a0, a1, hex, al, h = 0) => { const s = P.length / 3; c.set(hex); for (const [x, a] of [[x0, a0], [x1, a0], [x1, a1], [x0, a1]]) { P.push(x, ...ang(r + h, a)); N.push(0, ...ang(1, a)); C.push(c.r, c.g, c.b, al); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  const [x0, x1] = FER, xm = (x0 + x1) / 2;
  for (let k = 0; k < POLES; k++) {
    const m = 45 + (k * 360) / POLES, h = k % 2 ? 0x2fbfae : 0xffdf7d; for (let j = 0; j < 10; j++) quad(x0 + 0.004, x1 - 0.004, m - 30 + j * 6, m - 24 + j * 6, h, 0.34);
    for (const [u0, u1, v0, v1] of [[x0 + 0.004, x1 - 0.004, -30, -28.8], [x0 + 0.004, x1 - 0.004, 28.8, 30], [x0 + 0.004, x0 + 0.007, -30, 30], [x1 - 0.007, x1 - 0.004, -30, 30]]) for (let j = 0, q = Math.ceil((v1 - v0) / 8); j < q; j++) quad(u0, u1, m + v0 + ((v1 - v0) * j) / q, m + v0 + ((v1 - v0) * (j + 1)) / q, h, 0.9, 0.0002);
    for (const X of [xm - 0.085, xm + 0.085]) { // lettre N ou S, lue de face, le haut vers le haut
      const L = k % 2 ? [[0.02, 0.03, 0.02, 0.022], [0.02, 0.03, -0.02, 0.03], [-0.02, 0.03, -0.02, 0], [-0.02, 0, 0.02, 0], [0.02, 0, 0.02, -0.03], [0.02, -0.03, -0.02, -0.03], [-0.02, -0.03, -0.02, -0.022]] : [[-0.02, -0.03, -0.02, 0.03], [-0.02, 0.03, 0.02, -0.03], [0.02, -0.03, 0.02, 0.03]];
      for (const [a, b, e, f] of L.flatMap(([a, b, e, f]) => { const k = Math.max(1, Math.round(Math.abs(f - b) / 0.012)); return Array.from({ length: k }, (_, i) => [a + ((e - a) * i) / k, b + ((f - b) * i) / k, a + ((e - a) * (i + 1)) / k, b + ((f - b) * (i + 1)) / k]); })) { const l = Math.hypot(e - a, f - b), w = 0.0038, nx = (-(f - b) / l) * w, ny = ((e - a) / l) * w, lx = ((e - a) / l) * w, ly = ((f - b) / l) * w, s = P.length / 3; c.set(0x15181b); for (const [x, y] of [[a - lx - nx, b - ly - ny], [e + lx - nx, f + ly - ny], [e + lx + nx, f + ly + ny], [a - lx + nx, b - ly + ny]]) { const t = m - (y / r) / RAD; P.push(X + x, ...ang(r + 0.0005, t)); N.push(0, ...ang(1, t)); C.push(c.r, c.g, c.b, 0.95); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    }
  }
  const g = new THREE.BufferGeometry(), A = (l, k) => new THREE.Float32BufferAttribute(l, k); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 4)); g.setAttribute('uv', A(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I);
  const o = maille(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, roughness: 0.5, emissive: 0x26241c, depthWrite: false })); o.castShadow = false; return o;
}
/** Tête de vis vue de loin, posée en p et tournée vers dir : six pans et rondelle, ou six pans creux (chc). Le dessous, caché, n'est pas dessiné : sept fois moins de facettes que celle de la quincaillerie. */
const fut_ = (r0, r1, y0, y1, n, m, vif = false) => { let g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true); if (vif) { g = g.toNonIndexed(); g.computeVertexNormals(); } return groupe(maille(g.translate(0, (y0 + y1) / 2, 0), m), maille(new THREE.CircleGeometry(r1, n, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, y1, 0), m)); };
function tete(p, dir, d, chc = false, m = M.zingue) {
  const g = chc ? groupe(fut_(d * 0.75, d * 0.7, 0, d, 12, m), maille(new THREE.CircleGeometry(d * 0.42, 6).rotateX(-Math.PI / 2).translate(0, d * 1.004, 0), NOIR)) : groupe(fut_(d, d, 0, d * 0.16, 12, m), fut_(d * 0.87, d * 0.82, d * 0.15, d * 0.81, 6, m, true));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); g.position.set(...p); return g;
}
/** Couronne de n vis sur le rayon r, en x, têtes vers sens ; celles qui tomberaient dans l'ouverture sont omises. */
const couronneTetes = (n, r, x, sens, a0, d, chc = false) => Array.from({ length: n }, (_, i) => a0 + (i * 360) / n).filter((a) => estFerme() || (a % 360 > A1 + 3 && a % 360 < 357)).map((a) => tete([x, ...ang(r, a)], [sens, 0, 0], d, chc));
/** Roulement à billes léger : fixe (bague du logement, coupée comme le corps) et mobile (billes et cage, à tourner à 0,4 fois l'arbre). La bague de l'arbre va avec l'arbre. */
function palier(x0, x1, r0, r1, o) {
  const xm = (x0 + x1) / 2, rm = (r0 + r1) / 2, h = r1 - r0, rb = h * 0.27, n = 9, e = h * 0.24, billes = []; // neuf billes : nombre supposé
  const geo = new THREE.SphereGeometry(rb, 9, 6); for (let i = 0; i < n; i++) billes.push(en(maille(geo, M.chrome), xm, ...polaire(rm, (i / n) * TAU)));
  return { fixe: bague(x0, x1, r1 - e, r1, M.rectifie, { ...o, n: 40 }), mobile: groupe(...billes, bague(xm - rb * 0.3, xm + rb * 0.3, rm - rb * 0.34, rm + rb * 0.34, M.laiton, { n: 24 })), dedans: bague(x0, x1, r0, r0 + e, M.rectifie, { n: 30 }) };
}
/** Moteur électrique à cage, arbre compris, de x = -1,085 (capot) à x = FACE. m : peinture. Rend ses pièces par nom et ses pièces mobiles. */
function moteurCage(P, m) {
  const clos = estFerme(), [f0, f1] = FER, dans = (a) => clos || (a > A1 + 1 && a < 359);
  // Carcasse de fonte à ailettes, ouverte ; la première pièce clé est sur l'axe : la pose sur la foreuse s'y fie
  const ailettes = []; for (let a = 4; a < 360; a += 7.5) { if (!dans(a) || a > 343 || a < 17 || (a > 138 && a < 156) || (a > 204 && a < 222)) continue; const q = maille(new THREE.BoxGeometry(0.585, 0.036, 0.0062).translate(-0.5925, RC + 0.0165, 0), m); q.rotation.x = a * RAD; ailettes.push(q); }
  P('Carcasse à ailettes', enveloppe(m, bague(-0.9, -0.285, RS, RC, m, { ...COUPE, n: 84 }), ...ailettes, ...(clos ? [plaquette([-0.56, ...ang(RC + 0.037, 78)], [0, ...ang(1, 78)], 0.13, 0.08, [0, ...ang(1, -12)])] : [])));
  // Flasques : celui de la cloche a une face usinée, chacun porte un roulement
  const avant = revol(arrondir([[-0.3, RS], [-0.3, RC + 0.006], [-0.262, RC + 0.006], [-0.255, 0.205], [FACE, 0.203], [FACE, 0.132], [-0.252, 0.112], [-0.238, 0.104], [-0.238, 0.047], [-0.246, 0.047], [-0.246, 0.0885], [-0.2835, 0.0885], [-0.2835, 0.072], [-0.29, 0.072], [-0.29, 0.103], [-0.274, 0.122], [-0.28, 0.205]], 0.005, 1), m, { ...COUPE, n: 48 });
  const arriere = revol(arrondir([[-0.9, RS], [-0.9, RC + 0.006], [-0.925, RC + 0.002], [-0.936, 0.21], [-0.944, 0.1], [-0.944, 0.04], [-0.934, 0.04], [-0.934, 0.0765], [-0.9, 0.0765], [-0.9, 0.062], [-0.893, 0.062], [-0.893, 0.096], [-0.914, 0.112], [-0.912, 0.2]], 0.005, 1), m, { ...COUPE, n: 48 });
  P('Flasques', enveloppe(m, avant, arriere, ...couronneTetes(8, RC - 0.014, -0.262, 1, 22.5, 0.016)));
  // Capot en tôle bombée, sa grille d'aération, le ventilateur claveté au bout de l'arbre
  const grille = []; for (const r of [0.062, 0.093, 0.124, 0.155, 0.186]) grille.push(bague(-1.0835, -1.0785, r - 0.0045, r + 0.0045, m, { ...COUPE, n: 36 })); for (let a = 15; a < 360; a += 30) if (dans(a)) { const q = maille(new THREE.BoxGeometry(0.005, 0.15, 0.011).translate(-1.0815, 0.125, 0), m); q.rotation.x = a * RAD; grille.push(q); }
  P('Capot du ventilateur', enveloppe(m, revol(arrondir([[-1.085, 0.2], [-1.083, 0.212], [-1.05, 0.262], [-0.915, 0.272], [-0.915, 0.2675], [-1.048, 0.2575], [-1.0785, 0.209], [-1.0785, 0.2]], 0.006, 1), m, { ...COUPE, n: 60 }), ...grille, bague(-1.085, -1.0775, 0, 0.032, m, { ...COUPE, n: 30 })));
  // Pattes venues de fonte avec la carcasse, leurs trous de fixation et leurs vis ; anneau de levage
  const patte = (s) => [[-0.312, 0.262], [-0.312, 0.118], [-0.29, 0.112], [-0.236, 0.108], [-0.17, 0.196], [-0.286, 0.262]].map(([y, z]) => [y, s * z]);
  P('Pattes de fixation', enveloppe(m, ...[-0.82, -0.365].flatMap((x) => [-1, 1].flatMap((s) => [plaque(patte(s), x - 0.05, x - 0.034, m), plaque(patte(s), x + 0.034, x + 0.05, m), pave(x - 0.052, x + 0.052, -0.3125, -0.289, s > 0 ? 0.116 : -0.264, s > 0 ? 0.264 : -0.116, m), tete([x, -0.289, s * 0.222], [0, 1, 0], 0.02)])), ...[-1, 1].map((s) => pave(-0.8, -0.38, -0.3, -0.262, s > 0 ? 0.118 : -0.142, s > 0 ? 0.142 : -0.118, m))));
  const oeil = maille(new THREE.TorusGeometry(0.026, 0.0075, 7, 18), M.zingue); oeil.position.set(-0.335, 0.302, -0.03); P('Anneau de levage', fondre(oeil, en(foret('y', 0.25, 0.276, 0.016, 0, 0, M.zingue, 20), -0.335, 0, -0.03)));
  const vif = clos ? null : cuivreVif(); boiteABornes(P, m, vif?.m);
  const arbre_ = revol([[-1.022, 0], [-1.022, 0.024], [-1.019, 0.026], [-0.944, 0.026], [-0.944, 0.034], [-0.9, 0.034], [-0.9, 0.046], [-0.8, 0.046], [-0.795, 0.055], [-0.395, 0.055], [-0.39, 0.05], [-0.2835, 0.05], [-0.2835, 0.042], [-0.238, 0.042], [-0.238, 0.036], [-0.112, 0.036], [-0.109, 0.033], [-0.109, 0]], M.acier, { n: 32 });
  const ra = palier(-0.934, -0.901, 0.034, 0.0765, COUPE), rb = palier(-0.2835, -0.2465, 0.042, 0.0885, COUPE), ventilo = groupe(bague(-1.02, -0.95, 0.02, 0.046, NOIR, { n: 28 }), bague(-0.958, -0.95, 0.04, 0.12, NOIR, { n: 40 }));
  for (let i = 0; i < 8; i++) { const q = maille(new THREE.BoxGeometry(0.058, 0.182, 0.006).translate(-0.987, 0.133, 0), NOIR); q.rotation.x = (i / 8) * TAU; ventilo.add(q); }
  const tourne = [], mob = (n, ...o) => { const q = fondre(...o); P(n, q); tourne.push(q); return q; };
  mob('Ventilateur', ventilo, clavette(-1.012, -0.958, 0.026, 0));
  if (clos) { mob('Arbre du moteur', arbre_); return { tourne, billes: null, champ: null, angle: null }; }
  // Stator : tôles et isolant des encoches ; la coupe descend plus bas du côté du ventilateur
  const isolants = []; for (let c = 10; c < 360; c += 10) for (const [x, a] of [[f0 - 0.0035, A2], [f1 + 0.0035, A1], [MARCHE - 0.0025, A1]]) { if (c <= a || (x === MARCHE - 0.0025 && c >= A2)) continue; const q = boite(0.007, RF - RA - 0.009, 0.0145, ISOLANT); q.position.set(x, ...ang((RA + RF) / 2 + 0.003, c)); q.rotation.x = c * RAD; isolants.push(q); }
  for (const [c, s, x0, x1] of [[360, -1, f0, f1], [A1, 1, MARCHE, f1], [A2, 1, f0, MARCHE]]) { const q = boite(x1 - x0 + 0.012, RF - RA - 0.008, 0.0014, ISOLANT); q.position.set((x0 + x1) / 2, ...ang(0.176, c + s * 2.35)); q.rotation.x = (c + s * 2.6) * RAD; isolants.push(q); }
  P('Tôles du stator', fondre(toles(MARCHE, f1, A1), toles(f0, MARCHE, A2), ...isolants));
  // Bobinage : les brins, et dessous l'âme serrée des têtes de bobines, ficelée, que la coupe tranche net
  const ames = [], coupes = [], CUIVRE = teinte(0x8e4c22, 0.5, 0.5), COUPEC = teinte(0xd98d55, 0.35, 0.8);
  for (const s of [-1, 1]) {
    const b = s < 0 ? f0 : f1, a = s < 0 ? A2 : A1, o = { a0: a * RAD, da: (360 - a) * RAD, n: 54, coupe: CUIVRE }; ames.push(revol(arrondir([[b + s * 0.005, 0.1615], [b + s * 0.052, 0.1615], [b + s * 0.064, 0.17], [b + s * 0.064, 0.181], [b + s * 0.052, 0.19], [b + s * 0.005, 0.19]], 0.006, 1), CUIVRE, o));
    for (const c of [a, 360]) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const n = c === 360 ? 1 : -1, q = maille(new THREE.CircleGeometry(0.0036, 8), COUPEC), [y, z] = ang(0.1675 + j * 0.0082, c), d = [-Math.sin(c * RAD) * n, Math.cos(c * RAD) * n]; q.position.set(b + s * (0.011 + i * 0.0088 + (j === 1 ? 0.0044 : 0)), y + d[0] * 0.0006, z + d[1] * 0.0006); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, ...d)); if (i < 5 || j !== 1) coupes.push(q); }
    for (let c = a + 9; c < 356; c += 18) { const p = [[0.012, 0.1565], [0.05, 0.1565], [0.0745, 0.167], [0.0745, 0.186], [0.05, 0.1975], [0.012, 0.1975]].map(([x, r]) => new THREE.Vector3(b + s * x, ...ang(r, c + x * 26))); ames.push(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true, 'catmullrom', 0.3), 12, 0.0016, 3, true), CORDON)); }
  }
  P('Bobinage', bobinage(vif.m), fondre(...ames, ...coupes));
  // Rotor : tôles serrées sur l'arbre, barres d'aluminium en biais, deux anneaux à ailettes ; quatre barres peintes, une par pôle, pour suivre son retard
  const barres = []; for (let i = 0; i < 40; i++) { const a = i * 9, pos = [], nor = [], t = i % 10 ? ALU : JAUNE, d = i % 10 ? 1.25 : 2.1; for (let j = 0; j < 4; j++) for (const e of [-d, d]) { const c = a + e + j * 3; pos.push(f0 + ((f1 - f0) * j) / 3, ...ang(RR + 0.0007, c)); nor.push(0, ...ang(1, c)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex([0, 1, 2].flatMap((j) => [2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2])); barres.push(maille(g, t)); }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const b = s < 0 ? f0 : f1, q = boite(0.026, 0.03, 0.0055, ALU); q.position.set(b + s * 0.034, ...ang(0.124, i * 30)); q.rotation.x = (i / 12) * TAU; barres.push(q); }
  const anneau = (x0, x1) => revol(arrondir([[x0, 0.1], [x0, 0.1455], [x1, 0.1455], [x1, 0.1]], 0.004, 1), ALU, { n: 48 });
  mob('Rotor à cage', revol([[f0, 0.05], [f0, RR], [f1, RR], [f1, 0.05]], TOLES, { n: 64 }), anneau(f0 - 0.022, f0), anneau(f1, f1 + 0.022), ...barres);
  mob('Arbre du moteur', arbre_, ra.dedans, rb.dedans);
  const billes = fondre(ra.mobile, rb.mobile); P('Roulements', fondre(ra.fixe, rb.fixe), billes);
  const champ = champTournant(); P('Champ tournant', champ);
  return { tourne, billes, champ, angle: vif.angle };
}
const souple = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); // un câble plie sans coude
/** Boîte à bornes, coupée dans le même plan que le moteur : plaque isolante, trois bornes, trois câbles et leurs cosses, la terre, le presse-étoupe. Le couplage est un schéma de principe. */
function boiteABornes(P, m, vif) {
  const clos = estFerme(), x0 = -0.69, x1 = -0.49, y0 = 0.262, y1 = 0.408, z0 = -0.125, z1 = clos ? 0.06 : 0, e = 0.007, t = (a, b, c, d, f, g, q = m) => pave(a, b, c, d, f, g, q);
  const murs = [t(x0, x1, y0, y0 + 0.012, z0, z1), t(x0, x1, y0, y1, z0, z0 + e), t(x0, x0 + e, y0, y1, z0, z1), t(x1 - e, x1, y0, y1, z0, z1), t(x0 - 0.006, x1 + 0.006, y1, y1 + 0.011, z0 - 0.006, z1 + (clos ? 0.006 : 0)), ...(clos ? [t(x0, x1, y0, y1, z1 - e, z1)] : [])];
  const tr = clos ? [] : [[x0, x0 + e, y0, y1], [x1 - e, x1, y0, y1], [x0 - 0.006, x1 + 0.006, y1, y1 + 0.011], [x0, x1, y0, y0 + 0.012]].map(([a, b, c, d]) => pave(a + 0.0002, b - 0.0002, c + 0.0002, d - 0.0002, -0.0005, 0.0006, M.coupe));
  const coins = [[x0 + 0.012, z0 + 0.008], [x1 - 0.012, z0 + 0.008], ...(clos ? [[x0 + 0.012, z1 - 0.008], [x1 - 0.012, z1 - 0.008]] : [])].map(([x, z]) => [x, y1 + 0.011, z]);
  const etoupe = groupe(foret('x', x0 - 0.02, x0, 0.031, 0, 0, M.zingue, 6), foret('x', x0 - 0.05, x0 - 0.02, 0.026, 0, 0, M.zingue, 20)); etoupe.position.set(0, 0.338, -0.06);
  const gaine = maille(new THREE.TubeGeometry(souple([[x0 - 0.05, 0.338, -0.06], [x0 - 0.1, 0.337, -0.07], [x0 - 0.16, 0.3, -0.105], [x0 - 0.19, 0.2, -0.17]]), 18, 0.019, 9), NOIR), fils = [], terre = [];
  if (!clos) {
    const F = filage(), phase_ = [0.0556, 0.3889, 0.2222], lisse = (pts, n = 16) => souple(pts).getPoints(n).map((v) => v.toArray()), vert = teinte(COULEURS.terre, 0.5), tube = (pts, r, q, ou) => ou.push(maille(new THREE.TubeGeometry(souple(pts), 14, r, 7), q)), zb = z0 + e;
    fils.push(t(x0 + 0.03, x1 - 0.022, 0.3, 0.366, zb, zb + 0.016, teinte(0xcdbd94, 0.7)));
    [0, 1, 2].forEach((i) => { // du presse-étoupe à la cosse, serrée sur la borne ; dessous, le fil qui descend à sa phase
      const x = x0 + 0.056 + i * 0.05, y = 0.333, z = zb + 0.016;
      fils.push(foret('z', z, z + 0.03, 0.0052, x, y, M.laiton, 10), foret('z', z + 0.013, z + 0.0195, 0.0105, x, y, M.laiton, 6), t(x - 0.0095, x + 0.0095, y - 0.011, y + 0.012, z + 0.0085, z + 0.0125, M.cuivre), t(x - 0.0095, x + 0.0095, y - 0.012, y + 0.011, z + 0.0035, z + 0.0075, M.cuivre));
      const l1 = [[x0 - 0.004, 0.338 + (i - 1) * 0.009, -0.06], [x0 + 0.02, 0.348 + i * 0.011, -0.055 + i * 0.006], [x - 0.012, 0.377 + i * 0.004, -0.062 + i * 0.006], [x, 0.362, z + 0.0105], [x, y + 0.012, z + 0.0105]]; F.brin(lisse(l1), 0.0062, 8, COULEURS.phases[i], COULEURS.phases[i], phase_[i]);
      const l2 = [[x, y - 0.011, z + 0.0055], [x, 0.302, z + 0.007], [x + 0.008, 0.282, -0.075], [-0.505 + i * 0.012, 0.262, -0.062]]; F.brin(lisse(l2), 0.0055, 8, COULEURS.phases[i], COULEURS.phases[i], phase_[i]);
    });
    fils.push(F.fini(vif)); tube([[x0 - 0.004, 0.326, -0.05], [x0 + 0.02, 0.322, -0.04], [x0 + 0.042, 0.306, -0.03], [x0 + 0.05, 0.288, -0.028]], 0.0052, vert, terre); terre.push(foret('y', 0.272, 0.2795, 0.013, x0 + 0.054, -0.028, M.laiton, 16), foret('y', 0.2795, 0.2885, 0.0095, x0 + 0.054, -0.028, M.laiton, 6));
  }
  P('Boîte à bornes', enveloppe(m, ...murs, ...tr, ...coins.map((p) => tete(p, [0, 1, 0], 0.009)), etoupe, gaine));
  if (!clos) { P('Bornes et câbles', fils.pop(), fondre(...fils)); P('Fil de terre', fondre(...terre)); }
}

/* ================= De l'arbre du moteur à la dernière pompe ================= */
/** Accouplement élastique : deux moyeux d'acier dont les griffes s'emboîtent, et entre elles un insert jaune en étoile. xa, xb : bouts des deux moyeux ; ra, rb : leurs arbres. Nombre de griffes supposé. */
function accouplement(xa, xb, ra, rb, R) {
  const [a0, a1] = xa, [b0, b1] = xb, n = 3, r0 = R * 0.52, jeu = 0.0015, L = [];
  const secteur = (x0, x1, r, q, a, d, m) => { const arc = (ray, s) => Array.from({ length: 7 }, (_, i) => ang(ray, a + s * d * (i / 6 - 0.5))); return plaque([...arc(q, 1), ...arc(r, -1)], x0, x1, m); };
  L.push(revol(arrondir([[a0, ra], [a0, R * 0.86], [a0 + 0.02, R * 0.86], [a0 + 0.024, R], [a1, R], [a1, ra]], 0.003, 1), M.acier, { n: 40 }), revol(arrondir([[b0, rb], [b0, R], [b1 - 0.024, R], [b1 - 0.02, R * 0.8], [b1, R * 0.8], [b1, rb]], 0.003, 1), M.acier, { n: 40 }));
  for (let i = 0; i < n; i++) L.push(secteur(a1 - 0.001, b0 - jeu, r0, R, i * 120, 41, M.acier), secteur(a1 + jeu, b0 + 0.001, r0, R, i * 120 + 60, 41, M.acier));
  for (let i = 0; i < 2 * n; i++) L.push(secteur(a1 + jeu, b0 - jeu, r0, R * 1.03, i * 60 + 30, 18.6, JAUNE)); L.push(bague(a1 + jeu, b0 - jeu, r0 * 0.74, r0 * 0.99, JAUNE, { n: 36 }));
  const sans = tete([(a0 + 0.024 + a1) / 2, R - 0.008, 0], [0, 1, 0], 0.014, true); // vis de blocage, sur la clavette
  const fente = en(boite(0.021, R * 0.6, 0.004, NOIR), b1 - 0.0095, -R * 0.5, 0), serre = tete([b1 - 0.01, -R * 0.55, R * 0.52], [0, 0, 1], 0.011, true); // moyeu fendu de la pompe et sa vis de serrage
  return [...L, sans, fente, serre];
}
/** Cloche de fonte du moteur à la première pompe. f0, f1 : ses deux faces ; e : taille de la pompe. Fermée, elle montre sa fenêtre de visite et son couvercle cintré. */
function cloche(P, f0, f1, e, m) {
  const t = f1 - f0, corps = revol(arrondir([[f0, 0.131], [f0, 0.2], [f0 + 0.022, 0.2], [f0 + 0.022, 0.15, 0.012], [f1 - 0.028, 0.147, 0.012], [f1 - 0.028, 0.172 * e], [f1 - 0.0004, 0.172 * e], [f1 - 0.0004, 0.0962 * e], [f1 - 0.021, 0.0962 * e], [f1 - 0.021, 0.112], [f1 - 0.036, 0.134]], 0.005, 1), m, { ...COUPE, n: 60 });
  const porte = () => bague(f0 + 0.05, f1 - 0.055, 0.1485, 0.1555, M.zingue, { a0: 46 * RAD, da: 68 * RAD, n: 40, coupe: M.zingue });
  const nerfs = [225, 315].map((a) => { const q = maille(new THREE.BoxGeometry(t - 0.045, 0.03, 0.01).translate((f0 + f1) / 2 - 0.003, 0.158, 0), m); q.rotation.x = a * RAD; return q; });
  P("Cloche d'accouplement", enveloppe(m, corps, ...nerfs, ...couronneTetes(4, 0.1745, f0 + 0.022, 1, 45, 0.018), ...(estFerme() ? [porte(), ...[-26, 26].map((d) => tete([(f0 + f1) / 2, ...ang(0.1552, 80 + d)], [0, ...ang(1, 80 + d)], 0.011))] : [])));
}
const blanc = new THREE.Color(1, 1, 1), jauneVif = new THREE.Color(0xffb400); // un piston sur neuf est peint : il montre que le barillet tourne
const PISTON = revol([[-0.0105, 0], [-0.0075, 0.0078], [0, 0.011], [0.0085, 0.007], [0.0165, 0.007], [0.0195, 0.0165], [0.156, 0.0165], [0.156, 0]], M.chrome, { n: 12 }).geometry; // piston vu de loin : rotule, col, fût
const PATIN = revol([[-0.014, 0.0195], [-0.01, 0.0195], [-0.01, 0.0145], [0.004, 0.0125], [0.004, 0.003]], M.bronze, { n: 12 }).geometry, GRAIN = new THREE.LatheGeometry([[0, -1.5], [0.72, -1.1], [1, -0.45], [1, 0.45], [0.72, 1.1], [0, 1.5]].map((q) => new THREE.Vector2(...q)), 6).rotateZ(-Math.PI / 2); // grain d'huile : la capsule de flux, en moins de facettes
const lune = (r, d) => Array.from({ length: 13 }, (_, i) => { const [x, y] = polaire(r, Math.PI + d * (i / 6 - 1)); return new THREE.Vector2(x, y); }), demiLune = (z0, z1) => maille(new THREE.ExtrudeGeometry(new THREE.Shape(lune(0.06, 60 * RAD)), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), M.acier);
/** Plateau incliné vu de loin : disque, face polie, les deux demi-lunes de son berceau, ses deux oreilles. Mêmes cotes que celui de pompes.js. */
const plateauLeger = () => [revol([[-0.034, 0.037], [-0.034, 0.0865], [-0.0146, 0.0865], [-0.0146, 0.037]], M.acier, { n: 32 }), bague(-0.0146, -0.014, 0.038, 0.0855, M.rectifie, { n: 32 }), demiLune(0.054, 0.084), demiLune(-0.084, -0.054), ...[-1, 1].flatMap((h) => [foret('x', -0.034, -0.0004, 0.0155, h * 0.11, 0, M.acier, 18), pave(-0.034, -0.0146, h > 0 ? 0.07 : -0.11, h > 0 ? 0.11 : -0.07, -0.0155, 0.0155, M.acier)])];
const haricot = (r0, r1, a, d, n = 7) => [1, -1].flatMap((h) => Array.from({ length: n + 1 }, (_, i) => polaire(h > 0 ? r1 : r0, (a + h * d * (i / n - 0.5)) * RAD)));
/** Glace de distribution vue de loin : un long haricot du côté de l'aspiration, deux courts en face ; deux longs quand la pompe sert une boucle fermée. */
const glaceLegere = (c, ferme) => plaque(cercle(0.088, 44), 0.315, 0.325, M.bronze, [cercle(0.027, 20), haricot(0.052, 0.072, c * 90, 128), ...(ferme ? [haricot(0.052, 0.072, -c * 90, 128)] : [haricot(0.0535, 0.0705, -c * 47, 40), haricot(0.0535, 0.0705, -c * 104, 36)])]);
const TIROIR = [[-0.066, 0], [-0.066, 0.0095], [-0.062, 0.0095], [-0.062, 0.0036], [-0.034, 0.0036], [-0.034, 0.0073], [-0.023, 0.0073], [-0.023, 0.0036], [-0.006, 0.0036], [-0.006, 0.0075], [0.006, 0.0075], [0.006, 0.0036], [0.02, 0.0036], [0.02, 0.0073], [0.03, 0.0073], [0.03, 0]];
const BORD = ouvert(0.5, 119.5); // un joint dépasse d'un demi-degré de la tranche : on voit sa section noire dans la fonte
const anneauCaoutchouc = (x, r, d) => revol(Array.from({ length: 6 }, (_, i) => [x + d * 0.5 * Math.cos(i * TAU / 5), r + d * 0.5 * Math.sin(i * TAU / 5)]), M.joint, { ...BORD, n: 30, coupe: M.joint });
const RAYONS = [0.03, 0.0165, 0.017], XO = 0.3725; // orifices de la pompe de pompes.js : aspiration, refoulement, boucle fermée ; leur axe
/** Bride d'un boyau sur un flanc de la culasse (s : devant ou derrière), son embout et le collier du bout coupé. Devant, le demi-collier du haut est retiré pour voir la coupe. */
function prise(s, r, l, entiere = false) {
  const z = (v) => s * (0.1255 + v), e = r * 0.9, moitie = s > 0 && !entiere, b = pave(XO - r * 1.55, XO + r * 1.55, -r * 2.5, moitie ? -r * 0.05 : r * 2.5, Math.min(z(0), z(e)), Math.max(z(0), z(e)), M.sombre), q = (r1, r2, a, c) => { const g = new THREE.CylinderGeometry(r2, r1, c - a, 18, 1, true); g.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(XO, 0, (z(a) + z(c)) / 2); return maille(g, M.zingue); };
  const fin = new THREE.Vector3(...l.at(-1)), d = fin.clone().sub(new THREE.Vector3(...l.at(-2))).normalize(), c = bague(-r * 0.45, r * 0.08, r * 0.9, r * 1.2, M.zingue, { n: 18 }); c.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); c.position.copy(fin);
  return [b, q(r * 1.4, r * 1.28, e, r * 2.2), c, ...[-1, 1].flatMap((h) => (moitie ? [-1] : [-1, 1]).map((v) => tete([XO + h * r * 0.95, v * r * 1.78, z(e)], [0, 0, s], r * 0.42, true)))];
}
/** Une pompe de la ligne : celle de pompes.js et ses mouvements, allégée de ce qu'on ne voit pas à cette échelle, une maille par pièce qui bouge.
 *  x : face de sa bride ; e : sa taille ; bout : jusqu'où va son arbre quand une autre pompe est vissée derrière ; place : posée sur la foreuse, sans ses bouts de boyaux. Rend tourner(angle, inclinaison). */
function pompeDeLigne(P, nom, x, { e, m, ferme, sens, bout = null, place: posee }) {
  const clos = estFerme(), p = pompeAxiale(x, { e, ferme, sens }), place = (...o) => { const g = groupe(...o); g.position.x = x; g.scale.setScalar(e); return g; }, tout = () => true, quart = ouvert(0, 90);
  const corps = [p.carter, p.tete].flatMap((g) => prendre(g, tout)); for (const q of corps) if (q.material === M.gris || q.material === M.fonte) q.material = m;
  const coins = [[0.1, 0.1], [0.1, -0.1], [-0.1, 0.1], [-0.1, -0.1]].filter(([y, z]) => clos || y < 0 || z < 0);
  P(`${nom} : carter`, enveloppe(m, ...corps, place(bague(0.028, 0.054, 0.04, 0.05, M.rectifie, { ...COUPE, n: 36 }), bague(0.0065, 0.0205, 0.0212, 0.034, M.joint, { ...COUPE, n: 30, coupe: M.joint }), bague(0.335, 0.362, 0.03, 0.042, M.rectifie, { ...quart, n: 32 }), anneauCaoutchouc(0.3225, 0.0935, 0.0065),
    ...coins.map(([y, z]) => tete([0.42, y, z], [1, 0, 0], 0.019, true)), ...[0.137, -0.137].map((y) => tete([0.0302, y, 0], [1, 0, 0], 0.02)), ...(ferme || bout != null ? [] : [revol([[0.4202, 0], [0.4202, 0.05], [0.425, 0.05], [0.428, 0.047], [0.428, 0]], M.sombre, { ...quart, n: 32 })]))));
  // Régulateur ou commande : son corps, sa tige coupée, ses vis
  const fixeReg = [...prendre(p.reg.children[0].children[0], tout), place(en(revol(TIROIR, M.chrome, { n: 12 }), 0.312, 0.167))]; for (const q of fixeReg) if (q.isMesh && q.material === M.sombre) q.material = m === M.peinture ? M.fonte : M.sombre;
  P(`${nom} : ${ferme ? 'commande du plateau' : 'régulateur'}`, fondre(...fixeReg));
  const fin = bout == null ? (ferme ? 0.42 + GAVAGE * 0.75 : 0.398) : (bout - x) / e, axe = [revol([[-0.08, 0], [-0.08, 0.0178], [-0.016, 0.0178], [-0.016, 0.0208], [0.027, 0.0208], [0.027, 0.04], [0.055, 0.04], [0.055, 0.0275], [0.064, 0.0275], [0.064, 0.0205], [0.333, 0.0205], [0.333, 0.03], [0.363, 0.03], [0.363, 0.0152], [fin, 0.0152], [fin, 0]], M.acier, { n: 24 }), cannelures(-0.078, -0.018, 0.0178, 15, 0.0028), ...(bout == null ? [] : [cannelures(0.424, fin - 0.002, 0.0152, 15, 0.0024)])];
  if (clos) { P(`${nom} : arbre`, place(fondre(...axe))); if (!posee) P(`${nom} : orifices`, p.sortieHP, p.entreeBP); return { tourner() {} }; }
  const [arbreG, tambour] = p.rot.children, ligne = arbreG.children[0], bascule = p.plateau.children[0].children[0], glissant = p.plateau.children[1].children[0];
  ligne.clear(); ligne.add(fondre(...axe)); bascule.clear(); bascule.add(fondre(...plateauLeger()));
  for (const o of [...glissant.children]) if (o.isInstancedMesh) o.geometry = PATIN; else glissant.remove(o);
  const fut = prendre(tambour.children.find((o) => o.isGroup), tout), huiles = tambour.children.filter((o) => o.isInstancedMesh && o.userData.dense); for (const o of [...tambour.children]) if (o.isGroup || o.material === M.usine || o.material === M.jaune || o === huiles[1] || o === huiles[3]) tambour.remove(o); else if (o.material === M.chrome) { o.geometry = PISTON; for (let i = 0; i < 9; i++) o.setColorAt(i, i ? blanc : jauneVif); }
  P(`${nom} : plateau incliné`, p.plateau); P(`${nom} : barillet et pistons`, p.rot, fondre(...fut, place(glaceLegere(sens < 0 ? -1 : 1, ferme))));
  // Orifices : bride et bout de boyau ; l'huile du canal et celle du boyau ne font qu'une maille, sa couleur change de côté avec le plateau d'une boucle fermée
  const cote = sens < 0 ? -1 : 1, gros = RAYONS[ferme ? 2 : 0], fin_ = RAYONS[ferme ? 2 : 1], huile = (canal, bout, r) => { const l = bout.children[0].userData.boyau, L = prendre(canal, tout); if (!posee) L.push(...prendre(place(maille(new THREE.TubeGeometry(courbe(l), 14, r * 0.96, 9), L[0].material)), tout)); const q = L.length > 1 ? souder(groupe(...L)).children[0] : L[0]; q.userData.dense = true; q.castShadow = false; return q; };
  const A = huile(p.hp, p.sortieHP, fin_), B = huile(p.bp, p.entreeBP, gros), grains = []; for (const g of [p.sortieHP, p.entreeBP]) g.traverse((o) => { if (o.userData.flux && o.isInstancedMesh) { o.geometry = GRAIN; grains.push(o); } });
  P(`${nom} : orifices`, A, B, ...(posee ? [] : [horsTaille(place(fondre(...[1, -1].flatMap((s) => prise(s, s === cote ? gros : fin_, (s === cote ? p.entreeBP : p.sortieHP).children[0].userData.boyau))))), ...grains.map((o) => horsTaille(place(o)))]));
  return { p, tourner(t, inc) { p.incliner(inc); p.tourner(t); if (ferme) { teinter(A, inc >= 0 ? M.pression : M.retour); teinter(B, inc >= 0 ? M.retour : M.pression); } } };
}
/** Une pompe de la même ligne qu'on ne coupe pas : même corps, même régulateur, mêmes boyaux, sans rien dedans. Elle reste opaque quand on regarde de dos. */
function pompeEntiere(P, nom, x, { e, m, ferme, sens, bout = null, place: posee }) {
  const place = (o) => { o.scale.setScalar(e); o.position.x = x; o.traverse((q) => { q.userData.net = true; }); return o; }, cote = sens < 0 ? -1 : 1, fin = bout == null ? 0.398 : (bout - x) / e, demi = Math.acos(0.078 / 0.137);
  const bride = [0, Math.PI].flatMap((s) => [...Array.from({ length: 9 }, (_, i) => polaire(0.03, s + demi * (i / 4 - 1))).map(([u, v]) => [Math.cos(s) * 0.137 + u, v]), ...Array.from({ length: 9 }, (_, i) => polaire(0.108, s + demi + ((Math.PI - 2 * demi) * i) / 8))]);
  P(`${nom} : carter`, place(fondre(plaque(bride, 0, 0.03, m), revol([[0.02, 0], [0.02, 0.1], [0.05, 0.118], [0.05, 0]], m, { n: 32 }), bloc(0.04, 0.3252, -0.125, 0.125, -0.125, 0.125, 0.042, m, 0.005), bloc(0.326, 0.42, -0.125, 0.125, -0.125, 0.125, 0.042, m, 0.005), pave(0.19, 0.372, 0.1, 0.1405, -0.06, 0.024, m),
    foret('x', -0.018, 0.01, 0.0955, 0, 0, M.usine, 32), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => tete([0.42, a * 0.1, b * 0.1], [1, 0, 0], 0.019, true))), ...[0.137, -0.137].map((y) => tete([0.0302, y, 0], [1, 0, 0], 0.02)), ...(ferme || bout != null ? [] : [revol([[0.4202, 0], [0.4202, 0.05], [0.425, 0.05], [0.428, 0.047], [0.428, 0]], M.sombre, { n: 24 })]))));
  P(`${nom} : ${ferme ? 'commande du plateau' : 'régulateur'}`, place(fondre(bloc(0.196, 0.376, 0.141, 0.194, -0.062, 0.024, 0.006, M.sombre, 0.003), ...[0, -0.036].flatMap((z) => [en(barre(0.152, 0.196, 0.0058, M.zingue), 0, 0.167, z), en(foret('x', 0.183, 0.1955, 0.0115, 0, 0, M.zingue, 6), 0, 0.167, z), tete([0.376, 0.167, z], [1, 0, 0], 0.017, true)]), ...[0.208, 0.364].flatMap((a) => [-0.05, 0.012].map((z) => tete([a, 0.194, z], [0, 1, 0], 0.011, true))))));
  const a = place(fondre(revol([[-0.08, 0], [-0.08, 0.0178], [-0.016, 0.0178], [-0.016, 0.0205], [0.02, 0.0205], [0.02, 0]], M.acier, { n: 20 }), cannelures(-0.078, -0.018, 0.0178, 15, 0.0028), ...(bout == null ? [] : [revol([[0.4, 0], [0.4, 0.0152], [fin, 0.0152], [fin, 0]], M.acier, { n: 20 }), cannelures(0.424, fin - 0.002, 0.0152, 15, 0.0024)]))); P(`${nom} : arbre`, a);
  if (!posee) P(`${nom} : orifices`, horsTaille(place(fondre(...[1, -1].flatMap((s) => {
    const r = ferme ? RAYONS[2] : RAYONS[s === cote ? 0 : 1], l = [[XO, 0, s * 0.15], ...(ferme ? [[XO, -s * 0.03, s * 0.195], [XO, -s * 0.11, s * 0.207], [0.375, ...polaire(0.26, s > 0 ? 135 * RAD : -45 * RAD)]] : [[XO, -s * 0.005, s * 0.177], [XO, -s * 0.05, s * (0.186 + r)], [XO, s > 0 ? -0.125 : 0.25, s * (0.192 + r)]])];
    return [maille(new THREE.TubeGeometry(courbe(l), 14, r * 0.98, 10), M.caoutchouc), ...prise(s, r, l, true)]; })))));
  return { tourner(t) { a.rotation.x = t; } };
}
const GAVAGE = 0.056; // épaisseur de la pompe de gavage, pour une pompe de taille 1
/** Petite pompe de gavage vissée au dos d'une pompe en boucle fermée, sur le même arbre : son corps coupé comme la culasse, son anneau et son rotor à lobes. Rend ce qui tourne. */
function gavage(P, nom, x, e, m) {
  const clos = estFerme(), corps = cuire(`groupes : pompe de gavage ${clos ? 'fermée' : 'ouverte'}`, () => { const q = soustraire(bloc(0.0004, GAVAGE, -0.104, 0.104, -0.104, 0.104, 0.03, M.gris, 0.004), foret('x', 0.012, GAVAGE - 0.014, 0.0675, 0.006, 0, M.usine, 42), foret('x', -0.01, GAVAGE + 0.01, 0.022, 0, 0, M.usine, 30)); return clos ? q : soustraire(q, quartier(0, 90, -0.1, 0.2)); });
  for (const q of corps.children) if (q.material === M.gris) q.material = m; const g = groupe(corps, ...[[0.08, -0.08], [-0.08, 0.08], [-0.08, -0.08], ...(clos ? [[0.08, 0.08]] : [])].map(([y, z]) => tete([GAVAGE, y, z], [1, 0, 0], 0.015, true))); g.scale.setScalar(e); g.position.x = x;
  const lobes = (r, a, n, d0 = 0, d1 = 360, k = n * 8) => Array.from({ length: k + (d1 - d0 < 360) }, (_, i) => d0 * RAD + (i / k) * (d1 - d0) * RAD).map((v) => polaire(r + a * Math.cos(n * v), v));
  if (!clos) g.add(en(plaque([...lobes(0.067, 0, 1, 90, 360, 40), ...lobes(0.0495, 0.006, 7, 90, 360, 48).reverse()], 0.0125, GAVAGE - 0.0145, M.bronze), 0, 0.006)); // l'anneau tourne aussi dans la vraie pompe, un peu moins vite que le rotor : il est coupé avec le corps, pour montrer les lobes
  P(`${nom} : pompe de gavage`, enveloppe(m, g)); if (clos) return null;
  const q = fondre(plaque(lobes(0.043, 0.006, 6), 0.0125, GAVAGE - 0.0145, M.acier, [cercle(0.015, 18)])); q.scale.setScalar(e); q.position.x = x; P(`${nom} : rotor du gavage`, q); return (t) => { q.rotation.x = t; };
}
/** Entre deux pompes : bride intermédiaire et son joint, et le manchon cannelé qui prend les deux bouts d'arbre, ouvert d'un côté pour montrer ses dents. Rend le manchon, qui tourne. */
function jonction(P, nom, x0, x1, ea, eb, m) {
  const c = 0.125 * ea, b = 0.0962 * eb, rm = 0.034 * eb, clos = estFerme(), xs = x1 - 0.022 * eb;
  const bride = cuire(`groupes : bride entre deux pompes ${[(x1 - x0).toFixed(4), ea, eb, clos ? 'fermée' : 'ouverte']}`, () => {
    const q = soustraire(unir(bloc(0.0004, (x1 - x0) * 0.55, -c, c, -c, c, 0.03 * ea, M.gris, 0.003), foret('x', (x1 - x0) * 0.5, x1 - x0 - 0.0004, 0.118 * eb, 0, 0, M.gris, 66), ...[-1, 1].map((s) => pave((x1 - x0) * 0.5, x1 - x0 - 0.0004, s > 0 ? 0.09 * eb : -0.166 * eb, s > 0 ? 0.166 * eb : -0.09 * eb, -0.03 * eb, 0.03 * eb, M.gris))),
      foret('x', -0.01, x1 - x0 + 0.01, rm + 0.006, 0, 0, M.usine, 30), foret('x', x1 - x0 - 0.02 * eb, x1 - x0 + 0.01, b, 0, 0, M.usine, 42)); return clos ? q : soustraire(q, quartier(0, 120, -0.1, 0.3)); });
  for (const q of bride.children) { if (q.material === M.gris) q.material = m; } bride.position.x = x0;
  P(`${nom} : bride intermédiaire et joint`, enveloppe(m, bride, anneauCaoutchouc(x1 - 0.009 * eb, 0.0935 * eb, 0.008 * eb)));
  // manchon : sa peau tournée, ses dents par dedans ; un quart est retiré pour voir les deux bouts d'arbre dans les cannelures
  const dents = (r) => Array.from({ length: 15 * 4 }, (_, i) => polaire(i % 4 === 1 || i % 4 === 2 ? r * 1.17 : r * 1.01, ((i >> 2) + [-0.28, -0.2, 0.2, 0.28][i % 4]) * (TAU / 15))), ouverture = { a0: 15 * 6 * RAD, da: 15 * 18 * RAD };
  const demi = (r, xa, xb) => { const L = dents(r).slice(15), a0 = Math.atan2(L[0][1], L[0][0]), a1 = Math.atan2(L.at(-1)[1], L.at(-1)[0]) + TAU, n = 16; return plaque([...L, ...Array.from({ length: n + 1 }, (_, i) => polaire(rm * 0.96, a1 + ((a0 - a1) * i) / n))], xa, xb, M.coupe); };
  const xm = x0 + (xs - x0) * 0.5; return fondre(demi(0.0155 * ea, x0 + 0.003, xm), demi(0.0178 * eb, xm, xs), revol(arrondir([[x0 + 0.002, rm * 0.95], [x0 + 0.002, rm], [xs + 0.001, rm], [xs + 0.001, rm * 0.95]], 0.002, 1), M.zingue, { ...ouverture, n: 40 }));
}

/** Taille d'une pompe d'après la cylindrée écrite dans son nom (A10VO45, 100 cc) : longueur vraie à l'échelle du moteur, grossie d'un quart pour qu'on lise dedans. Sans chiffre : 0,92 pour la première, 0,78 ensuite. */
const taille = (nom, i) => { const v = +(/(?:VO|VG|V)(\d+)/.exec(nom)?.[1] ?? /(\d+) ?cc/.exec(nom)?.[1] ?? 0); return v ? +(0.667 * Math.cbrt(v / 45)).toFixed(3) : i ? 0.78 : 0.92; };
const estFermee = (nom) => /hydrostatique|translation/i.test(nom); // pompe d'une boucle fermée : deux orifices égaux, le plateau penche des deux côtés
/** Pompes vissées l'une derrière l'autre à partir de x, sur une seule ligne d'arbre. entieres : numéros de celles qu'on ne coupe pas. Rend tourner(angle, [inclinaisons]). */
function pompesEnLigne(P, noms, x, { m, sens = 1, place = false, tailles = null, fermees = null, entieres = [] }) {
  const E = noms.map((n, i) => tailles?.[i] ?? taille(n, i)), F = noms.map((n, i) => fermees?.[i] ?? estFermee(n)), X = [x], manchons = [], gav = [];
  const dos = (i) => (0.42 + (F[i] ? GAVAGE : 0)) * E[i]; noms.forEach((_, i) => { if (i) X.push(X[i - 1] + dos(i - 1) + 0.085 * E[i] + 0.012); });
  const L = noms.map((nom, i) => {
    const suite = i < noms.length - 1, arr = X[i] + dos(i), q = (!estFerme() && entieres.includes(i) ? pompeEntiere : pompeDeLigne)(P, nom, X[i], { e: E[i], m, ferme: F[i], sens, place, bout: suite ? arr + (X[i + 1] - arr) * 0.42 : null });
    if (suite) { const j = jonction(P, noms[i + 1], arr, X[i + 1], E[i], E[i + 1], m); manchons.push(j); if (!estFerme()) P(`${noms[i + 1]} : manchon cannelé`, j); }
    if (F[i]) { const g = gavage(P, nom, X[i] + 0.42 * E[i], E[i], m); if (g) gav.push(g); }
    return q;
  });
  return { X, E, F, fin: X.at(-1) + dos(X.length - 1) + 0.01 * E.at(-1), tourner(t, inc) { for (const j of manchons) j.rotation.x = t; for (const g of gav) g(t); L.forEach((q, i) => q.tourner(t, inc[i])); } };
}

// Une seule horloge pour toutes les étapes : le moteur tourne toujours à la même allure, chaque étape choisit sa fenêtre et sa vitesse. En neuf tours d'arbre (23,562 s), le champ en fait dix, les plateaux deux allers et retours : tout revient à son départ.
const VITESSE = 2.4, OMEGA = (VITESSE * 2) / 9; // radians par seconde de dessin : l'arbre, le réglage des plateaux ; un vrai moteur à quatre pôles fait environ 1 780 tours par minute
/** Moteur électrique et pompes en ligne. pompes : noms, du plus près au plus loin ; fermees : lesquelles servent une boucle fermée (sinon, d'après leur nom) ; sens : -1 pour des pompes commandées à gauche ; couleur, lanterne : matières du moteur et de la cloche. */
export function groupeElectrique({ P, T }, { pompes = ['Pompe principale', 'Pompe de service'], m = M.gris, sens = 1, couleur = null, lanterne = 'fonte', fermees = null, place = false }) {
  const mo = moteurCage(P, couleur ? M[couleur] : m), e0 = taille(pompes[0], 0);
  cloche(P, FACE, 0, e0, M[lanterne]);
  const acc = fondre(...accouplement([-0.198, -0.136], [-0.084, -0.0165], 0.036, 0.0186 * e0, 0.076), clavette(-0.193, -0.11, 0.036, 0)); if (!estFerme()) { P('Accouplement élastique', acc); mo.tourne.push(acc); }
  const ligne = pompesEnLigne(P, pompes, 0, { m: M.peinture, sens, place, fermees });
  T((t) => {
    const a = sens * t * VITESSE, c = a / (1 - GLISSE); // le champ va un peu plus vite que le rotor : dix tours pendant que le rotor en fait neuf
    for (const o of mo.tourne) o.rotation.x = a; if (mo.billes) mo.billes.rotation.x = (a * 4) / 9;
    if (mo.champ) { mo.champ.visible = t >= 30 && t < 36; mo.champ.rotation.x = c; // le champ ne se dessine que dans l'étape qui en parle
      mo.angle.value = (c * 2) / TAU; }
    ligne.tourner(a, ligne.F.map((ferme, i) => (ferme ? 15 * Math.sin(t * OMEGA + 0.9) : 10 + 7 * Math.sin(t * OMEGA + i * 2.1)) * RAD)); // boucle fermée : le plateau passe d'un côté à l'autre
  });
}
groupeElectrique.ecorche = true;
groupeElectrique.vue = [-0.28, 0.36, 1];
groupeElectrique.hors = /^(Pattes de|Anneau de)/; // sur la foreuse, le vrai châssis porte déjà le moteur
/* ================= Moteur diesel ================= */
// Vilebrequin sur l'axe X, ventilateur vers -X, volant et pompes vers +X ; une unité vaut environ 0,9 m. Alésage, course et sens de rotation : CAT C4.4 (105 sur 127 mm, à gauche vu du volant).
// Le trois cylindres garde le même alésage dessiné, avec le rapport course sur alésage du Hatz H50 (88 sur 84 mm). Bielle, portées, soupapes et cames : proportions supposées.
// La coupe passe par l'axe des cylindres (z = 0). Devant elle, il ne reste que des bras de fonte étroits, entre les cylindres : ils portent l'arbre à cames et les culbuteurs.
const ENTRAXE = 0.152, ALES = 0.058, AXE = 0.075, TABLE = 0.372, DESSOUS = 0.3755, DESSUS = 0.462; // entraxe, rayon d'alésage, hauteur de la tête du piston sur son axe ; table du bloc, faces de la culasse
const debout_ = (o, x = 0, y = 0, z = 0) => { o.rotation.z = Math.PI / 2; o.position.set(x, y, z); return o; }; // une pièce tournée le long de X se dresse vers le haut
const FORGE = teinte(0x596068, 0.5, 0.65, 1), PORTEE = teinte(0xd4d8dc, 0.16, 1), ALUPISTON = teinte(0xb7bdc2, 0.42, 0.75, 2), SEGMENT = teinte(0x2b2f34, 0.35, 0.8);
/** Vilebrequin : portées sur les paliers, manetons décalés, joues et contrepoids ; xb : paliers, dec : angle de chaque maneton, R : manivelle. */
function vilebrequin(xb, dec, R) {
  const joue = [...Array.from({ length: 10 }, (_, i) => { const [y, z] = polaire(0.044, (-105 + (i * 210) / 9) * RAD); return [R + y, z]; }), ...Array.from({ length: 17 }, (_, i) => polaire(0.1, (118 + i * 7.75) * RAD))], L = xb.map((x) => foret('x', x - 0.027, x + 0.027, 0.042, 0, 0, PORTEE, 28));
  dec.forEach((d, i) => { const x = xb[i] + ENTRAXE / 2, g = groupe(lisser(plaque(joue, x - 0.049, x - 0.025, FORGE)), lisser(plaque(joue, x + 0.025, x + 0.049, FORGE)), foret('x', x - 0.025, x + 0.025, 0.035, R, 0, PORTEE, 24)); g.rotation.x = d; L.push(g); });
  return L;
}
const BOL = [[-0.0106, 0], [-0.0207, 0.0202], [-0.0184, 0.0294], [0, 0.0322]], VBOL = 5.5e-5; // bol creusé dans la tête du piston : profondeur, rayon ; son volume
/** Jeu au-dessus du piston en haut de sa course, pour que le dessin serre l'air comme le vrai moteur : 16,9 fois (CAT C4.4) ou 17,5 fois (Hatz H50). */
const jeuHaut = (R) => { const s = Math.PI * ALES * ALES; return ((s * 2 * R) / ((R > 0.065 ? 16.9 : 17.5) - 1) - VBOL) / s; };
/** Bielle, du maneton (origine) vers le haut : gros œil en deux moitiés et ses deux vis, corps en I, petit œil. */
function bielle(B) {
  const barre_ = (x, z0, z1, m = FORGE) => [1, -1].map((s) => plaque([[0.036, s * z0[0]], [0.036, s * z0[1]], [B - 0.018, s * z1[1]], [B - 0.018, s * z1[0]]], -x, x, m));
  return fondre(bague(-0.0165, 0.0165, 0.0395, 0.05, FORGE, { n: 22 }), bague(-0.0175, 0.0175, 0.0352, 0.0395, M.bronze, { n: 22 }), pave(-0.0168, 0.0168, -0.0008, 0.0008, -0.0505, 0.0505, NOIR), bague(-0.015, 0.015, 0.0195, 0.028, FORGE, { n: 18 }).translateY(B), bague(-0.0155, 0.0155, 0.0172, 0.0195, M.bronze, { n: 18 }).translateY(B),
    ...barre_(0.011, [0.021, 0.029], [0.0135, 0.02]), plaque([[0.036, -0.022], [0.036, 0.022], [B - 0.018, 0.014], [B - 0.018, -0.014]], -0.0045, 0.0045, FORGE), ...[-1, 1].flatMap((s) => [pave(-0.0115, 0.0115, -0.026, 0.026, s > 0 ? 0.041 : -0.059, s > 0 ? 0.059 : -0.041, FORGE), tete([0, -0.026, s * 0.051], [0, -1, 0], 0.0095)]));
}
/** Piston d'aluminium, origine sur son axe : bol de combustion dans la tête, trois segments, jupe creuse ; coupe : seule la moitié du fond reste, avec l'axe qui tient la bielle. */
function piston(coupe) {
  const r = ALES - 0.0008, o = coupe ? { a0: Math.PI, da: Math.PI, n: 36 } : { n: 24 }, h = AXE;
  const corps = revol([[-0.043, 0.0505], [-0.043, r], [h, r], ...[...BOL].reverse().map(([x, q]) => [h + x, q]), [h - 0.034, 0], [h - 0.037, 0.03], [0.026, 0.0475], [0.02, 0.0505]], ALUPISTON, { ...o, coupe: M.coupe });
  const segments = [h - 0.011, h - 0.02, h - 0.029].map((x) => (coupe ? revol([[x, r - 0.0045], [x, r + 0.0006], [x + 0.0042, r + 0.0006], [x + 0.0042, r - 0.0045]], SEGMENT, { ...o, coupe: SEGMENT }) : maille(new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, 0.0042, 24, 1, true).rotateZ(Math.PI / 2).translate(x + 0.0021, 0, 0), SEGMENT)));
  return fondre(debout_(groupe(corps, ...segments)), ...(coupe ? [foret('x', -0.0525, 0.0525, 0.017, 0, 0, M.chrome, 24), ...[-1, 1].map((s) => bague(s > 0 ? 0.02 : -0.049, s > 0 ? 0.049 : -0.02, 0.0174, 0.027, ALUPISTON, { a0: Math.PI, da: Math.PI, n: 24 }))] : []));
}
/** Embiellage : cylindres en x = xb[i] + un demi-entraxe, manetons décalés de dec[i]. Rend les pièces et tourner(angle), qui place chaque maneton, sa bielle et son piston ; hauteurs : tête de chaque piston. */
export function embiellage(xb, dec, R) {
  const n = dec.length, B = DESSOUS - jeuHaut(R) - AXE - R, X = dec.map((_, i) => xb[i] + ENTRAXE / 2), bielles = exemplaires(bielle(B).geometry, TOUT, n), autres = exemplaires(piston(false).geometry, TOUT, Math.max(1, n - 1)), premier = piston(true), hauteurs = new Array(n).fill(0); premier.position.x = X[0];
  return { X, bielles, autres, premier, hauteurs, tourner(a) {
    for (let i = 0; i < n; i++) {
      const v = a + dec[i], y = R * Math.cos(v), z = R * Math.sin(v), h = y + Math.sqrt(B * B - z * z); bielles.placer(i, X[i], y, z, Math.atan2(-z, h - y)); hauteurs[i] = h + AXE; if (i) autres.placer(i - 1, X[i], h, 0); else premier.position.y = h;
    }
    bielles.fini(); autres.fini();
  } };
}
const YCAME = 0.165, ZCAME = 0.092, YAXE = 0.515, ZAXE = 0.046, SOUP = 0.029; // arbre à cames ; axe des culbuteurs ; demi-écart des deux soupapes d'un cylindre
const gris_ = (a, b, c, d, e, f) => pave(a, b, c, d, e, f, M.coupe); // tranche sciée, posée à un demi-millimètre de la pièce
/** Bloc de fonte : chambres du vilebrequin, paliers et leurs chapeaux, chemises dans leur chambre d'eau. Coupé par l'axe des cylindres ; fermé, il est plein. */
function blocMoteur(P, m, xb, X) {
  const clos = estFerme(), n = X.length, X0 = xb[0] - 0.034, des = (f, L) => souder(...L.map(f));
  const formes = [pave(X0, 0, 0.1, TABLE, -0.105, 0.105), pave(X0 + 0.0004, -0.0004, -0.075, 0.17, -0.15, 0.15)], solide = clos ? groupe(...formes) : cuire(`diesel : bloc ${n} cylindres`, () => {
    let q = unir(soustraire(unir(...formes), des((x) => pave(x - 0.054, x + 0.054, -0.09, 0.135, -0.136, 0.136, M.fonte), X)), des((x) => pave(x - 0.0195, x + 0.0195, -0.1, 0.01, -0.078, 0.078), xb)); // chapeaux des paliers
    q = unir(soustraire(q, pave(X[0] - 0.078, X[n - 1] + 0.078, 0.205, 0.35, -0.088, 0.088, M.fonte)), des((x) => foret('y', 0.15, 0.36, 0.0675, x, 0, M.fonte, 18), X)); // chambre d'eau, puis les chemises
    return soustraire(q, des((x) => foret('y', 0.05, 0.5, ALES, x, 0, M.usine, 30), X), foret('x', X0 - 1, 1, 0.0452, 0, 0, M.usine, 26), devantPlan(0));
  });
  for (const q of solide.children) if (q.material === M.gris) q.material = m; const reste = [], corps = [solide], t = 0.0006;
  if (!clos) {
    for (const x of xb) { reste.push(pave(x - 0.0192, x + 0.0192, -0.001, 0.001, -0.077, t, NOIR), tete([x, -0.1, -0.061], [0, -1, 0], 0.011), bague(x - 0.0175, x + 0.0175, 0.0424, 0.0455, M.bronze, { a0: Math.PI, da: Math.PI, n: 20, coupe: M.bronze })); }
    // bras gardés devant la coupe : palier de l'arbre à cames et guides des poussoirs
    xb.forEach((x, j) => { const a = j ? x - 0.038 : x - 0.011, b = j < n ? x + 0.038 : x + 0.011;
      corps.push(plaque([[0.128, 0], [0.134, 0.07], [0.138, 0.11], [0.146, 0.1185], [0.2, 0.1185], [0.214, 0.112], [0.214, 0]], x - 0.011, x + 0.011, m, [cercle(0.0178, 20, YCAME, ZCAME)])); reste.push(gris_(x - 0.0108, x + 0.0108, 0.147, 0.2, 0.1183, 0.1192));
      for (const s of [-1, 1]) if (x + s * 0.024 > a && x + s * 0.024 < b) corps.push(debout_(bague(0.194, 0.224, 0.0116, 0.0185, m, { n: 20 }), x + s * 0.024, 0, ZCAME), pave(Math.min(x, x + s * 0.02), Math.max(x, x + s * 0.02), 0.196, 0.213, ZCAME - 0.012, ZCAME + 0.012, m)); });
  } else { // le dehors d'un moteur : nervures, pastilles de la chambre d'eau, rebord du carter, jauge d'huile
    for (const x of xb) corps.push(pave(x - 0.006, x + 0.006, 0.168, TABLE - 0.012, 0.104, 0.1115, m), pave(x - 0.006, x + 0.006, -0.066, 0.16, 0.149, 0.1565, m)); corps.push(pave(X0 + 0.0006, -0.0006, TABLE - 0.014, TABLE - 0.0004, -0.1085, 0.1085, m), pave(X0 + 0.0006, -0.0006, -0.0746, -0.062, -0.158, 0.158, m));
    for (const x of X) reste.push(en(revol([[0, 0], [0, 0.021], [0.0025, 0.0225], [0.0025, 0.0185], [0.0006, 0.017], [0.0006, 0]], M.zingue, { n: 24 }), 0, 0, 0)); reste.slice(-n).forEach((q, i) => { q.rotation.y = -Math.PI / 2; q.position.set(X[i], 0.262, 0.1054); });
    reste.push(tube_([[X[n - 1] - 0.03, 0.14, 0.152], [X[n - 1] - 0.03, 0.2, 0.162], [X[n - 1] - 0.035, 0.3, 0.135], [X[n - 1] - 0.035, 0.41, 0.125]], 0.0042, M.zingue, 14, 7), en(bague(-0.0025, 0.0025, 0.0085, 0.0125, M.jaune, { n: 16 }), X[n - 1] - 0.035, 0.42, 0.125), plaquette([X[0], 0.05, 0.1505], [0, 0, 1], 0.1, 0.05, [0, 1, 0])); }
  // joint de culasse : une feuille mince, percée devant les cylindres
  const bords = [X0 + 0.003, ...(clos ? [] : X.flatMap((x) => [x - ALES, x + ALES])), -0.003]; for (let i = 0; i < bords.length; i += 2) reste.push(pave(bords[i], bords[i + 1], TABLE, DESSOUS, -0.104, clos ? 0.104 : 0.0008, SEGMENT));
  P('Bloc-cylindres', coque(m, ...corps, ...reste));
  if (!clos) { const eau = cuire(`diesel : eau du bloc ${n} cylindres`, () => soustraire(pave(X[0] - 0.0776, X[n - 1] + 0.0776, 0.2054, 0.3496, -0.0876, -0.0005, M.eau), des((x) => foret('y', 0.1, 0.4, 0.0679, x, 0, M.eau, 18), X))); for (const q of eau.children) { q.material = EAUCLAIRE; q.userData.net = true; q.castShadow = false; } P('Eau autour des cylindres', eau);
    P('Alésage du premier cylindre', fondre(debout_(revol([[0.15, ALES - 0.0001], [TABLE - 0.0002, ALES - 0.0001], [TABLE - 0.0002, ALES + 0.0002]], M.usine, { a0: Math.PI, da: Math.PI, n: 30 }), X[0]), pave(X[0] + 0.2, X[0] + 0.2, 0.26, 0.26, -0.01, -0.01))); } // le pavé sans taille ne se voit pas : il décale vers la droite l'image des étapes qui cadrent cette pièce, loin du ventilateur
}
/** Culasse : sièges, conduits et guides des soupapes, trous des injecteurs, passages d'eau. Coupée dans le même plan ; des nervures portent l'axe des culbuteurs. */
function culasse(P, m, xb, X) {
  const clos = estFerme(), n = X.length, X0 = xb[0] - 0.03, x1 = -0.004, V = X.flatMap((x) => [x - SOUP, x + SOUP]), des = (f, L) => souder(...L.map(f));
  if (clos) { P('Culasse', coque(m, bloc(X0, x1, DESSOUS, DESSUS, -0.1, 0.1, 0.008, m))); P('Cache-culbuteurs', coque(M.noir, bloc(X0 + 0.012, x1 - 0.012, DESSUS + 0.0005, 0.556, -0.072, 0.092, 0.024, M.noir, 0.008), bloc(X0 + 0.004, x1 - 0.004, DESSUS + 0.0004, DESSUS + 0.012, -0.08, 0.1, 0.006, M.noir), debout_(barre(0.55, 0.578, 0.022, M.noir), X[0], 0, 0.03), ...xb.slice(1, -1).flatMap((x) => [pave(x - 0.004, x + 0.004, 0.55, 0.56, -0.06, 0.08, M.noir), tete([x, DESSUS + 0.012, 0.095], [0, 1, 0], 0.01)]))); return; }
  const gorge = (x) => { const g = revol([[0.36, 0], [0.36, 0.0225], [DESSOUS + 0.0012, 0.0225], [DESSOUS + 0.0068, 0.0178], [0.418, 0.0178], [0.418, 0]], M.usine, { n: 18 }); return debout_(g, x); };
  const solide = cuire(`diesel : culasse ${n} cylindres`, () => soustraire(pave(X0, x1, DESSOUS, DESSUS, -0.1, 0.1), des(gorge, V), des((x) => foret('z', -0.12, 0.006, 0.0158, x, 0.402, M.fonte, 14), V), souder(...X.map((x) => foret('y', 0.36, 0.48, 0.0088, x, 0, M.usine, 12)), ...V.map((x) => foret('y', 0.41, 0.48, 0.0078, x, 0, M.usine, 10))), des((x) => foret('z', -0.11, 0.01, 0.0135, x, 0.424, M.fonte, 18), xb.slice(1, -1)), devantPlan(0)));
  for (const q of solide.children) if (q.material === M.gris) q.material = m; const corps = [solide], reste = V.map((x) => debout_(bague(0.412, DESSUS + 0.004, 0.0044, 0.0076, M.bronze, { a0: Math.PI, da: Math.PI, n: 10, coupe: M.laiton }), x));
  xb.forEach((x) => { corps.push(plaque([[DESSOUS, 0], [DESSOUS, 0.078], [DESSOUS + 0.01, 0.084], [DESSUS, 0.084], [DESSUS, 0.066], [0.527, 0.0605], [0.531, 0.055], [0.531, 0.037], [0.527, 0.0315], [DESSUS, 0.024], [DESSUS, 0]], x - 0.009, x + 0.009, m, [cercle(0.0102, 16, YAXE, ZAXE)])); reste.push(gris_(x - 0.0088, x + 0.0088, DESSOUS + 0.011, DESSUS - 0.001, 0.0838, 0.0848)); });
  for (const x of xb.slice(1, -1)) { const q = foret('z', -0.1, -0.0006, 0.0133, x, 0.424, EAU_, 18); reste.push(q); }
  for (const x of [xb[1], xb[n - 1]]) reste.push(pave(x - 0.008, x + 0.008, DESSUS - 0.0005, 0.52, -0.076, -0.064, M.zingue), pave(x - 0.0125, x + 0.0125, DESSUS - 0.0005, 0.466, -0.086, -0.054, M.zingue)); // deux pattes portent la rampe d'injection
  P('Culasse', coque(m, ...corps, ...reste, foret('x', xb[0] - 0.02, xb[n] + 0.02, 0.01, YAXE, ZAXE, PORTEE, 18)));
}
const EAU_ = teinte(0x35a7e8, 0.25), HUILE_ = teinte(0x9a6416, 0.12), BRUTE = teinte(0x555a60, 0.72, 0.45, 1), EAUCLAIRE = new THREE.MeshStandardMaterial({ color: 0x35a7e8, emissive: 0x06344e, roughness: 0.25, transparent: true, opacity: 0.74, depthWrite: false });
/** Corps peint en m, et tout le reste, fonte brute du dedans comprise, en une seule maille. */
function coque(m, ...objets) { const g = groupe(...objets); g.traverse((o) => { if (o.material === M.fonte) o.material = BRUTE; }); return enveloppe(m, g); }
/** Carter d'huile en tôle, son huile, son bouchon de vidange. */
function carterHuile(P, X0) {
  const clos = estFerme(), c = [[-0.0755, -0.158], [-0.0755, -0.14], [-0.17, -0.128], [-0.205, -0.1]], dehors = clos ? [...c, [-0.205, 0.1], [-0.17, 0.128], [-0.0755, 0.14], [-0.0755, 0.158]] : [...c, [-0.205, 0]];
  const dedans = clos ? null : [[-0.199, 0], [-0.199, -0.0975], [-0.168, -0.122], [-0.0815, -0.1335], [-0.0815, -0.158]], tole = (a, b) => plaque(clos ? dehors : [...dehors, ...dedans], a, b, M.noir), fond = (a, b) => plaque(clos ? dehors : [...dehors, [-0.0755, 0]], a, b, M.noir);
  const L = clos ? [fond(X0, 0)] : [tole(X0, -0.001), fond(X0, X0 + 0.006), fond(-0.007, -0.001), gris_(X0, -0.001, -0.2049, -0.1991, -0.0004, 0.0005), ...[[X0, X0 + 0.006], [-0.007, -0.001]].map(([a, b]) => gris_(a, b, -0.2048, -0.076, -0.0004, 0.0005)), plaque([[-0.15, -0.0002], [-0.15, -0.1262], [-0.168, -0.1215], [-0.1988, -0.0972], [-0.1988, -0.0002]], X0 + 0.0062, -0.0072, HUILE_)];
  P("Carter d'huile", fondre(...L, en(foret('y', -0.216, -0.204, 0.014, 0, 0, M.zingue, 6), X0 * 0.3, 0, -0.05)));
}
/* Distribution : l'arbre à cames tourne deux fois moins vite que le vilebrequin ; chaque came lève un poussoir, sa tige, un culbuteur, qui enfonce une soupape. */
const LEVEE = 0.012, BASE = 0.017, GALET = 0.009, OUVRE = { adm: [348, 232], ech: [130, 242] }; // levée ; cercle de base ; rayon du galet ; ouverture et durée en degrés de vilebrequin, comptés depuis l'allumage (supposées, usuelles)
const levee = (d, [debut, duree]) => { const u = (d - debut) / duree; return u > 0 && u < 1 ? LEVEE * Math.sin(Math.PI * u) ** 2 : 0; };
/** Profil d'une came à galet, nez vers le haut : le galet qui roule dessus suit exactement la levée. */
function came(duree) {
  const n = 32, R = (t) => BASE + GALET + LEVEE * (Math.abs(t) < duree / 4 ? Math.cos((2 * Math.PI * t) / duree) ** 2 : 0);
  return Array.from({ length: n }, (_, i) => { const t = -180 + (i * 360) / n, r = R(t), d = (R(t + 0.5) - R(t - 0.5)) / RAD, l = Math.hypot(r, d), a = t * RAD, y = r * Math.cos(a), z = r * Math.sin(a); return [y - (GALET * (r * Math.cos(a) + d * Math.sin(a))) / l, z - (GALET * (r * Math.sin(a) - d * Math.cos(a))) / l]; });
}
const Z1 = 26, Z2 = 52, MODULE = (2 * Math.hypot(YCAME, ZCAME)) / (Z1 + Z2); // pignons de distribution : rapport de un à deux, nombres de dents supposés
/** Pignon de distribution, d'après le contour en développante du kit, avec moins de points par flanc. */
const pignon = (z, x, ra, trous = 0) => { const rp = (z * MODULE) / 2; return plaque(denture(z, MODULE, { flancs: 2 }), x, x + 0.015, FORGE, [cercle(ra, 20), ...Array.from({ length: trous }, (_, i) => cercle(0.022, 18, ...polaire((ra + rp) * 0.52, ((i + 0.5) * TAU) / trous)))]); };
/** Commandes des soupapes : V = [{ x, xp, d, adm }], d : décalage du cylindre dans le cycle, en degrés. Rend tourner(angle). */
function distribution(P, xb, V) {
  const clos = estFerme(); if (clos) return () => {};
  const xa = xb[0] - 0.052, L = [foret('x', xa + 0.0006, xb.at(-1) + 0.014, 0.0118, 0, 0, FORGE, 16), ...xb.map((x) => foret('x', x - 0.0135, x + 0.0135, 0.0172, 0, 0, PORTEE, 20))];
  for (const v of V) { const [debut, duree] = OUVRE[v.adm ? 'adm' : 'ech'], q = lisser(plaque(came(duree), v.xp - 0.0085, v.xp + 0.0085, M.rectifie)); q.rotation.x = ((debut + duree / 2 - v.d) / 2) * RAD; L.push(q); }
  const b = Math.atan2(ZCAME, YCAME), roue = pignon(Z2, xa, 0.0118, 5); roue.rotation.x = engrene(0, Z1, Z2, b); L.push(roue, tete([xa, 0, 0], [-1, 0, 0], 0.016));
  const cames = fondre(...L); cames.position.set(0, YCAME, ZCAME); P('Arbre à cames', cames);
  // poussoir à galet, sa tige : origine au centre du galet, came sur son cercle de base
  const tige = fondre(foret('x', -0.005, 0.005, GALET, 0, 0, PORTEE, 14), foret('y', 0.0035, 0.036, 0.0113, 0, 0, FORGE, 14), foret('y', 0.034, 0.313, 0.0042, 0, 0, M.acier, 8), foret('y', 0.298, 0.3125, 0.0066, 0, 0, M.rectifie, 10)).geometry, tiges = exemplaires(tige, TOUT, V.length); P('Poussoirs et tiges', tiges);
  // culbuteur en biais, d'un côté ou de l'autre : il pivote sur son axe, pousse la soupape d'un bout et suit la tige de l'autre
  const culb = (s) => { const f = new THREE.Shape([[-0.0115, -0.047], [0.0005, -0.05], [0.0105, -0.008], [0.0135, 0.008], [0.0175, 0.05], [0.0055, 0.053], [-0.0085, 0.012], [-0.0105, -0.008]].map(([x, z]) => new THREE.Vector2(s * (x + (z < 0 ? -0.006 : 0.0)), z))), g = new THREE.ExtrudeGeometry(f, { depth: 0.013, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.0065, 0);
    const corps = maille(g, FORGE); return fondre(corps, bague(-0.0125, 0.0125, 0.0103, 0.0168, FORGE, { n: 18 }), en(foret('x', -0.005, 0.005, 0.0055, 0, 0, M.rectifie, 12), -s * 0.0115, -0.0011, -0.046), en(foret('y', -0.0125, 0.016, 0.004, 0, 0, M.zingue, 8), s * 0.0115, 0, 0.046), en(foret('y', 0.0066, 0.0115, 0.0078, 0, 0, M.zingue, 6), s * 0.0115, 0, 0.046)).geometry; };
  const cote = [-1, 1].map((s) => V.filter((v) => Math.sign(v.xp - v.x) === s)), culbuteurs = [-1, 1].map((s, k) => exemplaires(culb(s), TOUT, cote[k].length)); P('Culbuteurs', ...culbuteurs);
  const soupape = fondre(debout_(revol([[0, 0], [0, 0.0216], [0.0025, 0.0218], [0.0078, 0.0178], [0.0135, 0.0088], [0.021, 0.0046], [0.03, 0.004], [0.1315, 0.004], [0.1325, 0.0032], [0.1325, 0]], M.rectifie, { n: 18 })), debout_(revol([[0.1195, 0.0041], [0.1195, 0.0125], [0.1235, 0.0125], [0.127, 0.0078], [0.127, 0.0041]], SEGMENT, { n: 14 }))).geometry, soupapes = ['admission', 'échappement'].map((k) => { const o = exemplaires(soupape, TOUT, V.length / 2); P(`Soupapes d'${k}`, o); return o; });
  const LR = 0.0325, fil = Array.from({ length: 42 }, (_, i) => new THREE.Vector3(0.0098 * Math.cos((i / 9) * TAU), (i / 41) * LR, 0.0098 * Math.sin((i / 9) * TAU))), spirale = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fil), 36, 0.0019, 4);
  const ressorts = exemplaires(spirale, M.ressort, V.length), ech = new THREE.Vector3(1, 1, 1); P('Ressorts de soupape', ressorts);
  return (a) => {
    cames.rotation.x = -a / 2; const deg = (a / TAU) * 360, rang = [0, 0];
    V.forEach((v, i) => { const d = (((deg + v.d) % 720) + 720) % 720, [debut, duree] = OUVRE[v.adm ? 'adm' : 'ech'], h = levee(d, [debut, duree]) || levee(d + 720, [debut, duree]), k = v.xp > v.x ? 1 : 0; v.h = h;
      tiges.placer(i, v.xp, YCAME + BASE + GALET + h, ZCAME); culbuteurs[k].placer(rang[k]++, (v.x + v.xp) / 2, YAXE, ZAXE, -Math.asin(h / 0.046)); soupapes[v.adm ? 0 : 1].placer(i >> 1, v.x, DESSOUS + 0.0004 - h, 0); ech.y = (LR - h) / LR; ressorts.placer(i, v.x, DESSUS + 0.001, 0, 0, ech); });
    for (const o of [tiges, ...culbuteurs, ...soupapes, ressorts]) o.fini();
  };
}
/* Autour du moteur : volant, accouplement, cloche, collecteurs, turbo, injection, courroie et ventilateur. */
const dentsDroites = (z, r0, r1) => Array.from({ length: z * 4 }, (_, i) => polaire(i % 4 === 1 || i % 4 === 2 ? r1 : r0, ((i >> 2) + [-0.3, -0.17, 0.17, 0.3][i % 4]) * (TAU / z)));
/** Volant de fonte pleine, sa couronne de démarreur, ses vis au vilebrequin ; ec : dimensions du moyeu qui reçoit l'arbre de la pompe. */
function volantMoteur(P, e, xp) {
  const clos = estFerme(); if (clos) return null;
  const volant = fondre(revol([[0.014, 0.03], [0.014, 0.183], [0.017, 0.186], [0.06, 0.186], [0.06, 0.163], [0.05, 0.156], [0.05, 0.068], [0.044, 0.062], [0.044, 0.03]], FORGE, { n: 52 }), plaque(dentsDroites(90, 0.1875, 0.1975), 0.02, 0.042, M.acier, [cercle(0.185, 48)]), ...Array.from({ length: 6 }, (_, i) => tete([0.044, ...polaire(0.046, (i * TAU) / 6)], [1, 0, 0], 0.0095)), foret('x', 0.014, 0.0445, 0.03, 0, 0, PORTEE, 20));
  // disque boulonné au volant par huit vis, anneau souple collé, moyeu cannelé où entre l'arbre de la pompe
  const ra = 0.0206 * e, disque = fondre(revol([[0.0605, 0.178], [0.066, 0.178], [0.066, 0.1], [0.078, 0.094], [0.078, 0.088]], M.zingue, { n: 52 }), revol([[0.0755, 0.089], [0.0775, 0.087], [0.074, 0.046]], JAUNE, { n: 44 }), revol([[0.056, ra], [0.056, 0.048], [0.08, 0.048], [0.082, 0.0465], [0.086, 0.04], [xp - 0.022 * e - 0.002, 0.04], [xp - 0.022 * e, 0.038], [xp - 0.022 * e, ra]], M.acier, { n: 32 }),
    ...Array.from({ length: 8 }, (_, i) => tete([0.066, ...polaire(0.165, ((i + 0.5) * TAU) / 8)], [1, 0, 0], 0.0095)), tete([xp - 0.045, 0.039, 0], [0, 1, 0], 0.007, true));
  P('Volant moteur', volant); P('Accouplement souple', disque); return (a) => { volant.rotation.x = disque.rotation.x = a; };
}
/** Cloche du volant, puis plaque d'adaptation où se visse la pompe. */
function clocheVolant(P, xp, e, m) {
  const corps = revol(arrondir([[0.0006, 0.12], [0.0006, 0.236], [0.013, 0.236], [0.013, 0.2135], [0.1105, 0.2135], [0.1105, 0.24], [0.126, 0.24], [0.126, 0.2035], [0.0125, 0.2035], [0.0125, 0.12]], 0.0025, 1), m, { ...COUPE, n: 54 });
  const plaque_ = revol(arrondir([[0.1265, 0.0964 * e], [0.1265, 0.24], [0.1365, 0.24], [0.1395, 0.17], [xp - 0.0005, 0.165], [xp - 0.0005, 0.0964 * e]], 0.002, 1), M.sombre, { ...COUPE, n: 54 });
  P('Cloche du volant', coque(m, corps, ...couronneTetes(10, 0.225, 0.013, 1, 18, 0.0095), ...[0, 1, 2, 3, 4, 5].map((i) => { const q = maille(new THREE.BoxGeometry(0.098, 0.02, 0.006).translate(0.062, 0.221, 0), m); q.rotation.x = (150 + i * 36) * RAD; return q; }))); P("Plaque d'adaptation", fondre(plaque_, ...couronneTetes(12, 0.228, 0.1365, 1, 15, 0.0095)));
}
const souple_ = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), tube_ = (pts, r, m, seg = 16, pans = 10) => maille(new THREE.TubeGeometry(souple_(pts), seg, r, pans), m);
const ROUILLE = teinte(0x7a5a46, 0.78, 0.35, 1), FONTEALU = teinte(0xc3c8cc, 0.5, 0.6, 1);
/** Collecteurs derrière la culasse, et le turbo au-dessus : l'échappement fait tourner la turbine, l'autre roue pousse l'air dans le collecteur d'admission. */
function collecteurs(P, X) {
  const xm = (X[0] + X.at(-1)) / 2 + 0.02, L = X.length, x0 = X[0] - SOUP - 0.03, x1 = X.at(-1) + SOUP + 0.03, E = [], A = [], yT = 0.6, zT = -0.175;
  // échappement : une tubulure par cylindre, le tuyau commun, la bride du turbo
  for (const x of X) E.push(tube_([[x + SOUP, 0.402, -0.0995], [x + SOUP, 0.405, -0.118], [x + SOUP - 0.006, 0.44, -0.132], [x + SOUP - 0.01, 0.478, -0.142]], 0.0205, ROUILLE, 10, 10), pave(x + SOUP - 0.03, x + SOUP + 0.03, 0.379, 0.428, -0.108, -0.1002, ROUILLE));
  E.push(foret('x', X[0] + SOUP - 0.035, x1 - 0.012, 0.0245, 0.49, -0.145, ROUILLE, 18), pave(xm + 0.018, xm + 0.072, 0.508, 0.522, -0.175, -0.121, ROUILLE), tube_([[xm + 0.045, 0.5, -0.147], [xm + 0.045, 0.535, -0.15], [xm + 0.045, 0.565, -0.155]], 0.021, ROUILLE, 6, 12));
  // turbo : volute de turbine (fonte), palier, volute de compresseur (aluminium)
  const volute = (x, r, e, m) => { const g = new THREE.TorusGeometry(r, e, 9, 24); g.rotateY(Math.PI / 2); return en(maille(g, m), x, yT, zT); };
  E.push(volute(xm + 0.045, 0.039, 0.02, ROUILLE), en(bague(xm + 0.03, xm + 0.062, 0.014, 0.041, ROUILLE, { n: 26 }), 0, yT, zT), foret('x', xm - 0.005, xm + 0.032, 0.026, yT, zT, M.sombre, 20), en(bague(xm + 0.06, xm + 0.085, 0.021, 0.032, ROUILLE, { n: 20 }), 0, yT, zT), tube_([[xm + 0.082, yT, zT], [xm + 0.115, yT + 0.006, zT], [xm + 0.135, yT + 0.03, zT], [xm + 0.138, yT + 0.1, zT]], 0.026, ROUILLE, 14, 14), debout_(bague(yT + 0.092, yT + 0.104, 0.022, 0.0315, M.zingue, { n: 18 }), xm + 0.138, 0, zT));
  A.push(volute(xm - 0.03, 0.041, 0.019, FONTEALU), en(bague(xm - 0.046, xm - 0.014, 0.018, 0.042, FONTEALU, { n: 26 }), 0, yT, zT), en(bague(xm - 0.078, xm - 0.044, 0.0245, 0.031, FONTEALU, { n: 22 }), 0, yT, zT));
  const ailes = []; for (let i = 0; i < 7; i++) { const q = groupe(maille(new THREE.BoxGeometry(0.014, 0.025, 0.0016).translate(0, 0.0125, 0).rotateY(0.6), M.acier)); q.rotation.x = (i / 7) * TAU; ailes.push(q); } const roue = en(fondre(...ailes, revol([[-0.0135, 0], [-0.0115, 0.0045], [0.008, 0.008], [0.008, 0]], M.acier, { n: 10 })), xm - 0.058, yT, zT);
  // l'air comprimé redescend vers le collecteur d'admission, puis entre dans chaque conduit
  A.push(tube_([[xm - 0.03, yT - 0.045, zT - 0.03], [xm - 0.05, yT - 0.1, zT - 0.045], [x0 + 0.07, 0.47, -0.185], [x0 + 0.045, 0.415, -0.175]], 0.0195, FONTEALU, 20, 12), bloc(x0, x1, 0.374, 0.43, -0.215, -0.15, 0.016, FONTEALU), ...X.map((x) => foret('z', -0.16, -0.1002, 0.0205, x - SOUP, 0.402, FONTEALU, 14)));
  P('Collecteur d\'échappement et turbo', fondre(...E)); P("Collecteur d'admission", fondre(...A), roue); return (a) => { roue.rotation.x = -a * 3; }; // la vraie roue dépasse cent mille tours par minute
}
/** Injection : rampe commune, un tube par cylindre, les injecteurs entre les soupapes. */
function injection(P, X) {
  const L = [], yR = 0.528, zR = -0.07; for (const x of X) { const c = new THREE.LatheGeometry([[0.0022, 0.3735], [0.0036, 0.379], [0.0036, 0.392], [0.0084, 0.396], [0.0084, 0.466], [0.0108, 0.47], [0.0108, 0.506], [0.0078, 0.51], [0.0078, 0.53], [0, 0.532]].map((q) => new THREE.Vector2(...q)), 12).translate(x, 0, 0); L.push(maille(c, M.zingue), debout_(revol([[0.511, 0.0078], [0.511, 0.0106], [0.529, 0.0106], [0.529, 0.0078]], NOIR, { n: 12 }), x), foret('z', -0.022, -0.009, 0.0048, x, 0.492, M.zingue, 6), tube_([[x, 0.492, -0.016], [x + 0.004, 0.495, -0.036], [x + 0.012, 0.518, -0.05], [x + 0.014, yR, zR]], 0.0026, M.acier, 12, 6), foret('z', zR, zR + 0.017, 0.0055, x + 0.014, yR, M.zingue, 6)); }
  L.push(foret('x', X[0] - 0.03, X.at(-1) + 0.045, 0.0105, yR, zR, M.zingue, 14), en(foret('x', X.at(-1) + 0.04, X.at(-1) + 0.066, 0.0075, 0, 0, NOIR, 8), 0, yR, zR)); P('Rampe et injecteurs', fondre(...L));
}
/** Pale de ventilateur : large, creuse, moins inclinée au bout qu'au pied ; elle tire l'air à travers le radiateur et le pousse vers le moteur (vers +X). */
const PALE = (() => {
  const A = 5, B = 4, G = [], I = []; for (const s of [0.0016, -0.0016]) for (let a = 0; a <= A; a++) for (let b = 0; b <= B; b++) { const u = a / A, v = b / B - 0.5, r = 0.046 + 0.15 * u, l = 0.062 + 0.034 * Math.sin(u * 2.2), i = (52 - 26 * u) * RAD, c = -0.011 * (1 - 4 * v * v), w = (v * l) / r * Math.cos(i * 0.6) + 0.16 * u * u; G.push(-v * l * Math.sin(i) + c + s, r * Math.cos(w), r * Math.sin(w)); }
  const k = (a, b, f) => (f ? (A + 1) * (B + 1) : 0) + a * (B + 1) + b; for (const f of [0, 1]) for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) { const q = [k(a, b, f), k(a + 1, b, f), k(a + 1, b + 1, f), k(a, b + 1, f)]; I.push(...(f ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])); }
  const tour = [...Array.from({ length: A }, (_, a) => [a, 0]), ...Array.from({ length: B }, (_, b) => [A, b]), ...Array.from({ length: A }, (_, a) => [A - a, B]), ...Array.from({ length: B }, (_, b) => [0, B - b])]; tour.forEach(([a, b], i) => { const [c, d] = tour[(i + 1) % tour.length]; I.push(k(a, b, 0), k(a, b, 1), k(c, d, 1), k(a, b, 0), k(c, d, 1), k(c, d, 0)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
})();
/** Durites du radiateur, qui contournent le ventilateur : l'eau refroidie revient par le bas, l'eau chaude sort par le haut. Ce sont des bouts de démonstration, en matière claire, pour voir l'eau passer. */
const chemins = (X0) => [[[X0 - 0.2, 0.118, -0.205], [X0 - 0.125, 0.136, -0.21], [X0 - 0.078, 0.175, -0.19], [X0 - 0.05, 0.236, -0.135], [X0 - 0.032, 0.284, -0.082], [X0 - 0.022, 0.312, -0.04]], [[X0 - 0.022, 0.418, -0.06], [X0 - 0.046, 0.4185, -0.0605], [X0 - 0.068, 0.432, -0.076], [X0 - 0.083, 0.47, -0.112], [X0 - 0.092, 0.524, -0.152], [X0 - 0.128, 0.562, -0.175], [X0 - 0.2, 0.572, -0.18]]].map(souple_), RD = 0.0195;
const CLAIRE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.5, depthWrite: false }), FROIDE = 0x35a7e8, CHAUDE = 0xf0813a; CLAIRE.userData.net = true;
/** Collier serré sur un bout de durite : c, son chemin ; u, sa place de 0 à 1. */
const collier = (c, u) => { const q = revol([[-0.005, RD], [-0.005, RD + 0.0035], [0.005, RD + 0.0035], [0.005, RD]], M.zingue, { n: 14 }); q.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), c.getTangentAt(u)); c.getPointAt(u, q.position); return q; };
function durites(P, C) {
  const g = fondre(...C.flatMap((c, i) => [maille(new THREE.TubeGeometry(c, 18, RD, 11), teinte(i ? CHAUDE : FROIDE)), ...[0, 1].map((k) => { const q = collier(c, i); q.material = teinte(0x1c1f23); q.scale.set(1 + k * 0.4, 1 - k * 0.14, 1 - k * 0.14); return q; })])); g.material = CLAIRE; g.castShadow = false; P('Durites du radiateur', horsTaille(g));
}
/** Devant : poulie du vilebrequin, courroie, pompe à eau et ventilateur ; souffle : le ventilateur est au bout du moteur. Rend la poulie du bas, qui tourne avec le vilebrequin, les chemins de l'eau dans les durites, et tourner(angle). */
function avant(P, X0, m, { place, souffle }) {
  const clos = estFerme(), C = chemins(X0), x = X0 - 0.094, yV = 0.33, rP = 0.062, rV = (rP * 14) / 18, // dix-huit quatorzièmes : les sept pales retombent sur elles-mêmes tous les deux tours
     courroie = (e) => stade(rP + e, rV + e, [yV, 0], 16), poulie = (r) => revol([[x - 0.011, 0.012], [x - 0.011, r + 0.003], [x - 0.008, r - 0.0015], [x + 0.008, r - 0.0015], [x + 0.011, r + 0.003], [x + 0.011, 0.012]], M.sombre, { n: 32 });
  const fixes = [lisser(plaque(courroie(0.0035), x - 0.0072, x + 0.0072, NOIR, [courroie(-0.0012)])), en(revol(arrondir([[X0 - 0.0005, 0], [X0 - 0.0005, 0.058], [X0 - 0.03, 0.055], [X0 - 0.042, 0.026], [x + 0.014, 0.022], [x + 0.014, 0]], 0.004, 1), FONTEALU, { n: 28 }), 0, yV), ...(clos ? [plaque(stade(0.078, 0.138, [YCAME, ZCAME]), X0 - 0.03, X0 - 0.0005, M.sombre)] : []), collier(C[0], 0.955),
    ...(clos && !place ? C.flatMap((c, i) => [maille(new THREE.TubeGeometry(c, 20, RD, 12), NOIR), collier(c, i)]) : [])];
  P("Sortie d'eau chaude", fondre(en(revol(arrondir([[X0 + 0.035, 0], [X0 + 0.035, 0.03], [X0 - 0.012, 0.03], [X0 - 0.016, 0.022], [X0 - 0.04, 0.0185], [X0 - 0.04, 0]], 0.004, 1), FONTEALU, { n: 18 }), 0, 0.418, -0.06), collier(C[1], 0.032)));
  const pales = Array.from({ length: 7 }, (_, i) => { const q = maille(PALE, NOIR); q.rotation.x = (i / 7) * TAU; q.position.x = x - 0.041; return q; });
  const nez = souffle ? 0.062 : 0.016, ventilo = fondre(poulie(rV), ...(souffle ? [...pales, revol([[x - 0.062, 0], [x - 0.062, 0.03], [x - 0.056, 0.05], [x - 0.026, 0.05], [x - 0.02, 0.03], [x + 0.014, 0.018], [x + 0.014, 0]], NOIR, { n: 24 })] : [revol([[x - 0.016, 0], [x - 0.016, 0.029], [x - 0.011, 0.031], [x - 0.011, 0]], M.sombre, { n: 24 })]), ...[0, 1, 2, 3].map((i) => tete([x - nez + 0.0018 * !!souffle, ...polaire(0.019, (i * TAU) / 4)], [-1, 0, 0], 0.0065))); ventilo.position.y = yV;
  const basse = fondre(poulie(rP), revol([[x - 0.02, 0], [x - 0.02, 0.022], [x - 0.011, 0.022], [x - 0.011, 0]], M.zingue, { n: 6 }), foret('x', x - 0.012, X0 + 0.01, 0.0265, 0, 0, FORGE, 20)); P(souffle ? 'Ventilateur' : 'Poulie de la pompe à eau', ventilo); if (clos) P('Poulie du vilebrequin', basse); P('Pompe à eau et courroie', fondre(...fixes));
  if (!place && !clos) durites(P, C);
  return { basse, eaux: place || clos ? [] : C, tourner(a) { if (clos) basse.rotation.x = a; ventilo.rotation.x = (a * rP) / rV; } };
}
/* ================= Ce qui se passe dans les cylindres ================= */
// Les quatre temps, en phase p de 0 à 1 (deux tours) : détente, échappement, admission, compression. Zéro : le gazole s'enflamme, piston en haut.
/** Matière dont la couleur est portée par chaque exemplaire (attribut aTon) : les images cachées qui situent les repères ne s'y trompent pas. clair : part de lumière propre. */
const parExemplaire = (clair, plus) => { const m = new THREE.MeshStandardMaterial(plus); m.userData.net = true; m.customProgramCacheKey = () => `groupes-ton-${clair}`;
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aTon; varying vec3 vTon;\nvoid main() {\n vTon = aTon;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vTon;\nvoid main() {').replace('#include <color_fragment>', 'diffuseColor.rgb = vTon;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vTon * ${clair};`); }; return m; };
const colorer = (o, i, c) => { const q = o.geometry.attributes.aTon; q.setXYZ(i, c.r, c.g, c.b); q.needsUpdate = true; }, avecTon = (g, n) => { g.setAttribute('aTon', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); return g; };
const GAZ = parExemplaire('0.42', { roughness: 0.7, transparent: true, opacity: 0.8, depthWrite: false });
const TEMPS = [[0, 0xff9a2e], [0.012, 0xffe27a], [0.05, 0xffc43a], [0.11, 0xf0812c], [0.19, 0xa9755a], [0.25, 0x85817f], [0.49, 0x85817f], [0.515, 0x6fc4ea], [0.75, 0x6fc4ea], [0.84, 0xb4dcea], [0.91, 0xf3e0b4], [0.965, 0xfab65c], [1, 0xff9a2e]].map(([p, c]) => [p, new THREE.Color(c)]);
const couleurGaz = (p, c) => { let i = 1; while (TEMPS[i][0] < p) i++; const [a, A] = TEMPS[i - 1], [b, B] = TEMPS[i]; return c.lerpColors(A, B, (p - a) / (b - a)); };
const BLEUAIR = new THREE.Color(0x3fb2e6), FUMEES = new THREE.Color(0x8f8a86), EAUVIVE = new THREE.Color(0x8fd4ff), EAUTIEDE = new THREE.Color(0xffa868);
/** Grain rond : un disque de dix triangles tourné vers l'œil, que la lumière traite comme une sphère. Rond de près, et deux fois plus léger qu'une bille à vingt facettes. */
const ROND = (() => { const g = new THREE.BufferGeometry(), p = Array.from({ length: 12 }, (_, i) => [...polaire(1, (i * TAU) / 12), 0]).flat(), f = Array.from({ length: 10 }, (_, i) => [0, i + 1, i + 2]).flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 0, 1]).flat(), 3)); g.setIndex(f); return g; })();
const BILLE = (() => { const m = parExemplaire('0.12', { roughness: 0.45, side: THREE.DoubleSide }), ton = m.onBeforeCompile; m.customProgramCacheKey = () => 'groupes-grain';
  m.onBeforeCompile = (s) => { ton(s);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vRond;\nvoid main() {\n vRond = position.xy;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { mat3 q = mat3(modelViewMatrix) * mat3(instanceMatrix); vec3 c = (modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed = transpose(q) * (vec3(position.xy, 0.) - normalize(c)) / length(q[0]); }');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vRond;\nvoid main() {').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = vec3(vRond, sqrt(max(0., 1. - dot(vRond, vRond)))); nonPerturbedNormal = normal;'); }; return m; })();
/** Gaz, gazole et grains qui passent aux soupapes ; E : embiellage, V : soupapes, suite : phase de chaque cylindre à l'angle a, eaux : chemins de l'eau dans les durites. Rend tourner(angle). */
function cylindres(P, xb, E, V, suite, eaux) {
  const clos = estFerme(); if (clos) return () => {};
  const n = E.X.length, r = ALES - 0.0004, demi = (L) => souder(groupe(debout_(revol(L, M.air, { a0: Math.PI, da: Math.PI, n: 28, coupe: M.air })))).children[0].geometry.translate(0, 0, -0.0003), c = new THREE.Color(), ech = new THREE.Vector3(1, 1, 1), e0 = new THREE.Vector3();
  const gaz = exemplaires(avecTon(demi([[0, 0], [0, r], [1, r], [1, 0]]), n - 1), GAZ, n - 1); gaz.castShadow = gaz.receiveShadow = false; gaz.userData.net = true; P('Gaz des autres cylindres', gaz);
  // premier cylindre : le gaz remplit aussi le bol. Une pièce par temps : son nom, donc son repère, dit ce qui se passe
  const plein = demi([...BOL.map(([x, q]) => [x + 0.0002, q * 0.995]), [0.0002, r], [1, r], [1, 0]]), Q = plein.attributes.position, fond = Array.from({ length: Q.count }, (_, i) => Q.getY(i)); // le haut reste sous la culasse, le fond suit le piston
  plein.boundingBox = new THREE.Box3(new THREE.Vector3(-r, DESSOUS - 0.18, -r), new THREE.Vector3(r, DESSOUS, 0)); plein.boundingSphere = plein.boundingBox.getBoundingSphere(new THREE.Sphere());
  const GAZ1 = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, opacity: 0.8, depthWrite: false }), temps = ['Gaz en feu, premier cylindre', 'Gaz brûlés, premier cylindre', 'Air aspiré, premier cylindre', 'Air comprimé, premier cylindre'].map((k) => { const o = en(maille(plein, GAZ1), E.X[0]); o.castShadow = o.receiveShadow = false; o.userData.net = true; o.frustumCulled = false; P(k, o); return o; });
  // gazole : huit jets partent du nez de l'injecteur vers le bol du piston
  const jet = fondre(...Array.from({ length: 8 }, (_, i) => { const g = new THREE.ConeGeometry(0.0042, 0.034, 7, 1, true).translate(0, -0.017, 0).rotateZ(68 * RAD), q = maille(g, teinte(0xfff0b0, 0.5)); q.rotation.y = ((i + 0.25) * TAU) / 8; return q; })).geometry, jets = exemplaires(jet, new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xc07a10, roughness: 0.5, side: THREE.DoubleSide }), n); jets.castShadow = false; jets.userData.net = true; P('Gazole injecté', jets);
  // grains : neuf par soupape, puis l'eau qui monte entre les chemises et se réchauffe, puis celle des durites
  const K = 9, W = 5, D = 8, nv = V.length * K, ne = nv + (n + 1) * W, N = ne + eaux.length * D, pistes = eaux.map((q) => Array.from({ length: 41 }, (_, i) => q.getPointAt(i / 40))), grains = exemplaires(avecTon(ROND, N), BILLE, N); grains.castShadow = false; grains.userData.flux = true;
  for (let i = 0; i < N; i++) colorer(grains, i, i < nv ? (V[Math.floor(i / K)].adm ? BLEUAIR : FUMEES) : i < ne + D ? EAUVIVE : EAUTIEDE); P('Air, gaz brûlés et eau qui passent', horsTaille(grains));
  const p3 = [0, 0, 0], chemin = (v, u, k, bas) => { // du collecteur au cylindre : le long du conduit, autour de la queue, puis entre la tête et son siège
    const s = (k % 2 ? 1 : -1) * (0.65 + 0.35 * Math.sin(k * 5.1)), w = Math.cos(k * 2.3); if (u < 0.45) { const q = u / 0.45; p3[0] = v.x + s * 0.008; p3[1] = 0.402 + w * 0.006; p3[2] = -0.115 + q * 0.119; } else if (u < 0.72) { const q = (u - 0.45) / 0.27; p3[0] = v.x + s * (0.008 + 0.016 * q * q); p3[1] = 0.402 + w * 0.006 * (1 - q) - q * (0.402 - DESSOUS + 0.002); p3[2] = 0.004; } else { const q = (u - 0.72) / 0.28; p3[0] = v.x + s * (0.024 + (Math.sign(s) === Math.sign(E.X[v.i] - v.x) ? 0.02 : 0.002) * q); p3[1] = DESSOUS - 0.002 - q * (DESSOUS - 0.006 - bas) * 0.85; p3[2] = 0.004; } };
  return (a) => {
    for (let i = 0; i < n; i++) {
      const p = suite(i, a), y = E.hauteurs[i]; couleurGaz(p, c); const h = Math.max(0.0005, DESSOUS - 0.0005 - y);
      if (i) { colorer(gaz, i - 1, c); ech.y = h; gaz.placer(i - 1, E.X[i], y + 0.0002, 0, 0, ech); } else { GAZ1.color.copy(c); GAZ1.emissive.copy(c).multiplyScalar(0.42); temps.forEach((o, k) => { o.visible = k === Math.min(3, Math.floor(p * 4)); }); for (let k = 0; k < fond.length; k++) Q.setY(k, fond[k] > 0.5 ? y + h : y + fond[k]); Q.needsUpdate = true; }
      const q = p > 0.5 ? p - 1 : p, j = q > -0.016 && q < 0.045 ? Math.min(1, (q + 0.016) / 0.012, (0.045 - q) / 0.01) : 0; jets.placer(i, E.X[i], 0.3733, 0, 0, e0.setScalar(Math.max(1e-4, j)));
    }
    V.forEach((v, k) => { const p = suite(v.i, a), y = E.hauteurs[v.i]; for (let j = 0; j < K; j++) { const u = (((p * 9 + j / K) % 1) + 1) % 1; chemin(v, v.adm ? u : 1 - u, j, y); grains.placer(k * K + j, ...p3, 0, e0.setScalar(v.h > 0.0012 ? 0.0036 * Math.min(1, v.h / 0.004) * Math.min(1, u * 8, (1 - u) * 8) : 1e-5)); } });
    for (let j = 0; j <= n; j++) for (let k = 0; k < W; k++) { const u = (((a / TAU) * 0.5 + k / W + j * 0.13) % 1 + 1) % 1; colorer(grains, nv + j * W + k, c.lerpColors(EAUVIVE, EAUTIEDE, u)); grains.placer(nv + j * W + k, j === 0 ? xb[0] + 0.0035 : j === n ? xb[n] - 0.0035 : xb[j], 0.212 + u * 0.132, 0.0005, 0, e0.setScalar(0.003 * Math.min(1, u * 9, (1 - u) * 9))); }
    for (let i = 0; i < pistes.length; i++) for (let k = 0; k < D; k++) { const u = ((((a / TAU) * 1.5 + k) / D) % 1 + 1) % 1, f = u * 40, j = Math.min(39, Math.floor(f)), A = pistes[i][j], B = pistes[i][j + 1]; grains.placer(ne + i * D + k, A.x + (B.x - A.x) * (f - j), A.y + (B.y - A.y) * (f - j) + 0.007 * Math.sin(k * 2.4), A.z + (B.z - A.z) * (f - j) + 0.007 * Math.cos(k * 2.4), 0, e0.setScalar(0.006 * Math.min(1, u * 12, (1 - u) * 12))); }
    for (const o of [gaz, jets, grains]) o.fini();
  };
}
/** Ce qu'on visse sur le flanc d'un moteur entier, et que la coupe retire : filtres à huile et à gazole, démarreur, rampe et tubes d'injection. */
function flanc(P, X0, m, X) {
  const filtre = (x, r, h, teinte_) => [pave(x - r * 0.9, x + r * 0.9, 0.318, 0.345, 0.1, 0.153 + r, m), debout_(revol(arrondir([[0.318 - h, 0], [0.318 - h, r * 0.9], [0.316, r], [0.316, 0]], 0.006, 2), teinte_, { n: 28 }), x, 0, 0.153), ...Array.from({ length: 12 }, (_, i) => en(pave(-0.0025, 0.0025, 0.322 - h, 0.352 - h, -0.004, 0.0015, teinte_), x + Math.sin((i * TAU) / 12) * r * 0.955, 0, 0.153 + Math.cos((i * TAU) / 12) * r * 0.955))];
  P('Filtres à huile et à gazole', coque(m, ...filtre(X0 * 0.66, 0.045, 0.115, teinte(0xd9dbdc, 0.4)), ...filtre(X0 * 0.66 + 0.125, 0.036, 0.1, teinte(0x2a2d31, 0.45))));
  P("Rampe et tubes d'injection", fondre(foret('x', X[0] - 0.03, X.at(-1) + 0.045, 0.0095, 0.446, 0.1115, M.zingue, 14), ...X.flatMap((x) => [tube_([[x + 0.014, 0.448, 0.1115], [x + 0.014, 0.476, 0.114], [x + 0.008, 0.497, 0.108], [x, 0.502, 0.09]], 0.003, M.acier, 12, 6), foret('y', 0.45, 0.464, 0.0055, x + 0.014, 0.1115, M.zingue, 6), foret('z', 0.088, 0.1, 0.0068, x, 0.502, M.zingue, 6)])));
  P('Démarreur', fondre(en(barre(-0.17, -0.02, 0.04, M.sombre), 0, 0.1, 0.19), en(barre(-0.02, 0.0005, 0.034, FONTEALU), 0, 0.1, 0.19), en(barre(-0.13, -0.02, 0.021, M.sombre), 0, 0.157, 0.195), en(barre(-0.146, -0.13, 0.006, M.cuivre), 0, 0.157, 0.195)));
}
/** Moteur diesel en ligne et ses pompes en bout de vilebrequin. n : trois ou quatre cylindres ; pompes, fermees, tailles : comme sur la ligne électrique ; entieres : pompes qu'on ne coupe pas (la seconde) ; couleur : peinture du bloc ; tete : matière de la culasse (le trois cylindres est un Hatz, à culasse d'aluminium) ; ventilateur : au bout du moteur, ou ailleurs ; place : posé sur la foreuse, sans ses bouts de durite. */
export function groupeDiesel({ P, T }, { n = 4, pompes = ['Pompe hydraulique'], fermees = null, tailles = null, couleur = n === 3 ? 'gris' : 'jaune', tete = n === 3 ? 'alu' : null, entieres = pompes.length > 1 ? [1] : [], ventilateur = true, place = false }) {
  const m = M[couleur], R = n === 3 ? 0.061 : 0.07, xb = Array.from({ length: n + 1 }, (_, j) => -0.034 - (n - j) * ENTRAXE), X0 = xb[0] - 0.034, xp = 0.145;
  // ordre d'allumage : 1-3-4-2 à quatre cylindres, 1-2-3 à trois ; un : le cylindre fait ses quatre temps un tour plus tard que son jumeau
  const dec = n === 4 ? [0, Math.PI, Math.PI, 0] : [0, TAU / 3, (2 * TAU) / 3], un = n === 4 ? [0, 0, 1, 1] : [0, 1, 0], suite = (i, a) => { const q = ((a + dec[i]) / TAU + un[i]) / 2; return q - Math.floor(q); };
  const E = embiellage(xb, dec, R), V = E.X.flatMap((x, i) => { const d = (dec[i] / TAU + un[i]) * 360; return [{ i, d, adm: true, x: x - SOUP, xp: xb[i] + 0.024, h: 0 }, { i, d, adm: false, x: x + SOUP, xp: xb[i + 1] - 0.024, h: 0 }]; }), clos = estFerme();
  blocMoteur(P, m, xb, E.X); culasse(P, tete ? M[tete] : m, xb, E.X); carterHuile(P, X0);
  const devant = avant(P, X0, m, { place, souffle: ventilateur }), vil = clos ? null : fondre(...vilebrequin(xb, dec, R), pignon(Z1, xb[0] - 0.052, 0.02), devant.basse, foret('x', 0.0006, 0.0137, 0.058, 0, 0, FORGE, 32));
  if (!clos) { P('Vilebrequin', vil); P('Bielles', E.bielles); P('Piston du premier cylindre', E.premier); P('Pistons', E.autres); }
  const lever = distribution(P, xb, V), bruler = cylindres(P, xb, E, V, suite, devant.eaux), t0 = tailles ?? pompes.map((q, i) => 0.72 * Math.cbrt((+(/(\d+) ?(?:cc|cm)/.exec(q)?.[1] ?? 0) || (i ? 45 : 60)) / 45));
  const turbo = collecteurs(P, E.X); if (!clos) injection(P, E.X); else flanc(P, X0, m, E.X);
  const volant = volantMoteur(P, t0[0], xp); clocheVolant(P, xp, t0[0], m);
  const ligne = pompesEnLigne(P, pompes, xp, { m: M.peinture, place, fermees, entieres, tailles: t0 });
  T((t) => { // deux tours de vilebrequin, un cycle entier : 5,236 secondes, tout revient à son départ
    const a = t * VITESSE; devant.tourner(a); turbo(a); ligne.tourner(a, ligne.F.map((ferme, i) => (ferme ? 15 * Math.sin(t * 1.2 + 0.9) : 10 + 7 * Math.sin(t * 1.2 + i * 2.1)) * RAD));
    if (clos) return; vil.rotation.x = a; volant(a); E.tourner(a); lever(a); bruler(a);
  });
}
groupeDiesel.ecorche = true;
groupeDiesel.vue = [-0.25, 0.28, 1];
