// Relief de la coupe du trou (coupe.js) : ombre douce dans le creux des tubes coupés, calculée dans le programme des
// matières, sans carte d'ombre (bon marché : la qualité basse en profite, sur téléphone aussi).
//
// Toutes les pièces du trou sont des tubes autour du même axe (x du repère du trou), coupés en deux : on voit le
// dedans (le creux) de leur moitié arrière (z < 0). Pour un point du creux d'un tube de rayon R0, on sait d'avance ce
// qui le cache, en coupe (plan y, z) :
//  - le tube lui-même : seule l'ouverture de la coupe (z > 0) laisse passer la lumière ; elle est vue sous 90° de
//    partout (théorème de Thalès), plus au fond qu'au bord ;
//  - les pièces logées dedans (tube intérieur dans le tube extérieur, carotte dans le tube intérieur, tiges dans le
//    trou, overshot dans les tiges) : des disques (pleins, ou coupés eux aussi : moitié z < 0) de rayon connu, sur un
//    bout de longueur connu (uOcc : x0, x1, rayon, plein), donné à chaque image par coupe.js.
// On en tire l'occlusion du ciel (lumière douce, reflets) : la rainure entre deux tubes s'assombrit, comme sur un
// dessin technique ombré ; et, sans carte d'ombre (qualité basse), l'ombre du soleil : celle du haut du tube sur son
// fond et celle des pièces logées dedans.
import * as THREE from 'three';

export const N_OCC = 6; // pièces logées au plus, par creux
// occlusion du creux au plus sombre (fond d'un creux masqué par ses pièces logées) : défaut des tubes ; une matière peut
// en demander un autre (option plancher de preparer : la paroi du trou, plus claire)
export const PLANCHER = 0.22;

/**
 * Réglages communs de la coupe : repère du trou, direction du soleil, force. soleilCalcule : l'ombre du soleil est
 * calculée ici (pas de carte d'ombre). Rend { commun, creux, poser, vider, ajouter, preparer }.
 */
export function creerRelief({ soleilCalcule = false } = {}) {
  const commun = {
    uTrouInv: { value: new THREE.Matrix4() }, // monde → repère du trou
    uSolC: { value: new THREE.Vector2(0, 1) }, // soleil vu dans la coupe (y, z du repère du trou), normalisé
    uSolX: { value: 0 }, // pente du soleil le long du trou : x parcouru par mètre parcouru en coupe
    uRelief: { value: 1 }, // force (0 en vue éclatée : les pièces sont sorties du trou)
  };
  /** Nouvelle liste de pièces logées (une par creux : tubes extérieur et tiges, tube plein, tube vide, paroi du trou). */
  const creux = () => ({ uOcc: { value: Array.from({ length: N_OCC }, () => new THREE.Vector4()) }, n: 0 });

  /** Pose le repère du trou (groupe du trou, matrice du monde à jour) et la direction du soleil (monde, normalisée). */
  function poser(groupe, dirSoleil) {
    commun.uTrouInv.value.copy(groupe.matrixWorld).invert();
    const d = dirSoleil.clone().transformDirection(commun.uTrouInv.value);
    const l = Math.hypot(d.y, d.z);
    commun.uSolC.value.set(d.y / l, d.z / l);
    commun.uSolX.value = d.x / l;
  }

  /** Vide la liste des pièces logées (à chaque image, avant ajouter). */
  function vider(c) { c.n = 0; for (const v of c.uOcc.value) v.set(0, 0, 0, 0); }
  /** Pièce logée de x0 à x1 (repère du trou), de rayon r ; plein : disque entier (la carotte), sinon moitié z < 0. */
  function ajouter(c, x0, x1, r, plein = false) {
    if (c.n >= N_OCC || !(r > 0) || !(x1 > x0)) return;
    c.uOcc.value[c.n++].set(x0, x1, r, plein ? 1 : 0);
  }

  /**
   * Ajoute le relief au programme sh (onBeforeCompile d'une matière Standard), pour le creux c. toujours : toute la
   * surface est un creux (paroi du trou, vue de l'intérieur) ; sinon, seules les faces tournées vers l'axe (le dedans des
   * tubes) en reçoivent. plancher : occlusion du ciel au plus sombre (PLANCHER par défaut). Le soleil n'éclaire que la
   * lumière directe ; le ciel, la lumière douce et les reflets.
   */
  function injecter(sh, c, { toujours = false, plancher = PLANCHER } = {}) {
    Object.assign(sh.uniforms, commun, { uOcc: c.uOcc });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 uTrouInv;
varying vec3 vTrouC;
varying float vCreux;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vTrouC = (uTrouInv * (modelMatrix * vec4(transformed, 1.0))).xyz;
  ${toujours ? 'vCreux = 1.0;' : `{ // face tournée vers l'axe du trou : le dedans d'un tube
    vec3 nTrou = mat3(uTrouInv) * (mat3(modelMatrix) * objectNormal);
    vCreux = smoothstep(0.3, 0.7, -dot(normalize(nTrou).yz, vTrouC.yz / max(length(vTrouC.yz), 1e-5)));
  }`}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec4 uOcc[${N_OCC}];
uniform vec2 uSolC;
uniform float uSolX;
uniform float uRelief;
varying vec3 vTrouC;
varying float vCreux;
// part du rayon (départ P, direction d, en coupe ; sx : x parcouru par mètre en coupe) arrêtée par une pièce logée
// o (x0, x1, rayon, plein)
float arretLoge(vec2 P, vec2 d, float sx, vec4 o) {
  float b = dot(P, d), h = abs(P.x * d.y - P.y * d.x); // h : distance de l'axe au rayon
  float dedans = 1.0 - smoothstep(o.z - 0.004, o.z + 0.004, h);
  float t1 = -b - sqrt(max(o.z * o.z - h * h, 0.0)); // entrée dans le disque
  float z1 = P.y + t1 * d.y; // (z < 0 : dans la moitié gardée)
  float x1 = vTrouC.x + max(t1, 0.0) * sx; // le long du trou, là où le rayon arrive à la pièce
  float dansX = smoothstep(o.x - 0.01, o.x + 0.01, x1) * (1.0 - smoothstep(o.y - 0.01, o.y + 0.01, x1));
  return dansX * dedans * step(b, 0.0) * max(o.w, 1.0 - smoothstep(-0.004, 0.004, z1));
}
float vuDe(vec2 P, vec2 d, float sx) {
  float a = 0.0;
  // (ciel, sx = 0 : une pièce logée plus haut ou plus bas dans le trou ne cache rien ici, elle est sautée)
  for (int i = 0; i < ${N_OCC}; i++) { if (uOcc[i].z > 0.0 && (sx != 0.0 || (vTrouC.x > uOcc[i].x - 0.01 && vTrouC.x < uOcc[i].y + 0.01))) a = max(a, arretLoge(P, d, sx, uOcc[i])); }
  return 1.0 - a;
}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  if (vCreux > 0.01 && uRelief > 0.0) {
    vec2 P = vTrouC.yz;
    float R0 = max(length(P), 1e-4);
    vec2 N2 = -P / R0;
    // ciel vu par l'ouverture de la coupe (z > 0, entre les bords A et B du tube, toujours sous 90°), moins les pièces logées
    vec2 dA = normalize(vec2(R0, 0.0) - P), dB = normalize(vec2(-R0, 0.0) - P);
    float somme = 0.0, vu = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 d = normalize(mix(dA, dB, (float(i) + 0.5) / 4.0));
      float c = max(dot(d, N2), 0.05);
      somme += c; vu += c * vuDe(P, d, 0.0);
    }
    float ouvert = sqrt(clamp(0.5 - 0.5 * P.y / R0, 0.0, 1.0)); // 1 au fond du creux, 0,71 au bord
    float kCiel = mix(1.0, ${plancher.toFixed(3)} + ${(1 - plancher).toFixed(3)} * ouvert * vu / somme, vCreux * uRelief);
    reflectedLight.indirectDiffuse *= kCiel;
    reflectedLight.indirectSpecular *= kCiel;
${soleilCalcule ? `{ // soleil : le rayon ressort-il par l'ouverture (z > 0) sans toucher une pièce logée ?
      float b = dot(P, uSolC);
      float zSort = P.y - 2.0 * b * uSolC.y;
      float sol = smoothstep(-0.05, 0.05, zSort / R0) * step(b, 0.0) * vuDe(P, uSolC, uSolX);
      float kSol = mix(1.0, sol, vCreux * uRelief);
      reflectedLight.directDiffuse *= kSol;
      reflectedLight.directSpecular *= kSol;
    }` : ''}
  }`);
  }

  /** Matière m : relief du creux c ajouté à son programme (composé avec son onBeforeCompile, s'il en a un ; à faire à la
   *  création, avant la première image : pas de recompilation en route) ; clé du programme complétée (plancher compris,
   *  s'il n'est pas celui par défaut). Rend m. */
  function preparer(m, c, opts = {}) {
    const avant = m.onBeforeCompile, cle = m.customProgramCacheKey;
    const propre = avant !== THREE.Material.prototype.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (propre) avant.call(this, sh, r);
      injecter(sh, c, opts);
    };
    const base = propre && cle !== THREE.Material.prototype.customProgramCacheKey ? cle.call(m) : '';
    const pl = opts.plancher != null && opts.plancher !== PLANCHER ? `-p${opts.plancher}` : '';
    m.customProgramCacheKey = () => `${base}|relief${opts.toujours ? '-t' : ''}${soleilCalcule ? '-s' : ''}${pl}`;
    return m;
  }

  return { commun, creux, poser, vider, ajouter, preparer };
}
