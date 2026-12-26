import * as THREE from 'three';
import { USURE_VERT_PARS, USURE_VERT, USURE_FRAG_PARS, USURE_FRAG, USURE_METAL, USURE_CC, SALETE_UNIFORMS } from './usure-shader.js';

// Palette d'après la photo de couverture (F01) et les rendus du manuel : rouge
// MRI, chenilles jaunes, moteur bleu, acier, laiton. Chaque matériau a une
// finition physique : peinture vernie (peau d'orange, ondulation de tôle,
// brillance inégale), acier usiné ou brossé, chrome dur, fonte et alu coulés
// (grain), caoutchouc mat, verre. Le relief de surface est calculé en
// projection triplanaire dans le repère de la pièce (échelle réelle en mètres,
// sans dépendre des UV) à partir d'une seule petite texture de bruit partagée.
// Les matériaux sont partagés entre les pièces ; la mise en évidence utilise
// des variantes clonées et mises en cache.

// Finitions : fine = relief fin (peau d'orange, grain), wave = ondulation
// large (tôle, coulée), rough = variation de rugosité, tint = variation de
// teinte (salissure légère), fs / cs = fréquence du relief fin / large (1/m),
// stretch = étirement du relief fin (brossage), env = gain des reflets du
// studio (les métaux reçoivent des réflecteurs, comme en photo produit),
// tache = part des taches larges dans la teinte et la rugosité (1 par défaut ; plus bas : une tôle nue ne paraît
// plus nuageuse),
// large = variation très large et douce (plusieurs mètres) de la teinte et du lustre d'une peinture, en une seule
// lecture ; craie = peinture un peu ternie (part de gris chaud dans la couleur), fleur = fleur du zinc galvanisé.
const FIN = {
  // Peinture sur tôle : peau d'orange et ondulation discrètes (une tôle peinte
  // reste lisse en photo ; un relief marqué ferait « peinture martelée »).
  paint: { peint: 1, fine: 0.017, wave: 0.006, rough: 0.24, tint: 0.09, fs: 27, cs: 0.9, env: 1, large: 0.16, craie: 0.12 },
  // Peinture écaillée : taches de rouille où la peinture a sauté. rust = part de la surface
  // touchée (0 à 1, à peu près), rs = fréquence des taches (1/m). Réglages facultatifs (0 par défaut : rendu
  // inchangé) : rz = zones (0 à 1) : la rouille se rassemble en grandes plages et laisse des plages presque nettes,
  // au lieu de taches réparties également (« léopard ») ; re = éclats (0 à 1) : bords déchiquetés et petits éclats
  // autour des plages ; rh = auréole (0 à 1) : peinture ternie et brunie sur une large marge autour de la rouille
  // (machine qui a vieilli sous terre), au lieu d'un liseré ; rc = rouille plus claire, orangée (0 à 1), moins
  // tranchée sur la peinture.
  paintRust: { peint: 1, fine: 0.017, wave: 0.006, rough: 0.24, tint: 0.09, fs: 27, cs: 0.9, env: 1, large: 0.16, craie: 0.15, rust: 0.28, rs: 13 },
  // Usure (réglage wear de withFinish, 0 à 1) : peinture partie par frottement, acier à nu, par
  // plaques et surtout là où l'attribut aWear du maillage (0 à 1 par sommet : arêtes, bouts) est élevé.
  paintSatin: { peint: 1, fine: 0.022, wave: 0.007, rough: 0.24, tint: 0.1, fs: 27, cs: 0.9, env: 1, large: 0.12 },
  // Peinture noire : se lit surtout par ses reflets (réflecteurs renforcés).
  paintDark: { peint: 1, fine: 0.019, wave: 0.006, rough: 0.24, tint: 0.12, fs: 27, cs: 0.9, env: 1.7, large: 0.2 },
  machined: { fine: 0.03, wave: 0.004, rough: 0.14, tint: 0.05, fs: 5, cs: 1.6, stretch: 15, env: 2.1, tache: 0.3 },
  // Zinc galvanisé : fleur du zinc, mate et inégale (ni l'éclat de l'acier usiné, ni celui du chrome).
  galva: { fine: 0.02, wave: 0.004, rough: 0.3, tint: 0.07, fs: 9, cs: 1.6, env: 1.7, tache: 0.5, fleur: 0.2 },
  chrome: { fine: 0.006, wave: 0.002, rough: 0.03, tint: 0.02, fs: 9, cs: 1.6, env: 2.4, tache: 0.3 },
  cast: { fine: 0.13, wave: 0.02, rough: 0.22, tint: 0.1, fs: 26, cs: 1.5, env: 1.6 },
  rubber: { fine: 0.12, wave: 0.02, rough: 0.12, tint: 0.08, fs: 30, cs: 1.2, env: 1.5 },
  plastic: { fine: 0.04, wave: 0.01, rough: 0.12, tint: 0.05, fs: 20, cs: 1.2, env: 1.1 },
  // Acier bruni des outils de forage : grain très fin, reflets renforcés (pièce sombre).
  oxide: { fine: 0.03, wave: 0.004, rough: 0.12, tint: 0.04, fs: 30, cs: 1.6, env: 1.9 },
  // Bois de construction : surface sciée (bois brut) ou rabotée, taches et
  // teinte inégales ; roche de galerie : relief marqué, mate.
  // grain : veines du bois le long de la pièce (attribut aGrain = axe de la pièce), bois de bout plus foncé.
  wood: { fine: 0.08, wave: 0.02, rough: 0.25, tint: 0.3, fs: 24, cs: 2.4, env: 0.45, grain: 0.42, tache: 0.35, large: 0.16, craie: 0.09 },
  woodPlaned: { fine: 0.03, wave: 0.008, rough: 0.18, tint: 0.2, fs: 24, cs: 2.4, env: 0.5, grain: 0.3, tache: 0.35, large: 0.1, craie: 0.06 },
  rock: { fine: 0.26, wave: 0.1, rough: 0.12, tint: 0.3, fs: 7, cs: 1.9, env: 0.35, tache: 0.1, roche: 1 },
};

// Peinture industrielle vernie (polyuréthane) : base satinée + vernis brillant.
const PAINT = { metalness: 0, roughness: 0.5, specularIntensity: 1, clearcoat: 0.6, clearcoatRoughness: 0.2, fin: 'paint' };
const defs = {
  red: { ...PAINT, color: 0xb5141a },
  redDark: { ...PAINT, color: 0x7a0c12, roughness: 0.46 },
  // Rouge Machines Roger d'une Cubex en service (photos de terrain 2026-08) : plus sombre, vernis terni.
  rougeMine: { ...PAINT, color: 0x8f1519, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 },
  // Moteur électrique de la Cubex : vert-gris (photo de terrain 20260915_094547).
  vertMoteur: { ...PAINT, color: 0x5c6a60, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.35, fin: 'paintSatin' },
  // Rouge d'un outil qui a servi : peinture écaillée par endroits, acier rouillé dessous.
  redRust: { ...PAINT, color: 0xb0151a, fin: 'paintRust' },
  // rouge orangé des foreuses de Machines Roger (photo d'une DU311 devant l'atelier, 2026-12-04)
  rougeMRI: { ...PAINT, color: 0xd0421f },
  // Noir : gris très sombre verni ; les reflets du studio dessinent les faces.
  black: { ...PAINT, color: 0x35363a, roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.16, fin: 'paintDark' },
  rubber: { color: 0x282828, metalness: 0, roughness: 0.78, specularIntensity: 0.55, fin: 'rubber' },
  // Caoutchouc de pneu : noir de carbone mat (gomme moulée, pas de vernis), reflets étouffés.
  pneu: { color: 0x252423, metalness: 0, roughness: 0.9, specularIntensity: 0.32, fin: 'rubber' },
  charcoal: { color: 0x3c3f44, metalness: 0.45, roughness: 0.5, fin: 'cast' },
  yellow: { ...PAINT, color: 0xd3b01c },
  safety: { ...PAINT, color: 0xe8ab0e },
  blue: { ...PAINT, color: 0x1b7096 },
  // Bleu Usinage Marcotte (STM-1500, photo de couverture du manuel).
  umBlue: { ...PAINT, color: 0x2a7cc4 },
  // Bleu roi des pompes American Manufacturing (photos du manuel AL0918B).
  bleuRoi: { ...PAINT, color: 0x1c4c9c },
  // Acier usiné / brossé (axes, tôles nues, visserie brute).
  steel: { color: 0xb6b7b6, metalness: 1, roughness: 0.34, fin: 'machined' },
  // Chrome dur des tiges de vérin : reflets nets.
  chrome: { color: 0xdadde0, metalness: 1, roughness: 0.045, fin: 'chrome' },
  // Acier bruni / phosphaté.
  darkSteel: { color: 0x4f545a, metalness: 0.85, roughness: 0.42, fin: 'machined' },
  brass: { color: 0xd6aa55, metalness: 1, roughness: 0.32, fin: 'machined' },
  grey: { ...PAINT, color: 0x9da2a8, roughness: 0.5, clearcoat: 0.5, fin: 'paintSatin' },
  lightGrey: { ...PAINT, color: 0xcfd2d5, roughness: 0.5, clearcoat: 0.45, fin: 'paintSatin' },
  orange: { ...PAINT, color: 0xd8701c },
  // Manipulateur de tiges Sandvik DA201 (MRI 1078) : rails vert menthe, panneau inox.
  vertMenthe: { ...PAINT, color: 0x6fb38c },
  inox: { color: 0xc2c1bd, metalness: 1, roughness: 0.27, fin: 'machined' },
  cream: { color: 0xe2d9a4, metalness: 0, roughness: 0.82, fin: 'rubber' },
  green: { ...PAINT, color: 0x258c45 },
  white: { ...PAINT, color: 0xe2e2dd, roughness: 0.38 },
  copper: { color: 0xc8805a, metalness: 1, roughness: 0.3, fin: 'machined' },
  glass: { color: 0xdbeeff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.5 },
  lamp: { color: 0xfff6d0, emissive: 0xffe9a0, emissiveIntensity: 0.9, roughness: 0.25 },
  // Lentilles de gyrophare (orange, translucide) et de feu arrière (rouge).
  lampAmber: { color: 0xffa21a, emissive: 0xff8400, emissiveIntensity: 0.6, roughness: 0.22, transparent: true, opacity: 0.88 },
  lampRed: { color: 0xc8141c, emissive: 0x9a0008, emissiveIntensity: 0.55, roughness: 0.22 },
  // Finitions supplémentaires disponibles pour les modèles.
  castIron: { color: 0x5d6166, metalness: 0.6, roughness: 0.68, fin: 'cast' },
  castAlu: { color: 0xbfc2c4, metalness: 0.85, roughness: 0.5, fin: 'cast' },
  zinc: { color: 0xc4c9cd, metalness: 1, roughness: 0.4, fin: 'machined' },
  // Tôle ou profilé galvanisé à chaud (caillebotis, poteaux, bacs) : gris mat, fleur du zinc.
  galva: { color: 0xb4b9bc, metalness: 0.9, roughness: 0.5, fin: 'galva' },
  hose: { color: 0x242526, metalness: 0, roughness: 0.62, specularIntensity: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5, fin: 'rubber' },
  // Autres boyaux noirs d'une même machine : gomme neuve encore luisante, gomme sèche un peu brune (voir matBoyau).
  hoseNeuf: { color: 0x191a1b, metalness: 0, roughness: 0.42, specularIntensity: 0.75, clearcoat: 0.35, clearcoatRoughness: 0.34, fin: 'rubber' },
  hoseSec: { color: 0x2e2c29, metalness: 0, roughness: 0.8, specularIntensity: 0.45, clearcoat: 0.08, clearcoatRoughness: 0.6, fin: 'rubber' },
  plastic: { color: 0x323437, metalness: 0, roughness: 0.5, fin: 'plastic' },
  // Acier bruni / phosphaté des outils de forage (Epiroc) : très sombre mais métallique.
  blackOxide: { color: 0x1e2023, metalness: 0.75, roughness: 0.32, fin: 'oxide' },
  gunmetal: { color: 0x2c2f33, metalness: 0.8, roughness: 0.38, fin: 'oxide' },
  // Fonte / alu peints en noir (carters de pompe, moteurs hydrauliques).
  // Bois (planchers de foreuse) : brut scié, raboté (2 × 4), coins.
  wood: { color: 0xab9175, metalness: 0, roughness: 0.86, fin: 'wood' },
  woodDark: { color: 0x8b745a, metalness: 0, roughness: 0.9, fin: 'wood' },
  woodLight: { color: 0xc0a987, metalness: 0, roughness: 0.84, fin: 'wood' },
  woodGrey: { color: 0x968b7b, metalness: 0, roughness: 0.92, fin: 'wood' },
  woodPlaned: { color: 0xcbb594, metalness: 0, roughness: 0.7, fin: 'woodPlaned' },
  woodWedge: { color: 0xc8ab80, metalness: 0, roughness: 0.75, fin: 'woodPlaned' },
  // Galerie souterraine : roche, sol de roche concassée, peinture de marquage fluo.
  rock: { color: 0x74736f, metalness: 0, roughness: 0.92, fin: 'rock' },
  rockFloor: { color: 0x656460, metalness: 0, roughness: 0.95, fin: 'rock' },
  fluoRed: { color: 0xff3020, emissive: 0x5a0800, emissiveIntensity: 1, roughness: 0.6 },
  fluoOrange: { color: 0xff7a10, emissive: 0x4a1800, emissiveIntensity: 1, roughness: 0.55 },
  // Tiges de forage usagées : acier terni, brun de rouille plus ou moins marqué.
  // Mat, en éclairage diffus simple (lambert) : 184 tiges empilées couvrent l'écran sur 8 épaisseurs,
  // et le matériau physique à relief coûtait à lui seul les trois quarts du temps de rendu.
  rodWorn: { color: 0x62574e, lambert: true },
  rodRust: { color: 0x7a4e35, lambert: true },
  rodRustDark: { color: 0x52382a, lambert: true },
  rodDull: { color: 0x53524f, lambert: true },
  // Repères de mesure du montage par étapes : vert = permis, zones translucides.
  repereVert: { color: 0x2fd06a, emissive: 0x0c5a26, emissiveIntensity: 1, roughness: 0.55 },
  zoneVerte: { color: 0x35d06a, emissive: 0x0c5a26, emissiveIntensity: 0.7, roughness: 0.7, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide },
  zoneRouge: { color: 0xff4030, emissive: 0x5a0800, emissiveIntensity: 0.7, roughness: 0.7, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide },
  // Chaîne de transport (grade 70) : chromate jaune terni.
  chaineOr: { color: 0xa98a3c, metalness: 1, roughness: 0.46, fin: 'machined' },
  // Boulon à œil forgé (photo de la procédure) : acier brut, bruni.
  boulonForge: { color: 0x8e7359, metalness: 0.55, roughness: 0.66, fin: 'cast' },
  // Travailleur (silhouette sobre) : combinaison, bandes réfléchissantes, gants, peau.
  tissuOrange: { color: 0xd9641a, metalness: 0, roughness: 0.92, fin: 'rubber' },
  bandeReflet: { color: 0xdfe36a, emissive: 0x4a4d10, emissiveIntensity: 0.55, metalness: 0, roughness: 0.55 },
  gantBleu: { color: 0x2a5aa8, metalness: 0, roughness: 0.85, fin: 'rubber' },
  peau: { color: 0xc9a184, metalness: 0, roughness: 0.78 },
  blackCast: { color: 0x323438, metalness: 0.1, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35, fin: 'paintDark' },};

// Part ternie des peintures (craie) : réglée pour le rendu de tons de la visionneuse, qui la met à 1. Les simulateurs
// et la vidéo, en ACES, pâlissent déjà les rouges vifs (saumon) : elle y reste à 0.
export const CRAIE = { value: 0 };

// Aspect « photo de studio » de la fiche pièce : 1 dans la visionneuse du catalogue (Viewer.js), 0 ailleurs (simulateurs,
// vidéo : leur éclairage a été réglé avec l'ancien vernis). À 1 : une peinture n'a qu'un film brillant (reflets nets sur
// une couleur profonde, au lieu d'un voile blanc sur la base), les reflets des métaux gardent leur dessin au lieu de
// brûler, l'usure suit les arêtes au lieu d'être semée au milieu des tôles.
export const PHOTO = { value: 0 };

// Studio à distance finie (fiche pièce) : xyz = centre du modèle, w = distance des boîtes à lumière (m) ; w = 0 (simulateurs) :
// studio à l'infini, comme three.js le suppose. À l'infini, une tôle plane reflète partout le même point du studio et n'est
// qu'un aplat ; à distance finie, le reflet et l'éclairement glissent d'un bout à l'autre du panneau, comme sur une photo.
// STUDIO_SOL : hauteur du centre du modèle au-dessus du sol, divisée par w (les faces debout reflètent le sol, un plan).
export const STUDIO_PROCHE = { value: new THREE.Vector4(0, 0, 0, 0) };
export const STUDIO_SOL = { value: 0 };
const ENV_PROCHE = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('vec3 getIBLIrradiance(', `uniform vec4 uStudio;
	uniform float uStudioSol;
	vec3 studioPos() { // place du point dans le studio (bornée : une pièce éclatée loin du centre reste devant les boîtes)
		vec3 p = ( cameraPosition - uStudio.xyz - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ) / uStudio.w;
		return p * min( 1.0, 0.85 / max( length( p ), 1e-4 ) );
	}
	vec3 studioReflet( vec3 r ) { // où le rayon touche le studio : mur (sphère) ou sol (plan), vu du centre
		vec3 p = studioPos();
		float b = dot( p, r ), t = sqrt( max( b * b + 1.0 - dot( p, p ), 0.0 ) ) - b;
		if ( r.y < - 0.001 && uStudioSol > 0.0 ) t = min( t, max( ( p.y + uStudioSol ) / - r.y, 0.02 ) );
		return normalize( p + r * t );
	}
	vec3 getIBLIrradiance(`)
  .replace('vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );', `vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			if ( uStudio.w > 0.0 ) worldNormal = normalize( worldNormal + studioPos() );`)
  .replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			if ( uStudio.w > 0.0 ) reflectVec = studioReflet( reflectVec );`);

// ------------------------------------------------------- relief de surface

let SURF_TEX = null;
/**
 * Texture de bruit périodique 128×128, générée une fois :
 * R, G = pente d'un relief (somme d'octaves), B = taches larges, A = grain fin.
 */
export function surfaceTexture() {
  if (SURF_TEX) return SURF_TEX;
  const N = 128;
  let s = 0x2f6b9d;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Bruit de valeur périodique (p cellules par tuile), interpolation quintique.
  const layer = (p) => {
    const lat = new Float32Array(p * p).map(rnd);
    const out = new Float32Array(N * N);
    const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const fx = (i / N) * p, fy = (j / N) * p;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = q(fx - ix), ty = q(fy - iy);
        const x0 = ix % p, x1 = (ix + 1) % p, y0 = iy % p, y1 = (iy + 1) % p;
        const a = lat[y0 * p + x0], b = lat[y0 * p + x1], c = lat[y1 * p + x0], d = lat[y1 * p + x1];
        out[j * N + i] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
      }
    }
    return out;
  };
  const sum = (specs) => {
    const out = new Float32Array(N * N);
    for (const [p, w] of specs) {
      const l = layer(p);
      for (let k = 0; k < out.length; k++) out[k] += l[k] * w;
    }
    return out;
  };
  const norm = (a) => {
    let lo = Infinity, hi = -Infinity;
    for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return a.map((v) => (v - lo) / (hi - lo || 1));
  };
  const H = sum([[8, 1], [16, 0.55], [32, 0.25]]);
  const B = norm(sum([[2, 1], [4, 0.6], [8, 0.25]]));
  const A = norm(sum([[32, 1], [64, 0.5]]));
  const gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  let gmax = 0;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      gx[k] = H[j * N + ((i + 1) % N)] - H[j * N + ((i - 1 + N) % N)];
      gy[k] = H[((j + 1) % N) * N + i] - H[((j - 1 + N) % N) * N + i];
      gmax = Math.max(gmax, Math.abs(gx[k]), Math.abs(gy[k]));
    }
  }
  const data = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) {
    data[k * 4] = Math.round((gx[k] / gmax * 0.5 + 0.5) * 255);
    data[k * 4 + 1] = Math.round((gy[k] / gmax * 0.5 + 0.5) * 255);
    data[k * 4 + 2] = Math.round(B[k] * 255);
    data[k * 4 + 3] = Math.round(A[k] * 255);
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  SURF_TEX = tex;
  return tex;
}

const SURF_VERT_PARS = /* glsl */`#include <common>
varying vec3 vSurfP;
varying vec3 vSurfN;
varying mat3 vSurfM;`;

const SURF_VERT = /* glsl */`#include <begin_vertex>
vSurfP = position;
vSurfN = objectNormal;
vSurfM = normalMatrix;
#ifdef USE_INSTANCING
  vSurfM = normalMatrix * mat3( instanceMatrix );
#endif`;

const SURF_FRAG_PARS = /* glsl */`#include <common>
varying vec3 vSurfP;
varying vec3 vSurfN;
varying mat3 vSurfM;
uniform sampler2D uSurfTex;
uniform vec4 uSurfAmp;   // fin, large, rugosité, teinte
uniform vec3 uSurfFreq;  // fréquence fine, large, étirement
uniform float uSurfEnv;  // gain des reflets du studio
uniform float uSurfTache; // part des taches larges
uniform float uPhoto;     // aspect « photo de studio » (0 ou 1)
#ifndef SURF_ONDE
#define SURF_ONDE 0.0     // (peintures, fiche pièce : ce relief large et irrégulier défaisait les reflets en nuages ; voir sOnde)
#endif
#ifdef SURF_LARGE
uniform vec2 uSurfLarge;  // variation très large, part ternie
uniform float uCraie;
#endif
#ifdef SURF_FLEUR
uniform float uSurfFleur; // fleur du zinc
#endif
// Pente 3D (repère pièce) d'un échantillon triplanaire : plans YZ, XZ, XY.
vec3 surfGrad(vec4 x, vec4 y, vec4 z, vec3 w) {
  vec2 a = x.rg * 2.0 - 1.0, b = y.rg * 2.0 - 1.0, c = z.rg * 2.0 - 1.0;
  return w.x * vec3(0.0, a.y, a.x) + w.y * vec3(b.x, 0.0, b.y) + w.z * vec3(c.x, c.y, 0.0);
}`;

// Échantillons triplanaires (relief fin étiré pour le brossage, relief large),
// puis teinte, rugosité ; la normale est inclinée après le calcul de base.
const SURF_FRAG = /* glsl */`
vec3 sN = normalize( vSurfN );
vec3 sW = pow( abs( sN ), vec3( 4.0 ) );
sW /= ( sW.x + sW.y + sW.z + 1e-5 );
vec3 sP = vSurfP;
vec2 sF = vec2( uSurfFreq.x * uSurfFreq.z, uSurfFreq.x );
// (un plan qui compte pour moins de 2 % n'est pas lu : sur un tube, deux à quatre lectures au lieu de six ; coordonnées
// calculées hors des tests : la finesse lue reste juste au bord)
vec2 uFX = sP.zy * sF, uFY = sP.xz * sF, uFZ = sP.xy * sF;
vec2 uCX = sP.zy * uSurfFreq.y + 0.31, uCY = sP.xz * uSurfFreq.y + 0.57, uCZ = sP.xy * uSurfFreq.y + 0.13;
vec4 fX = vec4( 0.5 ), fY = fX, fZ = fX, cX = fX, cY = fX, cZ = fX;
#ifndef SURF_LUE
#define SURF_LUE true // (une matière peut s'en passer, de loin : coupe-couronne.js)
#endif
if ( SURF_LUE && sW.x > 0.02 ) { fX = texture2D( uSurfTex, uFX ); cX = texture2D( uSurfTex, uCX ); }
if ( SURF_LUE && sW.y > 0.02 ) { fY = texture2D( uSurfTex, uFY ); cY = texture2D( uSurfTex, uCY ); }
if ( SURF_LUE && sW.z > 0.02 ) { fZ = texture2D( uSurfTex, uFZ ); cZ = texture2D( uSurfTex, uCZ ); }
float sBlot = ( dot( sW, vec3( cX.b, cY.b, cZ.b ) ) - 0.5 ) * uSurfTache;
float sGrain = dot( sW, vec3( fX.a, fY.a, fZ.a ) ) - 0.5;
vec3 sGradO = surfGrad( fX, fY, fZ, sW ) * uSurfAmp.x + surfGrad( cX, cY, cZ, sW ) * uSurfAmp.y * ( 1.0 + SURF_ONDE * uPhoto );
sGradO -= sN * dot( sGradO, sN );
vec3 sDelta = vSurfM * ( - sGradO );
diffuseColor.rgb *= 1.0 + uSurfAmp.w * ( sBlot * 1.2 + sGrain * 0.4 );
#include <roughnessmap_fragment>
roughnessFactor = clamp( roughnessFactor * ( 1.0 + uSurfAmp.z * ( sBlot * 1.6 + sGrain * 0.8 ) ), 0.02, 1.0 );
#ifdef SURF_PEINT
float sTerni = 0.0;
vec3 sOnde = vec3( 0.0 );
#endif
#ifdef SURF_LARGE
{ // Peinture : une seule lecture, dans un plan oblique (aucune couture) ; panneaux un peu plus pâles et mats que d'autres.
  float pL = texture2D( uSurfTex, sP.xz * vec2( 0.21, 0.17 ) + sP.y * vec2( 0.13, 0.29 ) + 0.37 ).b - 0.5;
  float pT = uCraie * uSurfLarge.y * ( 1.0 + 1.6 * pL + 0.7 * sBlot ) * ( 1.0 - 0.92 * uPhoto );
  float pG = dot( diffuseColor.rgb, vec3( 0.35, 0.5, 0.15 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.1, 1.0, 0.9 ) * ( pG + 0.02 ), clamp( pT, 0.0, 1.0 ) ) * ( 1.0 + uSurfLarge.x * 1.4 * pL );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uSurfLarge.x * 1.6 * pL ), 0.02, 1.0 );
#ifdef SURF_PEINT
  // Fiche pièce : plages de 10 à 40 cm plus ou moins ternies (mains, chiffon, poussière fine). Sans elles, une grande tôle
  // n'était qu'un aplat ; la teinte bouge à peine, c'est surtout le reflet qui change d'une plage à l'autre.
  sTerni = uPhoto * clamp( 0.45 + 1.9 * sBlot / max( uSurfTache, 0.2 ) + 0.7 * pL, 0.0, 1.0 );
  float pGris = dot( diffuseColor.rgb, vec3( 0.3, 0.5, 0.2 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.115, 0.104, 0.092 ) + 0.55 * pGris, 0.02 * sTerni * sTerni );
  // Tôle un peu ondulée : deux houles longues et lisses (65 et 90 cm), très faibles. Le reflet d'une rampe reste un trait
  // continu qui serpente à peine ; plus forte ou plus courte, la vague le cassait en plaques blanches, comme de la buée.
  float oA = dot( sP, vec3( 5.1, 2.3, 4.2 ) ), oB = dot( sP, vec3( -3.7, 6.9, 5.3 ) );
  sOnde = ( vec3( 0.73, 0.33, 0.6 ) * cos( oA + 1.2 * sin( 0.6 * oB ) ) + vec3( -0.28, 0.52, 0.4 ) * cos( oB + 1.7 ) ) * 0.014 * uPhoto;
  sOnde = vSurfM * ( sN * dot( sOnde, sN ) - sOnde );
#endif
}
#endif
#ifdef SURF_FLEUR
{ // Fleur du zinc : facettes de 1 à 2 cm aux bords francs, plus ou moins claires et lustrées.
  vec2 zQ = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  vec4 zA = texture2D( uSurfTex, zQ * 11.0 + 0.2 );
  float zF = floor( fract( zA.b * 3.0 + zA.a * 1.2 ) * 4.0 ) / 3.0 - 0.5;
  zF *= 1.0 - smoothstep( 0.002, 0.01, length( fwidth( zQ ) ) );
  diffuseColor.rgb *= 1.0 + uSurfFleur * zF;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 - 0.9 * uSurfFleur * zF ), 0.02, 1.0 );
}
#endif`;

// Usure (finition avec wear) : la peinture est partie où le champ (attribut aWear du maillage
// + taches) dépasse le seuil ; il reste l'acier, gris sombre, sans vernis. Rien sur les faces de coupe.
const WEAR_FRAG = /* glsl */`
vec4 wX = texture2D( uSurfTex, sP.zy * 23.0 + 0.41 );
vec4 wY = texture2D( uSurfTex, sP.xz * 23.0 + 0.09 );
vec4 wZ = texture2D( uSurfTex, sP.xy * 23.0 + 0.77 );
float wB = dot( sW, vec3( wX.b, wY.b, wZ.b ) );
float wA = dot( sW, vec3( wX.a, wY.a, wZ.a ) );
float wField = vWear + ( wB - 0.5 ) * 0.9 + ( wA - 0.5 ) * 0.3;
float wSeuil = 1.05 - uSurfWear;
float sWear = smoothstep( wSeuil, wSeuil + 0.05, wField ) * ( gl_FrontFacing ? 1.0 : 0.0 );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.185, 0.17 ) * ( 0.8 + 0.5 * wA ), sWear );
roughnessFactor = mix( roughnessFactor, 0.5, sWear );`;

// Rouille (finition avec rust) : elle part des arêtes (attribut aUsure, préparé par preparerRouille ; sans lui, taches
// seules), pique la surface de points bruns de plus en plus serrés, jamais d'îlots pleins au bord net (« camouflage »),
// ternit la peinture autour et laisse de fines coulées vers le bas. Brun foncé, à peine orangé dans le grain le plus
// fin ; rien sur les faces de coupe (faces arrière), qui gardent la teinte de la pièce.
const RUST_FRAG = /* glsl */`
vec4 rX = texture2D( uSurfTex, sP.zy * uSurfRust.y + 0.23 );
vec4 rY = texture2D( uSurfTex, sP.xz * uSurfRust.y + 0.71 );
vec4 rZ = texture2D( uSurfTex, sP.xy * uSurfRust.y + 0.47 );
// Second relevé, plus large et tourné : les taches ne se répètent pas le long d'une pièce.
vec2 rG = vec2( 0.37, 0.43 ) * uSurfRust.y;
vec4 qX = texture2D( uSurfTex, sP.yz * rG + 0.61 );
vec4 qY = texture2D( uSurfTex, sP.zx * rG + 0.17 );
vec4 qZ = texture2D( uSurfTex, sP.yx * rG + 0.83 );
float rB = dot( sW, vec3( rX.b, rY.b, rZ.b ) );
float qB = dot( sW, vec3( qX.b, qY.b, qZ.b ) );
float rA = dot( sW, vec3( rX.a, rY.a, rZ.a ) );
// Grain fin des piqûres (une lecture, plan dominant).
vec2 eQ = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
float eB = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * eQ * uSurfRust.y * 3.9 + 0.19 ).a;
float rField = 0.5 + ( rB + qB - 1.0 ) * 0.8 + ( rA - 0.5 ) * 0.42 + ( eB - 0.5 ) * ( 0.26 + 0.16 * uSurfRust.w );
float rSeuil = 1.03 - uSurfRust.x + 0.09 * uPhoto;
if ( uSurfRust.z > 0.0 ) {
  // Zones : relevé très large qui déplace le seuil (plages très touchées, plages presque nettes).
  vec2 zG = vec2( 0.11, 0.13 ) * uSurfRust.y;
  float zB = dot( sW, vec3( texture2D( uSurfTex, sP.yz * zG + 0.35 ).b, texture2D( uSurfTex, sP.zx * zG + 0.83 ).b, texture2D( uSurfTex, sP.yx * zG + 0.59 ).b ) );
  rSeuil += uSurfRust.z * ( 0.5 - zB ) * 1.1;
}
// Arêtes vives : la peinture y est mince et les coups y portent ; liseré inégal, plus large où la pièce est déjà touchée.
float rBord = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0;
if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) rBord = 2.0;
float rLarg = 0.09 / uSurfRust.y;
rField += ( 0.34 + 0.16 * uPhoto ) * ( 1.0 - smoothstep( 0.0, rLarg * ( 0.35 + 1.3 * qB ), rBord ) ) * smoothstep( 0.3, 0.65, rB );
float rFace = gl_FrontFacing ? 1.0 : 0.0;
// Cœur piqué : la part couverte monte avec le champ, le grain fin décide point par point.
float rCoeur = smoothstep( rSeuil - 0.07, rSeuil + 0.24, rField );
float sRust = smoothstep( 0.42, 0.62, rCoeur * 1.15 + ( eB - 0.5 ) * 0.75 * ( 1.0 - rCoeur ) ) * rFace;
float rHalo = smoothstep( rSeuil - 0.1 - 0.4 * uSurfRust2.x, rSeuil + 0.05, rField ) * rFace * ( 1.0 - sRust );
// Coulées : bruit étiré le long de l'axe de la pièce le plus proche de la verticale, sous les plages rouillées.
vec3 rHaut = abs( viewMatrix[1].xyz * vSurfM );
vec3 rEt = uSurfRust.y * mix( vec3( 1.7 ), vec3( 0.07 ), smoothstep( 0.75, 0.95, rHaut ) );
vec3 rQ = sP * rEt;
float rC = texture2D( uSurfTex, ( sW.x >= sW.y && sW.x >= sW.z ? rQ.zy : ( sW.y >= sW.z ? rQ.xz : rQ.xy ) ) + 0.53 ).b;
float rCoul = smoothstep( 0.6, 0.85, rC ) * smoothstep( rSeuil - 0.5, rSeuil - 0.05, rField ) * smoothstep( 0.75, 0.95, max( rHaut.x, max( rHaut.y, rHaut.z ) ) )
  * ( 1.0 - smoothstep( 0.5, 0.9, dot( sW, rHaut ) ) ) * rFace;
vec3 rCol = mix( vec3( 0.034, 0.0135, 0.0105 ), vec3( 0.108, 0.031, 0.018 ), clamp( rA * 0.9 + eB * 0.8 - 0.45 + sGrain * 0.5, 0.0, 1.0 ) );
rCol = mix( rCol, rCol * 1.25 + vec3( 0.024, 0.008, 0.003 ), uSurfRust2.y );
vec3 rTerne = diffuseColor.rgb * 0.62 + vec3( 0.022, 0.011, 0.006 );
diffuseColor.rgb = mix( diffuseColor.rgb, rTerne, max( rHalo * 0.7, rCoul * 0.45 ) );
diffuseColor.rgb = mix( diffuseColor.rgb, rCol, sRust );
roughnessFactor = mix( mix( roughnessFactor, 0.75, rHalo * 0.6 ), 0.93, sRust );
sDelta *= 1.0 + 3.0 * sRust;`;

/** Injecte le relief de surface dans un shader standard / physique. */
const GRAIN_VERT = /* glsl */`
attribute vec3 aGrain;
varying vec3 vGrain;`;
// Bois débité dans un tronc : les cernes sont des cylindres autour d'un cœur parallèle au fil (aGrain), qui ondule un
// peu ; chaque face montre donc la bonne coupe (fil droit, flammes, cernes au bout) sans texture. Longueur de aGrain :
// 1 + graine (0 à 1), qui place le cœur et les nœuds (preparerBois) ; sans attribut : fil le long de Z.
const GRAIN_FRAG = /* glsl */`
{
  float gG = length( vGrain );
  vec3 gA = gG > 0.5 ? vGrain / gG : vec3( 0.0, 0.0, 1.0 );
  float gS = gG > 0.5 ? max( gG - 1.0, 0.0 ) : 0.4;
  float gL = dot( sP, gA );
  vec3 gE = normalize( cross( gA, abs( gA.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );
  vec2 gC = vec2( dot( sP, gE ), dot( sP, cross( gA, gE ) ) );
  float gX = gC.x + gC.y + gS;
  float gWob = texture2D( uSurfTex, vec2( gL * 0.31 + gS * 3.0, gX * 2.3 ) ).b - 0.5;
  float gFib = texture2D( uSurfTex, vec2( gL * 0.8 + gS, gX * 21.0 + gWob * 0.3 ) ).a - 0.5;
  float gAng = gS * 37.0;
  vec2 gD = gC - ( 0.01 + 0.13 * gS ) * vec2( cos( gAng ), sin( gAng ) ) - 0.011 * vec2( sin( gL * 1.9 + gS * 40.0 ), sin( gL * 2.7 + gS * 90.0 ) );
  float gR = length( gD ) + 0.007 * gWob;
  // Nœud : branche partie du cœur, au plus une par tronçon de 55 cm ; les cernes la contournent.
  float gK = gL / 0.55 + gS * 11.0, gKi = floor( gK );
  float gH = fract( sin( gKi * 12.9898 + floor( gS * 997.0 ) * 0.781 ) * 43758.5453 ), gH2 = fract( gH * 57.31 );
  vec2 gDir = vec2( cos( gH2 * 6.2832 ), sin( gH2 * 6.2832 ) );
  float gAl = dot( gD, gDir );
  float gQ = length( vec2( ( gK - gKi - 0.2 - 0.6 * gH ) * 0.55 - 0.2 * gAl, gD.x * gDir.y - gD.y * gDir.x ) );
  float gOn = step( 0.4, gH ) * step( 0.0, gAl );
  gR += 0.013 * gOn * exp( - gQ * gQ / 0.0005 );
  float gNoeud = gOn * ( 1.0 - smoothstep( 0.005 + 0.004 * gH2, 0.0085 + 0.004 * gH2, gQ ) );
  // Cernes : bois de printemps pâle, puis trait de bois d'été plus foncé ; fondus dès qu'ils sont plus fins que le pixel.
  float gT = gR / 0.0048, gF = fract( gT );
  float gCerne = mix( smoothstep( 0.3, 0.88, gF ) * ( 1.0 - smoothstep( 0.92, 1.0, gF ) ), 0.38, smoothstep( 0.25, 0.75, fwidth( gT ) ) ) - 0.38;
  float gBande = sin( gR * 118.0 + gS * 20.0 ) * 0.6 + sin( gR * 47.0 ) * 0.4;
  float gEnd = smoothstep( 0.8, 0.95, abs( dot( sN, gA ) ) );
  // Face tangente aux cernes (perche ronde, milieu d'une flamme) : dessin large et pâle, pas de grosses bandes.
  vec2 gN = vec2( dot( sN, gE ), dot( sN, cross( gA, gE ) ) );
  gCerne *= 1.0 - 0.6 * smoothstep( 0.75, 1.0, abs( dot( gN, gD ) ) / max( length( gD ), 1e-4 ) ) * ( 1.0 - gEnd );
  float gV = uSurfGrain * ( gCerne * mix( 1.0, 1.3, gEnd ) + 0.1 * gBande + gFib * 0.55 * ( 1.0 - gEnd ) );
  diffuseColor.rgb *= ( vec3( 1.0 ) - gV * vec3( 0.75, 0.98, 1.25 ) ) * mix( 1.0, 0.8, gEnd ) * ( 0.94 + 0.12 * fract( gS * 7.77 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.5, 0.37, 0.27 ), gNoeud );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.3 * gV ), 0.02, 1.0 );
}`;

// Roche : teinte à plusieurs échelles, aux périodes sans commune mesure et aux axes tournés (aucun motif répété), plages
// plus chaudes, fissures sombres et filets de quartz pâles.
const ROCHE_FRAG = /* glsl */`
vec3 kP = vec3( 0.8 * sP.x + 0.6 * sP.z, sP.y + 0.23 * sP.x, 0.8 * sP.z - 0.6 * sP.x );
vec4 kA = texture2D( uSurfTex, kP.zy * 0.173 + 0.21 ) * sW.x + texture2D( uSurfTex, kP.xz * 0.173 + 0.43 ) * sW.y + texture2D( uSurfTex, kP.xy * 0.173 + 0.67 ) * sW.z;
vec4 kB = texture2D( uSurfTex, kP.yz * 0.61 + 0.35 ) * sW.x + texture2D( uSurfTex, kP.zx * 0.61 + 0.11 ) * sW.y + texture2D( uSurfTex, kP.yx * 0.61 + 0.87 ) * sW.z;
float kT = kA.b * 0.5 + kB.b * 0.5 - 0.5;
float kFiss = 1.0 - smoothstep( 0.0, 0.02, abs( kB.b - 0.47 + ( sGrain + kB.a - 0.5 ) * 0.05 ) );
float kQuartz = ( 1.0 - smoothstep( 0.0, 0.012, abs( kA.b - 0.56 + ( sGrain + kB.b - 0.5 ) * 0.07 ) ) ) * smoothstep( 0.45, 0.65, kB.b );
diffuseColor.rgb *= ( 1.0 + 0.28 * kT + 0.55 * sGrain + 0.35 * ( kB.a - 0.5 ) ) * mix( vec3( 0.985, 1.0, 1.015 ), vec3( 1.03, 1.0, 0.96 ), smoothstep( 0.35, 0.65, kA.b ) );
diffuseColor.rgb *= 1.0 - 0.45 * kFiss * smoothstep( 0.35, 0.6, kA.a );
// Cassures : facettes aux bords francs de 10 à 40 cm, chacune à peine plus claire ou plus foncée, trait mince entre deux.
float kPas = kB.b * 9.0 + kA.b * 5.0 + kA.a * 0.9, kFac = floor( kPas );
float kTon = fract( sin( kFac * 12.9898 ) * 43758.5453 ) - 0.5, kBor = abs( fract( kPas ) - 0.5 ) * 2.0;
diffuseColor.rgb *= ( 1.0 + 0.26 * kTon ) * ( 1.0 - 0.2 * smoothstep( 0.86, 1.0, kBor ) );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.3, 0.29, 0.27 ), 0.3 * kQuartz * smoothstep( 0.5, 0.62, kB.a ) );`;

function injectSurface(shader, fin) {
  shader.uniforms.uSurfTex = { value: surfaceTexture() };
  shader.uniforms.uSurfGrain = { value: fin.grain || 0 };
  shader.uniforms.uSurfAmp = { value: new THREE.Vector4(fin.fine, fin.wave, fin.rough, fin.tint) };
  shader.uniforms.uSurfFreq = { value: new THREE.Vector3(fin.fs, fin.cs, fin.stretch || 1) };
  shader.uniforms.uSurfEnv = { value: fin.env ?? 1 };
  shader.uniforms.uSurfTache = { value: fin.tache ?? 1 };
  shader.uniforms.uPhoto = PHOTO;
  shader.uniforms.uStudio = STUDIO_PROCHE;
  shader.uniforms.uStudioSol = STUDIO_SOL;
  const L = !!(fin.large || fin.craie), F = !!fin.fleur, P = !!fin.peint;
  if (L) shader.uniforms.uSurfLarge = { value: new THREE.Vector2(fin.large || 0, fin.craie || 0) };
  if (L) shader.uniforms.uCraie = CRAIE;
  if (F) shader.uniforms.uSurfFleur = { value: fin.fleur };
  const G = !!fin.grain;
  const K = !!fin.roche;
  const R = !!fin.rust;
  const W = !!fin.wear;
  if (R) shader.uniforms.uSurfRust = { value: new THREE.Vector4(fin.rust, fin.rs || 9, fin.rz || 0, fin.re || 0) };
  if (R) shader.uniforms.uSurfRust2 = { value: new THREE.Vector2(fin.rh || 0, fin.rc || 0) };
  if (W) shader.uniforms.uSurfWear = { value: fin.wear };
  // Usure de chantier (usure.js) : l'uniforme est partagé avec fin.usure (réglable après coup).
  const U = !!fin.usure;
  if (U) shader.uniforms.uUsure = fin.usure.uniform || (fin.usure.uniform = { value: new THREE.Vector4(...fin.usure.v) });
  // Saleté lavable (simulateur DU) : uniformes communs à tous les matériaux usés, lus seulement avec USURE_SALETE.
  if (U) Object.assign(shader.uniforms, SALETE_UNIFORMS);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', SURF_VERT_PARS + (G ? GRAIN_VERT : '') + (R && !U ? '\nattribute vec4 aUsure;\nvarying vec4 vUsure;' : '') + (W ? '\nattribute float aWear;\nvarying float vWear;' : '') + (U ? USURE_VERT_PARS : ''))
    .replace('#include <begin_vertex>', SURF_VERT + (G ? '\nvGrain = aGrain;' : '') + (R && !U ? '\nvUsure = aUsure;' : '') + (W ? '\nvWear = aWear;' : '') + (U ? USURE_VERT : ''));
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <envmap_physical_pars_fragment>', ENV_PROCHE)
    .replace('#include <common>', (L ? '#define SURF_LARGE\n' : '') + (P ? '#define SURF_PEINT\n#define SURF_ONDE -1.0\n' : '') + (F ? '#define SURF_FLEUR\n' : '') + SURF_FRAG_PARS + (G ? '\nvarying vec3 vGrain;\nuniform float uSurfGrain;' : '') + (R && !U ? '\nvarying vec4 vUsure;' : '') + (R ? '\nuniform vec4 uSurfRust;\nuniform vec2 uSurfRust2;' : '') + (W ? '\nvarying float vWear;\nuniform float uSurfWear;' : '') + (U ? USURE_FRAG_PARS : ''))
    .replace('#include <roughnessmap_fragment>', SURF_FRAG + (G ? GRAIN_FRAG : '') + (K ? ROCHE_FRAG : '') + (W ? WEAR_FRAG : '') + (R ? RUST_FRAG : '') + (U ? USURE_FRAG : ''))
    // Acier à nu sous la peinture usée : métallique ; la rouille, elle, ne l'est jamais.
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>${W ? '\nmetalnessFactor = mix( metalnessFactor, 0.85, sWear );' : ''}${R ? '\nmetalnessFactor *= 1.0 - sRust;' : ''}${U ? USURE_METAL : ''}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize( normal + faceDirection * sDelta );`)
    .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
#ifdef USE_CLEARCOAT
  clearcoatNormal = normalize( clearcoatNormal + faceDirection * ${P ? '( sDelta * 1.3 + sOnde )' : 'sDelta * 1.3'} );
#endif`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
  radiance *= uSurfEnv;
  { // reflets : au-delà de l'éclat d'un blanc, la pente faiblit (une tôle nue renvoyait le plafond du studio en blanc uni)
    float rPic = max( radiance.r, max( radiance.g, radiance.b ) );
    radiance *= mix( 1.0, min( 1.0, ( 0.9 + ( rPic - 0.9 ) / ( 1.0 + 0.8 * max( rPic - 0.9, 0.0 ) ) ) / max( rPic, 1e-4 ) ), uPhoto );
  }
  #ifdef USE_CLEARCOAT
  { // vernis : la boîte à lumière entière dans une tôle plane en faisait un aplat rose ; son reflet reste, sans noyer la couleur
    clearcoatRadiance *= mix( 1.0, 1.25 * pow( uSurfEnv, 1.5 ), uPhoto );   // (peinture noire : elle ne se lit que par ses reflets)
    float vPic = max( clearcoatRadiance.r, max( clearcoatRadiance.g, clearcoatRadiance.b ) );
    clearcoatRadiance *= mix( 1.0, min( 1.0, ( 1.4 + ( vPic - 1.4 ) / ( 1.0 + 0.5 * max( vPic - 1.4, 0.0 ) ) ) / max( vPic, 1e-4 ) ), uPhoto );
  }
  #endif
#endif${K ? `
#if defined( RE_IndirectDiffuse )
  iblIrradiance += vec3( 0.5, 0.49, 0.47 );   // lumière renvoyée par la galerie : les creux des parois restent lisibles
#endif` : ''}`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${K ? `
#ifdef USE_ENVMAP
  // Paroi : une seule lampe rasante dessinait de grandes taches floues sur les ondulations ; la moitié de sa lumière est
  // rendue par la galerie, sans direction, et les cassures nettes de la roche (ROCHE_FRAG) prennent le relais.
  reflectedLight.indirectDiffuse += 0.3 * diffuseColor.rgb + 0.35 * reflectedLight.directDiffuse * 0.4;
  reflectedLight.directDiffuse *= 0.42;
#endif` : ''}`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  // (fiche pièce : lustre presque égal ; un vernis plus ou moins flou par plaques effilochait le bord des reflets comme une fumée)
  material.clearcoatRoughness = clamp( material.clearcoatRoughness * ( 1.0 + uSurfAmp.z * 2.5 * ( 1.0 - 0.8 * uPhoto ) * sBlot ), 0.02, 1.0 );${P ? `
  // Un seul film brillant : le vernis. Un second reflet, large, sur la base colorée posait un voile saumon sur toute tôle
  // tournée vers la clé ; il n'en reste un peu que là où le vernis est parti (peinture mate, farineuse).
  float pFilm = 1.0 - uPhoto * mix( 0.62, 0.9, smoothstep( 0.05, 0.4, material.clearcoat ) );
  material.specularColor *= pFilm;
  material.specularF90 *= pFilm;
  material.clearcoat = mix( material.clearcoat, min( 1.0, 1.5 * material.clearcoat ) * ( 1.0 - 0.12 * sTerni ), uPhoto );
  { // vernis net : les rampes s'y lisent, brouillées par plages et sur les dessus (poussière) ; la courbure d'une arête ou d'une
    // tête de vis (geometryRoughness) y reste comptée en entier, sinon son éclat scintille en points blancs
    float pHaut = max( inverseTransformDirection( normal, viewMatrix ).y, 0.0 );
    float pNet = max( material.clearcoatRoughness - geometryRoughness, 0.03 );
    material.clearcoatRoughness = mix( material.clearcoatRoughness, min( pNet * ( 0.42 + 0.14 * sTerni + 0.5 * pHaut * pHaut ) + 1.6 * geometryRoughness, 1.0 ), uPhoto );
  }
  material.clearcoatF90 = mix( 1.0, 0.55, uPhoto );   // vernis industriel : en vue rasante, un dessus rouge reste rouge au lieu de virer au saumon` : ''}${R ? '\n  material.clearcoat *= 1.0 - sRust;' : ''}${W ? '\n  material.clearcoat *= 1.0 - sWear;' : ''}${U ? USURE_CC : ''}
#endif`);
}

// Graine d'une pièce de bois : tirée de sa place dans le modèle (toujours la même d'une ouverture à l'autre).
const graineBois = (p) => { const h = Math.sin(p.x * 127.1 + p.y * 311.7 + p.z * 74.7) * 43758.5453; return h - Math.floor(h); };

/**
 * Prépare les pièces de bois d'un modèle : axe du fil (le plus long côté, si le modèle ne l'a pas posé) et graine
 * propre à chaque pièce, dans l'attribut aGrain. Une matière dont un maillage change de forme (sciage : noEdges) garde
 * le fil par défaut, pour que la chute et le reste de la planche se raccordent.
 */
export function preparerBois(racine) {
  const bois = [], change = new Set();
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !finOf(o.material)?.grain) return;
    if (o.userData.noEdges) change.add(o.material); else bois.push(o);
  });
  if (!bois.length) return;
  racine.updateMatrixWorld(true);
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (const o of bois) {
    const g = o.geometry, pos = g.attributes.position;
    if (change.has(o.material) || !pos || g.userData.graine) continue;
    g.userData.graine = true;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    b.getCenter(c);
    let graine = 0.12 + 0.88 * graineBois(v.copy(c).applyMatrix4(o.matrixWorld));
    let a = g.getAttribute('aGrain');
    if (!a) {
      b.getSize(v);
      const axe = v.x >= v.y && v.x >= v.z ? 0 : v.y >= v.z ? 1 : 2, u = (axe + 1) % 3, w = (axe + 2) % 3;
      // Section ronde (perche, manche) : cœur près de l'axe.
      const ru = v.getComponent(u) / 2, rw = v.getComponent(w) / 2, cu = c.getComponent(u), cw = c.getComponent(w);
      let max = 0;
      for (let i = 0; i < pos.count; i++) max = Math.max(max, Math.hypot((pos.getComponent(i, u) - cu) / ru, (pos.getComponent(i, w) - cw) / rw));
      if (max < 1.08) graine *= 0.15;
      a = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      for (let i = 0; i < pos.count; i++) a.setComponent(i, axe, 1);
      g.setAttribute('aGrain', a);
    }
    for (let i = 0; i < a.array.length; i++) a.array[i] *= 1 + graine;
    a.needsUpdate = true;
  }
}

/** Paramètres de finition (nom de FIN ou objet) d'un matériau, ou null. */
function finOf(m) {
  const f = m.userData.fin;
  return f ? (typeof f === 'string' ? FIN[f] : f) : null;
}

// En coupe, les faces arrière visibles à travers le plan sont peintes d'une
// couleur pleine hachurée, comme une coupe sur un dessin technique : teinte de
// la pièce éclaircie (les aciers sombres restent lisibles), hachures à 45° dont
// le sens alterne d'un matériau à l'autre pour séparer les pièces voisines. La
// couleur est calculée en linéaire puis passe par le même rendu de tons.
/** GLSL : acier coupé à la scie puis usiné (Simulation, vue « Transparence ») au point q du plan de coupe : traits d'outil
 *  presque droits, en travers de x, de pas p, et légers nuages. Rend une clarté autour de 1 ; les traits s'effacent quand ils
 *  deviennent plus fins qu'un pixel. (Aspect à l'œil, valeurs non validées.) */
export const GLSL_USINE = `
float hachU(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float bruitU(float x) { float i = floor(x), f = fract(x); return mix(hachU(i), hachU(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float usineAcier(vec2 q, float p) {
  float t = (q.x + 0.18 * q.y + 1.6 * q.y * q.y) / p, w = fwidth(t);
  float traits = (bruitU(t) - 0.5) * (1.0 - smoothstep(0.35, 0.9, w)) + 0.7 * (bruitU(t * 0.23 + 7.0) - 0.5) * (1.0 - smoothstep(0.35, 0.9, w * 0.23));
  float nuages = bruitU(q.x / (p * 60.0) + 3.0 * bruitU(q.y / (p * 40.0))) - 0.5;
  return 1.0 + 0.22 * traits + 0.10 * nuages;
}
`;
const capShader = (dir) => `#include <dithering_fragment>
  if (!gl_FrontFacing) {
    float hatch = step(0.72, fract((gl_FragCoord.x ${dir > 0 ? '+' : '-'} gl_FragCoord.y) * 0.12 / uPasHachures)) * uForceHachures;
    vec3 cap = mix(diffuseColor.rgb, vec3(1.0), mix(0.22, 0.45, uForceHachures));
    vec4 capColor = vec4(mix(cap, cap * 0.4, hatch), 1.0);
    #ifdef STANDARD // (vViewPosition n'existe pas dans une matière simple, MeshBasicMaterial)
      if (uForceHachures < 0.5) {
        // acier : la peinture et l'oxyde noir ne sont qu'en surface, la tranche est à nu ; laiton, caoutchouc : leur couleur
        vec3 rCap = transpose(mat3(viewMatrix)) * -vViewPosition;
        vec2 qCap = cameraPosition.xy + rCap.xy * (-cameraPosition.z / (abs(rCap.z) > 1e-6 ? rCap.z : -1e-6)) - vOrigCap;
        float hautC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), basC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        capColor.rgb = mix(capColor.rgb, vec3(0.40, 0.41, 0.42), step(0.25, metalnessFactor) * step(hautC - basC, 0.25 * hautC + 0.01));
        capColor.rgb *= usineAcier(qCap, 0.00035);
      }
    #endif
    #if defined( TONE_MAPPING )
      capColor.rgb = toneMapping(capColor.rgb);
    #endif
    gl_FragColor = linearToOutputTexel(capColor);
  }`;

/**
 * Pas des hachures des coupes, en pixels du rendu par pixel CSS : 1 (défaut) comme avant. Une vue qui rend à plus d'un
 * pixel par pixel CSS (téléphone, écran fin) y met son rapport de pixels : les hachures gardent le même pas à l'écran
 * (sinon, deux fois plus serrées, elles se fondent en gris clair).
 */
export const PAS_HACHURES = { value: 1 };
/** Force des hachures : 1 (défaut), coupe hachurée et éclaircie ; 0, tranche unie, proche de la vraie couleur de la pièce
 *  (Simulation, vue « Transparence » : la moitié avant y est en verre, pas enlevée). */
export const FORCE_HACHURES = { value: 1 };

/** Programme du matériau : relief de surface (si finition) et capuchon de coupe (sens des hachures dir). */
function setupProgram(m, cap, dir = 1) {
  const fin = finOf(m);
  if (!fin && !cap) return;
  m.onBeforeCompile = (shader) => {
    if (fin) injectSurface(shader, fin);
    if (cap) {
      shader.uniforms.uPasHachures = PAS_HACHURES;
      shader.uniforms.uForceHachures = FORCE_HACHURES;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uPasHachures;\nuniform float uForceHachures;\nvarying vec2 vOrigCap;\n${GLSL_USINE}`)
        .replace('#include <dithering_fragment>', capShader(dir));
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vOrigCap;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOrigCap = modelMatrix[3].xy;');
    }
  };
  const key = `${fin ? `surf${fin.grain ? '-grain' : ''}${fin.large || fin.craie ? '-large' : ''}${fin.fleur ? '-fleur' : ''}${fin.roche ? '-roche' : ''}${fin.rust ? '-rust' : ''}${fin.wear ? '-wear' : ''}${fin.usure ? '-usure' : ''}${fin.peint ? '-peint' : ''}` : ''}${cap ? `-section-cap-${dir}` : ''}`;
  m.customProgramCacheKey = () => key;
}

const cache = new Map();

export function mat(name) {
  if (name instanceof THREE.Material) return name;
  let m = cache.get(name);
  if (!m) {
    const d = defs[name];
    if (!d) throw new Error(`Matériau inconnu : ${name}`);
    const { fin, lambert, ...p } = d;
    const physical = ['clearcoat', 'ior', 'specularIntensity'].some((k) => k in p);
    // lambert : matériau mat à éclairage diffus, bien moins coûteux (objets très nombreux).
    m = lambert ? new THREE.MeshLambertMaterial(p) : physical ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
    // Faces légèrement repoussées en profondeur : les contours dessinés
    // exactement sur les arêtes restent nets (pas de scintillement).
    m.polygonOffset = true;
    m.polygonOffsetFactor = 1;
    m.polygonOffsetUnits = 1;
    m.name = name;
    if (fin) m.userData.fin = fin;
    setupProgram(m, false);
    cache.set(name, m);
  }
  return m;
}

/**
 * Matière d'un boyau noir : sur une vraie machine, deux boyaux voisins n'ont ni le même âge ni le même lustre. Tirée des
 * bouts du boyau (points [x, y, z] ou Vector3), donc toujours la même d'une ouverture à l'autre. Une autre matière que
 * 'hose' est rendue telle quelle.
 */
export function matBoyau(points, nom = 'hose') {
  if (nom !== 'hose') return mat(nom);
  const v = (p) => (p.isVector3 ? [p.x, p.y, p.z] : p), a = v(points[0]), b = v(points[points.length - 1]);
  const h = Math.sin(Math.round((a[0] + b[0]) * 50) * 12.9898 + Math.round((a[1] + b[1]) * 50) * 78.233 + Math.round((a[2] + b[2]) * 50) * 37.719) * 43758.5453;
  const t = h - Math.floor(h);
  return mat(t < 0.44 ? 'hose' : t < 0.74 ? 'hoseSec' : 'hoseNeuf');
}

/**
 * Donne une finition réaliste (relief, rugosité inégale) à un matériau créé
 * hors palette. preset : 'paint' | 'paintSatin' | 'machined' | 'chrome' |
 * 'cast' | 'rubber' | 'plastic'. reglages : valeurs qui remplacent celles de
 * la finition (ex. { rust: 0.2, rs: 16, wear: 0.5 } pour une peinture usée et
 * rouillée). Retourne le matériau.
 */
export function withFinish(material, preset = 'paint', reglages = null) {
  if (!FIN[preset]) throw new Error(`Finition inconnue : ${preset}`);
  material.userData.fin = reglages ? { ...FIN[preset], ...reglages } : preset;
  setupProgram(material, false);
  material.needsUpdate = true;
  return material;
}

const variants = new Map();

/** Plan de coupe partagé par toutes les variantes « coupées » (déplacé par la visionneuse). */
export const sectionPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

function variant(base, kind, cut) {
  const key = `${base.uuid}:${kind}:${cut ? 1 : 0}`;
  let v = variants.get(key);
  if (v) return v;
  v = base.clone();
  if (kind === 'hover') {
    v.emissive = new THREE.Color(0x2b7bd6);
    v.emissiveIntensity = 0.5;
  } else if (kind === 'select') {
    v.emissive = new THREE.Color(0xff8a00);
    v.emissiveIntensity = 0.7;
  } else if (kind === 'step') {
    // Pièces de l'étape en cours (montage par étapes) : surbrillance douce.
    v.emissive = new THREE.Color(0xff7a10);
    v.emissiveIntensity = 0.32;
  } else if (kind === 'mark') {
    // Pièces mises en évidence par une fonction de l'interface (Viewer.setMarked) : bleu-vert, distinct du survol et
    // de la sélection. La couleur de base est elle-même teintée (sinon une pièce rouge paraît rose saumon).
    if (v.color) v.color = v.color.clone().lerp(new THREE.Color(0x12a39a), 0.65);
    v.emissive = new THREE.Color(0x12a39a);
    v.emissiveIntensity = 0.45;
  } else if (kind === 'ghost') {
    v.transparent = true;
    v.opacity = 0.1;
    v.depthWrite = false;
  }
  if (cut) {
    v.clippingPlanes = [sectionPlane];
    v.side = THREE.DoubleSide;
  }
  // Fantôme : pas de relief (inutile à 10 % d'opacité) ; sinon relief et capuchon.
  if (kind === 'ghost') {
    v.userData.fin = null;
    v.onBeforeCompile = () => {};
    v.customProgramCacheKey = () => '';
  } else {
    setupProgram(v, cut);  }
  variants.set(key, v);
  return v;
}

// Contours (arêtes vives) façon dessin du manuel : traits sombres fins.
const EDGE = { base: 0x16181b, opacity: 0.9, ghost: 0.07 };
const edgeVariants = new Map();

/** Matériau de contour selon l'état de la pièce ('ghost' estompé) et la coupe. */
export function edgeMaterial(state = 'base', cut = false) {
  const kind = state === 'ghost' ? 'ghost' : 'base';
  const key = `${kind}:${cut ? 1 : 0}`;
  let m = edgeVariants.get(key);
  if (!m) {
    m = new THREE.LineBasicMaterial({
      color: EDGE.base,
      transparent: true,
      opacity: kind === 'ghost' ? EDGE.ghost : EDGE.opacity,
      depthWrite: false,
    });
    if (cut) m.clippingPlanes = [sectionPlane];
    edgeVariants.set(key, m);
  }
  return m;
}

/** Couleur des contours (thème clair / sombre). */
export function setEdgeColor(hex) {
  for (const m of edgeVariants.values()) m.color.setHex(hex);
  EDGE.base = hex;
}

/**
 * Applique un état visuel ('base' | 'hover' | 'select' | 'ghost') à un objet
 * et ses enfants, avec ou sans plan de coupe.
 */
export function applyState(object, state, cut = false) {
  object.traverse((o) => {
    if (o.userData.isEdges) {
      o.material = edgeMaterial(state, cut);
      return;
    }
    if (!o.isMesh) return;
    if (!o.userData.baseMaterial) o.userData.baseMaterial = o.material;
    const base = o.userData.baseMaterial;
    o.material = state === 'base' && !cut ? base : variant(base, state, cut);
    o.userData.state = state;
    o.userData.cut = cut;
  });
}
