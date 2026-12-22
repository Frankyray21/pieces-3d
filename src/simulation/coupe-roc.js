// Coupe du trou (coupe.js) : le roc. Granite de la mine dessiné en texture (couleur et relief), sa matière (blocs coupés
// du roc, face coupée de la souche) et le fond de la galerie au-delà du collet ; coordonnées de texture en mètres, pour
// que le grain ait la même taille sur toutes les faces du roc.
//
// creerRoc(ctx) rend { tex: { carte, relief, grande }, matRoc, matGalerie, dessiner(), defiler(prof, decal), liberer() } :
//  - tex.carte et tex.relief : la tuile de granite (TUILE m de côté), qui défile avec l'avance du trou (defiler) ; pour une
//    surface qui ne défile pas, en prendre un .clone() (l'image reste partagée) et régler son propre repeat et offset ;
//  - tex.grande : variation de clarté et de teinte à grande échelle (64 × 64, un canal), lue par matRoc seulement ;
//  - dessiner() : dessine les textures, une seule fois, à la première ouverture de la coupe (dessinerRoc de coupe.js).
import * as THREE from 'three';

// Roc de la coupe : granite rose de la mine, en cristaux imbriqués (feldspath potassique rose saumon, plagioclase blanc
// crème, quartz gris, biotite noire), dessiné en texture avec un léger relief. Une tuile de TUILE m (texture sans
// couture), posée en mètres sur toutes les faces du roc ; 0,8 m dans la coupe, agrandie 7 fois : des cristaux de 2,7 mm en
// vrai (granite à grain moyen ; valeur non validée), 14 par diamètre de carotte BQ ; ils faisaient 1,3 mm, un sable. Un tour
// de carotte = une tuile (ctx.pasCarotte) : la roche autour prend la même taille de grain (dessiner).
export const TUILE = 0.8;
/** La variation de clarté et de teinte à grande échelle (texture `grande`, lue par la matière du roc) a une période de
 *  GRANDE tuiles : le défilement du roc (defiler) se fait modulo GRANDE pour qu'elle ne saute pas. */
const GRANDE = 8;

/** Hasard reproductible (mulberry32) : même graine, même suite de nombres de 0 à 1 ; les textures dessinées au hasard
 *  sont ainsi les mêmes d'une ouverture à l'autre (captures comparables). */
export function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bruit lissé périodique à deux canaux : N × N cases tirées au hasard, interpolées (lissage cubique), période N dans
 *  les deux sens (motif sans couture). b(ux, uy) rend le premier canal (0 à 1) et pose b.v, le second ; ux et uy en
 *  cases, de 0 à N (exclu) : l'appelant multiplie la position (0 à 1 sur la tuile) par N ou un multiple entier de N
 *  ramené dans [0, N). Table bordée d'une case : pas de modulo dans la boucle des pixels. */
function bruitPeriodique(N, hasard) {
  const M = N + 1, t = new Float32Array(M * M), t2 = new Float32Array(M * M);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { t[y * M + x] = hasard(); t2[y * M + x] = hasard(); }
  for (let i = 0; i < N; i++) { t[i * M + N] = t[i * M]; t2[i * M + N] = t2[i * M]; }
  for (let x = 0; x <= N; x++) { t[N * M + x] = t[x]; t2[N * M + x] = t2[x]; }
  const b = (ux, uy) => {
    const x0 = ux | 0, y0 = uy | 0, tx = ux - x0, ty = uy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), i = y0 * M + x0;
    const a = t[i], c = t[i + M];
    const p = t2[i], q = t2[i + M];
    b.v = (p + (t2[i + 1] - p) * sx) * (1 - sy) + (q + (t2[i + M + 1] - q) * sx) * sy;
    return (a + (t[i + 1] - a) * sx) * (1 - sy) + (c + (t[i + M + 1] - c) * sx) * sy;
  };
  b.v = 0;
  return b;
}

// Minéraux du granite : proportions en surface d'un granite type (visées, valeurs non validées : feldspath potassique
// ≈ 32 %, plagioclase ≈ 27 %, quartz ≈ 29 %, biotite 8 à 12 %, hornblende ≈ 2 %). Par minéral : couleur (r, g, b, sRGB), écart de
// teinte, taille relative des grains (de, à), relief (0 à 1 : le quartz dur ressort, la biotite tendre se creuse).
const KFS = 0, PLG = 1, QTZ = 2, BIO = 3, HBL = 4;
const MINERAUX = [
  { coul: [165, 124, 110], ecart: 11, taille: [1.08, 1.38], relief: 0.6 }, // feldspath potassique (orthose), rose saumon
  { coul: [172, 165, 148], ecart: 8, taille: [0.86, 1.1], relief: 0.55 }, // plagioclase, blanc crème
  { coul: [119, 117, 116], ecart: 7, taille: [0.84, 1.08], relief: 0.78 }, // quartz, gris neutre
  { coul: [44, 38, 34], ecart: 4, taille: [0.36, 0.52], relief: 0.28 }, // biotite, noire, en paillettes
  { coul: [52, 56, 50], ecart: 4, taille: [0.6, 0.8], relief: 0.38 }, // hornblende, vert très sombre
];
const lisse01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Dessine la tuile de granite : { carte (couleur), relief (bosses) }, n × n px, sans couture. Grains d'environ 9,4 mm
 *  (une grille de germes de 12 px pour 512, 24 px pour 1024), de tailles inégales selon le minéral (distance pondérée),
 *  aux bords déformés par un bruit périodique (joints courbes et irréguliers, pas de bords droits) ; intérieur dessiné par
 *  minéral : clivages fins et macle du feldspath, bord un peu plus sombre ; macles fines du plagioclase ; quartz marbré ;
 *  biotite en paillettes allongées et groupées, avec des reflets. */
function granite(n = 1024, hasard = alea(1)) {
  const s = n / 512; // pixels de la tuile par pixel de la tuile de 512 (les détails gardent leur taille en mètres)
  const G = Math.round(n / (12 * s)), pas = n / G; // germes : G × G cases de « pas » px
  const NG = G * G;
  // regroupement de la biotite (amas de paillettes) : bruit lent, période d'environ 4 grains
  const NA = Math.max(2, Math.round(G / 4)), amas = bruitPeriodique(NA, hasard);
  const gx = new Float32Array(NG), gy = new Float32Array(NG), pw = new Float32Array(NG), min = new Uint8Array(NG);
  const coul = new Float32Array(NG * 3), haut = new Float32Array(NG);
  const ca = new Float32Array(NG), sa = new Float32Array(NG), cb = new Float32Array(NG), sb = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    gx[i] = ((i % G) + 0.12 + hasard() * 0.76) * pas;
    gy[i] = (Math.floor(i / G) + 0.12 + hasard() * 0.76) * pas;
    // minéral : la biotite tombe surtout dans les amas ; parts des germes réglées pour les proportions en surface
    const a = amas((gx[i] / n) * NA, (gy[i] / n) * NA), pBio = 0.5 * lisse01(0.34, 0.74, a) + 0.07;
    let u = hasard(), m;
    if (u < pBio) m = BIO;
    else if (u < pBio + 0.02) m = HBL;
    else { u = hasard(); m = u < 0.32 ? KFS : u < 0.64 ? PLG : QTZ; }
    min[i] = m;
    const M = MINERAUX[m], w = M.taille[0] + hasard() * (M.taille[1] - M.taille[0]);
    pw[i] = 1 / (w * w);
    const v = (hasard() - 0.5) * M.ecart, cl = 0.93 + hasard() * 0.14;
    for (let k = 0; k < 3; k++) coul[i * 3 + k] = M.coul[k] * cl + v;
    haut[i] = M.relief + (hasard() - 0.5) * 0.1;
    // orientation du cristal (clivages, macles, allongement de la biotite) et plan de macle du feldspath
    const o = hasard() * Math.PI, o2 = hasard() * Math.PI;
    ca[i] = Math.cos(o); sa[i] = Math.sin(o); cb[i] = Math.cos(o2); sb[i] = Math.sin(o2);
  }
  // distance pondérée de chaque germe : d = mxx dx² + myy dy² + mxy dx dy ; ronde, sauf la biotite (paillette allongée le
  // long de son clivage)
  const mxx = new Float32Array(NG), myy = new Float32Array(NG), mxy = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    const ea = min[i] === BIO ? 0.55 : 1, eb = min[i] === BIO ? 1.9 : 1, c = ca[i], sn = sa[i];
    mxx[i] = (ea * c * c + eb * sn * sn) * pw[i]; myy[i] = (ea * sn * sn + eb * c * c) * pw[i]; mxy[i] = 2 * (ea - eb) * c * sn * pw[i];
  }
  // cases voisines avec retour de l'autre côté (motif sans couture) : case repliée et décalage (px), de −3 à G + 2
  const repli = new Int32Array(G + 6), decale = new Float32Array(G + 6);
  for (let c = -3; c < G + 3; c++) { const r = Math.floor(c / G); repli[c + 3] = c - r * G; decale[c + 3] = r * n; }
  // déformation des bords (deux échelles : le grain, et le quart du grain) et bruits de l'intérieur des grains
  // (chaque bruit a deux canaux : x et y de la déformation à l'échelle du grain ; à l'échelle du quart de grain, x et y de
  // la déformation fine, repris pour la marbrure des grains et l'épaisseur des joints)
  const def1 = bruitPeriodique(G, hasard), marbre = bruitPeriodique(4 * G, hasard);
  const A1 = 0.34 * pas, A2 = 0.11 * pas; // amplitudes de la déformation (px)
  const P_KFS = 2.9 * s, P_PLG = 2.3 * s, P_BIO = 1.7 * s; // périodes des clivages et des macles (px)
  const DEUX_PI = 2 * Math.PI;
  const toileC = document.createElement('canvas'), toileR = document.createElement('canvas');
  toileC.width = toileC.height = toileR.width = toileR.height = n;
  const xC = toileC.getContext('2d'), xR = toileR.getContext('2d');
  const imC = xC.createImageData(n, n), imR = xR.createImageData(n, n), dC = imC.data, dR = imR.data;
  const dF = new Uint8Array(n * n * 4); // la même tuile pour la carotte (surface forée) : plus claire, lustre en alpha
  const kG = G / n, k4 = (4 * G) / n;
  // grain fin de chaque pixel : une suite tirée une fois, lue à partir d'un point pris au hasard à chaque ligne
  const grenaille = new Float32Array(8192);
  for (let i = 0; i < 8192; i++) grenaille[i] = hasard();
  for (let py = 0; py < n; py++) {
    const ligne = (hasard() * 8192) | 0;
    for (let px = 0; px < n; px++) {
      // point déformé, puis les deux germes les plus proches (distance pondérée ; cases voisines, avec retour de l'autre
      // côté : motif sans couture)
      const w1 = def1(px * kG, py * kG), w1v = def1.v, mb = marbre(px * k4, py * k4), mv = marbre.v;
      const qx = px + (w1 - 0.5) * 2 * A1 + (mb - 0.5) * 2 * A2, qy = py + (w1v - 0.5) * 2 * A1 + (mv - 0.5) * 2 * A2;
      const cx = Math.floor(qx / pas) + 3, cy = Math.floor(qy / pas) + 3; // + 3 : index dans les tables de retour
      let d1 = 1e9, d2 = 1e9, i1 = 0, ex = 0, ey = 0;
      for (let yb = cy - 1; yb <= cy + 1; yb++) {
        const yy = repli[yb] * G, dy0 = decale[yb];
        for (let xb = cx - 1; xb <= cx + 1; xb++) {
          const i = yy + repli[xb], dx = qx - gx[i] - decale[xb], dy = qy - gy[i] - dy0;
          const d = mxx[i] * dx * dx + myy[i] * dy * dy + mxy[i] * dx * dy;
          if (d < d1) { d2 = d1; d1 = d; i1 = i; ex = dx; ey = dy; } else if (d < d2) d2 = d;
        }
      }
      const m = min[i1], o = (py * n + px) * 4;
      const jd = Math.sqrt(d2) - Math.sqrt(d1); // éloignement du joint (≈ 2 × distance au bord, px)
      // joint : fine ligne un peu plus sombre et creuse, d'épaisseur inégale
      const ep = s * (0.7 + 1.1 * mv); // épaisseur du joint
      const joint = lisse01(0, ep, jd);
      let f = 0.94 + 0.06 * w1v, h = haut[i1], r = 0, g = 0, b = 0;
      const t1 = (ex * ca[i1] + ey * sa[i1]);
      if (m === KFS) {
        // clivages (deux familles presque à angle droit), macle de Carlsbad (une moitié du cristal plus claire), bord plus
        // sombre
        const c1 = Math.sin((DEUX_PI * t1) / P_KFS), c2 = Math.sin((DEUX_PI * (-ex * sa[i1] + ey * ca[i1])) / (P_KFS * 1.4));
        const macle = ex * cb[i1] + ey * sb[i1] > 0 ? 1.045 : 0.955;
        f *= (1 + 0.055 * c1 + 0.025 * c2) * macle * (0.86 + 0.14 * lisse01(0, 4 * s, jd));
        h += 0.035 * c1;
      } else if (m === PLG) {
        // macles polysynthétiques : bandes fines et régulières, à peine marquées ; un peu nuageux (séricite)
        const bande = Math.sin((DEUX_PI * t1) / P_PLG);
        f *= (1 + 0.03 * (bande > 0 ? 1 : -1)) * (0.95 + 0.1 * mb) * (0.93 + 0.07 * lisse01(0, 3 * s, jd));
      } else if (m === QTZ) {
        // marbré, plus neutre
        f *= 0.8 + 0.24 * mb + 0.1 * w1;
        h += 0.06 * (mb - 0.5);
      } else if (m === BIO) {
        // paillettes : lamelles le long du clivage, quelques reflets bronze
        const lam = Math.sin((DEUX_PI * (-ex * sa[i1] + ey * ca[i1])) / P_BIO);
        f *= 0.8 + 0.45 * (0.5 + 0.5 * lam) * (0.6 + 0.4 * mb);
        if (grenaille[(ligne + px * 7) & 8191] < 0.05) { r = 52; g = 42; b = 28; }
        h += 0.05 * lam;
      } else f *= 0.9 + 0.2 * mb;
      // joint plus sombre ; entre deux paillettes de biotite, la tranche des feuillets accroche un peu la lumière
      if (m === BIO) { const e = 34 * (1 - joint); r += e; g += e * 0.9; b += e * 0.75; } else f *= 0.7 + 0.3 * joint;
      const bruit = (grenaille[(ligne + px) & 8191] - 0.5) * 9;
      dC[o] = coul[i1 * 3] * f + bruit + r; dC[o + 1] = coul[i1 * 3 + 1] * f + bruit + g; dC[o + 2] = coul[i1 * 3 + 2] * f + bruit + b;
      dC[o + 3] = 255;
      { // carotte : sciée et mouillée, les cristaux se touchent sans trait sombre entre eux, teintes plus douces
        const sj = (m === BIO ? 1 : (0.93 + 0.07 * joint) / (0.7 + 0.3 * joint)) * CLAIR_FOREE, L = 0.3 * dC[o] + 0.59 * dC[o + 1] + 0.11 * dC[o + 2];
        for (let k = 0; k < 3; k++) dF[o + k] = Math.min(255, (L + TEINTE_FOREE * (dC[o + k] - L)) * sj);
      }
      dF[o + 3] = 255 * LUSTRE[m] * (0.6 + 0.4 * joint) * (0.85 + 0.3 * mb);
      // relief : écart modéré autour du gris moyen (tranche presque plate) ; joints en fines rainures
      const hh = 128 + 120 * (h * (0.55 + 0.45 * joint) - 0.45) + bruit * 0.5;
      dR[o] = dR[o + 1] = dR[o + 2] = hh; dR[o + 3] = 255;
    }
  }
  xC.putImageData(imC, 0, 0); xR.putImageData(imR, 0, 0);
  const carte = new THREE.CanvasTexture(toileC), relief = new THREE.CanvasTexture(toileR);
  carte.colorSpace = THREE.SRGBColorSpace;
  for (const tx of [carte, relief]) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  if (!forees.has(n)) {
    const t = new THREE.DataTexture(dF, n, n);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = n > 512 ? 8 : 4; t.needsUpdate = true;
    forees.set(n, t);
  }
  return { carte, relief };
}
/** Tuile de granite de la carotte (couleur ; alpha : lustre, le quartz luit plus que le mica), gardée d'une ouverture à
 *  l'autre : la même image pour la coupe et la vue « Tête » (coupe-lithologie.js). */
const forees = new Map();
const CLAIR_FOREE = 1.2, TEINTE_FOREE = 0.62, LUSTRE = [0.5, 0.45, 0.85, 0.65, 0.5]; // (valeurs non validées, à l'œil ; minéraux dans l'ordre de MINERAUX)
export function tuileForee(basse) {
  const n = basse ? 512 : 1024;
  if (!forees.has(n)) for (const t of Object.values(granite(n))) t.dispose();
  return forees.get(n);
}
/** Variation de clarté et de teinte à grande échelle (un canal, 64 × 64, sans couture), lue par la matière du roc à
 *  vMapUv / GRANDE et vMapUv × 3 / GRANDE : le motif de la tuile ne se répète plus de façon visible. */
function grandeEchelle(hasard) {
  const N = 64, d = new Uint8Array(N * N), b1 = bruitPeriodique(4, hasard), b2 = bruitPeriodique(8, hasard);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    d[y * N + x] = Math.round(255 * Math.min(1, Math.max(0, 0.68 * b1(u * 4, v * 4) + 0.32 * b2(u * 8, v * 8))));
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** Coordonnées de texture en mètres (une tuile = TUILE m), projetées selon l'axe principal de chaque face ; (ox, oy) :
 *  position de la pièce dans le roc (le motif continue d'une pièce à l'autre). */
export function uvMetres(g, ox = 0, oy = 0) {
  const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i);
    if (az >= ax && az >= ay) uv.setXY(i, x / TUILE, y / TUILE);
    else if (ay >= ax) uv.setXY(i, x / TUILE, z / TUILE);
    else uv.setXY(i, z / TUILE, y / TUILE);
  }
  uv.needsUpdate = true;
  return g;
}
/** Paroi du trou (demi-cylindre le long de X) : texture en mètres, le long du trou et autour. */
export function uvParoi(g, r, ox = 0) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + ox) / TUILE, (Math.atan2(-p.getZ(i), p.getY(i)) * r) / TUILE);
  uv.needsUpdate = true;
  return g;
}

/** Voile (Transparent : roc à 13 %, paroi à 20 %) : le petit relief du granite n'y change pas un demi-ton, mais ses lectures de texture se payaient
 *  sur presque tout l'écran. Sous VOILE, il n'est plus calculé, et l'ombre reçue se lit en quatre points au lieu de dix-sept (même programme :
 *  l'opacité est un réglage). */
export const VOILE = 0.25;
export const reliefDuVoile = THREE.ShaderChunk.normal_fragment_maps.replace('normal = perturbNormalArb(', `if ( opacity > ${VOILE.toFixed(2)} ) normal = perturbNormalArb(`);

export const ombreDuVoile = { // (à la place de getShadow de three : même carte, bord d'un point au lieu de trois)
  pars: `#include <shadowmap_pars_fragment>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float ombreVoile( sampler2D carte, vec2 taille, float force, float biais, float rayon, vec4 c ) {
  if ( opacity > ${VOILE.toFixed(2)} ) return getShadow( carte, taille, force, biais, rayon, c );
  c.xyz /= c.w; c.z += biais;
  if ( c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 ) return 1.0;
  vec2 t = 1.0 / taille, f = fract( c.xy * taille + 0.5 ), p = c.xy - f * t;
  return mix( 1.0, mix( mix( texture2DCompare( carte, p, c.z ), texture2DCompare( carte, p + vec2( t.x, 0.0 ), c.z ), f.x ),
    mix( texture2DCompare( carte, p + vec2( 0.0, t.y ), c.z ), texture2DCompare( carte, p + t, c.z ), f.x ), f.y ), force );
}
#endif`,
  lampes: THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap[ i ]', 'ombreVoile( directionalShadowMap[ i ]'),
};

/** Le roc de la coupe : textures du granite (dessinées à la première ouverture), matière du roc coupé et du fond de la
 *  galerie. ctx : contexte de la coupe (coupe.js, accroche A1) ; servent ici ctx.qualite (finesse du granite) et
 *  ctx.renderer (anisotropie, posé avant la première ouverture). */
export function creerRoc(ctx) {
  // granite (couleur et relief) : dessiné à la première ouverture (dessiner), pas au chargement de la simulation
  const tex = { carte: null, relief: null, grande: null };
  const ECH = TUILE / (ctx.pasCarotte || TUILE); // tuiles de la carotte par tuile du roc (1 en BQ, 0,76 en NQ)
  // tranche du roc presque plate (c'est une coupe) : relief très léger
  const matRoc = new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0xaca6a2, bumpScale: 0.9, transparent: true });
  // variation à grande échelle (clarté ± 9 %, teinte rose / gris ± 3 %, valeurs non validées), lue à vMapUv / GRANDE et
  // à vMapUv × 3 / GRANDE (même période : pas de saut quand le roc défile)
  const uGrande = { value: null };
  {
    const avant = matRoc.onBeforeCompile, cleAvant = matRoc.customProgramCacheKey;
    matRoc.onBeforeCompile = function (sh, r) {
      avant.call(this, sh, r);
      sh.uniforms.grandeRoc = uGrande;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n#ifdef USE_MAP\nuniform sampler2D grandeRoc;\n#endif')
        .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
{
  vec2 uvG = vMapUv * ${(1 / GRANDE).toFixed(4)};
  float gA = texture2D( grandeRoc, uvG ).r, gB = texture2D( grandeRoc, uvG * 3.0 + vec2( 0.37, 0.61 ) ).r;
  float gC = texture2D( grandeRoc, uvG + vec2( 0.53, 0.19 ) ).r - 0.5;
  diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) * 0.4 + 0.07 ), diffuseColor.rgb, 0.4 ); // cristaux adoucis : la roche autour reste un fond, la carotte se détache
  diffuseColor.rgb *= ( 0.91 + 0.12 * gA + 0.06 * gB ) * vec3( 1.0 + 0.06 * gC, 1.0, 1.0 - 0.06 * gC );
}
#endif`)
        .replace('#include <normal_fragment_maps>', reliefDuVoile);
    };
    matRoc.customProgramCacheKey = function () { return cleAvant.call(this) + '|roc-grande-voile'; };
  }
  const matGalerie = new THREE.MeshStandardMaterial({ color: 0x625f5e, roughness: 0.95, vertexColors: true, bumpScale: 1.5 });
  function dessiner() {
    if (tex.carte) return;
    const basse = ctx.qualite?.niveau === 'basse';
    Object.assign(tex, granite(basse ? 512 : 1024));
    // anisotropie : 8 (4 en qualité basse), bornée par la carte graphique ; le roc est souvent vu en biais
    const aniso = Math.min(basse ? 4 : 8, ctx.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4);
    tex.carte.anisotropy = tex.relief.anisotropy = aniso;
    // même taille de cristaux que la carotte (une tuile par tour : ctx.pasCarotte)
    for (const t of [tex.carte, tex.relief]) t.repeat.set(ECH, ECH);
    tex.grande = grandeEchelle(alea(5));
    uGrande.value = tex.grande;
    matRoc.map = tex.carte; matRoc.bumpMap = tex.relief; matRoc.needsUpdate = true;
    // fond de la galerie : même roc, motif fixe (pas de défilement avec l'avance)
    matGalerie.map = tex.carte.clone(); matGalerie.bumpMap = tex.relief.clone(); matGalerie.needsUpdate = true;
  }
  /** Le roc défile avec l'avance (prof : profondeur du trou, m ; decal : recul des blocs qui suivent la caméra) ; modulo
   *  GRANDE tuiles, la période de la variation à grande échelle. */
  function defiler(prof, decal) {
    if (tex.carte) tex.carte.offset.x = tex.relief.offset.x = (((prof - decal) / TUILE) * ECH) % GRANDE;
  }
  function liberer() {
    for (const t of [tex.carte, tex.relief, tex.grande, matGalerie.map, matGalerie.bumpMap]) t?.dispose();
    matRoc.dispose(); matGalerie.dispose();
  }
  return { tex, matRoc, matGalerie, dessiner, defiler, liberer };
}
