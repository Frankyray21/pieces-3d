// Plancher de la place de travail (hors manuel, d'après les photos des machines réelles) : larges madriers bruts de 3 po sur
// traverses 6 × 6, dessus à y = 0. Chaque madrier a son bois, sa teinte et ses salissures, arrêtées aux joints ; joints ouverts
// et inégaux, rives écorchées, bouts usés. Fil, éclats et gerces dessinés au canevas ; une bande ne revient jamais au même endroit.
import * as THREE from 'three';
import { enveloppe } from './patine.js';
import { bruit } from '../_patine/volume.js';

const PO = 0.0254, EP = 3 * PO, LARG = 0.24, MAD = 6 * PO, ENTRAXE = 32 * PO, JOUR = 0.007, CH = 0.007;
const LT = 4.9, BANDES = 12;             // une bande de texture = un madrier de 16 pi
const alea = (graine) => { let s = (graine * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

let BOIS = null, FOND = null;
function matiereBois() {
  if (BOIS) return BOIS;
  BOIS = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  BOIS.name = 'planches-place';
  if (typeof document === 'undefined') { BOIS.color.setHex(0x8a6a47); return BOIS; }
  const W = 2048, H = 2048, h = H / BANDES, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  // Bois mouillé orangé, brun, gris de boue : trois familles vues sur les photos.
  const FAMILLES = [[146, 114, 78], [134, 111, 84], [138, 124, 104], [122, 97, 68], [152, 128, 96], [128, 115, 98]];
  for (let b = 0; b < BANDES; b++) {
    const r = alea(b + 11), y0 = b * h, [R, V, B] = FAMILLES[b % 6].map((v) => v * (0.94 + 0.12 * r())), ph = r() * 6;
    c.save(); c.beginPath(); c.rect(0, y0, W, h); c.clip();
    c.fillStyle = `rgb(${R},${V},${B})`; c.fillRect(0, y0, W, h);
    /** Fibre : trait couché dans le fil, de longueur L ; se referme d'un bout à l'autre de la bande. */
    const onde = (x, y) => y + Math.sin((x / W) * 2 * Math.PI + ph) * 5 + Math.sin((x / W) * 6 * Math.PI + ph * 2) * 1.8;
    const fibre = (x, y, L, e, style, pas = 40) => {
      c.strokeStyle = style; c.lineWidth = e;
      for (const o of x + L > W ? [0, -W] : [0]) { c.beginPath(); c.moveTo(x + o, onde(x, y)); for (let q = pas; q < L + pas; q += pas) { const u = Math.min(q, L); c.lineTo(x + o + u, onde(x + u, y)); } c.stroke(); }
    };
    const large = (n, L0, L1, e0, e1, coul, a0, a1) => { for (let i = 0; i < n; i++) fibre(r() * W, y0 + r() * h, L0 + r() * (L1 - L0), e0 + r() * (e1 - e0), `rgba(${coul},${a0 + r() * (a1 - a0)})`); };
    // Longues plages de teinte dans le fil : aubier usé plus pâle, passages gras plus foncés.
    large(26, 260, 1100, 8, 30, '58,38,20', 0.05, 0.16); large(22, 200, 900, 6, 24, '214,176,122', 0.05, 0.15);
    // Fibres serrées, courtes et inégales.
    large(420, 40, 420, 0.6, 2.2, '44,28,14', 0.1, 0.38); large(330, 30, 320, 0.6, 1.8, '224,190,140', 0.08, 0.28);
    // Un nœud sur trois madriers environ, le fil l'enserre.
    if (b % 3 === 1) { const x = 200 + r() * (W - 400), y = y0 + h * (0.3 + 0.4 * r()); for (let q = 9; q > 0; q--) { c.strokeStyle = `rgba(48,28,14,${0.16 + 0.05 * (9 - q)})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 6 + q * 6.5, 4 + q * 2.6, 0.06, 0, 7); c.stroke(); } c.fillStyle = 'rgba(52,30,16,0.9)'; c.beginPath(); c.ellipse(x, y, 9, 6, 0.1, 0, 7); c.fill(); }
    // Bois écorché : paquets de fibres arrachées, clair orangé au milieu, ombre au bord.
    for (let i = 0; i < 13; i++) {
      const x = r() * W, y = y0 + r() * h, L = 24 + r() * 130, e = 3 + r() * 11, clair = r() < 0.55;
      for (let q = 0; q < 16; q++) { const u = (r() - 0.5) * L; fibre((x + u + W) % W, y + (r() - 0.5) * e, L * (0.15 + 0.5 * r()), 0.7 + r() * 1.8, clair ? `rgba(${216 + r() * 20},${160 + r() * 30},${92 + r() * 30},${0.2 + 0.4 * r()})` : `rgba(46,30,18,${0.2 + 0.35 * r()})`, 14); }
    }
    // Gerces : fentes longues et fines, foncées.
    for (let i = 0; i < 9; i++) { const x = r() * W, y = y0 + h * (0.08 + 0.84 * r()), L = 90 + r() * 620; fibre(x, y, L, 0.9 + r() * 1.7, `rgba(20,12,6,${0.5 + 0.35 * r()})`); fibre(x + 6, y + 1.6, L * 0.9, 0.8, 'rgba(222,188,140,0.22)'); }
    // Plaques de boue et de graisse déchiquetées, qui coupent le fil.
    for (let i = 0; i < 15; i++) {
      const x = r() * W, y = y0 + r() * h, gras = r() < 0.6, R0 = 14 + r() * 44, [a, e, d] = gras ? [34, 27, 20] : [128, 121, 107];
      for (let q = 0; q < 34; q++) { const t = r() * 6.3, l = R0 * Math.sqrt(r()); c.fillStyle = `rgba(${a},${e},${d},${0.05 + 0.13 * r()})`; c.beginPath(); c.ellipse(x + Math.cos(t) * l * 2.2, y + Math.sin(t) * l * 0.8, 3 + r() * R0 * 0.55, 1.5 + r() * R0 * 0.22, (r() - 0.5) * 0.7, 0, 7); c.fill(); }
    }
    // Boue séchée raclée, prise dans le fil, et gravillons.
    for (let i = 0; i < 60; i++) { const g = 92 + r() * 40; fibre(r() * W, y0 + r() * h, 10 + r() * 110, 1.5 + r() * 5, `rgba(${g},${g * 0.95},${g * 0.84},${0.06 + r() * 0.2})`, 16); }
    for (let i = 0; i < 420; i++) { c.fillStyle = r() < 0.6 ? 'rgba(30,24,18,0.55)' : 'rgba(178,168,150,0.5)'; c.fillRect(r() * W, y0 + r() * h, 1 + r() * 2.2, 1 + r() * 1.4); }
    // Rives : arête ronde, plus sombre par endroits seulement.
    for (const s of [0, 1]) for (let i = 0; i < 46; i++) fibre(r() * W, y0 + s * h + (s ? -1 : 1) * r() * 7, 40 + r() * 190, 1 + r() * 4, `rgba(22,15,9,${0.14 + r() * 0.4})`);
    c.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  BOIS.map = t; BOIS.bumpMap = t; BOIS.bumpScale = 1.1;
  return BOIS;
}
const fond = () => (FOND ??= Object.assign(new THREE.MeshBasicMaterial({ color: 0x1c150e, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 }), { name: 'boue-joints' }));

/** Eau et boue au point (x, z), avant la part propre à chaque madrier : 0 sec, 1 mouillé. */
function mouille(x, z, q) {
  const f = (a, b, p) => Math.sin(x * a + z * b + p) * Math.sin(x * b * 0.7 - z * a * 1.1 + p * 1.7);
  const v = 0.5 + 0.28 * f(1.1, 0.8, q) + 0.2 * f(2.7, 2.1, q + 2) + 0.14 * f(6.3, 5.2, q + 4);
  const t = Math.min(1, Math.max(0, (v - 0.44) / 0.26));
  return t * t * (3 - 2 * t);
}

/** Pièce de bois à rives émoussées et écorchées ; repère : longueur selon v, largeur selon u, dessus à y. usee : 0 neuve, 1 de plancher. */
function piece(B, u0, u1, v0, v1, y, ep, g, eau, q, usee = 1) {
  const r = alea(g); r(); r();
  const L = v1 - v0, m = Math.max(1, Math.round(L / 0.17)), S = [0, ...(usee ? [0.022 / L] : []), ...Array.from({ length: m - 1 }, (_, i) => (i + 1) / m), ...(usee ? [1 - 0.022 / L] : []), 1], n = S.length - 1;
  const no = alea(g + 4321)(), band = (r() * BANDES) | 0, dec = r(), sens = r() < 0.5 ? -1 : 1, envers = r() < 0.5, ton = 0.72 + 0.46 * r(), ch = 0.96 + 0.06 * r();
  // Salissure propre au madrier : décalée, plus ou moins forte, étirée dans le fil ; elle s'arrête donc aux joints.
  const du = (r() - 0.5) * 1.5, dv = (r() - 0.5) * 1.5, force = 0.45 + 0.75 * r(), p1 = r() * 6, p2 = r() * 6;
  const sale = (u, v) => Math.min(1, Math.max(0, force * mouille((B.t ? v : u) + du, (B.t ? u : v) + dv, q) + 0.2 * Math.sin(v * 2.3 + p1) * Math.sin(v * 5.1 + p2)));
  // Rives : une ligne inégale, de rares éclats ; bouts : coins mangés et arrondis.
  const coup = () => (r() - 0.5) * 0.004 + (r() < 0.09 ? 0.004 + 0.009 * r() : 0), rive = S.map(() => [usee * coup(), usee * coup(), usee * r() * 0.0025]);
  if (usee) for (const [k, i] of [[0, 1], [n, n - 1]]) { rive[k] = [0.004 + 0.014 * r() ** 2, 0.004 + 0.014 * r() ** 2, 0.004 + 0.007 * r()]; rive[i][2] += 0.001; }
  const biais = [(r() - 0.5) * 0.03, (r() - 0.5) * 0.03];
  const nor = [[-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7], [1, 0]];
  const pt = (i, k) => {
    const [a, b, c] = rive[k], A = u0 + a, Z = u1 - b, [u, h] = [[u0, y - ep], [A, y - CH - c], [A + CH, y - c], [Z - CH, y - c], [Z, y - CH - c], [u1, y - ep]][i];
    const e = k === 0 ? biais[0] : k === n ? biais[1] : 0;
    return [u, h, v0 + L * S[k] + e * ((u - u0) / (u1 - u0) - 0.5)];
  };
  const tri = (P, N, f) => { for (const j of [0, 1, 2, 0, 2, 3]) {
    const [u, h, v] = P[j], w = eau * sale(u, v), x = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
    B.p.push(u, h, v); B.n.push(...N); B.m.push(no); B.uv.push(dec + (sens * (v + h)) / LT, 1 - (band + 0.03 + 0.94 * (envers ? 1 - x : x)) / BANDES);
    const F = f * ton * (1 - 0.5 * w); B.c.push(F * ch * (1 + 0.06 * w), F, F * (2 - ch) * (1 - 0.08 * w));
  } };
  for (let k = 0; k < n; k++) for (let i = 0; i < 5; i++) tri([pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)], [nor[i][0], nor[i][1], 0], i === 2 ? 1 : 0.62);
  for (const [k, s] of [[0, -1], [n, 1]]) { const c = [0, 1, 2, 3, 4, 5].map((i) => pt(i, k)); for (const l of [[0, 1, 4, 5], [1, 2, 3, 4]]) tri((s < 0 ? l : l.slice().reverse()).map((i) => c[i]), [0, 0, s], 0.55); }
}
function maillage(B, m, t) {
  const g = new THREE.BufferGeometry(), a = (nom, l, k) => g.setAttribute(nom, new THREE.BufferAttribute(new Float32Array(l), k));
  if (t) for (const l of [B.p, B.n]) for (let i = 0; i < l.length; i += 3) { const x = l[i]; l[i] = l[i + 2]; l[i + 2] = x; }
  a('position', B.p, 3); a('normal', B.n, 3); a('uv', B.uv, 2); a('color', B.c, 3); a('aMad', B.m, 1);
  if (t) { for (const att of Object.values(g.attributes)) { const s = att.itemSize, A = att.array; for (let i = 0; i < att.count; i += 3) for (let k = 0; k < s; k++) { const x = A[(i + 1) * s + k]; A[(i + 1) * s + k] = A[(i + 2) * s + k]; A[(i + 2) * s + k] = x; } } }
  return new THREE.Mesh(g, m);
}

/**
 * Plancher x0..x1, z0..z1 (m), dessus à y = 0. sens : axe des madriers, 'z' ou 'x' ; coupe : rangs coupés sur une même
 * ligne quand la place est plus longue que les madriers ; eau : 0 sec à 1 mouillé ; larg : largeur moyenne des madriers (m) ; graine : autre bois, autres taches.
 */
export function plancher({ x0, x1, z0, z1, sens = 'z', eau = 0.8, graine = 1, larg = LARG }) {
  const t = sens === 'x', [u0, u1, v0, v1] = t ? [z0, z1, x0, x1] : [x0, x1, z0, z1], g = new THREE.Group(), r = alea(graine + 77);
  const vide = () => ({ p: [], n: [], uv: [], c: [], m: [], t }), H = vide(), n = Math.max(1, Math.round((u1 - u0) / larg)), pas = (u1 - u0) / n;
  const m = Math.max(2, Math.round((v1 - v0 - MAD) / ENTRAXE) + 1), axes = Array.from({ length: m }, (_, k) => v0 + MAD / 2 + (k * (v1 - v0 - MAD)) / (m - 1));
  const pans = Math.max(1, Math.ceil((v1 - v0) / 5.6)), rive = Array.from({ length: n + 1 }, (_, i) => u0 + i * pas + (i && i < n ? (r() - 0.5) * larg * 0.16 : 0));
  const coupes = Array.from({ length: pans + 1 }, (_, k) => (k === 0 ? v0 : k === pans ? v1 : axes[Math.round((k * (m - 1)) / pans)]));
  for (let i = 0; i < n; i++) for (let k = 0; k < pans; k++) {
    const a = coupes[k] + (k ? 0.003 + r() * 0.012 : r() * 0.05), b = coupes[k + 1] - (k < pans - 1 ? 0.003 + r() * 0.012 : r() * 0.05), j = JOUR * (0.35 + 1.3 * r());
    piece(H, rive[i] + j / 2, rive[i + 1] - j / 2, a, b, -0.004 * r(), EP, graine * 1000 + i * 17 + k, eau, graine);
  }
  g.add(maillage(H, matiereBois(), t));
  const M = { p: [], n: [], uv: [], c: [], m: [], t: !t };
  axes.forEach((v, k) => piece(M, v - MAD / 2, v + MAD / 2, u0 + 0.02, u1 - 0.02, -EP - 0.003, MAD, graine * 1000 + 700 + k, 0.4, graine, 0));
  g.add(maillage(M, matiereBois(), !t));
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.1, 0.002, z1 - z0 - 0.1), fond());
  b.position.set((x0 + x1) / 2, -0.032, (z0 + z1) / 2); b.userData.noEdges = true;
  g.add(b);
  return g;
}

// ------------------------------------------------------------------ bois d'une machine
const FAITS = new Map();
/**
 * Donne à un plancher() le bois d'une machine, d'après ses photos. nom : matière ; teinte : couleur moyenne ; uni : part de cette teinte
 * dans chaque madrier (le reste garde le bois du canevas) ; clarte ; contraste : écart de clarté gardé d'un madrier à l'autre ; passage :
 * saleté tassée par les bottes, d'un madrier à l'autre ; crasse : sa couleur ; eau : bois mouillé, foncé et luisant par plages qui suivent
 * chaque madrier ; taches : huile et eau noire, à bord net ; boue : miettes de boue ocre écrasées ; ocre : couleur de ces miettes ; rugosite, relief ;
 * fil : sens des madriers, celui de plancher() (les plages mouillées s'étirent dans ce sens).
 */
export function teindre(groupe, { nom, teinte = 0x8d7350, uni = 0.7, clarte = 1, contraste = 0.8, passage = 0.4, crasse = 0x4a3c2a, eau = 0, taches = 0.5, boue = 0.4, ocre = 0x80592c, rugosite = 0.86, relief = 1.1, fil = 'z' }) {
  groupe.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'planches-place') return;
    if (!FAITS.has(nom)) {
      const u = { uBoisT: { value: new THREE.Color(teinte) }, uBoisS: { value: new THREE.Color(crasse) }, uBoisO: { value: new THREE.Color(ocre) }, uBoisA: { value: new THREE.Vector4(uni, clarte, passage, eau) }, uBoisC: { value: new THREE.Vector3(contraste, taches, boue) }, uBoisB: { value: bruit() }, uBoisF: { value: fil === 'x' ? 1 : 0 } };
      const m = Object.assign(o.material.clone(), { name: nom, roughness: rugosite, bumpScale: relief });
      FAITS.set(nom, enveloppe(m, 'bois', (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMad;\nvarying vec3 vBois;\nvarying float vMad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBois = position;\nvMad = aMad;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', BOIS_PARS).replace('#include <color_fragment>', BOIS_FRAG)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( mix( roughnessFactor, 0.95, 0.5 * boisSale ), 0.3 + 0.2 * boisG, boisEau );')
          .replace('#include <lights_fragment_end>', BOIS_REFLET);
      }));
    }
    o.material = FAITS.get(nom);
  });
  return groupe;
}
const BOIS_PARS = /* glsl */`#include <common>
varying vec3 vBois;
varying float vMad;
uniform vec3 uBoisT, uBoisS, uBoisO, uBoisC;
uniform vec4 uBoisA;
uniform float uBoisF;
uniform highp sampler3D uBoisB;
float boisSale = 0.0, boisEau = 0.0, boisG = 0.5;
float boisS( float seuil, float flou, float v ) { return smoothstep( seuil - flou, seuil + flou, v ); }`;
// Bruit lu dans l'épaisseur : une tranche par madrier (vMad), deux madriers voisins n'ont ni la même tache ni le même mouillé.
const BOIS_FRAG = /* glsl */`
float boisV = dot( vColor.rgb, vec3( 0.3, 0.55, 0.15 ) ), boisL = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ) * mix( 1.0, boisV, uBoisC.x );
{
  vec3 teinte = uBoisT * mix( vec3( 1.1, 0.98, 0.8 ), vec3( 0.9, 1.0, 1.16 ), fract( vMad * 7.3 ) );   // madrier roux, ou grisé
  float ton = mix( 1.0, 0.55 + 0.8 * fract( vMad * 13.7 ), 0.6 * uBoisC.x );
  diffuseColor.rgb = mix( diffuseColor.rgb * boisV, teinte * boisL / 0.17, uBoisA.x ) * uBoisA.y * ton;
  vec2 q = mat2( 0.83, 0.557, -0.557, 0.83 ) * vBois.xz;
  float px = length( fwidth( vBois.xz ) ), fl = clamp( 0.04 + px * 14.0, 0.04, 0.3 );
  vec4 b0 = texture( uBoisB, vec3( q * 0.31, 0.2 ) ), b1 = texture( uBoisB, vec3( q.yx * 0.97, 0.45 ) ), b2 = texture( uBoisB, vec3( q * 3.3, 0.7 ) ), b3 = texture( uBoisB, vec3( q.yx * 11.7, 0.1 ) ), b4 = texture( uBoisB, vec3( q * 31.0, 0.6 ) );
  vec2 bF = uBoisF > 0.5 ? vBois.zx : vBois.xz;   // travers, puis fil du bois
  vec4 l0 = texture( uBoisB, vec3( bF.x * 2.1, bF.y * 0.43, vMad ) ), l1 = texture( uBoisB, vec3( bF.x * 9.0, bF.y * 1.1, vMad * 3.7 ) );   // étiré dans le fil
  float fin = b3.a * 0.5 + b4.a * 0.5; boisG = fin;
  // Passage des bottes : brun tassé, arrêté par le grain.
  boisSale = uBoisA.z * boisS( 0.53, 0.09 + fl * 0.5, b0.g * 0.35 + b1.r * 0.3 + b2.b * 0.15 + fin * 0.2 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uBoisS * ( 0.5 + 0.35 * boisL / 0.17 + 0.3 * fin ), clamp( boisSale, 0.0, 0.85 ) );
  // Miettes de boue ocre écrasées, groupées.
  float mi = uBoisC.z * boisS( 0.68 - 0.1 * ( b0.b + b1.g ), 0.02 + fl * 0.4, b3.b * 0.38 + b2.r * 0.2 + b4.a * 0.42 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uBoisO * ( 0.55 + 0.75 * fin ), clamp( mi, 0.0, 0.8 ) );
  // Bois mouillé : plages propres à chaque madrier, étirées dans le fil, noircies ; huile et eau noire par-dessus.
  boisEau = uBoisA.w * boisS( 0.5, 0.05 + fl * 0.4, l0.r * 0.34 + b0.r * 0.22 + b1.a * 0.12 + l1.g * 0.2 + b2.g * 0.12 );
  float no = uBoisC.y * boisS( 0.655, 0.025 + fl * 0.4, b1.b * 0.3 + b0.a * 0.12 + b2.g * 0.34 + b3.a * 0.12 + l1.b * 0.12 );
  diffuseColor.rgb *= ( 1.0 - 0.5 * boisEau ) * ( 1.0 - 0.72 * no );
  boisEau = max( boisEau, 0.7 * no * step( 0.05, uBoisA.w ) );
}`;
// Le ciel du studio, en vue rasante, blanchissait le bois mouillé : son reflet reste, borné, et rompu par le grain.
const BOIS_REFLET = /* glsl */`#include <lights_fragment_end>
{
  vec3 bR = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float bM = max( bR.r, max( bR.g, bR.b ) ), bP = mix( 0.012, 0.06 + 0.3 * boisG * boisG, boisEau );
  float bK = bM > bP * 0.5 ? ( bP * 0.5 + bP * 0.5 * ( 1.0 - exp( ( bP * 0.5 - bM ) / ( bP * 0.5 ) ) ) ) / bM : 1.0;
  reflectedLight.directSpecular *= bK; reflectedLight.indirectSpecular *= bK;
}`;
