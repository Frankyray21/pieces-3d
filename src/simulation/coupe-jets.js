// Coupe du trou : l'eau au fond, dans le plan de coupe (suite de coupe-eau.js). François, 2026-12-21 : « montre mieux la
// bit de forage », « améliore animation de l'eau qui circule, a aussi aspect éducatif ». Un seul message : l'eau CLAIRE
// descend entre les deux tubes, passe l'écart, traverse la bit par ses passages d'eau (waterways), ramasse la poudre de roc
// et remonte BRUNE dehors, contre la paroi.
//
//  - creux : l'eau remplit les vrais vides de la section (sous le boîtier, le long de la carotte, dans le passage d'eau quand
//    il arrive dans le plan de coupe). Elle ne se dessine jamais sur l'acier ni sur la matrice : la place des sections est
//    dans le tampon de gabarit (coupe-tranches.js, GABARIT_BAS). Matrice pleine : pas d'eau ; un passage arrive : elle jaillit ;
//  - paroi : le film sous la face de coupe, qui passe du bleu au brun, et la bande brune qui remonte entre la bit et la paroi
//    (dessinée plus large que le vrai jeu, qui ne ferait que deux pixels : valeur non validée, à l'œil) ;
//  - fleches : une seule famille, peu nombreuses (3 par bord), qui suivent tout le chemin. Leur horloge est la rotation de
//    la bit : une flèche arrive au passage d'eau quand le passage arrive dans le plan de coupe.
import * as THREE from 'three';
import { PASSAGES } from './couronne-detail.js';
import { GABARIT_BAS } from './coupe-tranches.js';

const TOUR = 2 * Math.PI, PAS_PASSAGE = TOUR / PASSAGES.n;
// chemin des flèches, vue de 2,3 unités de large (de plus près, tout ralentit d'autant : même pas à l'écran) : unités de
// scène parcourues pendant qu'un passage remplace le précédent, à la descente (le retour : retourRelatif) ; et
// la traversée du passage, le temps qu'il est ouvert (valeurs non validées, à l'œil)
const PAS_DESCEND = 0.83, OUVRE = 0.1, TRAVERSE = 0.055, LARGE = 2.3;
/** Vitesse du retour le long du tube extérieur, comparée à la descente entre les deux tubes : même débit, donc l'inverse de la place
 *  (0,84 en BQ, 1,36 en NQ ; calcul de faits.md : 1,3 à 1,9 m/s contre 1,5 à 2,3 en BQ). */
export const retourRelatif = (R) => (R.extI ** 2 - R.intD ** 2) / (R.trou ** 2 - R.extD ** 2);
const N = 12; // flèches par bord, au plus (une sur deux est cachée hors du très gros plan ; 3 par bord se voient)
const SANS_ROTATION = 0.72; // passages par seconde comptés quand la bit ne tourne pas : l'eau avance quand même
const FILM = 0.0045; // u : film le long de la carotte, 2 à 3 pixels dans une vue de 1240 pixels (hors échelle, à l'œil)
const HAUT_BANDE = 1.0; // unités : hauteur de la bande brune de ce module ; plus haut, la nappe du plan de coupe prend la suite
export const RELAIS = [-HAUT_BANDE + 0.02, -HAUT_BANDE + 0.14]; // x : l'une s'efface dans l'autre
const lisse = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);

export function creerJets({ R, ALLONGE, communs }) {
  const C = R.carotte, T = R.trou, W = R.trou - R.extD, PAS_REMONTE = PAS_DESCEND * retourRelatif(R);
  const uT = { value: 0 }, uPhase = { value: 0 }, uPas = { value: PAS_REMONTE }, uPuffs = { value: 0 }, uPlan = { value: 1 }, uBas = { value: -9 };
  const uEcran = { value: new THREE.Vector2(1, 1) }, uGrand = { value: 1 };

  // ---------------------------------------------------------------- eau des vides et bande brune
  const matiere = (vides) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...communs, uTJ: uT, uPhase, uPas, uPuffs, uPlan, uBas },
      vertexShader: `attribute float aQ;
varying vec2 vP;
varying float vQ;
void main() { vP = position.xy; vQ = aQ; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTJ;
uniform float uPhase;
uniform float uPas;
uniform float uPuffs;
uniform float uPlan;
uniform float uBas; // bas du boîtier d'arrache-carotte (x)
uniform float uOpacite;
uniform float uCharge;
uniform float uMonte;
uniform vec3 uPropre;
uniform vec3 uVif;
uniform vec3 uSale;
uniform vec3 uSaleVif;
uniform vec3 uTrouble;
varying vec2 vP;
varying float vQ;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float bruit(vec2 p) { // bruit doux ; y (le sens de l'eau) : 64 cases, puis il recommence
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, 64.0), y1 = mod(i.y + 1.0, 64.0);
  return mix(mix(h2(vec2(i.x, y0)), h2(vec2(i.x + 1.0, y0)), f.x), mix(h2(vec2(i.x, y1)), h2(vec2(i.x + 1.0, y1)), f.x), f.y);
}
void main() {
  float x = vP.x, r = abs(vP.y), e = clamp((r - ${C.toFixed(5)}) / ${(T - C).toFixed(5)}, 0.0, 1.0); // e : 0 à la carotte, 1 à la paroi
  float sale = 0.0, a, n;
  if (vQ < 0.5) { // sous le boîtier, puis le long de la carotte
    n = bruit(vec2(r * 160.0 + 5.0, x * 14.0 - uTJ * 8.0));
    a = (0.6 + 0.12 * n) * (vQ < 0.2 ? 1.0 : smoothstep(uBas, uBas + 0.07, x)); // (le film de la carotte naît sous le boîtier : il commençait par un bord droit)
  } else if (vQ < 1.5) { // dans le passage d'eau : elle file vers la paroi et commence à se charger
    n = bruit(vec2(x * 130.0 + 9.0, e * 2.0 - uTJ * 8.0));
    sale = smoothstep(0.4, 0.95, e + 0.3 * (n - 0.5));
    a = 0.86;
  } else if (vQ < 2.5) { // sous la face : un film mince, l'eau y refroidit les diamants et ramasse la poudre
    n = bruit(vec2(x * 90.0 + 21.0, e * 4.0 - uTJ * 8.0));
    sale = smoothstep(0.12, 0.72, e + 0.35 * (n - 0.5));
    a = (0.62 + 0.3 * n) * (1.0 - smoothstep(0.005, 0.0085, x));
  } else { // contre la paroi : brune, elle remonte ; chaque passage d'eau y laisse une bouffée plus chargée
    float s = max(-x, 0.0), k = (r - ${(T - W).toFixed(5)}) / ${W.toFixed(5)};
    n = 0.65 * bruit(vec2(k * 4.0 + 33.0, x * 10.0 + uTJ * 5.0)) + 0.35 * bruit(vec2(k * 9.0 + 71.0, x * 26.6667 + uTJ * 13.0));
    float b = abs(fract(uPhase - s / uPas + 0.5) - 0.5);
    float bouffee = uPuffs * (1.0 - smoothstep(0.1, 0.45, b)) * exp(-1.3 * s);
    sale = 1.0;
    a = min(1.0, 0.86 + 0.14 * bouffee) * smoothstep(0.0, 0.22, k) * smoothstep(${RELAIS[0].toFixed(3)}, ${RELAIS[1].toFixed(3)}, x);
    n = clamp(n - 0.32 * bouffee, 0.0, 1.0);
    // poudre de roc : des grains fins, pas des éclats
    vec2 g = vec2(k * 3.0, x * 60.0 + uTJ * 30.0), c = floor(g), d = (fract(g) - 0.5 - 0.5 * (vec2(h2(c + 3.0), h2(c + 17.0)) - 0.5)) * vec2(${(W / 3).toFixed(5)}, ${(1 / 60).toFixed(5)});
    float px = fwidth(x) + fwidth(r), gr = (1.0 - smoothstep(0.0011, 0.0011 + px, length(d))) * step(0.45, h2(vec2(c.x + 7.0, mod(c.y, 64.0)))) * (1.0 - smoothstep(0.0025, 0.005, px));
    n = mix(n, h2(vec2(mod(c.y, 64.0), c.x + 2.0)) > 0.5 ? 1.5 : -0.5, 0.55 * gr);
  }
  float monte = 1.0 - smoothstep(uMonte - 0.25, uMonte, max(-x, 0.0)); // au départ, le brun monte depuis la face
  sale *= uCharge * monte;
  vec3 propre = mix(uPropre, uVif, 0.12 + 0.55 * smoothstep(0.5, 0.95, n)), brun = mix(uSale * 0.62, uSaleVif, clamp(0.05 + 0.75 * n * n, 0.0, 1.0)), trouble = uTrouble * (0.8 + 0.4 * n);
  vec3 col = mix(mix(propre, trouble, sale), mix(trouble, brun, sale), sale);
  a *= uOpacite * uPlan;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    if (vides) { // seulement hors de la section des pièces (lecture du gabarit : rien n'est écrit)
      m.stencilWrite = true; m.stencilRef = m.stencilFuncMask = GABARIT_BAS; m.stencilWriteMask = 0;
      m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
    }
    return m;
  };
  const creux = new THREE.Mesh(new THREE.BufferGeometry(), matiere(true)), paroi = new THREE.Mesh(new THREE.BufferGeometry(), matiere(false));
  creux.renderOrder = 4.9; paroi.renderOrder = 5.05; // (la nappe du plan de coupe : 5)
  /** Rectangles [x0, x1, r0, r1, genre], des deux côtés de l'axe. */
  function rectangles(L) {
    const P = [], Q = [], ix = [];
    for (const c of [1, -1]) for (const [x0, x1, r0, r1, q] of L) {
      const b = P.length / 3;
      for (const [x, r] of [[x0, r0], [x1, r0], [x1, r1], [x0, r1]]) { P.push(x, c * r, 0.0125); Q.push(q); }
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 1));
    g.setIndex(ix);
    return g;
  }

  // ---------------------------------------------------------------- flèches le long du chemin
  const gF = new THREE.InstancedBufferGeometry();
  gF.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  gF.setIndex([0, 1, 2, 0, 2, 3]);
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(8 * N), 4).setUsage(THREE.DynamicDrawUsage);
  const iB = new THREE.InstancedBufferAttribute(new Float32Array(4 * N), 2).setUsage(THREE.DynamicDrawUsage);
  gF.setAttribute('iP', iP); gF.setAttribute('iB', iB);
  gF.instanceCount = 0;
  const matF = new THREE.ShaderMaterial({
    uniforms: { ...communs, uEcran, uGrand },
    vertexShader: `attribute vec4 iP;
attribute vec2 iB;
uniform vec2 uEcran;
uniform float uPx;
uniform float uGrand;
varying vec2 vQ;
varying vec2 vB;
void main() {
  vec4 c = projectionMatrix * modelViewMatrix * vec4(iP.xy, 0.0135, 1.0), e = projectionMatrix * modelViewMatrix * vec4(iP.xy + 0.02 * iP.zw, 0.0135, 1.0);
  vec2 pc = c.xy / c.w * 0.5 * uEcran, dir = e.xy / e.w * 0.5 * uEcran - pc;
  float l = length(dir);
  dir = l > 1e-4 ? dir / l : vec2(1.0, 0.0);
  float t = clamp(l * 0.95, 10.0 * uGrand * uPx, 17.0 * uGrand * uPx); // demi-longueur (pixels)
  vQ = position.xy; vB = iB;
  vec2 o = (dir * position.x + vec2(-dir.y, dir.x) * position.y * 0.68) * t * 1.25;
  gl_Position = vec4((pc + o) / (0.5 * uEcran) * c.w, c.zw);
}`,
    fragmentShader: `uniform vec3 uPropre;
uniform vec3 uVif;
uniform float uOpacite;
varying vec2 vQ;
varying vec2 vB;
void main() {
  vec2 p = vec2(vQ.x * 1.25, abs(vQ.y) * 1.25);
  float d = min((0.95 - p.x) * 0.45 - p.y * 0.9, p.x + 0.85 - 0.42 * (1.0 - p.y)), px = fwidth(vQ.x) * 1.25;
  float a = smoothstep(-0.18 - px, -0.18, d) * vB.y * uOpacite, plein = smoothstep(-0.02 - px, 0.02, d);
  if (a < 0.01) discard;
  vec3 clair = mix(mix(uVif, vec3(1.0), 0.32), vec3(0.93, 0.62, 0.31), vB.x), sombre = mix(uPropre * 0.13, vec3(0.040, 0.021, 0.009), vB.x);
  gl_FragColor = vec4(mix(sombre, clair, plein), a * mix(0.85, 1.0, plein));
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const fleches = new THREE.Mesh(gF, matF);
  fleches.renderOrder = 5.5;
  const objets = [creux, paroi, fleches];
  for (const o of objets) { o.frustumCulled = false; o.raycast = () => {}; o.visible = false; }

  let P = [[0, 0, 0, 0], [1, 0, 0, 1]], q = 0, pret = false;
  /** Chemin de l'eau, [[x, r, part de boue], …] dans son sens ; xB : bas du boîtier d'arrache-carotte. La place 0 est au
   *  milieu du passage d'eau. */
  function chemin(pts, xB) {
    let s = 0, s0 = 0;
    P = pts.map(([x, r, b], i) => { if (i) s += Math.hypot(x - pts[i - 1][0], r - pts[i - 1][1]); return [x, r, b, s]; });
    const m = (C + T) / 2;
    for (let i = 1; i < P.length; i++) if (P[i - 1][1] <= m && P[i][1] > m && P[i][0] > -0.1) { s0 = P[i - 1][3] + ((P[i][3] - P[i - 1][3]) * (m - P[i - 1][1])) / (P[i][1] - P[i - 1][1]); break; }
    for (const p of P) p[3] -= s0;
    const g = creux.geometry, h = paroi.geometry, hp = PASSAGES.haut * ALLONGE;
    // film de l'écart aux passages, le long de la carotte : hors échelle (le vrai jeu ne ferait qu'un pixel et demi ; FILM : à l'œil)
    creux.geometry = rectangles([[xB - 0.002, -hp - 0.003, C, R.extI, 0], [-hp - 0.003, 0.0002, C, T, 1], [xB - 0.002, -hp - 0.002, C - FILM, C, 0.3]]);
    paroi.geometry = rectangles([[0, 0.0085, C, T, 2], [-HAUT_BANDE, 0.004, T - W, T + 0.0006, 3]]);
    g.dispose(); h.dispose();
  }
  const _p = [0, 0, 0];
  /** Point du chemin à la place s : x, r, part de boue. */
  function point(s) {
    let a = 0, b = P.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (P[m][3] <= s) a = m; else b = m; }
    const A = P[a], B = P[b], f = Math.min(1, Math.max(0, (s - A[3]) / (B[3] - A[3] || 1)));
    for (let i = 0; i < 3; i++) _p[i] = A[i] + (B[i] - A[i]) * f;
    return _p;
  }
  const place = (t, k) => (t < -OUVRE ? k * PAS_DESCEND * (t + OUVRE) - TRAVERSE : t > OUVRE ? k * PAS_REMONTE * (t - OUVRE) + TRAVERSE : (TRAVERSE * t) / OUVRE);

  /**
   * dt : temps de l'eau (débit compris) ; dtReel ; saut ; phase : passages d'eau passés dans le plan de coupe (entier : un
   * passage y est) ; pas : ce que la bit vient de tourner, en passages (0 : arrêtée, ou trop vite pour l'œil) ; large :
   * largeur vue (unités) ; xVue : milieu de la vue ; pres : 1, vue du bas du carottier ; plan : 0 à 1, coupe ouverte ;
   * bleue ; serre : très gros plan sur l'écart ; debit ; px ; bas : bas du boîtier d'arrache-carotte à cette image (x).
   */
  function maj(e) {
    const k = THREE.MathUtils.clamp(e.large / LARGE, 0.1, 1.1), tourne = e.pas > 1e-5;
    uT.value = (uT.value + e.dt * Math.min(1, k)) % 1088; // (64 × 17 : les bruits recommencent sans saut)
    if (!pret || e.saut) { q = e.phase; pret = true; } else if (tourne) { q += e.pas; let d = e.phase - q; d -= Math.round(d); q += d * (1 - Math.exp(-e.dtReel * 4)); } else q += e.dt * SANS_ROTATION;
    uPhase.value = q - Math.floor(q); uPas.value = k * PAS_REMONTE; if (e.dt > 0) uPuffs.value += ((tourne ? 1 : 0) - uPuffs.value) * (1 - Math.exp(-e.dtReel * 3));
    uPlan.value = e.plan; uBas.value = e.bas;
    creux.visible = paroi.visible = e.bleue && e.plan > 0.01;
    creux.material.depthTest = paroi.material.depthTest = !e.deFace;
    const force = e.pres * e.plan * Math.min(1, e.debit / 0.1);
    fleches.visible = force > 0.01;
    if (!fleches.visible) return;
    uGrand.value = THREE.MathUtils.clamp(uEcran.value.x / e.px / 1200, 0.85, 1.45);
    // passage ouvert ? (angle entre le plan de coupe et le passage le plus proche)
    const dA = Math.abs(e.phase - Math.round(e.phase)) * PAS_PASSAGE, ouvert = 1 - lisse(0.8 * PASSAGES.demi, 1.15 * PASSAGES.demi, dA);
    const loin = Math.min(1.75, 0.55 * e.large - e.xVue), t0 = OUVRE + loin / (k * PAS_DESCEND), t1 = OUVRE + loin / (k * PAS_REMONTE), A = iP.array, B = iB.array;
    let n = 0;
    for (let i = Math.ceil(q - t1); i <= Math.floor(q + t0) && n < 2 * N; i++) {
      const s = place(q - i, k), as = Math.abs(s);
      let a = (i % 2 ? e.serre : 1) * force;
      a *= Math.max(ouvert, lisse(s < 0 ? 0.045 : 0.036, 0.075, as)); // matrice pleine : pas de flèche au travers
      if (a < 0.01) continue;
      point(s);
      const x = _p[0], r = _p[1], b = _p[2];
      a *= lisse(-1.75, -1.5, x) * (1 - lisse(0.42, 0.52, Math.abs(x - e.xVue) / e.large)); // dans la vue, près de la bit
      if (a < 0.01) continue;
      point(s + 0.012);
      const dx = _p[0] - x, dr = _p[1] - r, l = Math.hypot(dx, dr) || 1;
      const boue = b * communs.uCharge.value * (1 - lisse(communs.uMonte.value - 0.25, communs.uMonte.value, Math.max(-x, 0)));
      for (const c of [1, -1]) { A[4 * n] = x; A[4 * n + 1] = c * r; A[4 * n + 2] = dx / l; A[4 * n + 3] = (c * dr) / l; B[2 * n] = boue; B[2 * n + 1] = a; n++; }
    }
    gF.instanceCount = n;
    fleches.visible = n > 0;
    iP.needsUpdate = iB.needsUpdate = true;
  }
  return { objets, chemin, maj, uEcran, lieu: point, liberer() { for (const o of objets) { o.geometry.dispose(); o.material.dispose(); } } };
}
