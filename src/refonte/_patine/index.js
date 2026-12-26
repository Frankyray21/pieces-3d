// Patine des cinq foreuses (BTI LP12, Cubex 6200 et 5200, unités 2819 et 2500), à la place de src/viewer/usure.js : laque
// encore vive, poussière sur les dessus et dans les creux, coulures sous ce qui dépasse, arêtes usées par bouts, bas sali,
// boue des chenilles, gras des glissières. shader.js : l'aspect ; volume.js : creux, pieds, coulures, huile ; aretes.js : arêtes.
//
//   patiner(racine, { cle, etat, gras, boue, … })   racine posée au sol à y = 0 dans son repère ;
//   avecPatine(builder, reglages)                   même chose à la fin d'un builder de vue d'ensemble.
// Une pièce peut porter son propre réglage, hérité par tout ce qu'elle contient : userData.patine = { gras, boue } (0 à 1).
// cle : nom de la vue (ses matériaux et son volume sont gardés et resservent à l'ouverture suivante).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { VERT_PARS, VERT, FRAG_PARS, FRAG, METAL, VERNIS, REFLETS } from './shader.js';
import { bruit, Volume } from './volume.js';
import { cuireAretes } from './aretes.js';

/** États de départ : poussiere, bas (m : hauteur des éclaboussures), coulures, aretes, rouille, lustre, ton des dépôts, voile
 * des faces debout, huile des raccords, charge des dessus, frottements de manutention, blanchi (peinture crayeuse), mouille
 * (acier rouillé sous l'eau), brillant (inégalité du lustre), frottees (arêtes éclaircies). Réglage d'une vue seulement :
 * hauts = [y de départ, y plein, force, x de départ], boue séchée des hauteurs ; masquer = noms de matières à ne plus montrer.
 * Facultatifs, par matière ou pour la vue (rien par défaut) : rives (0 à 1, la poussière des plats va aux bords, aux boulons et aux
 * joints), peints + teinte (part des boulons repeints et couleur 0xrrggbb), gravier
 * (0 à 1, croûte épaisse de roc broyé et miettes sur les plats). */
export const ETATS = {
  neuve: { poussiere: 0.62, bas: 0.45, coulures: 0.4, aretes: 0, rouille: 0, lustre: 1, ton: 1, pneu: 0.5, voile: 0.14, huile: 0.75, charge: 1, frottements: 0.85, guide: 0.9, blanchi: 0, mouille: 0, brillant: 0.9, frottees: 1.2 },
  service: { poussiere: 0.85, bas: 0.8, coulures: 0.85, aretes: 0.8, rouille: 0.12, lustre: 0.75, ton: 1, pneu: 1, voile: 0.08, huile: 1.15, charge: 1.25, frottements: 0.8, guide: 0.9, blanchi: 0, mouille: 0, brillant: 0.7, frottees: 0.6 },
};
// Assemblages des Cubex : gras des mâts, tables, chariot, vérins et tête ; boue des chenilles.
const GRAS = { F14: 0.45, F15: 0.6, F16: 0.6, F17: 0.45, F18: 0.4, F07: 0.3 };
const BOUE = { F05: 0.7, F06: 1 };
const GOMME = /^(rubber|hose|plastic|cream|urethane|braid|caoutchouc|spirale|plastique|boyau|gaine|cable)/i;
const BOYAU = /hose|boyau|braid|gaine|spirale|tresse/i;
const CHENILLE = /chenille/i, GUIDE = /^(acierGuide|acier-gras|rail4845)$/;

function typeDe(m) {
  if (!m?.isMeshStandardMaterial || m.map || m.transparent || m.wireframe || m.userData.patine) return -1;
  if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0 && !GUIDE.test(m.name)) return -1;
  const f = m.userData.fin, n = m.name;
  if (n === 'pneu') return 3;
  if (CHENILLE.test(n)) return 4;
  if (n === 'chrome' || f === 'chrome') return 5;
  if (GOMME.test(n) || f === 'rubber' || f === 'plastic') return 2;
  if (typeof f === 'object' && f?.grain) return 2;
  return m.metalness >= 0.4 ? 1 : 0;
}

/** Ajoute la patine au programme d'un matériau, et à ceux que materials.js en tire (survol, sélection, coupe). */
function brancher(m, u) {
  let dessous = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => !!m.userData.fin;   // fantôme : ni relief ni patine
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, enumerable: true, set: (f) => { dessous = f; }, get: () => (s, r) => {
    dessous.call(m, s, r);
    if (!actif()) return;
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_PARS).replace('#include <metalnessmap_fragment>', `${FRAG}\n${METAL}`).replace('#include <lights_physical_fragment>', VERNIS).replace('#include <lights_fragment_end>', REFLETS);
  } });
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, enumerable: true, set: (f) => { cle = f; }, get: () => () => (actif() ? `${cle.call(m)}|patine` : cle.call(m)) });
  const cloner = m.clone;
  Object.defineProperty(m, 'clone', { configurable: true, enumerable: false, value: () => { const c = cloner.call(m); brancher(c, u); return c; } });
  return m;
}

/** Mesures de la dernière cuisson (contrôle). */
export let dernier = null;
const SIGNES = new WeakMap();
/** Signature d'une matière : deux copies identiques (certaines sont recréées à chaque construction) n'en donnent qu'une. */
function signe(m) {
  let s = SIGNES.get(m);
  if (!s) {
    s = [m.type, m.name, m.color.getHex(), m.roughness, m.metalness, m.clearcoat, m.side, m.vertexColors, m.flatShading, m.polygonOffset, m.normalMap?.uuid, m.bumpMap?.uuid, m.alphaMap?.uuid, m.roughnessMap?.uuid, JSON.stringify(m.userData.fin)].join('|');
    SIGNES.set(m, s);
  }
  return s;
}
const VUES = new Map();   // cle → { matieres, communs }
function variante(vue, base, type, R) {
  const cle = `${signe(base)}|${type}`;
  let v = vue.matieres.get(cle);
  if (v) return v;
  v = base.clone();
  v.name = base.name;
  const f = base.userData.fin, objet = f && typeof f === 'object';
  let nom = typeof f === 'string' ? f : type === 0 ? 'paint' : type === 1 || type >= 4 ? 'machined' : 'rubber';
  if (nom === 'paintRust') nom = 'paint';
  // La finition garde son relief ; ses marbrures, sa craie et sa rouille passent la main.
  const fin = { ...(objet ? f : {}), rust: 0, craie: 0 };
  if (type === 0) Object.assign(fin, { tint: 0.03, large: 0.05, rough: 0.12, fine: 0.012 });
  withFinish(v, nom, fin);
  const rouille = Math.min(1, R.rouille + (objet && f.rust ? f.rust * 0.9 : 0)), noirci = base.roughness > 0.7;
  if (type === 0 && v.isMeshPhysicalMaterial) {   // laque : le vernis d'origine revient, moins sur une peinture dite mate
    v.clearcoat = Math.max(v.clearcoat, noirci ? 0.3 : 0.85); v.clearcoatRoughness = Math.min(v.clearcoatRoughness, noirci ? 0.4 : 0.12);
    v.specularIntensity = 0.45;   // reflet net du vernis, sans le halo blanc de la couche de fond (il rosissait le rouge)
  }
  const P = R.matieres?.[base.name] || {};   // réglage d'une matière : ceux des ETATS, plus couleur, metal, rugosite, lisse (axe Y)
  if (P.couleur != null) v.color.setHex(P.couleur);
  v.metalness = P.metal ?? v.metalness; v.roughness = P.rugosite ?? v.roughness;
  const r = { ...R, rouille, ...P };
  v.userData.patine = true; v.userData.usee = true;   // usee : usure.js n'y repasse pas
  brancher(v, {
    ...vue.communs,
    uPatN: { value: new THREE.Vector2(r.nappes ?? 1, r.gicle ?? 1) },   // facultatifs : nappes 0 = poussière en voile égal, sans plages ; gicle 0 = bas sali en dégradé, sans éclaboussures
    uPatA: { value: new THREE.Vector4(type, type === 3 ? r.pneu : r.poussiere, type === 3 ? r.pneu : r.bas, r.coulures) },
    uPatC: { value: new THREE.Vector4(r.voile, r.huile, r.charge, r.frottements) },
    uPatD: { value: new THREE.Vector4(r.blanchi, r.mouille, r.brillant, r.frottees) },
    uPatB: { value: new THREE.Vector4(r.aretes, r.rouille, r.lustre * (noirci ? 0.6 : 1), r.ton) },
    uPatE: { value: new THREE.Vector4(r.rives || 0, r.peints || 0, r.gravier || 0, 0) }, uPatF: { value: new THREE.Color(r.teinte ?? 0x000000) },
  });
  vue.matieres.set(cle, v); ORIGINE.set(v, base);
  return v;
}

const ORIGINE = new WeakMap();   // matériau patiné → matériau de départ (objets gardés d'une vue à l'autre)
const partage = (g) => {   // même géométrie ailleurs dans la machine : mêmes tampons, place au repos à part
  const c = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) if (n !== 'aPat') c.setAttribute(n, a);
  c.index = g.index; c.groups = g.groups; c.boundingBox = g.boundingBox; c.boundingSphere = g.boundingSphere; c.userData = g.userData; c.name = g.name;
  if (g.parameters) c.parameters = g.parameters;
  return c;
};

const lim = (x) => (x <= 0 ? 0 : x >= 1 ? 65535 : x * 65535 + 0.5);
/** Sommets dans le repère de la machine (W, mètres) et place au repos (w, 0 à 65535). À part : bien plus vite compilé. */
function placer(a, n, e, min, taille, W, w, code) {
  const e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], e12 = e[12], e13 = e[13], e14 = e[14];
  const kx = 65535 / taille.x, ky = 65535 / taille.y, kz = 65535 / taille.z, mx = min.x, my = min.y, mz = min.z;
  for (let v = 0, i = 0, q = 0; v < n; v++, i += 3, q += 4) {
    const x = a[i], y = a[i + 1], z = a[i + 2], X = e0 * x + e4 * y + e8 * z + e12, Y = e1 * x + e5 * y + e9 * z + e13, Z = e2 * x + e6 * y + e10 * z + e14;
    W[i] = X; W[i + 1] = Y; W[i + 2] = Z;
    if (w) { w[q] = Math.max(0, (X - mx) * kx); w[q + 1] = Math.max(0, (Y - my) * ky); w[q + 2] = Math.max(0, (Z - mz) * kz); w[q + 3] = code; }
  }
}

/** Patine une machine entière. Retourne { maillages, ms }. */
export function patiner(racine, reglages = {}) {
  const t0 = performance.now(), R = { ...ETATS[reglages.etat || 'neuve'], ...reglages }, cle = reglages.cle || racine.name;
  racine.updateMatrixWorld(true);
  const inv = racine.matrixWorld.clone().invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
  const liste = [], boite = new THREE.Box3(), b = new THREE.Box3();
  const visiter = (o, gras, boue) => {
    const id = o.userData.assemblyId || (o.userData.isAssembly ? o.name : null), p = o.userData.patine, repere = o.parent === racine ? o.userData.partRef : null;
    if (id in GRAS) gras = GRAS[id];
    if (id in BOUE) boue = BOUE[id];
    if (repere != null && R.gras?.[repere] != null) gras = R.gras[repere];
    if (p) { gras = p.gras ?? gras; boue = p.boue ?? boue; }
    if (o.isMesh && !o.isSkinnedMesh && !o.userData.isEdges && o.geometry.attributes.position?.array) {
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (o.isInstancedMesh) o.computeBoundingBox();
      b.copy(o.isInstancedMesh ? o.boundingBox : g.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
      boite.union(b);
      liste.push([o, gras, boue]);
    }
    for (const e of o.children) visiter(e, gras, boue);
  };
  visiter(racine, 0, 0);
  const vol = new Volume(boite), min = boite.min.clone(), taille = boite.getSize(new THREE.Vector3());
  let vue = VUES.get(cle);
  if (!vue) VUES.set(cle, (vue = { matieres: new Map(), communs: { uPatMin: { value: min }, uPatTaille: { value: taille }, uPatVMin: { value: new THREE.Vector3() }, uPatVInv: { value: new THREE.Vector3() }, uPatBruit: { value: bruit() }, uPatVol: { value: null }, uPatH: { value: new THREE.Vector4(...(R.hauts || [0, 1, 0, 0])) } } }));
  const U = vue.communs;
  U.uPatMin.value.copy(min); U.uPatTaille.value.copy(taille);
  U.uPatVMin.value.copy(vol.min); U.uPatVInv.value.set(1 / (vol.nx * vol.pas), 1 / (vol.ny * vol.pas), 1 / (vol.nz * vol.pas));

  let W = new Float32Array(1 << 16), nb = 0;
  for (const [o, gras, boue] of liste) {
    const mats = [].concat(o.material).map((m) => ORIGINE.get(m) || m), types = mats.map(typeDe), traite = types.some((t) => t >= 0);
    let g = o.geometry;
    const pos = g.attributes.position;
    if (R.masquer?.includes(mats[0].name)) { o.visible = false; continue; }
    if (!traite && mats.every((m) => m.transparent)) continue;
    // Marques du volume : 2 = boyau ; 4 = petite pièce de métal (boulon, raccord).
    const metal = types.some((t) => t === 1), dia = g.boundingBox.min.distanceTo(g.boundingBox.max);
    vol.marque = mats.some((m) => BOYAU.test(m.name)) ? 2 : metal && dia < 0.16 ? 4 : 0;
    const P = R.matieres?.[mats[0].name];
    if (P?.lisse && !g.userData.lisse && g.attributes.normal) {   // fines stries tournées : au loin, elles se rangeaient en anneaux réguliers
      const N = g.attributes.normal; g.userData.lisse = true;
      for (let v = 0; v < N.count; v++) { const x = N.getX(v), z = N.getZ(v), l = Math.hypot(x, z); if (l > 0.7) N.setXYZ(v, x / l, 0, z / l); }
    }
    const e = M.multiplyMatrices(inv, o.matrixWorld).elements;
    const code = Math.round(Math.min(1, mats.some((m) => GUIDE.test(m.name)) ? R.guide : gras) * 15) + 16 * Math.round(Math.min(1, Math.max(boue, types.includes(4) ? 0.8 : 0)) * 15);
    if (o.isInstancedMesh) {
      const n = pos.count, pas = Math.max(1, Math.ceil(n / 60)), a = pos.array, w = new Uint16Array(n * 4).fill(code * 257);
      for (let k = 0; k < o.count; k++) {
        I.fromArray(o.instanceMatrix.array, k * 16).premultiply(M); const f = I.elements;
        for (let v = 0; v < n; v += pas) { const x = a[v * 3], y = a[v * 3 + 1], z = a[v * 3 + 2]; vol.point(f[0] * x + f[4] * y + f[8] * z + f[12], f[1] * x + f[5] * y + f[9] * z + f[13], f[2] * x + f[6] * y + f[10] * z + f[14]); }
      }
      if (types.includes(4) && !g.index) cuireAretes(g);
      if (traite) g.setAttribute('aPat', new THREE.BufferAttribute(w, 4, true));
    } else {
      const aretes = traite && !g.attributes.aPatA && (types.includes(4) || ((R.aretes > 0 || R.frottees > 0) && types.includes(0) && pos.count < 90000)) && dia > (R.aretes > 0 ? 0.12 : 0.3);
      if (traite && g.attributes.aPat) g = o.geometry = partage(g);
      if (aretes) { if (g.index) g = o.geometry = g.toNonIndexed(); cuireAretes(g); }
      const a = g.attributes.position.array, n = g.attributes.position.count, w = traite ? new Uint16Array(n * 4) : null;
      if (W.length < n * 3) W = new Float32Array(n * 3 * 1.5 | 0);
      const pneu = types.includes(3), cw = code * 257;
      let rmax = 0, axe = 1;
      if (pneu) {   // axe de la roue : la plus petite dimension du pneu
        const s = g.boundingBox.getSize(new THREE.Vector3()).toArray(); axe = s.indexOf(Math.min(...s));
        for (let v = 0; v < n; v++) { const r = Math.hypot(a[v * 3 + (axe + 1) % 3], a[v * 3 + (axe + 2) % 3]); if (r > rmax) rmax = r; }
      }
      placer(a, n, e, min, taille, W, w, cw);
      if (pneu && w) for (let v = 0, i = 0; v < n; v++, i += 3) w[v * 4 + 3] = lim((rmax - Math.hypot(a[i + (axe + 1) % 3], a[i + (axe + 2) % 3])) / 0.12);
      const ix = g.index?.array, nt = (ix ? ix.length : n) / 3;
      vol.semer(W, ix, nt);
      if (w) g.setAttribute('aPat', new THREE.BufferAttribute(w, 4, true));
    }
    if (!traite) continue;
    const neufs = mats.map((m, i) => (types[i] < 0 ? m : variante(vue, m, types[i], R)));
    o.material = Array.isArray(o.material) ? neufs : neufs[0];
    if (o.userData.baseMaterial) o.userData.baseMaterial = o.material;
    nb++;
  }
  U.uPatVol.value?.dispose();
  U.uPatVol.value = vol.texture();
  return (dernier = { maillages: nb, matieres: vue.matieres.size, ms: Math.round(performance.now() - t0) });
}

/** Builder d'une vue d'ensemble, patiné une fois construit. */
export const avecPatine = (builder, reglages) => (api, opts) => {
  const r = builder(api, opts), t = api.add(new THREE.Group()), racine = t.parent;
  racine.remove(t);
  patiner(racine, reglages);
  return r;
};
