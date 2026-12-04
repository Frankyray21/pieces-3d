// Sol du chantier de forage ITH : même rendu que le jeu du chantier Cubex (Chantier-Cubex-ITH, js/sol.js, v42) :
// roc fracassé par le marteau (éclats anguleux, gravier), sable de forage gris pâle, boue grise, flaques laiteuses,
// ornières, traces de bottes, poussière soufflée sur les bosses sèches, éclats de roc en 3D et gros blocs au pied
// des parois. Adapté au simulateur DU : le relief est cuit dans le maillage (pas de masque), plat dans la voie de la
// foreuse (ses roues, ses stabilisateurs et le pied du mât restent à y = 0) ; ornières des pneus du DU311 (voie
// 1,72 m) et de la chargeuse-navette (voie 2,1 m) ; trous déjà forés (collets), eau et déblais du trou en cours qui
// s'étendent pendant le forage (uniforms uEauActif, uDeblaisActif, de 0 à 1, jamais en arrière).
import * as THREE from 'three';

const BRUIT = /* glsl */`
float h1(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x), mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x), mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x), f.y), f.z); }
// OCT_DECOR : octaves du bruit, 4 (3 sur tablette et téléphone : define posé par scene.js)
#ifndef OCT_DECOR
#define OCT_DECOR 4
#endif
float fbm(vec3 p){ float a=0.5, s=0.0, n=0.0; for(int k=0;k<OCT_DECOR;k++){ s+=a*n3(p); n+=a; p=p*2.03+17.1; a*=0.5; } return s/n; }
vec2 cel(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); float d=8.0; float id=0.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=vec2(h1(vec3(i+g,1.3)), h1(vec3(i+g,7.1))); vec2 r=g+o-f; float e=dot(r,r); if(e<d){ d=e; id=h1(vec3(i+g,3.7)); } }
  return vec2(sqrt(d), id); }
float bord(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); float d1=8.0, d2=8.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=vec2(h1(vec3(i+g,1.3)), h1(vec3(i+g,7.1))); vec2 r=g+o-f; float e=dot(r,r); if(e<d1){ d2=d1; d1=e; } else if(e<d2) d2=e; }
  return sqrt(d2)-sqrt(d1); }
`;

// ---- relief (m) en (x, z), calculé en JavaScript (même bruit que le jeu Cubex) ----
const rh1 = (x, y) => { let h = Math.imul((x | 0) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul((y | 0) ^ 0xc2b2ae35, 0x27d4eb2f); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const rn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = rh1(ix, iy), b = rh1(ix + 1, iy), c = rh1(ix, iy + 1), d = rh1(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
const rfbm = (x, y) => { let a = 0.5, s = 0; for (let k = 0; k < 4; k++) { s += a * rn(x, y); x = x * 2.07 + 13.3; y = y * 2.07 + 13.3; a *= 0.5; } return s / 0.9375; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Ornières : pneus du DU311 (axe des roues à ±0,86 m, pneus de 0,31 m) et de la chargeuse-navette (voie 2,1 m).
const Z_ROUE_DU = 0.86;
const ypnLHD = (x, z) => Math.abs(Math.abs(z + 0.25 * Math.sin(x * 0.13 + 0.7)) - 1.05);

/**
 * Relief du sol (m). La voie de la foreuse (|z| < 1,35 m) reste à ±1 cm ; le cordon de déblais longe le pied des
 * parois ; un bourrelet de déblais entoure chaque trou foré (le dessus du cône, 0,38 m de côté, reste à ras).
 */
export function reliefSol(x, z, { W = 2.8, collets = [] } = {}) {
  const az = Math.abs(z);
  const voie = 1 - ss(1.35, 1.75, az);
  let h = (0.11 * rfbm(x * 0.22, z * 0.45) + 0.05 * rfbm(x * 0.8 + 7, z * 0.8 + 7) - 0.08) * (1 - voie)
    + (rfbm(x * 1.3, z * 1.3) - 0.5) * 0.014 * voie;
  const paroi = ss(W - 0.9, W - 0.2, az);                                                      // cordon de déblais
  h += paroi * (0.10 + 0.14 * rfbm(x * 0.5 + 3, z * 1.5 + 3));
  h += 0.16 * ss(0.62, 0.85, rfbm(x * 0.35 + 21, z * 0.6 + 21)) * (1 - voie);                  // déblais échappés du godet
  h -= 0.05 * ss(0.6, 0.85, rfbm(x * 0.5 + 31, z * 0.5 + 31)) * (1 - paroi) * (1 - voie);       // creux où l'eau s'accumule
  // ornières de la chargeuse (hors de la voie du DU, elles restent peu profondes dedans)
  const yp = ypnLHD(x, z), usure = 0.6 + 0.4 * rfbm(x * 0.4 + 37, 37);
  h += (-0.03 * ss(0.32, 0.18, yp) + 0.012 * Math.exp(-((yp - 0.36) ** 2) / 0.004)) * usure * (1 - paroi) * (1 - 0.7 * voie);
  for (const c of collets) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d > 0.7) continue;
    h += 0.04 * Math.exp(-((d - 0.36) ** 2) / 0.008) * (0.7 + 0.6 * rn(x * 9, z * 9));          // déblais rejetés par l'air
    h *= ss(0.2, 0.28, d);                                                                     // sous la base du cône : à ras
  }
  return h;
}

/** Matériau du sol (shader du jeu Cubex, mode sol). k : facteur d'albédo. */
export function materiauSol(uniforms, k = 2.6) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
  m.name = 'Sol_Chantier_ITH';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nattribute vec2 uv2;\nvarying vec3 vMonde;\nvarying vec3 vDonnees;\nvarying float vRelief;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvDonnees = vec3(uv1, uv2.x);\nvRelief = vMonde.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vMonde;
varying vec3 vDonnees;
varying float vRelief;
uniform sampler2D uEau;
uniform vec4 uZone;
uniform float uEauActif, uDeblaisActif;
uniform vec2 uBottes1, uBottes2;
float solH = 0.0;
${BRUIT}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  // repère : p = (x le long de la galerie, z largeur), en mètres
  vec2 p = vMonde.xz;
  vec4 carte = texture2D(uEau, clamp((p - uZone.xy) / (uZone.zw - uZone.xy), 0.0, 1.0));
  float wet = clamp(vDonnees.x,0.0,1.0), cut = clamp(max(vDonnees.y, carte.b*uDeblaisActif),0.0,1.0), sl = clamp(max(vDonnees.z, carte.b*uDeblaisActif*0.6),0.0,1.0);
  vec3 col; float rug;
  float v = fbm(vec3(p*2.2, 1.0));
  vec2 q = p + vec2(fbm(vec3(p*0.9, 21.0)), fbm(vec3(p*0.9, 23.0)))*0.8;      // boue poussée, étalée
  float bourr = fbm(vec3(q*vec2(3.0, 7.0), 2.5));                              // bourrelets de boue plastique
  // pneus du DU311 : bandes de 0,31 m à ±0,86 m (sculptures en chevrons) ; chargeuse-navette : 0,55 m, voie 2,1 m
  float ydu = abs(abs(p.y) - ${Z_ROUE_DU.toFixed(2)});
  float bandeD = smoothstep(0.17, 0.12, ydu) * smoothstep(0.25, 0.45, fbm(vec3(p*0.5, 31.0)));
  float sculpt = smoothstep(0.3, 0.45, abs(fract((p.x + ydu*1.6)/0.12) - 0.5));
  float ypn = abs(abs(p.y + 0.25*sin(p.x*0.13 + 0.7)) - 1.05);
  float bandeP = smoothstep(0.29, 0.22, ypn) * smoothstep(0.3, 0.5, fbm(vec3(p*0.4, 37.0)));
  float chevron = smoothstep(0.3, 0.45, abs(fract((p.x + ypn*1.2)/0.16) - 0.5));
  float trace = max(bandeD*0.55, bandeP);   // le DU passe sur roues : ses ornières sont peu creusées et peu mouillées
  // croûte séchée fissurée là où la boue a séché (peu mouillé, beaucoup de fines)
  float sec = smoothstep(0.5, 0.8, clamp(cut*1.2 + sl*0.6 - wet*1.1, 0.0, 1.0)) * smoothstep(0.6, 0.75, fbm(vec3(p*0.7, 41.0)));
  float fis = (1.0 - smoothstep(0.0, 0.02, bord(q*9.0))) * sec;
  // gravier de roc fracassé : cellules de Voronoï = éclats polygonaux ; F2-F1 = biseau entre les éclats
  float zoneG = clamp(smoothstep(0.45, 0.7, fbm(vec3(p*0.4, 51.0))) + 0.15 - sl*0.9 - cut*0.4, 0.0, 1.0);
  vec2 qa = p*16.0 + vec2(fbm(vec3(p*5.0, 61.0)))*0.6, qb = p*40.0;
  float ga = smoothstep(0.0, 0.2, bord(qa)), gb = smoothstep(0.0, 0.2, bord(qb));
  float ida = cel(qa).y, idb = cel(qb).y;
  float presA = step(0.95 - zoneG*0.55, ida), presB = step(0.88 - zoneG*0.45, idb);
  float grav = max(ga*presA, gb*presB*0.6);
  float Hs = 0.02*v + 0.03*bourr*(0.25 + sl + cut*0.5) + 0.008*fbm(vec3(q*14.0, 6.0))
          - 0.03*bandeD*(0.5 + 0.5*sculpt) - 0.025*bandeP*(0.5 + 0.5*chevron)
          - 0.01*fis;
  // traces de bottes autour des postes de travail (pied du mât, télécommande)
  float zoneB = max(1.0 - smoothstep(1.2, 2.6, length((p - uBottes1)*vec2(0.8, 1.0))), 1.0 - smoothstep(0.8, 1.8, length(p - uBottes2)))
              * clamp(sl + cut*0.6 + wet*0.5 + 0.25, 0.0, 1.0);
  vec2 cb = floor(p/0.42); vec2 ob = p/0.42 - cb;
  float rb = h1(vec3(cb, 4.2)), ab = (h1(vec3(cb, 5.3)) - 0.5)*2.6 + 1.57;
  vec2 lb = mat2(cos(ab), -sin(ab), sin(ab), cos(ab)) * ((ob - vec2(0.3 + 0.4*h1(vec3(cb, 6.1)), 0.3 + 0.4*h1(vec3(cb, 7.7))))*0.42);
  float sem = 1.0 - smoothstep(0.85, 1.0, length(lb/vec2(0.14, 0.05)));
  float talon = smoothstep(0.035, 0.05, abs(lb.x + 0.035));
  float botte = sem * talon * step(rb, 0.55) * zoneB * smoothstep(0.3, 0.7, fbm(vec3(p*0.9, 71.0)));
  float cran = step(0.5, fract(lb.x*55.0));
  Hs -= 0.012*botte*(0.7 + 0.3*cran);
  float H = Hs + 0.014*ga*presA*(0.5 + 0.5*ida)*(1.0 - botte) + 0.003*gb*presB*(1.0 - botte);
  // couleurs : résidus de forage gris pâle, roche foncée, boue grise
  vec3 base = vec3(0.034, 0.0335, 0.033) * mix(0.75, 1.25, v);
  vec3 fines = vec3(0.060, 0.061, 0.062) * mix(0.8, 1.2, fbm(vec3(p*7.0, 2.0)));
  vec3 boue = vec3(0.050, 0.050, 0.048) * mix(0.75, 1.25, bourr);
  float brun = smoothstep(0.55, 0.8, fbm(vec3(p*0.6, 9.0)));
  base = mix(base, base*vec3(1.15,1.0,0.82), brun*0.6);
  col = mix(base, fines, clamp(cut*0.9 + 0.25*smoothstep(0.4,0.7,fbm(vec3(p*0.35, 13.0))), 0.0, 1.0));
  vec3 roc = mix(vec3(0.012, 0.0125, 0.013), vec3(0.06, 0.06, 0.062), fract(ida*7.3)) * mix(0.8, 1.2, n3(vec3(qa*3.0, 8.0)));
  roc = mix(roc, fines*0.9, cut*0.3);
  vec3 rocB = mix(vec3(0.015), vec3(0.055), idb);
  col = mix(col, rocB, gb*presB*0.45*(1.0 - ga*presA));
  col = mix(col, roc, ga*presA);
  col = mix(col, boue, sl*(1.0 - grav*0.5));
  col = mix(col, col*0.78, trace*0.5);
  col = mix(col, col*0.6, fis);
  // eau de forage : flaques des trous déjà forés (r) et eau du trou en cours (g), qui s'étend pendant le forage
  float eau = max(carte.r, carte.g*uEauActif);
  col = mix(col, col*0.8, botte);
  // l'air du marteau souffle une poussière grise pâle qui se dépose sur les bosses sèches
  float sechesse = smoothstep(0.03, 0.14, vRelief) * (1.0 - sl) * (1.0 - eau);
  col = mix(col, fines*1.15, sechesse*0.55*(1.0 - ga*presA*0.5));
  wet = max(wet, smoothstep(-0.01, -0.06, vRelief)*0.7);
  float w = clamp(max(max(wet, sl*0.85), eau) + (fbm(vec3(p*1.2, 5.0))-0.5)*0.9 + 0.1 + trace*0.25 + botte*0.3, 0.0, 1.0);
  float flaque = smoothstep(0.80, 0.86, w*0.8 + (0.02 - Hs)*9.0 + trace*0.15 - vRelief*6.0) * clamp(sl + wet + trace*0.8, 0.0, 1.0);
  flaque *= 1.0 - smoothstep(0.02, 0.035, H);
  flaque = max(flaque, smoothstep(0.45, 0.75, eau) * (1.0 - smoothstep(0.02, 0.04, H - Hs)));
  col *= mix(1.0, 0.6, w);
  rug = mix(0.95, 0.45, w);
  rug = mix(rug, mix(0.75, 0.35, w), ga*presA);
  rug = clamp(rug * mix(0.85, 1.15, n3(vec3(p*120.0, 0.0))), 0.0, 1.0);
  rug = mix(rug, 0.1 + 0.08*n3(vec3(p*9.0, 3.0)), flaque); col = mix(col, vec3(0.042, 0.041, 0.036), flaque*0.8);
  solH = H * (1.0 - flaque);
  diffuseColor.rgb = col * ${k.toFixed(2)};
  roughnessFactor = rug;`)
      // relief fin par dérivées écran (bump), estompé au loin pour éviter le scintillement
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec2 dH = vec2(dFdx(solH), dFdy(solH)) * (1.0 - smoothstep(6.0, 14.0, length(vViewPosition)));
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    normal = normalize(abs(det)*normal - sign(det)*(dH.x*r1 + dH.y*r2));
  }`);
  };
  m.customProgramCacheKey = () => 'sol_du';
  return m;
}

/** Matériau des éclats de roc 3D (couleur par instance). */
function materiauEclats() {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, envMapIntensity: 0.25 });
}

/**
 * Construit le sol : maillage en relief (cases de pas m), carte d'eau et de déblais, éclats 3D.
 * collets : trous déjà forés [{ x, z }] ; actif : marque du trou à forer { x, z } ; bottes : postes de travail [[x, z], [x, z]].
 */
export function construitSol({ x0, x1, W = 2.8, collets = [], actif, bottes = [[0, 0], [0, 0]], pas = 0.08, mobile = false, k = 2.6 } = {}) {
  const zMin = -W - 0.25, zMax = W + 0.25;
  const opt = { W, collets };
  // ---- maillage ----
  // Les trous forés (collets) sont percés dans le sol : les cases qui les entourent sont retirées et remplacées par une
  // couronne raccordée aux sommets de la grille et ouverte au rayon du cône (le cône posé à l'envers s'y enfonce).
  const nx = Math.round((x1 - x0) / pas) + 1, nz = Math.round((zMax - zMin) / pas) + 1;
  const dxg = (x1 - x0) / (nx - 1), dzg = (zMax - zMin) / (nz - 1);
  const proche = (x, z, r) => { let w = 0; for (const c of collets) w = Math.max(w, 1 - ss(0, r, Math.hypot(x - c.x, z - c.z))); return w; };
  const P = [], A1 = [], A2 = [];
  const sommet = (x, z) => {
    const h = reliefSol(x, z, opt);
    P.push(x, h, z);
    const az = Math.abs(z), col = proche(x, z, 0.9), pied = ss(W - 0.7, W - 0.1, az);
    const voieDU = Math.exp(-((az - Z_ROUE_DU) ** 2) / 0.02), lhd = Math.exp(-(ypnLHD(x, z) ** 2) / 0.03);
    // mouillé : autour des collets, au pied des parois (suintement), dans les ornières, quelques plaques
    A1.push(Math.min(1, col * 0.7 + pied * 0.35 + lhd * 0.3 + Math.max(0, rfbm(x * 0.6 + 50, z * 0.6) - 0.62) * 2.5),
      // fines : sable de forage autour des collets, poussière dans la voie du DU
      Math.min(1, col * 0.95 + voieDU * 0.2 + Math.max(0, rfbm(x * 0.4 + 60, z * 0.9) - 0.55) * 1.6));
    // boue : ornières de la chargeuse, autour des collets, creux
    A2.push(Math.min(1, lhd * 0.45 + col * 0.55 + Math.max(0, -h) * 6 + Math.max(0, rfbm(x * 0.5 + 70, z * 0.5) - 0.6) * 2), 0);
    return P.length / 3 - 1;
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) sommet(x0 + dxg * i, zMin + dzg * j);
  const R_TROU = 0.115;   // ouverture du cône (base de 0,27 m)
  const percees = collets.map((c) => {
    const R = 0.15;
    return { c, i0: Math.floor((c.x - R - x0) / dxg), i1: Math.ceil((c.x + R - x0) / dxg), j0: Math.floor((c.z - R - zMin) / dzg), j1: Math.ceil((c.z + R - zMin) / dzg) };
  });
  const retiree = (i, j) => percees.some((t) => i >= t.i0 && i < t.i1 && j >= t.j0 && j < t.j1);
  const idx = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) {
    if (retiree(i, j)) continue;
    const a = i * nz + j, b = a + nz; idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const { c, i0, i1, j0, j1 } of percees) {
    const tour = [];
    for (let i = i0; i < i1; i++) tour.push([i, j0]);
    for (let j = j0; j < j1; j++) tour.push([i1, j]);
    for (let i = i1; i > i0; i--) tour.push([i, j1]);
    for (let j = j1; j > j0; j--) tour.push([i0, j]);
    const ext = tour.map(([i, j]) => i * nz + j);
    const int = tour.map(([i, j]) => { const a = Math.atan2(zMin + dzg * j - c.z, x0 + dxg * i - c.x); return sommet(c.x + R_TROU * Math.cos(a), c.z + R_TROU * Math.sin(a)); });
    for (let k = 0; k < tour.length; k++) { const k2 = (k + 1) % tour.length; idx.push(ext[k], int[k], ext[k2], ext[k2], int[k], int[k2]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(A1, 2));
  g.setAttribute('uv2', new THREE.Float32BufferAttribute(A2, 2));
  g.setIndex(idx);
  // normales vers le haut : chaque triangle est orienté d'après sa propre normale (grille et couronnes)
  { const ix = g.index.array, pa = g.attributes.position, u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let t = 0; t < ix.length; t += 3) {
      u.fromBufferAttribute(pa, ix[t]); v.fromBufferAttribute(pa, ix[t + 1]); w.fromBufferAttribute(pa, ix[t + 2]);
      if (v.sub(u).cross(w.sub(u)).y < 0) { const s2 = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s2; }
    } }
  g.computeVertexNormals();

  // ---- carte d'eau et de déblais (cases de 5 cm) : r = eau des trous forés, g = eau du trou en cours, b = déblais du trou en cours ----
  const pc = 0.05, cx = Math.ceil((x1 - x0) / pc), cz = Math.ceil((zMax - zMin) / pc);
  const E = new Float32Array(cx * cz * 3);
  const tache = (canal, x, z, r, a) => {
    const i0 = Math.floor((x - r - x0) / pc), i1 = Math.ceil((x + r - x0) / pc), j0 = Math.floor((z - r - zMin) / pc), j1 = Math.ceil((z + r - zMin) / pc);
    for (let j = Math.max(0, j0); j <= Math.min(cz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(cx - 1, i1); i++) {
      const d = Math.hypot(x0 + (i + 0.5) * pc - x, zMin + (j + 0.5) * pc - z) / r;
      if (d < 1) { const kk = (j * cx + i) * 3 + canal; E[kk] = Math.max(E[kk], a * (1 - d * d)); }
    }
  };
  const hRel = (x, z) => reliefSol(x, z, opt);
  let alea = 7; const rnd = () => (alea = (alea * 16807) % 2147483647) / 2147483647;
  // l'eau suit la pente du relief en serpentant, se perd en filets et s'accumule en flaque au point bas
  const ruisseau = (canal, xc, zc, n, long) => {
    if (canal === 1) tache(canal, xc, zc, 0.55, 1);
    for (let f = 0; f < n; f++) {
      const dep = rnd() * Math.PI * 2;
      let x = xc + Math.cos(dep) * 0.4, z = zc + Math.sin(dep) * 0.4, dx = Math.cos(dep), dz = Math.sin(dep);
      for (let s = 0; s < long; s++) {
        const e = 0.1, gx = (hRel(x + e, z) - hRel(x - e, z)) / (2 * e), gz = (hRel(x, z + e) - hRel(x, z - e)) / (2 * e);
        dx = dx * 0.85 - gx * 3 + (rnd() - 0.5) * 0.25; dz = dz * 0.85 - gz * 3 + (rnd() - 0.5) * 0.25;
        const nn = Math.hypot(dx, dz) || 1; dx /= nn; dz /= nn;
        x += dx * 0.04; z = Math.max(-W + 0.5, Math.min(W - 0.5, z + dz * 0.04));
        tache(canal, x, z, 0.06 + 0.07 * Math.sin(s * 0.21) ** 2, 0.85 - s / (long * 2.6));
        if (Math.hypot(gx, gz) < 0.004 && s > 50) { tache(canal, x, z, 0.4 + rnd() * 0.35, 0.9); break; }
      }
    }
  };
  // trous déjà forés : l'eau s'est en partie infiltrée, il reste une flaque au collet et un court filet
  for (const c of collets) { tache(0, c.x, c.z, 0.5, 0.85); ruisseau(0, c.x, c.z, 1, 25 + Math.floor(rnd() * 30)); }
  if (actif) {
    ruisseau(1, actif.x, actif.z, 3, 200);
    // déblais du trou en cours : anneau de sable de forage gris pâle autour du collet
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2, r = 0.22 + rnd() * 0.25; tache(2, actif.x + Math.cos(t) * r, actif.z + Math.sin(t) * r, 0.18 + rnd() * 0.15, 0.9); }
    tache(2, actif.x, actif.z, 0.35, 1);
  }
  const data = new Uint8Array(cx * cz * 4);
  for (let q = 0; q < cx * cz; q++) { data[q * 4] = Math.round(255 * Math.min(1, E[q * 3])); data[q * 4 + 1] = Math.round(255 * Math.min(1, E[q * 3 + 1])); data[q * 4 + 2] = Math.round(255 * Math.min(1, E[q * 3 + 2])); data[q * 4 + 3] = 255; }
  const carte = new THREE.DataTexture(data, cx, cz, THREE.RGBAFormat, THREE.UnsignedByteType);
  carte.magFilter = carte.minFilter = THREE.LinearFilter; carte.needsUpdate = true;

  const uniforms = {
    uEau: { value: carte }, uZone: { value: new THREE.Vector4(x0, zMin, x0 + cx * pc, zMin + cz * pc) },
    uEauActif: { value: 0 }, uDeblaisActif: { value: 0 },
    uBottes1: { value: new THREE.Vector2(...bottes[0]) }, uBottes2: { value: new THREE.Vector2(...bottes[1]) },
  };
  const sol = new THREE.Mesh(g, materiauSol(uniforms, k));
  sol.name = 'Sol_Chantier'; sol.receiveShadow = true;

  // ---- éclats de roc 3D : 1 à 9 cm, plus serrés au pied des parois et autour des collets ; peu dans la voie ----
  const formes = [0, 1, 2, 3].map(() => {
    const ge = new THREE.IcosahedronGeometry(1, 0), p = ge.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.7 + rnd() * 0.6), p.getY(i) * (0.35 + rnd() * 0.3), p.getZ(i) * (0.7 + rnd() * 0.6));
    ge.computeVertexNormals(); ge.translate(0, 0.25, 0); return ge;
  });
  const mat = materiauEclats();
  const n = mobile ? 1500 : 4800, parForme = Math.ceil(n / formes.length);
  const eclats = new THREE.Group(); eclats.name = 'Eclats_3D';
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3(), c = new THREE.Color();
  const libre = (x, z, r) => !collets.some((t) => Math.hypot(x - t.x, z - t.z) < r) && !(actif && Math.hypot(x - actif.x, z - actif.z) < r + 0.1);
  for (const ge of formes) {
    const im = new THREE.InstancedMesh(ge, mat, parForme); let kk = 0, essais = 0;
    while (kk < parForme && essais++ < parForme * 40) {
      const x = x0 + 0.6 + rnd() * (x1 - x0 - 1.2), z = (rnd() * 2 - 1) * (W - 0.15);
      const az = Math.abs(z), voie = 1 - ss(1.2, 1.7, az);
      const pres = proche(x, z, 1.4) * 0.7 + ss(W - 1.1, W - 0.3, az) * 0.75 + 0.18 * (1 - voie) + 0.05;
      if (rnd() > pres || !libre(x, z, 0.3)) continue;
      const t = 0.008 + Math.pow(rnd(), 3) * (voie > 0.5 ? 0.03 : 0.06);
      e.set((rnd() - 0.5) * 0.6, rnd() * 6.28, (rnd() - 0.5) * 0.6); qt.setFromEuler(e);
      po.set(x, hRel(x, z) - t * 0.15, z); sc.set(t, t, t);
      im.setMatrixAt(kk, m4.compose(po, qt, sc));
      const vv = 0.025 + Math.pow(rnd(), 1.6) * 0.09; im.setColorAt(kk, c.setRGB(vv, vv, vv * 1.03));   // roc gris foncé, quelques éclats poussiéreux
      kk++;
    }
    im.count = kk; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !mobile; im.receiveShadow = true; im.frustumCulled = false; eclats.add(im);
  }
  // gros blocs de 10 à 25 cm tombés au pied des parois (écaillage) ou échappés du godet
  const gros = new THREE.InstancedMesh(formes[1], mat, mobile ? 40 : 110); let kg = 0;
  for (let essai = 0; essai < 3000 && kg < gros.count; essai++) {
    const x = x0 + 0.8 + rnd() * (x1 - x0 - 1.6), z = (rnd() < 0.5 ? -1 : 1) * (W - 1.0 + rnd() * 0.75);
    const t = 0.1 + Math.pow(rnd(), 2) * 0.15;
    e.set((rnd() - 0.5) * 0.8, rnd() * 6.28, (rnd() - 0.5) * 0.8); qt.setFromEuler(e);
    po.set(x, hRel(x, z) - t * 0.2, z); sc.set(t, t * (0.8 + rnd() * 0.5), t);
    gros.setMatrixAt(kg, m4.compose(po, qt, sc)); const vv = 0.022 + rnd() * 0.04; gros.setColorAt(kg, c.setRGB(vv, vv, vv * 1.03)); kg++;
  }
  gros.count = kg; gros.instanceMatrix.needsUpdate = true; if (gros.instanceColor) gros.instanceColor.needsUpdate = true;
  gros.castShadow = true; gros.receiveShadow = true; gros.frustumCulled = false; eclats.add(gros);

  const groupe = new THREE.Group(); groupe.name = 'Sol_Genere';
  groupe.add(sol, eclats);
  return { groupe, sol, eclats, uniforms, hauteurSol: hRel };
}
