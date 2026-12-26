// Finitions de la DR1500-U : chaque sous-ensemble a les siennes (teinte à peine différente, lustre, grain, salissure), au lieu
// d'un seul rouge partout. Les noms des matières ne changent pas : une unité qui repeint les pièces (dr1500-2912) les retrouve.
// La salissure de la machine neuve se calcule ici, au fragment : poussière fine qui s'épaissit peu à peu vers le sol, dans les
// creux et sur les dessus, essuyée aux arêtes. Elle remplace les plaques de boue de l'usure commune (solY abaissé de SOL).
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { MAT } from './_outils.js';
import { avecPlus, PLUS } from './salete.js';

/** Abaissement du sol donné à l'usure commune (m) : ses plaques de boue disparaissent, la salissure d'ici prend le relais. */
export const SOL = 1;

const PARS = `
uniform vec4 uSale;   // bas des pièces, dessus et creux, coulures, variation du lustre
uniform float uAngle; // traîneau : angle rentrant du patin et du flanc`;
const FRAG = `
{ // hS : hauteur au-dessus du sol (m) ; grain très fin, aucune tache.
  float hS = max( haut - ${SOL.toFixed(1)}, 0.0 ), gS = 0.55 + 0.6 * nT + 0.3 * ( nF - 0.5 ), aS = smoothstep( 0.0, 0.035, dBord );
  float basS = ( 0.8 * exp( - hS / 0.05 ) + 0.36 * exp( - hS / 0.3 ) ) * ( 0.85 + 0.3 * nL ) * mix( 0.8, 1.0, aS );
  float surS = smoothstep( 0.25, 0.95, dessus ) * ( 0.5 + 0.5 * aS ) * ( 0.7 + 0.6 * usFond );
  float filS = texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 19.0, sP.y * 0.3 ) + 0.31 ).b;
  float coulS = smoothstep( 0.5, 0.95, filS ) * vert * ( 0.5 + 0.5 * nL );
  // Angles du traîneau (repère de la foreuse) : pied du flanc et des montants sur le patin, à y = 95 mm et |z| = 392 mm.
  float hA = max( hS - 0.095, 0.0 ), zA = abs( abs( sP.z ) - 0.385 );
  float angS = uAngle * ( 0.75 * exp( - hA / 0.03 ) * vert + 0.8 * exp( - zA / 0.035 ) * dessus * step( hS, 0.12 ) ) * step( 0.09, hS ) * ( 0.75 + 0.5 * nM );
  float dS = clamp( angS * gS + ( uSale.x * basS + uSale.y * surS ) * gS + uSale.z * coulS * ( 0.7 + 0.3 * nT ), 0.0, 0.82 ) * usFace * usNeuf;
  vec3 pS = mix( vec3( 0.075, 0.062, 0.05 ), vec3( 0.12, 0.112, 0.1 ), clamp( hS * 1.6, 0.0, 1.0 ) ) * ( 0.88 + 0.24 * nF ) * usTon;
  diffuseColor.rgb = mix( diffuseColor.rgb, pS, dS );
  // Lustre inégal : panneaux essuyés, d'autres un peu ternis ; la poussière éteint le vernis avant de changer la couleur.
  float luS = uSale.w * ( nL - 0.5 ) * 1.6 * usNeuf;
  usRug = mix( clamp( usRug * ( 1.0 + luS ), 0.05, 1.0 ), 0.94, min( 1.0, 1.5 * dS ) );
  usCC *= 1.0 - min( 1.0, 1.9 * dS );
  if ( usMet >= 0.0 ) usMet *= 1.0 - dS; else if ( dS > 0.005 ) usMet = metalness * ( 1.0 - dS );
}
roughnessFactor = clamp( usRug, 0.04, 1.0 );`;
/**
 * Matière à salissure fine : ajoute son calcul au programme que la bibliothèque pose dessus, et le garde quand la visionneuse la
 * clone (usure, survol, coupe). Sans l'usure commune (feuilles du manuel), elle ne fait rien : la pièce y est propre.
 */
class MatiereSalie extends THREE.MeshPhysicalMaterial {
  get onBeforeCompile() {
    const suite = this.pose_, m = this;
    return function (s, r) {
      suite?.call(m, s, r);
      avecPlus.perfore(s, m);
      if (!s.fragmentShader.includes('roughnessFactor = clamp( usRug')) return;
      s.uniforms.uSale = { value: new THREE.Vector4(...(m.userData.sale ?? [0, 0, 0, 0])) };
      s.uniforms.uAngle = { value: m.userData.angle ?? 0 };
      s.fragmentShader = s.fragmentShader.replace('uniform vec4 uUsure;', `uniform vec4 uUsure;${PARS}`).replace('roughnessFactor = clamp( usRug, 0.04, 1.0 );', FRAG)
        .replace('float kCr = mix( 1.0, 0.35, usNeuf );', 'float kCr = mix( 1.0, 0.08, usNeuf );')   // larges bandes verticales de l'usure commune : presque rien;
      avecPlus.salir(s, m);
    };
  }
  set onBeforeCompile(f) { this.pose_ = f; }
  get customProgramCacheKey() { const c = this.cle_; return () => `${c ? c() : ''}|dr-salie${avecPlus.cle(this)}`; }
  set customProgramCacheKey(f) { this.cle_ = f; }
}

/** Copie salie d'une matière. sale : [bas, dessus, coulures, lustre] ; fin : réglages de la finition ; le reste : valeurs du matériau. */
function salir(base, { sale = [0.8, 0.3, 0, 0.2], angle = 0, fin = null, preset = null, ...v } = {}) {
  const b = typeof base === 'string' ? mat(base) : base, m = new MatiereSalie(), f = b.userData.fin;
  THREE.MeshStandardMaterial.prototype.copy.call(m, b);
  if (b.isMeshPhysicalMaterial) for (const k of ['clearcoat', 'clearcoatRoughness', 'specularIntensity', 'ior']) m[k] = b[k];
  m.name = b.name; m.userData = { sale, angle };
  for (const [k, x] of Object.entries(v)) if (k === 'color') m.color.setHex(x); else m[k] = x;
  return withFinish(m, preset ?? (typeof f === 'string' ? f : 'paint'), typeof f === 'object' && f ? { ...f, ...fin } : fin);
}

// Finitions communes : aciers, visserie, noirs. Coulures : seulement un soupçon sur le traîneau (sur une tôle plate, elles se liraient comme des planches).
const usine = { sale: [0.7, 0.16, 0, 0.35] };
const COMMUNES = {
  // Acier usiné des axes, tourillons et portées : traits d'outil fins, film d'huile inégal.
  steel: salir('steel', { ...usine, roughness: 0.3, fin: { rough: 0.34, tint: 0.07 } }),
  darkSteel: salir('darkSteel', { ...usine, roughness: 0.46 }),
  zinc: salir('zinc', { sale: [0.7, 0.3, 0, 0.3], roughness: 0.44 }),
  black: salir('black', { sale: [0.7, 0.42, 0, 0.4], roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  blackOxide: salir('blackOxide', { sale: [0.6, 0.3, 0, 0.3] }),
  gunmetal: salir('gunmetal', { sale: [0.6, 0.35, 0, 0.3] }),
  grey: salir('grey', { sale: [0.7, 0.42, 0, 0.3] }),
  lightGrey: salir('lightGrey', { sale: [0.6, 0.3, 0, 0.3], clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  castAlu: salir('castAlu', { sale: [0.6, 0.35, 0, 0.3] }),
  castIron: salir('castIron', { sale: [0.6, 0.4, 0, 0.3] }),
  // Boulonnerie « yellow zinc » des listes : chromate un peu passé, têtes poussiéreuses.
  'dr-zinc-jaune': salir(MAT.zincJaune, { sale: [0.7, 0.35, 0, 0.35], color: 0xa38a55, roughness: 0.48 }),
  'dr-acier-doux': salir(MAT.acierDoux, { ...usine }),
  'dr-fonte-grise': salir(MAT.fonteGrise, { sale: [0.6, 0.4, 0, 0.25] }),
  'dr-grille': salir(MAT.grille, { sale: [0.4, 0.2, 0, 0.2] }),
  'dr-coffret': salir(MAT.coffret, { sale: [0.5, 0.3, 0, 0.25] }),
  'dr-sangle': salir(MAT.sangle, { sale: [0.1, 0.12, 0, 0.1] }),
  // Trois âges bien distincts dans le faisceau : neuf et essuyé, noir ; terni, anthracite ; vieux et poudreux, gris terreux.
  'dr-boyau-gras': salir(MAT.boyauGras, { sale: [0.02, 0.05, 0, 0.2], color: 0x131314, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
  'dr-boyau-sec': salir(MAT.boyauSec, { sale: [0.08, 0.16, 0, 0.1], color: 0x2c2d2f }),
  'dr-boyau-gris': salir(MAT.boyauGris, { sale: [0.34, 0.6, 0, 0.1], color: 0x4a4743 }),
};
/**
 * Rouge d'un sous-ensemble et cordons de soudure peints avec lui. Les écailles accrochent la lumière : film brillant, teinte à peine plus
 * claire que la tôle, un peu de poussière entre elles. Plus sombres et mates, elles se confondaient avec le joint des tôles.
 */
const rouge = (color, r) => ({ red: salir('red', { color, ...r }), cordon: salir('red', { color: new THREE.Color(color).lerp(new THREE.Color(0xc98d84), 0.16).getHex(), roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, sale: [0.42, 0.34, 0, 0.1], fin: { fine: 0.03, large: 0.05 } }) });
const FINITIONS = {
  // Mât mécano-soudé : laque tendue et brillante, essuyée à chaque manœuvre.
  mat: rouge(0xb5141a, { sale: [0.7, 0.3, 0, 0.45], roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.14, fin: { fine: 0.012, wave: 0.004 } }),
  // Assise : tôles épaisses, laque satinée qui a pris la poussière sous le mât.
  assise: rouge(0x9a1219, { sale: [0.8, 0.36, 0, 0.35], roughness: 0.52, clearcoat: 0.4, clearcoatRoughness: 0.32, fin: { fine: 0.024, craie: 0.08 } }),
  // Traîneau : près du sol, le plus terne et le plus sale.
  bati: rouge(0x8c1015, { sale: [0.9, 0.3, 0.03, 0.3], angle: 1, roughness: 0.6, clearcoat: 0.22, clearcoatRoughness: 0.45, specularIntensity: 0.7, fin: { fine: 0.034, craie: 0.06 } }),
  chassis: rouge(0x90121a, { sale: [0.9, 0.34, 0, 0.3], roughness: 0.56, clearcoat: 0.28, clearcoatRoughness: 0.4, specularIntensity: 0.8, fin: { fine: 0.03, craie: 0.06 } }),
  // Carters de la tête : fonte et tôle épaisse peintes, grain plus gros.
  tete: rouge(0xab171b, { sale: [0.6, 0.34, 0, 0.4], roughness: 0.46, clearcoat: 0.6, clearcoatRoughness: 0.2, fin: { fine: 0.04, fs: 34 } }),
  // Groupe et waterpack : tôle mince poudrée, satinée, à peine ondulée.
  groupe: rouge(0xb41e1c, { sale: [0.85, 0.3, 0, 0.4], roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.3, fin: { fine: 0.026, wave: 0.011, fs: 40, large: 0.17 } }),
  water: rouge(0xa9181e, { sale: [0.85, 0.34, 0, 0.4], roughness: 0.54, clearcoat: 0.4, clearcoatRoughness: 0.36, fin: { fine: 0.028, wave: 0.01, fs: 40, large: 0.17 } }),
};
// Treuil X-Spec, composant acheté : tôlerie noire satinée, comme sur les photos d'une DR1500-U en service (le manuel la dessine
// en gris foncé, p. 14) ; son carter de chaîne garde le rouge de la machine.
FINITIONS.treuil = { red: salir('red', { color: 0x2c2d2f, sale: [0.8, 0.55, 0, 0.35], roughness: 0.56, clearcoat: 0.3, clearcoatRoughness: 0.4, fin: { fine: 0.026, craie: 0.05 } }), cordon: salir('red', { color: 0x202123, sale: [0.9, 0.8, 0, 0.1], roughness: 0.7, clearcoat: 0.1 }) };

COMMUNES['dr-grille'].userData.perfo = [0.017, 0.0058];
/** Bandes d'usure du mât (p. 4, repère 2) : acier rectifié poli en long par la table, film de graisse. */
export const GLISSIERE = salir('steel', { color: 0xd2d1cc, sale: [0.5, 0.1, 0, 0.5], roughness: 0.36, preset: 'machined', fin: { fs: 78, stretch: 0.05, fine: 0.034, rough: 0.5, tint: 0.12, tache: 0.7 } });

/**
 * Finitions de la vue d'ensemble (« machine neuve et un peu sale ») : mêmes matières, plus l'usure par plages, les éclaboussures, la
 * poussière des dessus et les traces de main de salete.js. Seule P001 les reçoit : ni les feuilles, ni l'unité 2912 ne changent.
 */
const PLUSDE = new Map();
{
  const plus = (m, p, v = {}) => { const c = m.clone(); c.name = m.name; c.userData.plus = p; for (const [k, x] of Object.entries(v)) if (k === 'sale' || k === 'angle') c.userData[k] = x; else if (k === 'color') c.color.setHex(x); else c[k] = x; PLUSDE.set(m, c); return c; };
  const Z = PLUS.zones;
  plus(FINITIONS.mat.red, Z.mat); plus(FINITIONS.assise.red, Z.assise, { color: 0x92131a });
  plus(FINITIONS.bati.red, Z.bati, { sale: [0.34, 0.16, 0.02, 0.3], angle: 0.8, color: 0x8c1117 });
  plus(FINITIONS.chassis.red, Z.bati, { sale: [0.4, 0.2, 0, 0.3] });
  // Carters de la tête : fonte peinte, plus sombre et plus mate que les tôles.
  plus(FINITIONS.tete.red, Z.tete, { color: 0x96161a, roughness: 0.6, clearcoat: 0.28, clearcoatRoughness: 0.4 });
  plus(FINITIONS.groupe.red, Z.groupe, { color: 0xae1c1b }); plus(FINITIONS.water.red, Z.water, { color: 0xa6181d });
  plus(FINITIONS.treuil.red, Z.tete);
  for (const [k, f] of Object.entries(FINITIONS)) plus(f.cordon, Z.cordon, k === 'treuil' ? {} : { color: new THREE.Color(f.red.color).lerp(new THREE.Color(0xc9a49a), 0.3).getHex(), roughness: 0.46 });
  plus(GLISSIERE, Z.rail, { color: 0xa6a49e, roughness: 0.4 });
  for (const k of ['steel', 'darkSteel', 'zinc', 'dr-zinc-jaune', 'black', 'grey', 'castAlu']) plus(COMMUNES[k], Z.metal);
  plus(COMMUNES['dr-coffret'], Z.coffret);
}
/** Vue d'ensemble : passe toutes les matières finies à leur version enrichie. */
export function enrichir(racine) {
  racine.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map((m) => PLUSDE.get(m) ?? m) : PLUSDE.get(o.material) ?? o.material; });
  return racine;
}

/** Donne à un objet les finitions de son sous-ensemble. */
export function finir(objet, zone) {
  const T = { ...COMMUNES, ...FINITIONS[zone] };
  objet.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh && o.userData.hautUsure == null) o.userData.hautUsure = SOL + 0.7;   // perforations, chaîne, ailettes : loin du sol
    const f = (m) => (m instanceof MatiereSalie ? m : m.name === 'red' && m.userData.cordon ? T.cordon : m.name === 'red' && m.userData.zone ? FINITIONS[m.userData.zone].red : T[m.name] ?? m);
    o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
  });
  return objet;
}
/** Même feuille, pièces finies : zones par repère, puis zone des autres. */
export const avec = (feuille, zone, autres = {}) => (api, o) => feuille({
  ...api, part: (ref, objet, ...x) => api.part(ref, finir(objet, autres[ref] ?? zone), ...x), add: (objet, ...x) => api.add(finir(objet, zone), ...x),
}, o);
