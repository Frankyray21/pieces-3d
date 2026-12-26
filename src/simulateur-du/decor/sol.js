// Sol du chantier de forage ITH : même rendu que le jeu du chantier Cubex (Chantier-Cubex-ITH, js/sol.js, v42) :
// roc fracassé par le marteau (éclats anguleux, gravier), sable de forage gris pâle, boue grise, flaques laiteuses,
// ornières, traces de bottes, poussière soufflée sur les bosses sèches, roches 3D (gravier, cailloux et blocs écaillés
// au pied des parois, enfoncés dans la boue). Adapté au simulateur DU : le relief est cuit dans le maillage (pas de masque), plat dans la voie de la
// foreuse (ses roues, ses stabilisateurs et le pied du mât restent à y = 0) ; ornières des pneus du DU311 (voie
// 1,72 m) et de la chargeuse-navette (voie 2,1 m) ; trous déjà forés (collets), eau et déblais du trou en cours qui
// s'étendent pendant le forage (uniforms uEauActif, uDeblaisActif, de 0 à 1, jamais en arrière).
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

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
// même bruit pour un RELIEF (bump par dérivées écran) : chaque octave de fréquence f (cycles/m) tend vers sa moyenne
// dès que sa période couvre moins de 7 à 16 pixels (px : taille du pixel, m). La pente dFdx/dFdy est constante par
// bloc de 2 × 2 pixels : un relief plus fin se dessine en damier ou en marches d'escalier.
float fbmF(vec3 p, float f, float px){ float a=0.5, s=0.0, n=0.0; for(int k=0;k<OCT_DECOR;k++){ s+=a*mix(0.5, n3(p), 1.0 - smoothstep(0.06, 0.15, px*f)); n+=a; p=p*2.03+17.1; f*=2.03; a*=0.5; } return s/n; }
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
    // (les déblais rejetés par l'air sont la couronne de cuttings modelée dans Blender, decor/cuttings.js)
    h *= ss(0.2, 0.28, d);                                                                     // sous la base du cône : à ras
  }
  return h;
}

// texture d'attente (1 × 1, gris moyen) tant que celle des cuttings n'est pas chargée
const TEX_NEUTRE = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
TEX_NEUTRE.needsUpdate = true;

// Relief peint du sol (m) d'après p (x le long de la galerie, z en largeur) : filtres d'anticrénelage, données du sol
// (wet, cut, sl), éclats, ornières, fissures, traces de bottes ; il laisse Hs (relief doux) et H (avec les éclats).
// Partagé par le sol affiché (materiauSol) et par le relief fin cuit pour la nappe d'eau du lavage
// (materiauReliefFin) : l'eau mince file ainsi entre les éclats que l'on voit.
const RELIEF_PEINT = /* glsl */`
  // Anticrénelage analytique : px = taille d'un pixel au sol (m), sur l'axe le plus étiré (vue rasante). Chaque motif
  // de période « per » (m) est ramené à sa valeur moyenne dès qu'un pixel en couvre une part notable, et ses arêtes
  // s'élargissent à au moins un pixel et demi. Sans cela, les motifs plus fins que le pixel (sculptures des pneus,
  // gravier de 2,5 cm, crans des semelles) se replient en marches d'escalier qui bougent avec la caméra, et la pente
  // du relief (dFdx, constante par bloc de 2 × 2 pixels) les transforme en relief crénelé.
  float px = max(length(dFdx(p)), length(dFdy(p)));
  #define FILT(per) (1.0 - smoothstep(0.18, 0.5, px / (per)))
  // relief : filtre plus strict (période d'au moins 7 à 16 pixels), la pente étant constante par bloc de 2 × 2 pixels
  #define FILTB(per) (1.0 - smoothstep(0.06, 0.15, px / (per)))
  #define ARETE(w, f) max(w, 3.0*px*(f))
  vec4 carte = texture2D(uEau, clamp((p - uZone.xy) / (uZone.zw - uZone.xy), 0.0, 1.0));
  // ornières de la chargeuse : leur eau et leur boue sont calculées ici, au pixel. Données aux sommets (cases de 8 cm, à
  // peine plus fines que l'ornière), elles y battaient le long de la trace et découpaient le bord des flaques en dents.
  float ypn = abs(abs(p.y + 0.25*sin(p.x*0.13 + 0.7)) - 1.05), lhd = exp(-ypn*ypn/0.03);
  float wet = clamp(vDonnees.x + lhd*0.3,0.0,1.0), cut = clamp(max(vDonnees.y, carte.b*uDeblaisActif),0.0,1.0), sl = clamp(max(vDonnees.z + lhd*0.45, carte.b*uDeblaisActif*0.6),0.0,1.0);
  // part des cuttings texturés (plus bas) : les éclats polygonaux générés s'y effacent (relief et couleur)
  float wc = uCutAmt * clamp(0.45 + cut*0.6 - sl*0.5 - wet*0.25, 0.0, 1.0);
  float v = fbm(vec3(p*2.2, 1.0));
  vec2 q = p + vec2(fbm(vec3(p*0.9, 21.0)), fbm(vec3(p*0.9, 23.0)))*0.8;      // boue poussée, étalée
  float bourr = fbmF(vec3(q*vec2(3.0, 7.0), 2.5), 7.0, px);                    // bourrelets de boue plastique
  // pneus du DU311 : bandes de 0,31 m à ±0,86 m (sculptures en chevrons) ; chargeuse-navette : 0,55 m, voie 2,1 m.
  // Profil des crampons en cosinus (pente continue et lentement variable) : une rampe suivie d'un plateau laissait, à
  // ses deux bouts, des cassures de pente que le relief par dérivées écran dessinait en traits d'un pixel.
  float ydu = abs(abs(p.y) - ${Z_ROUE_DU.toFixed(2)});
  float bandeD = smoothstep(0.17, 0.12, ydu) * smoothstep(0.25, 0.45, fbm(vec3(p*0.5, 31.0)));
  float sculpt = mix(0.5, 0.5 + 0.5*cos(6.2831853*(p.x + ydu*1.6)/0.12), FILTB(0.12));
  float bandeP = smoothstep(0.29, 0.22, ypn) * smoothstep(0.3, 0.5, fbm(vec3(p*0.4, 37.0)));
  float chevron = mix(0.5, 0.5 + 0.5*cos(6.2831853*(p.x + ypn*1.2)/0.16), FILTB(0.16));
  // là où l'eau de forage stagne, la boue noyée a refermé les crampons : sinon, au bord de la flaque, les chevrons
  // à demi noyés dessinaient une rangée de dents
  { float noye = 1.0 - 0.9*smoothstep(0.04, 0.5, max(carte.r, carte.g)); sculpt = mix(0.5, sculpt, noye); chevron = mix(0.5, chevron, noye); }
  float trace = max(bandeD*0.55, bandeP);   // le DU passe sur roues : ses ornières sont peu creusées et peu mouillées
  // croûte séchée fissurée là où la boue a séché (peu mouillé, beaucoup de fines)
  float sec = smoothstep(0.5, 0.8, clamp(cut*1.2 + sl*0.6 - wet*1.1, 0.0, 1.0)) * smoothstep(0.6, 0.75, fbm(vec3(p*0.7, 41.0)));
  float fis = (1.0 - smoothstep(0.0, ARETE(0.02, 9.0), bord(q*9.0))) * sec * FILT(0.11);
  // gravier de roc fracassé : cellules de Voronoï = éclats polygonaux ; F2-F1 = biseau entre les éclats.
  // fA, fB : présence du détail (1 de près, 0 quand la cellule devient plus petite que le pixel → valeur moyenne)
  float zoneG = clamp(smoothstep(0.45, 0.7, fbm(vec3(p*0.4, 51.0))) + 0.15 - sl*0.9 - cut*0.4, 0.0, 1.0);
  vec2 qa = p*16.0 + vec2(fbm(vec3(p*5.0, 61.0)))*0.6, qb = p*40.0;
  float fA = FILT(1.0/16.0), fB = FILT(1.0/40.0);
  float bA = bord(qa), bB = bord(qb);
  float ga = smoothstep(0.0, ARETE(0.2, 16.0), bA), gb = smoothstep(0.0, ARETE(0.2, 40.0), bB);
  float ida = cel(qa).y, idb = cel(qb).y;
  // hors de la voie, les éclats sont des roches 3D : les éclats peints à plat (polygones sombres) s'y font rares
  float horsVoie = smoothstep(1.3, 1.6, abs(p.y));
  float presA = step(0.95 - zoneG*0.55*(1.0 - 0.8*horsVoie), ida), presB = step(0.88 - zoneG*0.45*(1.0 - 0.5*horsVoie), idb);
  float gA = mix(0.75*(0.05 + zoneG*0.55), ga*presA, fA), gB = mix(0.75*(0.12 + zoneG*0.45), gb*presB, fB);
  gA *= 1.0 - 0.6*wc; gB *= 1.0 - 0.6*wc;
  float grav = max(gA, gB*0.6);
  float grain = fbmF(vec3(q*14.0, 6.0), 14.0, px);
  float Hs = 0.02*v + 0.03*bourr*(0.25 + sl + cut*0.5) + 0.008*grain
          - 0.03*bandeD*(0.5 + 0.5*sculpt) - 0.025*bandeP*(0.5 + 0.5*chevron)
          - 0.01*fis*FILTB(0.11);
  // traces de bottes autour des postes de travail (pied du mât, télécommande)
  float zoneB = max(1.0 - smoothstep(1.2, 2.6, length((p - uBottes1)*vec2(0.8, 1.0))), 1.0 - smoothstep(0.8, 1.8, length(p - uBottes2)))
              * clamp(sl + cut*0.6 + wet*0.5 + 0.25, 0.0, 1.0);
  vec2 cb = floor(p/0.42); vec2 ob = p/0.42 - cb;
  float rb = h1(vec3(cb, 4.2)), ab = (h1(vec3(cb, 5.3)) - 0.5)*2.6 + 1.57;
  vec2 lb = mat2(cos(ab), -sin(ab), sin(ab), cos(ab)) * ((ob - vec2(0.3 + 0.4*h1(vec3(cb, 6.1)), 0.3 + 0.4*h1(vec3(cb, 7.7))))*0.42);
  float sem = 1.0 - smoothstep(0.85, 1.0, length(lb/vec2(0.14, 0.05)));
  float talon = smoothstep(0.035, 0.05, abs(lb.x + 0.035));
  float botte0 = sem * talon * step(rb, 0.55) * zoneB * smoothstep(0.3, 0.7, fbm(vec3(p*0.9, 71.0)));
  float botte = botte0 * FILT(0.05);
  float cran = mix(0.5, 0.5 + 0.5*cos(6.2831853*lb.x*55.0), FILTB(0.018));
  Hs -= 0.012*botte0*FILTB(0.05)*(0.7 + 0.3*cran);
  // relief du gravier : bosses arrondies (pas de marche au bord de la cellule, que la pente par blocs de 2 × 2 pixels
  // dessinerait en escalier)
  float gaH = smoothstep(0.0, ARETE(0.6, 16.0), bA), gbH = smoothstep(0.0, ARETE(0.6, 40.0), bB);
  float H = Hs + (0.012*gaH*presA*(0.5 + 0.5*ida)*FILTB(1.0/16.0) + 0.002*gbH*presB*FILTB(1.0/40.0))*(1.0 - botte)*(1.0 - 0.75*wc);
`;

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
uniform vec2 uEauTaille;
uniform float uEauActif, uDeblaisActif;
uniform vec2 uBottes1, uBottes2;
uniform sampler2D uCuttings;
uniform float uCutAmt;
uniform sampler2D uLavEtat;
uniform vec4 uLavZone;
uniform vec2 uLavTexel;
float solH = 0.0, solSec = 1.0, solEau = 0.0;
${BRUIT}
// lecture lissée (B-spline cubique, 4 lectures bilinéaires) de l'état du lavage : le bord du sol mouillé ne suit pas
// les cases du calcul
vec4 lavLisse(vec2 uv) {
  vec2 st = uv / uLavTexel - 0.5, i = floor(st), f = st - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, p0 = (i + w1 / g0 - 0.5) * uLavTexel, p1 = (i + w3 / g1 + 1.5) * uLavTexel;
  return g0.y * (g0.x * texture2D(uLavEtat, p0) + g1.x * texture2D(uLavEtat, vec2(p1.x, p0.y))) + g1.y * (g0.x * texture2D(uLavEtat, vec2(p0.x, p1.y)) + g1.x * texture2D(uLavEtat, p1));
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  // repère : p = (x le long de la galerie, z largeur), en mètres
  vec2 p = vMonde.xz;
  ${RELIEF_PEINT}
  // Sol arrosé au pistolet de lavage (lavage/index.js) : mouillé là où l'eau est passée, il sèche lentement, par
  // plaques (seuil irrégulier). L'arrosage fonce le sol et le fait luire, il n'y peint pas de flaque : l'eau que l'on
  // voit est celle du calcul (lavage/rendu.js).
  float arrose = 0.0, pellicule = 0.0;
  { vec2 ul = (p - uLavZone.xy) * uLavZone.zw;
    if (uLavZone.z > 0.0 && ul.x > 0.0 && ul.y > 0.0 && ul.x < 1.0 && ul.y < 1.0) {
      float hum = lavLisse(ul).b, seuil = 0.12 + 0.42*fbm(vec3(p*5.0, 81.0)) + 0.14*mix(0.5, n3(vec3(p*38.0, 83.0)), FILT(1.0/38.0));
      arrose = smoothstep(seuil, seuil + 0.22, hum);
      pellicule = arrose * smoothstep(0.8, 0.97, hum);          // les deux premières minutes : l'eau luit encore entre les grains
    } }
  vec3 col; float rug;
  // couleurs : résidus de forage gris pâle, roche foncée, boue grise
  vec3 base = vec3(0.034, 0.0335, 0.033) * mix(0.75, 1.25, v);
  vec3 fines = vec3(0.060, 0.061, 0.062) * mix(0.8, 1.2, fbm(vec3(p*7.0, 2.0)));
  vec3 boue = vec3(0.050, 0.050, 0.048) * mix(0.75, 1.25, bourr);
  float brun = smoothstep(0.55, 0.8, fbm(vec3(p*0.6, 9.0)));
  base = mix(base, base*vec3(1.15,1.0,0.82), brun*0.6);
  col = mix(base, fines, clamp(cut*0.9 + 0.25*smoothstep(0.4,0.7,fbm(vec3(p*0.35, 13.0))), 0.0, 1.0));
  vec3 roc = mix(vec3(0.036, 0.036, 0.0375), mix(vec3(0.012, 0.0125, 0.013), vec3(0.06, 0.06, 0.062), fract(ida*7.3)), fA)
    * mix(1.0, mix(0.8, 1.2, n3(vec3(qa*3.0, 8.0))), FILT(0.021));
  roc = mix(roc, fines*0.9, cut*0.3);
  vec3 rocB = mix(vec3(0.035), mix(vec3(0.015), vec3(0.055), idb), fB);
  col = mix(col, rocB, gB*0.45*(1.0 - gA));
  col = mix(col, roc, gA);
  col = mix(col, boue, sl*(1.0 - grav*0.5));
  col = mix(col, col*0.78, trace*0.5);
  col = mix(col, col*0.6, fis);
  // eau de forage : flaques des trous déjà forés (r) et eau du trou en cours (g), qui s'étend pendant le forage
  // Lecture lissée de la carte (cases de 5 cm) : interpolation quintique entre les centres des cases au lieu de la
  // bilinéaire, dont les cassures de pente aux bords des cases dessinaient, au seuil de la flaque, des marches
  // d'escalier ; bord rendu irrégulier par un bruit de 3 à 10 cm (l'eau s'arrête sur les grains, pas sur une grille).
  // (l'interpolation quintique aplatissait chaque case : un bord de flaque en biais y devenait un escalier de dents
  // de 5 cm ; la B-spline cubique, comme pour l'eau du lavage, donne des courbes lisses)
  vec4 carteL;
  { vec2 tx = 1.0 / uEauTaille, st = clamp((p - uZone.xy) / (uZone.zw - uZone.xy), 0.0, 1.0) * uEauTaille - 0.5, i = floor(st), f = st - i, f2 = f*f, f3 = f2*f;
    vec2 w0 = (1.0 - 3.0*f + 3.0*f2 - f3)/6.0, w1 = (4.0 - 6.0*f2 + 3.0*f3)/6.0, w3 = f3/6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, p0 = (i + w1/g0 + 0.5)*tx, p1 = (i + w3/g1 + 2.5)*tx;
    p0 -= tx; p1 -= tx;
    carteL = g0.y*(g0.x*texture2D(uEau, p0) + g1.x*texture2D(uEau, vec2(p1.x, p0.y))) + g1.y*(g0.x*texture2D(uEau, vec2(p0.x, p1.y)) + g1.x*texture2D(uEau, p1)); }
  float eau = max(carteL.r, carteL.g*uEauActif);
  eau = clamp(eau + (fbm(vec3(p*4.0, 61.0)) - 0.5)*0.16*smoothstep(0.05, 0.35, eau)*(1.0 - smoothstep(0.75, 1.0, eau)), 0.0, 1.0);
  // pied des roches enfoncées : boue et fines remontées autour, plus foncées et mouillées
  float contact = 1.0 - carte.a;
  col = mix(col, boue*0.85, contact*0.6);
  col = mix(col, col*0.8, botte);
  // l'air du marteau souffle une poussière grise pâle qui se dépose sur les bosses sèches
  float sechesse = smoothstep(0.03, 0.14, vRelief) * (1.0 - sl) * (1.0 - eau);
  col = mix(col, fines*1.15, sechesse*0.55*(1.0 - gA*0.5));
  // cuttings du marteau ITH (texture Blender, scans Poly Haven : grains anguleux gris de 3 à 5 mm, un peu de boue
  // pâle au travers ; tuile de 1,3 m) : partout en couche mince, plus serrés autour des trous ; moins sous la boue et
  // l'eau. Texture filtrée (mipmaps, anisotropie) : aucun motif plus fin que le pixel. Ramenée à l'albédo des fines
  // (moyenne linéaire de la texture : 0,137).
  vec3 grains = texture2D(uCuttings, p / 1.3).rgb * (fines / 0.137);
  col = mix(col, grains, wc*(1.0 - gA*0.5));
  wet = max(max(wet, smoothstep(-0.01, -0.06, vRelief)*0.7), contact*0.7);
  float w = clamp(max(max(wet, sl*0.85), eau) + (fbm(vec3(p*1.2, 5.0))-0.5)*0.9 + 0.1 + trace*0.25 + botte*0.3, 0.0, 1.0);
  // Flaques : chaque seuil est élargi à au moins 3 pixels (fwidth). Le relief s'efface sous l'eau par une transition
  // bien plus large (flaqueH) : un relief de 1 à 3 cm qui tombait à zéro en un ou deux pixels faisait, au bord des
  // flaques, un peigne de marches d'escalier.
  // (les crampons sont pris à leur valeur moyenne : sinon le bord de l'eau suit chaque crampon en dents de scie)
  float HsF = Hs + 0.03*bandeD*0.5*(sculpt - 0.5) + 0.025*bandeP*0.5*(chevron - 0.5);
  // Bruit de 15 à 40 cm, faible : le tracé irrégulier d'une vraie flaque. Plus fin et plus fort (4 à 15 cm), il
  // hérissait le bord : vu rasant, au poste de l'opérateur, c'était une rangée de dents.
  float fBr = (fbm(vec3(p*3.0, 93.0)) - 0.5)*0.14;
  float fArg = w*0.8 + (0.02 - HsF)*9.0 + trace*0.15 - vRelief*6.0 + fBr, fw = 1.5*fwidth(fArg) + 0.03, hw = 1.5*fwidth(H);
  float mouille = clamp(sl + wet + trace*0.8, 0.0, 1.0);
  float flaque = smoothstep(0.80 - fw, 0.86 + fw, fArg) * mouille;
  // hauteur où les crampons des pneus sont pris à leur valeur moyenne (comme HsF) : sinon, dans les traces, l'eau
  // s'arrête à chaque crampon et le bord de la flaque fait un peigne
  float Hm = H + (HsF - Hs);
  hw = 1.5*fwidth(Hm);
  float flaqueH = smoothstep(0.70 - 2.0*fw, 0.95 + 2.0*fw, fArg) * mouille * (1.0 - smoothstep(0.01 - hw, 0.045 + hw, Hm));
  flaque *= 1.0 - smoothstep(0.02 - hw, 0.035 + hw, Hm);
  float hsw = 1.5*fwidth(H - Hs), ew = 1.5*fwidth(eau);
  flaque = max(flaque, smoothstep(0.45 - ew, 0.75 + ew, eau) * (1.0 - smoothstep(0.02 - hsw, 0.04 + hsw, H - Hs)));
  flaqueH = max(flaqueH, smoothstep(0.35 - ew, 0.8 + ew, eau) * (1.0 - smoothstep(0.01 - hsw, 0.05 + hsw, H - Hs)));
  w = max(w, arrose);
  col *= mix(1.0, 0.6, w);
  col *= mix(1.0, 0.7, arrose);                                     // poussière de roc détrempée : nettement plus foncée
  rug = mix(0.95, 0.45, w);
  rug = mix(rug, 0.3, arrose*0.6);
  rug = mix(rug, mix(0.75, 0.35, w), gA);
  rug = mix(rug, mix(0.3, 0.2, gA), pellicule*0.85);
  rug = clamp(rug * mix(1.0, mix(0.85, 1.15, n3(vec3(p*120.0, 0.0))), FILT(1.0/120.0)), 0.0, 1.0);
  rug = mix(rug, 0.1 + 0.08*n3(vec3(p*9.0, 3.0)), flaque); col = mix(col, vec3(0.042, 0.041, 0.036), flaque*0.8);
  // Sous l'eau, le relief s'efface : on atténue sa pente (solSec) au lieu d'aplatir la hauteur (H × (1 − flaqueH)),
  // dont la dérivée ajoutait au bord de l'eau un faux talus aussi raide que la transition, que les pixels par blocs de
  // 2 × 2 changeaient en reflets crénelés tout autour de la flaque.
  // Sur la rive aussi, la boue a refermé les crampons (Hm) : leurs flancs, éclairés de face par les projecteurs bas du
  // mât, faisaient le long de l'eau une rangée de traits blancs. L'eau elle-même est plane (solEau) : elle ne suit ni
  // les creux ni les bosses du maillage.
  float rive = max(smoothstep(0.3, 0.7, fArg)*mouille, smoothstep(0.02, 0.4, eau));
  solH = mix(H, Hm, rive); solSec = 1.0 - flaqueH; solEau = flaque;
  diffuseColor.rgb = col * ${k.toFixed(2)};
  roughnessFactor = rug;`)
      // relief fin par dérivées écran (bump), estompé au loin ; solH est filtré plus haut (FILT), sinon sa pente,
      // constante par bloc de 2 × 2 pixels, dessine des marches d'escalier. Anticrénelage spéculaire (Tokuyoshi et
      // Kaplanyan) : la rugosité augmente de la variation de la normale d'un pixel à l'autre, pour que les reflets
      // des flaques et des éclats ne se changent pas en étincelles qui grésillent quand la caméra bouge.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec2 dH = vec2(dFdx(solH), dFdy(solH)) * solSec * (1.0 - smoothstep(6.0, 14.0, length(vViewPosition)));
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    normal = normalize(abs(det)*normal - sign(det)*(dH.x*r1 + dH.y*r2));
    normal = normalize(mix(normal, (viewMatrix*vec4(0.0, 1.0, 0.0, 0.0)).xyz, solEau));
    vec3 nx = dFdx(normal), ny = dFdy(normal);
    float a = roughnessFactor*roughnessFactor, a2 = a*a + min(2.0*0.5*(dot(nx, nx) + dot(ny, ny)), 0.18);
    roughnessFactor = sqrt(sqrt(a2));
  }`)
      // reflet direct d'un projecteur dans l'eau ou la boue : au-delà de 0,5, il est adouci (1,3 au plus) au lieu de brûler
      // l'image en une tache blanche
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float s = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)), d = max(s - 0.5, 0.0);
    reflectedLight.directSpecular *= (s - d + d/(1.0 + d/0.8))/max(s, 0.0001); }`);
  };
  m.customProgramCacheKey = () => 'sol_du';
  return m;
}

/**
 * Relief fin du sol (grain, fissures, traces de bottes, éclats) à cuire vu de dessus dans une texture, pour la nappe
 * d'eau du lavage (lavage/index.js). uniforms : ceux du sol ; { h0, etendue, pente } : codage de la texture (rouge =
 * hauteur de h0 à h0 + etendue ; vert, bleu = pentes en x et en z, ± pente / 2) ; mpp : mètres par pixel de la cuisson.
 */
export function materiauReliefFin(uniforms, { h0, etendue, pente }, mpp) {
  const U = {}; for (const n of ['uEau', 'uZone', 'uDeblaisActif', 'uBottes1', 'uBottes2', 'uCutAmt']) U[n] = uniforms[n];
  return new THREE.ShaderMaterial({
    name: 'Sol_Relief_Fin', side: THREE.DoubleSide, uniforms: U,
    vertexShader: /* glsl */`attribute vec2 uv1; attribute vec2 uv2; varying vec3 vMonde; varying vec3 vDonnees;
      void main() { vec4 pm = modelMatrix * vec4(position, 1.0); vMonde = pm.xyz; vDonnees = vec3(uv1, uv2.x); gl_Position = projectionMatrix * viewMatrix * pm; }`,
    fragmentShader: /* glsl */`varying vec3 vMonde; varying vec3 vDonnees;
      uniform sampler2D uEau; uniform vec4 uZone; uniform float uDeblaisActif, uCutAmt; uniform vec2 uBottes1, uBottes2;
      ${BRUIT}
      void main() {
        vec2 p = vMonde.xz;
        ${RELIEF_PEINT}
        float fin = 0.008*grain - 0.01*fis*FILTB(0.11) - 0.012*botte0*FILTB(0.05)*(0.7 + 0.3*cran) + (H - Hs);
        gl_FragColor = vec4(clamp((fin - (${h0.toFixed(4)})) / ${etendue.toFixed(4)}, 0.0, 1.0),
          clamp(0.5 + dFdx(fin) / ${(mpp * pente).toFixed(6)}, 0.0, 1.0), clamp(0.5 - dFdy(fin) / ${(mpp * pente).toFixed(6)}, 0.0, 1.0), 1.0);
      }`,
  });
}

// ---- roches : éclats de roc concassé par le marteau ITH, du gravier aux blocs ----
// Chaque forme part d'une sphère géodésique tranchée par des plans de fracture tirés au hasard (faces planes de
// cassure, arêtes vives, coins abattus), aplatie et allongée, puis bosselée d'un bruit à deux échelles (faces non
// planes, arêtes ébréchées). Ombrage à facettes (sommets non partagés) : les cassures restent nettes.
const rh3 = (x, y, z) => { let h = Math.imul((x | 0) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul((y | 0) ^ 0xc2b2ae35, 0x27d4eb2f) ^ Math.imul((z | 0) ^ 0x165667b1, 0x9e3779b9); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const rn3 = (x, y, z) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t, c = (dx, dy, dz) => rh3(ix + dx, iy + dy, iz + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy), l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz); };

/**
 * Forme de roche (géométrie partagée, rayon ≈ 1, base à y ≈ 0 après recentrage).
 * detail : finesse de la sphère de départ ; plans : nombre de cassures ; bosse : relief des faces (fraction du rayon).
 */
function formeRoche(rnd, { detail = 2, plans = 9, eclats = 4, bosse = 0.05, aplat = [0.5, 0.85] } = {}) {
  const ge = new THREE.IcosahedronGeometry(1, detail), p = ge.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  const graine = rnd() * 100;
  // cassures : chaque plan rabat sur lui les sommets qui le dépassent (face plane, arête vive)
  // grandes cassures profondes (le bloc devient un polyèdre), puis petits éclats aux coins (arêtes ébréchées)
  const coupes = [];
  for (let k = 0; k < plans + eclats; k++) {
    n.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
    if (n.lengthSq() < 0.05) n.set(0, 1, 0);
    n.normalize();
    coupes.push({ n: n.clone(), d: k < plans ? 0.3 + rnd() * 0.32 : 0.62 + rnd() * 0.18 });
  }
  // plan d'assise : le dessous est une cassure plus large (le bloc repose ou s'enfonce à plat)
  coupes.push({ n: new THREE.Vector3((rnd() - 0.5) * 0.3, -1, (rnd() - 0.5) * 0.3).normalize(), d: 0.42 + rnd() * 0.2 });
  const ax = 1, ay = aplat[0] + rnd() * (aplat[1] - aplat[0]), az = 0.6 + rnd() * 0.35;
  const plan = new Int16Array(p.count).fill(-1);   // dernier plan de cassure qui a rabattu le sommet (-1 : aucun)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // bosses de la surface avant la taille : les faces de cassure gardent un léger relief (pas de plan parfait)
    const b = rn3(v.x * 2.3 + graine, v.y * 2.3, v.z * 2.3) - 0.5, b2 = rn3(v.x * 6.1, v.y * 6.1 + graine, v.z * 6.1) - 0.5;
    v.multiplyScalar(1 + bosse * (1.6 * b + 0.7 * b2));
    coupes.forEach((c, ci) => { const s = v.dot(c.n); if (s > c.d) { v.addScaledVector(c.n, (c.d - s) * (0.92 + 0.08 * rn3(v.x * 9 + graine, v.y * 9, v.z * 9))); plan[i] = ci; } });
    v.set(v.x * ax, v.y * ay, v.z * az);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // Un sommet rabattu sur un plan de cassure peut passer de l'autre côté de ses voisins : le triangle se replie (face
  // tournée vers l'intérieur, tache claire ou sombre sur la cassure). Ces triangles sont réduits à un point : la
  // surface repliée est déjà couverte par les triangles voisins, restés à l'endroit.
  { const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3();
    for (let t = 0; t < p.count; t += 3) {
      A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
      N.subVectors(B, A).cross(M.subVectors(C, A));
      M.copy(A).add(B).add(C).divideScalar(3);
      if (N.dot(M) < 0) for (let s = 0; s < 3; s++) p.setXYZ(t + s, M.x, M.y, M.z);
    } }
  // Normales : une face de cassure (triangle dont les trois sommets sont sur le même plan) prend la normale de son plan,
  // d'un seul tenant (pas de facettes de triangulation visibles) ; le reste de la surface d'origine, émoussé, est
  // lissé ; un triangle à cheval sur deux cassures garde sa normale propre (petit chanfrein d'arête vive).
  const g = ge;   // la sphère géodésique de three a ses sommets non partagés : normales par face d'abord
  g.computeVertexNormals();
  { const nr = g.attributes.normal, acc = new Map(), cle = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
    for (let t = 0; t < p.count; t += 3) {
      if (plan[t] >= 0 || plan[t + 1] >= 0 || plan[t + 2] >= 0) continue;
      A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
      N.subVectors(C, B).cross(A.sub(B));                                  // pondérée par l'aire
      for (let s = 0; s < 3; s++) { const kk = cle(t + s), a = acc.get(kk); if (a) a.add(N); else acc.set(kk, N.clone()); }
    }
    for (let t = 0; t < p.count; t += 3) {
      const q0 = plan[t], q1 = plan[t + 1], q2 = plan[t + 2];
      if (q0 >= 0 && q0 === q1 && q1 === q2) {
        const n0 = coupes[q0].n; N.set(n0.x / ax, n0.y / ay, n0.z / az).normalize();
        for (let s = 0; s < 3; s++) nr.setXYZ(t + s, N.x, N.y, N.z);
      } else if (q0 < 0 && q1 < 0 && q2 < 0) {
        for (let s = 0; s < 3; s++) { const a = acc.get(cle(t + s)); if (a && a.lengthSq() > 0) { N.copy(a).normalize(); nr.setXYZ(t + s, N.x, N.y, N.z); } }
      }
    } }
  g.computeBoundingBox();
  const bb = g.boundingBox;
  // dimensions lues AVANT translate() et scale(), qui recalculent g.boundingBox (le même objet bb) en place
  const h0 = bb.max.y - bb.min.y, l0 = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);   // base à y = 0
  const k = 2 / l0;                                                                  // demi-longueur = 1 : t = taille
  g.scale(k, ay * 1.3 / h0, k);                                                      // hauteur : 0,65 × ay de la longueur
  g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.haut = g.boundingBox.max.y;
  return g;
}

/**
 * Gravier : enveloppe convexe de 12 à 18 points tirés sur un ellipsoïde cabossé, une vingtaine de facettes de
 * cassure (bien moins coûteux qu'une sphère taillée, pour des milliers d'éclats de 1 à 3 cm).
 */
function formeGravier(rnd, aplat) {
  const pts = [], nb = 12 + Math.floor(rnd() * 7), ay = aplat[0] + rnd() * (aplat[1] - aplat[0]), az = 0.6 + rnd() * 0.4;
  for (let i = 0; i < nb; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u), k = 0.82 + rnd() * 0.18;
    pts.push(new THREE.Vector3(rr * Math.cos(a) * k, u * ay * k, rr * Math.sin(a) * az * k));
  }
  const g = new ConvexGeometry(pts);
  g.computeBoundingBox();
  const bb = g.boundingBox, k = 2 / Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  g.scale(k, k, k);
  g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.haut = g.boundingBox.max.y;
  return g;
}

/**
 * Matériau des roches (couleur par instance) : roc gris-bleuté marbré, grain cristallin et paillettes claires,
 * relief fin des cassures (bump filtré), poussière de forage sur les faces tournées vers le haut, pied enrobé de
 * boue grise mouillée (attribut aPied = hauteur du sol sous la roche, taille de la roche).
 */
function materiauRoche() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, envMapIntensity: 0.3 });
  m.name = 'Roche_Chantier_ITH';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aPied;\nvarying vec3 vRw;\nvarying vec2 vPied;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
  vec4 rw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    rw = instanceMatrix * rw;
  #endif
  vRw = (modelMatrix * rw).xyz; vPied = aPied;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vRw;
varying vec2 vPied;
float rocH = 0.0;
${BRUIT}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  vec3 P = vRw;
  float px = max(length(dFdx(P)), length(dFdy(P)));
  #define FILT(per) (1.0 - smoothstep(0.18, 0.5, px / (per)))
  vec3 nW = normalize(cross(dFdx(P), dFdy(P)));                 // normale de la facette, en repère monde
  nW *= sign(dot(nW, cameraPosition - P));
  // roc : marbrure (veines, plages plus claires), grain cristallin, paillettes de quartz et de feldspath
  float marb = fbm(P*7.0 + 3.1);
  float veine = 1.0 - smoothstep(0.0, 0.06, abs(fbm(P*vec3(3.0, 9.0, 3.0) + 11.0) - 0.5));
  float grain = mix(0.5, n3(P*90.0), FILT(1.0/90.0));
  float paill = smoothstep(0.84, 0.94, n3(P*210.0 + 7.0)) * FILT(1.0/210.0);
  vec3 c = diffuseColor.rgb * mix(0.72, 1.25, marb) * mix(0.88, 1.12, grain);
  c = mix(c, c*vec3(1.25, 1.27, 1.3) + 0.012, veine*0.5);
  c = mix(c, vec3(0.14, 0.145, 0.15), paill*0.35);
  // poussière de forage grise pâle (le même gris que les fines du sol) : voile léger partout, couche épaisse sur les
  // faces tournées vers le haut, là où l'air du marteau l'a déposée
  vec3 pouss = vec3(0.13, 0.132, 0.136);
  c = mix(c, pouss, 0.08 + 0.1*fbm(P*2.3 + 9.0));
  float haut = smoothstep(0.25, 0.9, nW.y) * smoothstep(0.3, 0.65, fbm(P*4.0 + 5.0));
  c = mix(c, pouss*mix(0.9, 1.1, grain), haut*0.6);
  // pied enrobé de boue : la roche est enfoncée dans la boue et le sable de forage (même boue grise que le sol)
  float hp = P.y - vPied.x;
  float boue = 1.0 - smoothstep(0.004 + vPied.y*0.12, 0.012 + vPied.y*0.3, hp + (fbm(P*20.0) - 0.5)*vPied.y*0.25);
  c = mix(c, vec3(0.11, 0.11, 0.105), boue*0.85);
  float mouil = max(boue, (1.0 - smoothstep(0.0, 0.01 + vPied.y*0.15, hp))*0.5);
  c *= mix(1.0, 0.7, mouil);
  diffuseColor.rgb = c;
  roughnessFactor = mix(mix(0.84, 0.95, grain) - paill*0.2, 0.38, mouil) + haut*0.05;
  // relief fin des cassures : esquilles, conchoïdes et grain (filtrés : rien de plus fin que le pixel)
  // Filtre de relief strict (FILTB, fbmF) : la pente par dérivées écran est constante par bloc de 2 × 2 pixels, un
  // relief plus fin que 7 à 16 pixels se dessinerait en damier.
  #define FILTB(per) (1.0 - smoothstep(0.06, 0.15, px / (per)))
  rocH = 0.0025*fbmF(P*30.0, 30.0, px) + 0.0007*n3(P*120.0)*FILTB(1.0/120.0) - 0.0012*veine*FILTB(0.05)
       + vPied.y*0.05*fbmF(P*(1.5/max(vPied.y, 0.02)) + 1.7, 1.5/max(vPied.y, 0.02), px);   // ondulations de cassure (blocs)`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec2 dH = vec2(dFdx(rocH), dFdy(rocH)) * (1.0 - smoothstep(5.0, 12.0, length(vViewPosition)));
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    normal = normalize(abs(det)*normal - sign(det)*(dH.x*r1 + dH.y*r2));
    vec3 nx = dFdx(normal), ny = dFdy(normal);
    float a = roughnessFactor*roughnessFactor, a2 = a*a + min(0.5*(dot(nx, nx) + dot(ny, ny)), 0.18);
    roughnessFactor = sqrt(sqrt(a2));
  }`);
  };
  m.customProgramCacheKey = () => 'roche_du';
  return m;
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
  // état du sol en (x, z) : [mouillé, fines, boue] (attributs uv1.xy et uv2.x du shader)
  const etatSol = (x, z, h) => {
    const az = Math.abs(z), col = proche(x, z, 0.9), pied = ss(W - 0.7, W - 0.1, az);
    const voieDU = Math.exp(-((az - Z_ROUE_DU) ** 2) / 0.02); // (ornières de la chargeuse : RELIEF_PEINT)
    return [
      // mouillé : autour des collets, au pied des parois (suintement), quelques plaques
      Math.min(1, col * 0.7 + pied * 0.35 + Math.max(0, rfbm(x * 0.6 + 50, z * 0.6) - 0.62) * 2.5),
      // fines : sable de forage autour des collets, poussière dans la voie du DU
      Math.min(1, col * 0.95 + voieDU * 0.2 + Math.max(0, rfbm(x * 0.4 + 60, z * 0.9) - 0.55) * 1.6),
      // boue : autour des collets, creux
      Math.min(1, col * 0.55 + Math.max(0, -h) * 6 + Math.max(0, rfbm(x * 0.5 + 70, z * 0.5) - 0.6) * 2),
    ];
  };
  const sommet = (x, z) => {
    const h = reliefSol(x, z, opt);
    P.push(x, h, z);
    const [m, f, b] = etatSol(x, z, h);
    A1.push(m, f); A2.push(b, 0);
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
  // ---- roches (tirées avant la carte : leur pied enfoncé assombrit et mouille le sol autour, canal a) ----
  // Peu de roches (François, 2026-12-04) : la chargeuse-navette a enlevé le gros après le sautage, le reste est poussé
  // au fond ou sur les côtés. Ici, gravier et cailloux épars hors de la voie ; les éclats plus gros sont les roches
  // scannées de decor/cuttings.js (une vingtaine, au pied des parois et aux fronts), plus de blocs générés.
  // Gravier (1 à 3 cm), cailloux (3 à 10 cm), blocs (12 à 35 cm) tombés au pied des parois. Aucune roche dans la voie
  // de la foreuse (|z| < 1,35 m), sur les trous forés et leurs cônes, ni au trou à forer ; peu au poste de l'opérateur.
  const roches = [];
  const CONTACT = new Float32Array(cx * cz);
  const libre = (x, z, r) => !collets.some((t) => Math.hypot(x - t.x, z - t.z) < r) && !(actif && Math.hypot(x - actif.x, z - actif.z) < r + 0.25);
  const poste = bottes[1];
  const tire = (classe, n, essaisMax, f) => { let k = 0; for (let e = 0; e < essaisMax && k < n; e++) { const r = f(); if (r) { r.classe = classe; roches.push(r); k++; } } };
  const zone = (x, z) => rfbm(x * 0.45 + 81, z * 0.6 + 81);   // plaques plus caillouteuses (déblais échappés du godet)
  // gravier : semé partout hors de la voie, plus serré dans le cordon au pied des parois et autour des collets
  tire(0, mobile ? 1200 : 3000, 300000, () => {
    const x = x0 + 0.5 + rnd() * (x1 - x0 - 1), z = (rnd() < 0.5 ? -1 : 1) * (1.38 + rnd() * (W - 1.48));
    const t = 0.009 + Math.pow(rnd(), 2.2) * 0.022, az = Math.abs(z);
    if (az - t * 1.6 < 1.35) return null;
    // poste de l'opérateur (trépied de la télécommande, bottes) : rien à 0,5 m, peu jusqu'à 1 m (piétiné, enfoncé)
    const dPoste = Math.hypot(x - poste[0], z - poste[1]);
    const pres = (0.22 + 0.55 * ss(W - 1.2, W - 0.4, az) + 0.4 * proche(x, z, 1.2) + 0.5 * ss(0.5, 0.7, zone(x, z))) * ss(0.5, 1.0, dPoste);
    if (rnd() > pres || !libre(x, z, 0.38)) return null;
    return { x, z, t };
  });
  // cailloux : plus rares, en plaques et dans le cordon de déblais
  tire(1, mobile ? 70 : 160, 60000, () => {
    const x = x0 + 0.6 + rnd() * (x1 - x0 - 1.2), z = (rnd() < 0.5 ? -1 : 1) * (1.45 + rnd() * (W - 1.6));
    const t = 0.03 + Math.pow(rnd(), 2) * 0.07, az = Math.abs(z);
    if (az - t * 1.6 < 1.35) return null;
    const pres = 0.06 + 0.6 * ss(W - 1.1, W - 0.45, az) + 0.45 * ss(0.52, 0.72, zone(x, z)) + 0.15 * proche(x, z, 1.4);
    if (rnd() > pres || !libre(x, z, 0.42 + t) || Math.hypot(x - poste[0], z - poste[1]) < 0.6) return null;
    return { x, z, t };
  });
  // blocs écaillés des parois : au pied des parois, à demi enfoncés dans le cordon de déblais
  tire(2, 0, 8000, () => {
    const x = x0 + 0.8 + rnd() * (x1 - x0 - 1.6), t = 0.12 + Math.pow(rnd(), 2.2) * 0.22;
    const z = (rnd() < 0.5 ? -1 : 1) * Math.min(W - 0.2 - t * 0.6, W - 1.05 + rnd() * 0.85 + t * 0.3);
    if (Math.abs(z) - t * 1.8 < 1.35 || !libre(x, z, 0.45 + t) || Math.hypot(x - poste[0], z - poste[1]) < 0.7 + t) return null;
    if (rnd() > 0.35 + 0.65 * ss(0.4, 0.65, rfbm(x * 0.3 + 91, z > 0 ? 3 : 9))) return null;   // éboulis groupés
    return { x, z, t };
  });
  // contact : boue et fines remontées autour du pied (carte de 5 cm : cailloux et blocs seulement)
  for (const r of roches) {
    if (r.t < 0.035) continue;
    const R = r.t * 1.35 + 0.04, i0 = Math.floor((r.x - R - x0) / pc), i1 = Math.ceil((r.x + R - x0) / pc), j0 = Math.floor((r.z - R - zMin) / pc), j1 = Math.ceil((r.z + R - zMin) / pc);
    for (let j = Math.max(0, j0); j <= Math.min(cz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(cx - 1, i1); i++) {
      const d = Math.hypot(x0 + (i + 0.5) * pc - r.x, zMin + (j + 0.5) * pc - r.z) / R;
      if (d < 1) CONTACT[j * cx + i] = Math.max(CONTACT[j * cx + i], (1 - d * d) * Math.min(1, r.t * 9));
    }
  }
  const data = new Uint8Array(cx * cz * 4);
  for (let q = 0; q < cx * cz; q++) { data[q * 4] = Math.round(255 * Math.min(1, E[q * 3])); data[q * 4 + 1] = Math.round(255 * Math.min(1, E[q * 3 + 1])); data[q * 4 + 2] = Math.round(255 * Math.min(1, E[q * 3 + 2])); data[q * 4 + 3] = Math.round(255 * (1 - Math.min(1, CONTACT[q]))); }
  const carte = new THREE.DataTexture(data, cx, cz, THREE.RGBAFormat, THREE.UnsignedByteType);
  carte.magFilter = carte.minFilter = THREE.LinearFilter; carte.needsUpdate = true;

  const uniforms = {
    uEau: { value: carte }, uZone: { value: new THREE.Vector4(x0, zMin, x0 + cx * pc, zMin + cz * pc) },
    uEauTaille: { value: new THREE.Vector2(cx, cz) },   // cases de la carte (lecture lissée des flaques)
    uEauActif: { value: 0 }, uDeblaisActif: { value: 0 },
    uBottes1: { value: new THREE.Vector2(...bottes[0]) }, uBottes2: { value: new THREE.Vector2(...bottes[1]) },
    // texture des cuttings, posée par decor/cuttings.js une fois chargée (uCutAmt de 0 à 1)
    uCuttings: { value: TEX_NEUTRE }, uCutAmt: { value: 0 },
    // état de la zone arrosée (texture de lavage/rendu.js : bleu = mouillé) ; zone à zéro tant que le lavage n'est pas prêt
    uLavEtat: { value: TEX_NEUTRE }, uLavZone: { value: new THREE.Vector4(0, 0, 0, 0) }, uLavTexel: { value: new THREE.Vector2(1, 1) },
  };
  const sol = new THREE.Mesh(g, materiauSol(uniforms, k));
  sol.name = 'Sol_Chantier'; sol.receiveShadow = true;

  // ---- roches 3D : quelques formes partagées par classe, instanciées (une couleur et une assise par instance) ----
  const mat = materiauRoche();
  const familles = [
    { n: 6, gravier: true, aplat: [0.5, 0.95], ombre: false, enf: [0.22, 0.42] },                           // gravier
    // rapport hauteur/longueur 0,45 à 0,7 ; une fois enfoncés, environ 0,3 à 0,6 restent visibles
    { n: 4, detail: mobile ? 2 : 3, plans: 9, eclats: 4, bosse: 0.05, aplat: [0.7, 1.05], ombre: !mobile, enf: [0.12, 0.28] },   // cailloux
    { n: 0, detail: mobile ? 3 : 6, plans: 13, eclats: 8, bosse: 0.06, aplat: [0.7, 1.05], ombre: true, enf: [0.1, 0.25] },     // blocs (aucun : decor/cuttings.js)
  ];
  const eclats = new THREE.Group(); eclats.name = 'Roches_3D';
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), qp = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3(), c = new THREE.Color();
  const haut = new THREE.Vector3(0, 1, 0), nSol = new THREE.Vector3();
  // Bourrelets de boue au pied des cailloux et des blocs (géométrie, même matériau que le sol) : la roche enfoncée a
  // repoussé la boue et le sable de forage, qui l'entourent d'un collier. Le contour suit la section réelle de la
  // roche au niveau du sol (intersection de ses arêtes avec le plan du sol) ; l'anneau intérieur passe sous la roche
  // et sous le sol, l'anneau extérieur s'enfonce dans le sol (aucun bord visible).
  const CP = [], CA1 = [], CA2 = [], CI = [];
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), P0 = new THREE.Vector3();
  const collier = (ge, mat4, r, h0, n) => {
    const S = r.t > 0.1 ? 20 : 12, R = new Float32Array(S), pos = ge.attributes.position;
    P0.set(r.x, h0 + 0.003, r.z);
    for (let t = 0; t < pos.count; t += 3) for (let s = 0; s < 3; s++) {
      va.fromBufferAttribute(pos, t + s).applyMatrix4(mat4); vb.fromBufferAttribute(pos, t + (s + 1) % 3).applyMatrix4(mat4);
      const da = va.clone().sub(P0).dot(n), db = vb.clone().sub(P0).dot(n);
      if (da * db >= 0) continue;
      va.lerp(vb, da / (da - db));
      const a = Math.atan2(va.z - r.z, va.x - r.x), k = ((Math.floor((a / (2 * Math.PI) + 1) * S) % S) + S) % S;
      R[k] = Math.max(R[k], Math.hypot(va.x - r.x, va.z - r.z));
    }
    if (!R.some((x) => x > 0)) return;
    // secteurs sans arête coupée : moyenne des voisins les plus proches
    const R2 = R.map((x, k) => { if (x > 0) return x; for (let d = 1; d < S; d++) { const g = R[(k + d) % S], h = R[(k - d + S) % S]; if (g > 0 || h > 0) return Math.max(g, h); } return 0; });
    const hc = 0.004 + r.t * 0.07, w = 0.015 + r.t * 0.4, base = CP.length / 3;
    const boue = [0.8, 0.35, 0.9];
    for (let k = 0; k < S; k++) {
      const a = (k + 0.5) / S * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), Rk = R2[k];
      const bh = 0.6 + 0.8 * rn(r.x * 7 + k * 0.9, r.z * 7), bw = 0.7 + 0.6 * rn(r.x * 5 + k * 0.7 + 3, r.z * 5 + 3);
      // anneaux : sous la roche, crête contre la roche, flanc, pied enfoui dans le sol
      for (const [rr, dy, mel] of [[Rk * 0.75, -0.015, 1], [Rk + 0.002, hc * bh, 1], [Rk + 0.4 * w * bw, hc * bh * 0.45, 0.6], [Rk + w * bw, -0.006, 0]]) {
        const x = r.x + ca * rr, z = r.z + sa * rr, h = hRel(x, z), e = etatSol(x, z, h);
        CP.push(x, h + dy, z);
        CA1.push(e[0] + (boue[0] - e[0]) * mel, e[1] + (boue[1] - e[1]) * mel); CA2.push(e[2] + (boue[2] - e[2]) * mel, 0);
      }
    }
    for (let k = 0; k < S; k++) {
      const k2 = (k + 1) % S;
      for (let j = 0; j < 3; j++) { const a = base + k * 4 + j, b = base + k2 * 4 + j; CI.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  };
  familles.forEach((fa, classe) => {
    const formes = Array.from({ length: fa.n }, () => (fa.gravier ? formeGravier(rnd, fa.aplat) : formeRoche(rnd, fa)));
    const lot = roches.filter((r) => r.classe === classe);
    formes.forEach((ge, kf) => {
      const miens = lot.filter((_, i) => i % formes.length === kf);
      if (!miens.length) return;
      const im = new THREE.InstancedMesh(ge, mat, miens.length);
      const pied = new Float32Array(miens.length * 2);
      miens.forEach((r, i) => {
        // assise : suit en partie la pente du sol, enfoncée d'une fraction de sa hauteur dans la boue et les fines
        const d = Math.max(0.02, r.t * 0.7), h0 = hRel(r.x, r.z);
        nSol.set(hRel(r.x - d, r.z) - hRel(r.x + d, r.z), 2 * d, hRel(r.x, r.z - d) - hRel(r.x, r.z + d)).normalize();
        qp.setFromUnitVectors(haut, nSol);
        e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5); qt.setFromEuler(e).premultiply(qp);
        const hMin = Math.min(h0, hRel(r.x - d, r.z), hRel(r.x + d, r.z), hRel(r.x, r.z - d), hRel(r.x, r.z + d));
        const f = fa.enf[0] + rnd() * (fa.enf[1] - fa.enf[0]);
        po.set(r.x, (h0 + hMin) / 2 - f * ge.userData.haut * r.t, r.z); sc.setScalar(r.t);
        im.setMatrixAt(i, m4.compose(po, qt, sc));
        if (classe > 0) collier(ge, m4, r, h0, nSol);
        // roc gris-bleuté de teintes variées : surtout bleuté, quelques neutres, de rares éclats rouillés (oxydés)
        const v = [0.05, 0.045, 0.04][classe] + Math.pow(rnd(), 1.4) * [0.07, 0.06, 0.05][classe], u = rnd();
        if (u < 0.68) c.setRGB(v * 0.93, v * 0.98, v * 1.07); else if (u < 0.9) c.setRGB(v, v, v * 1.01); else c.setRGB(v * 1.08, v * 1.0, v * 0.9);
        im.setColorAt(i, c);
        pied[i * 2] = h0; pied[i * 2 + 1] = r.t;
      });
      ge.setAttribute('aPied', new THREE.InstancedBufferAttribute(pied, 2));
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = fa.ombre; im.receiveShadow = true; im.frustumCulled = false;
      eclats.add(im);
    });
  });

  const gc = new THREE.BufferGeometry();
  gc.setAttribute('position', new THREE.Float32BufferAttribute(CP, 3));
  gc.setAttribute('uv1', new THREE.Float32BufferAttribute(CA1, 2));
  gc.setAttribute('uv2', new THREE.Float32BufferAttribute(CA2, 2));
  gc.setIndex(CI);
  // orientation vers le haut, comme le sol (le sens de parcours des secteurs dépend du repère)
  { const ix = gc.index.array, pa = gc.attributes.position, u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let t = 0; t < ix.length; t += 3) {
      u.fromBufferAttribute(pa, ix[t]); v.fromBufferAttribute(pa, ix[t + 1]); w.fromBufferAttribute(pa, ix[t + 2]);
      if (v.sub(u).cross(w.sub(u)).y < 0) { const s2 = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s2; }
    } }
  gc.computeVertexNormals();
  const colliers = new THREE.Mesh(gc, sol.material);
  colliers.name = 'Bourrelets_Boue'; colliers.receiveShadow = true;

  const groupe = new THREE.Group(); groupe.name = 'Sol_Genere';
  groupe.add(sol, colliers, eclats);
  return { groupe, sol, eclats, uniforms, hauteurSol: hRel };
}
