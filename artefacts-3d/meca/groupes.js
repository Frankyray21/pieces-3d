// Groupes moteurs : moteur électrique et ses pompes, moteur diesel et ses pompes, d'un bout à l'autre de la ligne d'arbre.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, borne, boite, cercle, courbe, denture, en, engrenage, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, revol, roulement, souder, stade, teinter, tuyau, volume } from './outils.js';
import { arbre, cannelures, clavette, couronneVis, ecrou, moyeuCannele, plaquette, semis, torique, vis } from './quincaillerie.js';
import { bloc, cuire, devantPlan, foret, pave, quartier, soustraire, unir } from './solide.js';
import { COULEURS } from './electricite.js';
import { pompeAxiale, poserPompe } from './pompes.js';
import { boucle } from './chaine.js';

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
    const p = q.attributes.position.array, r = q.attributes.normal.array, x = q.index?.array, n = p.length / 3, e = t.elements, c = m.color, grain = m.userData.grain ?? GRAINS.get(m) ?? 0, k = n3.getNormalMatrix(t).elements;
    for (let i = 0, j = a * 3; i < n * 3; i += 3, j += 3) {
      const X = p[i], Y = p[i + 1], Z = p[i + 2], u = r[i], v = r[i + 1], w = r[i + 2], A = k[0] * u + k[3] * v + k[6] * w, B = k[1] * u + k[4] * v + k[7] * w, D = k[2] * u + k[5] * v + k[8] * w, l = Math.hypot(A, B, D) || 1;
      P[j] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[j + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[j + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14];
      N[j] = A / l; N[j + 1] = B / l; N[j + 2] = D / l; C[j] = c.r; C[j + 1] = c.g; C[j + 2] = c.b; F[j] = m.roughness; F[j + 1] = m.metalness; F[j + 2] = grain;
    }
    const s = x ? x.length : n, miroir = t.determinant() < 0; for (let i = 0; i < s; i++) { const h = miroir ? (i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i) : i; I[b + i] = a + (x ? x[h] : h); } a += n; b += s;
  }
  const s = new THREE.BufferGeometry(), A = (q) => new THREE.BufferAttribute(q, 3);
  s.setAttribute('position', A(P)); s.setAttribute('normal', A(N)); s.setAttribute('color', A(C)); s.setAttribute('aFini', A(F)); s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); s.setIndex(new THREE.BufferAttribute(I, 1));
  return maille(s, TOUT);
}
/** Corps peint en m et tout ce qui tient à lui : la peinture à part (elle devient du verre vue de dos), le reste en une maille. La fonte brute du dedans prend la teinte du corps. */
function enveloppe(m, ...objets) {
  const g = groupe(...objets), peints = [], reste = []; g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.isMesh) return; const p = o.material === m || o.material === M.fonte, q = maille(o.geometry, p ? m : o.material); if (o.isInstancedMesh) { reste.push(o); return; } q.applyMatrix4(o.matrixWorld); (p ? peints : reste).push(q); });
  const P = peints.length ? [...souder(groupe(...peints)).children] : []; const k = m === M.alu ? 9 : 3; for (const q of P) { q.geometry.scale(k, k, k); q.scale.setScalar(1 / k); } // le grain de la peinture suit les cotes de la maille : plus fin, il ne fait pas de carreaux de près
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
/** Tête de vis vue de loin, posée en p et tournée vers dir : six pans et rondelle, ou six pans creux (chc). Cinq fois moins de facettes que celle de la quincaillerie. */
function tete(p, dir, d, chc = false, m = M.zingue) {
  const g = chc ? groupe(maille(new THREE.CylinderGeometry(d * 0.7, d * 0.75, d, 12).translate(0, d * 0.5, 0), m), maille(new THREE.CircleGeometry(d * 0.42, 6).rotateX(-Math.PI / 2).translate(0, d * 1.004, 0), NOIR)) : groupe(maille(new THREE.CylinderGeometry(d, d, d * 0.16, 14).translate(0, d * 0.08, 0), m), maille(new THREE.CylinderGeometry(d * 0.82, d * 0.87, d * 0.66, 6).toNonIndexed().translate(0, d * 0.48, 0), m));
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
const anneauCaoutchouc = (x, r, d) => revol(Array.from({ length: 7 }, (_, i) => [x + d * 0.5 * Math.cos(i * TAU / 6), r + d * 0.5 * Math.sin(i * TAU / 6)]), M.joint, { ...BORD, n: 42, coupe: M.joint });
const RAYONS = [0.03, 0.0165, 0.017], XO = 0.3725; // orifices de la pompe de pompes.js : aspiration, refoulement, boucle fermée ; leur axe
/** Bride d'un boyau sur un flanc de la culasse (s : devant ou derrière), son embout et le collier du bout coupé. Devant, le demi-collier du haut est retiré pour voir la coupe. */
function prise(s, r, l) {
  const z = (v) => s * (0.1255 + v), e = r * 0.9, moitie = s > 0, b = pave(XO - r * 1.55, XO + r * 1.55, -r * 2.5, moitie ? -r * 0.05 : r * 2.5, Math.min(z(0), z(e)), Math.max(z(0), z(e)), M.sombre), q = (r1, r2, a, c) => { const g = new THREE.CylinderGeometry(r2, r1, c - a, 18, 1, true); g.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(XO, 0, (z(a) + z(c)) / 2); return maille(g, M.zingue); };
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
const GAVAGE = 0.056; // épaisseur de la pompe de gavage, pour une pompe de taille 1
/** Petite pompe de gavage vissée au dos d'une pompe en boucle fermée, sur le même arbre : son corps coupé comme la culasse, son anneau et son rotor à lobes. Rend ce qui tourne. */
function gavage(P, nom, x, e, m) {
  const clos = estFerme(), corps = cuire(`groupes : pompe de gavage ${clos ? 'fermée' : 'ouverte'}`, () => { const q = soustraire(bloc(0.0004, GAVAGE, -0.104, 0.104, -0.104, 0.104, 0.03, M.gris, 0.004), foret('x', 0.012, GAVAGE - 0.014, 0.0675, 0.006, 0, M.usine, 66), foret('x', -0.01, GAVAGE + 0.01, 0.022, 0, 0, M.usine, 30)); return clos ? q : soustraire(q, quartier(0, 90, -0.1, 0.2)); });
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
      foret('x', -0.01, x1 - x0 + 0.01, rm + 0.006, 0, 0, M.usine, 66), foret('x', x1 - x0 - 0.02 * eb, x1 - x0 + 0.01, b, 0, 0, M.usine, 66)); return clos ? q : soustraire(q, quartier(0, 120, -0.1, 0.3)); });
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
/** Pompes vissées l'une derrière l'autre à partir de x, sur une seule ligne d'arbre. Rend tourner(angle, [inclinaisons]). */
function pompesEnLigne(P, noms, x, { m, sens = 1, place = false, tailles = null, fermees = null }) {
  const E = noms.map((n, i) => tailles?.[i] ?? taille(n, i)), F = noms.map((n, i) => fermees?.[i] ?? estFermee(n)), X = [x], manchons = [], gav = [];
  const dos = (i) => (0.42 + (F[i] ? GAVAGE : 0)) * E[i]; noms.forEach((_, i) => { if (i) X.push(X[i - 1] + dos(i - 1) + 0.085 * E[i] + 0.012); });
  const L = noms.map((nom, i) => {
    const suite = i < noms.length - 1, arr = X[i] + dos(i), q = pompeDeLigne(P, nom, X[i], { e: E[i], m, ferme: F[i], sens, place, bout: suite ? arr + (X[i + 1] - arr) * 0.42 : null });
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
/** cyl : [{ x, a (inclinaison), dec (déphasage) }] ; r : manivelle, l : bielle, al : rayon du piston. */
export function embiellage(cyl, { r, l, al, m = M.gris, coupe = ouvert(-5, 185) }) {
  const xs = [...new Set(cyl.map((c) => c.x))].sort((a, b) => a - b), vil = groupe(), bielles = groupe(), pistons = groupe(), chemises = groupe(), jeux = [];
  const w = Math.min(0.05, al * 0.7);
  for (const x of xs) {
    const c = cyl.filter((q) => q.x === x)[0], g = groupe();
    const joue = (s) => { const p = plaque(boucle(r * 0.62, r * 0.46, [r, 0]) && [...Array(33)].map((_, i) => boucle(r * 0.62, r * 0.46, [r, 0]).point((i / 33) * boucle(r * 0.62, r * 0.46, [r, 0]).L)), x + s * w * 0.62 - w * 0.12, x + s * w * 0.62 + w * 0.12, M.acier); return groupe(p, bague(x + s * w * 0.62 - w * 0.12, x + s * w * 0.62 + w * 0.12, 0, r * 1.05, M.acier, { a0: 100 * RAD, da: 160 * RAD, coupe: M.acier })); };
    g.add(joue(-1), joue(1), en(barre(x - w * 0.6, x + w * 0.6, r * 0.33, M.chrome), 0, r, 0));
    g.rotation.x = c.dec || 0; vil.add(g);
  }
  vil.add(barre(xs[0] - w * 3, xs.at(-1) + w * 3, r * 0.4, M.acier));
  for (const c of cyl) {
    const incl = groupe(), b = groupe(), p = groupe(), ch = groupe();
    const lon = boite(w * 0.42, l, r * 0.32, M.sombre); lon.position.y = l / 2;
    b.add(lon, bague(-w * 0.3, w * 0.3, r * 0.34, r * 0.6, M.sombre), en(bague(-w * 0.3, w * 0.3, al * 0.16, al * 0.32, M.sombre), 0, l, 0)); b.position.x = c.x;
    const pi = revol([[-al * 0.5, 0], [-al * 0.5, al * 0.97], [al * 0.75, al * 0.97], [al * 0.75, 0]], M.chrome); pi.rotation.z = Math.PI / 2;
    p.add(pi, ...[0.3, 0.5].map((q) => { const s = bague(q * al, q * al + al * 0.08, al * 0.9, al * 0.99, M.noir); s.rotation.z = Math.PI / 2; return s; }));
    p.position.x = c.x;
    const haut = l + r + al * 0.95, chem = revol([[l - r - al * 0.6, al], [l - r - al * 0.6, al * 1.14], [haut, al * 1.14], [haut, al]], m, coupe); // axe X tourné vers le haut
    chem.rotation.z = Math.PI / 2; chem.position.x = c.x; ch.add(chem);
    for (const q of [b, p, ch]) { const i = groupe(q); i.rotation.x = c.a || 0; (q === b ? bielles : q === p ? pistons : chemises).add(i); }
    void incl;
    jeux.push({ c, b, p, haut });
  }
  return { vil, bielles, pistons, chemises, jeux, haut: l + r + al * 0.95, tourner(t) {
    vil.rotation.x = t;
    for (const j of jeux) {
      const a = t + (j.c.dec || 0) - (j.c.a || 0), [y, z] = polaire(r, a), h = y + Math.sqrt(l * l - z * z);
      j.b.position.y = y; j.b.position.z = z; j.b.rotation.x = Math.atan2(-z, h - y); j.p.position.y = h; j.h = h; j.v = -Math.sin(a);
    }
  } };
}
/** Moteur diesel quatre cylindres et pompes en bout de vilebrequin. */
export function groupeDiesel({ P, T }, { n = 4, pompes = ['Pompe à cylindrée variable'], m = M.jaune }) {
  const s = 0.15, al = 0.058, r = 0.05, l = 0.17, dec = n === 4 ? [0, Math.PI, Math.PI, 0] : n === 6 ? [0, 240, 120, 120, 240, 0].map((v) => v * RAD) : Array.from({ length: n }, (_, i) => (i * TAU) / n);
  const X = Array.from({ length: n }, (_, i) => -0.2 - (n - 1 - i) * s), E = embiellage(X.map((x, i) => ({ x, dec: dec[i] })), { r, l, al, m });
  P('Vilebrequin', E.vil); P('Bielles', E.bielles); P('Pistons', E.pistons); P('Cylindres', E.chemises);
  const L = X.at(-1) - X[0] + 0.15, xm = (X[0] + X.at(-1)) / 2;
  const dos = en(boite(L, 0.3, 0.02, m), xm, 0.14, -0.085), cart = plaque([[0.0, -0.095], [-0.085, -0.095], [-0.12, -0.06], [-0.12, 0.06], [-0.085, 0.095], [-0.075, 0.09], [-0.108, 0.055], [-0.108, -0.055], [-0.078, -0.083], [0, -0.083]], xm - L / 2, xm + L / 2, M.noir);
  P("Bloc moteur et carter d'huile", dos, cart);
  const cul = groupe(en(boite(L, 0.05, 0.17, m), xm, E.haut + 0.07, -0.0)); P('Culasse', cul);
  const sou = groupe(), S = []; for (let i = 0; i < n; i++) for (const c of [-1, 1]) { const v = groupe(maille(new THREE.CylinderGeometry(0.0225, 0.015, 0.007, 20), M.acier), en(maille(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 10), M.acier), 0, 0.07)); v.position.set(X[i] + c * 0.027, E.haut + 0.03, 0.02); sou.add(v); S.push([v, i, c]); } P('Soupapes', sou);
  const gaz = groupe(), G = X.map((x) => { const g = volume(0, al * 0.96, M.air, { brut: true }); g.rotation.z = Math.PI / 2; g.position.x = x; const q = groupe(g); gaz.add(q); return g; }); P('Gaz dans les cylindres', gaz);
  const jets = [], inj = groupe(); for (const x of X) { const j = maille(new THREE.ConeGeometry(0.026, 0.045, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0x8a4a00, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); en(j, x, E.haut + 0.012, 0.0); jets.push(j); inj.add(en(maille(new THREE.CylinderGeometry(0.0085, 0.0085, 0.11, 16), M.bronze), x, E.haut + 0.095, 0), en(maille(new THREE.CylinderGeometry(0.0035, 0.0035, 0.05, 10), M.acier), x, E.haut + 0.05, 0), en(maille(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 6), M.acier), x, E.haut + 0.15, 0)); }
  P('Injecteurs', inj, tuyau([[X[0], E.haut + 0.16, 0], [(X[0] + X.at(-1)) / 2, E.haut + 0.185, 0], [X.at(-1), E.haut + 0.16, 0]], 0.004, M.acier)); P('Gazole pulvérisé', ...jets);
  const vol = groupe(engrenage(60, 0.0046, -0.09, -0.06, 0.03, M.sombre), barre(-0.12, 0.0, 0.022, M.acier), bague(-0.02, 0.01, 0.02, 0.06, M.sombre)); P("Volant et accouplement", vol);
  let x = 0.06; const ps = pompes.map((nom, i) => { const e = i ? 0.8 : 1, p = pompeAxiale(x, { e }); x += 0.47 * e; poserPompe(P, p, nom, pompes.length < 2); return p; });
  const ordre = n === 4 ? [0, 3, 1, 2] : n === 3 ? [0, 1, 2] : [0, 5, 1, 4, 2, 3]; // trois cylindres : une détente tous les 240°
  T((t) => {
    const a = t * 2.6; E.tourner(a); vol.rotation.x = a;
    for (let i = 0; i < n; i++) {
      const tours = ((a + dec[i]) / TAU + (ordre[i] % 2 ? 1 : 0)) / 2, p = ((tours % 1) + 1) % 1; // quatre temps : détente, échappement, admission, compression
      const h = E.jeux[i].h + al * 0.76, g = G[i], y0 = Math.min(h, E.haut + 0.02);
      g.scale.x = Math.max(1e-3, E.haut + 0.025 - y0); g.position.y = y0;
      jets[i].visible = p < 0.05 || p > 0.98;
      teinter(g, p < 0.25 ? M.airChaud : p < 0.5 ? M.retour === null ? M.air : M.gris : M.air);
    }
    for (const [v, i, c] of S) { const tours = ((a + dec[i]) / TAU + (ordre[i] % 2 ? 1 : 0)) / 2, p = ((tours % 1) + 1) % 1, d = c < 0 ? (p - 0.25) / 0.25 : (p - 0.5) / 0.25; v.position.y = E.haut + 0.035 - (d > 0 && d < 1 ? 0.016 * Math.sin(d * Math.PI) : 0); }
    ps.forEach((p, i) => { p.incliner((10 + 7 * Math.sin(t * 0.5 + i * 1.7)) * RAD); p.tourner(a); });
  });
}
groupeDiesel.vue = [0.3, 0.3, 1];
