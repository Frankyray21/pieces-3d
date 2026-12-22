// Indicateur de pose (landing indicator) de la tête du tube intérieur : la bille (ball) et la bague indicatrice (landing
// indicator bushing). François, 2026-12-21 : « lorsque le tube descend la bille doit être avant », « améliore l'animation de
// la bille qui pop ».
//
// Ce qu'on montre (vue « Tête » ; la coupe du trou en montre les deux places) :
//   1. tube vide pompé : la bille est assise sur la bague, du côté de la lance ; l'eau ne passe pas, elle pousse le tube ;
//   2. tube posé : la pression monte ; la bille s'enfonce un peu, la bague s'écarte autour d'elle et résiste ;
//   3. la bague cède : la bille passe d'un coup sec, l'eau la suit ; elle rebondit sur son siège, au bout de la broche,
//      et la bague reprend sa forme en vibrant ; la pression retombe : le foreur sait que le tube est posé.
// Les moments (k) viennent de pression-eau.js : le cadran, l'eau et la bille marchent ensemble.
//
// Cotes : la bille fait 22 mm (catalogue). Le trou de la bague, l'alésage du corps inférieur autour d'elle et le siège de la
// bille ne sont pas cotés dans les manuels : le catalogue dessine un trou de 11 mm, où une bille de 22 mm ne passe pas. Ici,
// le trou est à peine plus petit que la bille. Valeurs non validées, réglées à l'œil.
import * as THREE from 'three';
import { POSE } from './pression-eau.js';

export const R_BILLE = 0.011; // bille inox 22 mm (nom de la pièce, catalogue)
const SERRAGE = 0.0015; // la bille est plus grosse que le trou de la bague : au rayon (m)
const JEU_ALESAGE = 0.0016; // autour de la bille, dans le corps inférieur : l'eau y passe (m)
const EVASE = 0.0008; // le trou s'évase un peu vers ses deux bouts (m)
const N_TROU = 20; // points du profil le long du trou : il faut des points pour qu'il se déforme

/** Cotes de l'indicateur pour une tête de diamètre D (m, rayons) : trou et dehors de la bague, alésage autour d'elle. */
export function cotesIndicateur(D) {
  const alesage = Math.max(0.28 * D, R_BILLE + JEU_ALESAGE);
  return { trou: R_BILLE - SERRAGE, bague: alesage - 0.0002, alesage };
}

const pres = (a, b) => Math.abs(a - b) < 1e-6;
/** Profils du catalogue (heads.js) refaits aux cotes de l'indicateur ; les autres sont rendus tels quels. */
export function profilIndicateur(P, nom) {
  if (nom === 'lightGrey' && P.length === 4) { // bague indicatrice : [0,13 D ; bas], [0,27 D ; bas], [0,27 D ; haut], [0,13 D ; haut]
    const D = P[0][0] / 0.13;
    if (!pres(P[1][0], 0.27 * D) || !pres(P[2][0], 0.27 * D)) return P;
    const { trou, bague } = cotesIndicateur(D), y0 = P[0][1], y1 = P[2][1], c = 0.0006, l = [];
    for (let i = 0; i <= N_TROU; i++) { const t = i / N_TROU; l.push([trou + EVASE * (2 * t - 1) ** 2, y1 - c + (y0 - y1 + 2 * c) * t]); } // du haut vers le bas
    return [[trou + EVASE + c, y0], [bague, y0], [bague, y1], [trou + EVASE + c, y1], ...l];
  }
  const n = P.length, D = n > 8 ? P[n - 1][0] / 0.17 : 0;
  if (D && pres(P[n - 2][0], 0.28 * D) && pres(P[n - 3][0], 0.28 * D) && pres(P[n - 4][0], 0.3 * D) && P[n - 2][1] < P[n - 3][1]) { // corps inférieur : alésage de la bille
    const { alesage } = cotesIndicateur(D);
    return P.map(([r, y], i) => [i === n - 2 || i === n - 3 ? Math.max(r, alesage) : i === n - 4 ? Math.max(r, alesage + 0.0003) : r, y]);
  }
  return P;
}

/** Siège de la bille passée : au bout de la broche, sous la bague (le catalogue la dessine collée sous le trou, qu'elle
 *  boucherait). bille, broche : pièces dans un même repère d'axe x, lance vers +x ; déplace la bille. */
export function asseoirBille(bille, broche) {
  const b = new THREE.Box3().setFromObject(bille), s = new THREE.Box3().setFromObject(broche);
  const dx = s.max.x - b.min.x;
  if (dx < 0 && dx > -0.05) { bille.position.x += dx; bille.updateMatrixWorld(true); }
}
/** Où la bille s'assoit sur la bague (centre, sur l'axe) : haut, face de la bague du côté de la lance. */
export const placeAssise = (haut) => haut - 0.0006 + Math.sqrt(R_BILLE ** 2 - (R_BILLE - SERRAGE + EVASE) ** 2);

const borne = (v, a, b) => Math.max(a, Math.min(b, v));
/** Chemin de la bille à k : { x (centre, repère de la tête), force (0 → 1 : l'eau pousse), passe (0 → 1 : elle a passé, l'eau
 *  suit), eclat (0 → 1 pendant le coup sec, sinon −1), retour (0 → 1 pendant que la bague vibre, sinon −1) }. */
export function cheminBille(k, { assise, siege, bas }) {
  const t = (a, b) => borne((k - a) / (b - a), 0, 1);
  const force = k < POSE.cede ? 1 - (1 - t(POSE.monte, POSE.cede)) ** 1.8 : 0;
  const enfonce = 0.0034 * t(POSE.monte, POSE.cede) ** 1.5; // elle s'enfonce de 3 mm avant que la bague cède
  const sortie = bas - 0.45 * R_BILLE; // sortie de la bague : elle ne la touche presque plus
  let x;
  if (k <= POSE.cede) x = assise - enfonce;
  else if (k < POSE.sort) { const u = t(POSE.cede, POSE.sort); x = assise - 0.0034 + (sortie - assise + 0.0034) * u * u; } else if (k < POSE.tombe) x = sortie + (siege - sortie) * t(POSE.sort, POSE.tombe);
  else { // rebonds sur son siège, de plus en plus petits
    const u = t(POSE.tombe, POSE.calme), h = (a, b, m) => { const v = (u - a) / (b - a); return v > 0 && v < 1 ? 4 * m * v * (1 - v) : 0; };
    x = siege + h(0, 0.5, 0.42 * R_BILLE) + h(0.5, 0.8, 0.16 * R_BILLE) + h(0.8, 1, 0.05 * R_BILLE);
  }
  const eclat = k >= POSE.cede && k < POSE.calme ? t(POSE.cede, POSE.calme) : -1;
  const passe = k <= POSE.cede ? 0 : k < POSE.tombe ? 0.55 * t(POSE.cede, POSE.tombe) : 0.55 + 0.45 * t(POSE.tombe, POSE.coule);
  return { x, force, passe, eclat, retour: k >= POSE.sort && k < POSE.coule ? t(POSE.sort, POSE.coule) : -1 };
}

/**
 * Bague qui se déforme autour de la bille. meshes : mailles de la bague et leurs tranches (même forme, dans le plan de
 * coupe) ; repere : objet dont l'axe x est celui de la tête ; bas, haut : ses deux faces ; D : diamètre de la tête.
 */
export function creerBagueSouple({ meshes, repere, bas, haut, D }) {
  const { trou, bague } = cotesIndicateur(D), N = 48, dx = (haut - bas) / N, ecart = new Float32Array(N + 1);
  const pieces = [], M = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), R = new THREE.Matrix3();
  /** Une géométrie à déformer : ses sommets au repos, dans le repère de la tête. */
  function inscrire(mesh) {
    const g = mesh.geometry, p = g.attributes.position, q = g.attributes.normal;
    repere.updateMatrixWorld(true); mesh.updateMatrixWorld(true);
    M.copy(repere.matrixWorld).invert().multiply(mesh.matrixWorld); R.getNormalMatrix(M);
    const P = new Float32Array(p.count * 3), Q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, 3 * i); n.fromBufferAttribute(q, i).applyMatrix3(R).normalize().toArray(Q, 3 * i); }
    pieces.push({ g, P, Q, inv: M.clone().invert(), invN: new THREE.Matrix3().getNormalMatrix(M.clone().invert()) });
    p.setUsage(THREE.DynamicDrawUsage); q.setUsage(THREE.DynamicDrawUsage);
  }
  for (const m of meshes) inscrire(m);
  let cle = 'repos';
  /** xb : centre de la bille ; retour : la bague vibre après son passage (0 → 1, sinon −1). */
  function maj(xb, retour = -1) {
    const touche = xb < haut + R_BILLE && xb > bas - R_BILLE, c = touche ? `b${Math.round(xb * 2e5)}` : retour >= 0 ? `r${Math.round(retour * 300)}` : 'repos';
    if (c === cle) return;
    cle = c;
    let maxi = 0;
    for (let i = 0; i <= N; i++) {
      const x = bas + i * dx, u = i / N, r0 = trou + EVASE * (2 * u - 1) ** 2, d = x - xb;
      let e = touche && Math.abs(d) < R_BILLE ? Math.max(0, Math.sqrt(R_BILLE * R_BILLE - d * d) + 0.00004 - r0) : 0;
      if (!touche && retour >= 0) e = 0.0011 * Math.exp(-4.5 * retour) * Math.cos(retour * 40) * Math.sin(Math.PI * u) ** 0.6 * (1 - retour);
      ecart[i] = e; maxi = Math.max(maxi, Math.abs(e));
    }
    if (touche) for (let s = 1; s >= -1; s -= 2) for (let i = s > 0 ? 1 : N - 1; i >= 0 && i <= N; i += s) ecart[i] = Math.max(ecart[i], ecart[i - s] * Math.exp(-dx / 0.0022)); // la matière voisine suit
    const allonge = 0.05 * (maxi / SERRAGE), mil = (bas + haut) / 2;
    for (const q of pieces) {
      const p = q.g.attributes.position, nn = q.g.attributes.normal, { P, Q } = q;
      for (let i = 0; i < p.count; i++) {
        const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], r = Math.hypot(y, z) || 1e-9;
        const f = borne((x - bas) / dx, 0, N - 0.001), j = Math.floor(f), e = ecart[j] + (ecart[j + 1] - ecart[j]) * (f - j), pente = (ecart[j + 1] - ecart[j]) / dx;
        const w = borne((bague - r) / (bague - trou), 0, 1), k = (r + e * w) / r; // le dehors, tenu par son logement, ne bouge pas
        v.set(mil + (x - mil) * (1 + allonge * w) - (touche ? 0.3 * e * w : 0), y * k, z * k).applyMatrix4(q.inv);
        p.setXYZ(i, v.x, v.y, v.z);
        const nr = (Q[3 * i + 1] * y + Q[3 * i + 2] * z) / r;
        n.set(Q[3 * i] - pente * w * nr, Q[3 * i + 1], Q[3 * i + 2]).applyMatrix3(q.invN).normalize();
        nn.setXYZ(i, n.x, n.y, n.z);
      }
      p.needsUpdate = nn.needsUpdate = true;
    }
  }
  return { maj };
}

/** Éclat du coup sec : un anneau et des rayons qui s'ouvrent autour de la bague, face à la caméra, par-dessus les pièces
 *  (aide visuelle, comme les flèches). maj(e) : e de 0 à 1, sinon caché. */
export function creerEclat(rayon) {
  const g = new THREE.PlaneGeometry(2, 2), u = { uE: { value: 0 }, uR: { value: rayon * 3.4 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `uniform float uR; varying vec2 vP;
void main() { vP = position.xy; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uR; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform float uE; varying vec2 vP;
const float TAU = 6.2831853, N = 20.0;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x), s = 1.0 - pow(1.0 - uE, 3.0); // vite, puis lentement
  float l = fwidth(r) * 1.2;
  float an = 0.36 + 0.36 * s, ep = 0.022 * (1.0 - s) + 0.004;
  float anneau = 1.0 - smoothstep(ep, ep + l, abs(r - an));
  float halo = exp(-pow((r - an) / 0.07, 2.0)) * 0.42 * (1.0 - s);
  float f = a * N / TAU, c = (fract(f) - 0.5) * TAU / N, lg = mod(floor(f), 2.0) < 0.5 ? 1.0 : 0.62; // un long, un court
  float r0 = an + 0.05, r1 = r0 + (0.1 + 0.2 * s) * lg, t = clamp((r - r0) / (r1 - r0), 0.0, 1.0);
  float w = 0.017 * (1.0 - t) * (1.0 - 0.45 * s) + 0.002;
  float rayons = step(r0, r) * step(r, r1) * (1.0 - smoothstep(w, w + l, abs(sin(c) * r)));
  float net = max(anneau, rayons), v = max(net, halo) * (1.0 - smoothstep(0.45, 1.0, uE));
  if (v < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.55, 0.08), clamp(s * 1.1 - 0.15, 0.0, 1.0)), v);
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.renderOrder = 60; o.raycast = () => {}; o.visible = false;
  return { objet: o, maj(e) { o.visible = e >= 0 && e < 1; if (o.visible) u.uE.value = e; }, liberer() { g.dispose(); m.dispose(); } };
}
