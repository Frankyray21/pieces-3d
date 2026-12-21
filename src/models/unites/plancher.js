// Plancher de planches sous une unité réelle du registre (docs/registre.md).
//
// Les foreuses au diamant du registre sont photographiées sur le plancher de leur place de travail : planches 3 × 8
// brutes posées sur des madriers 6 × 6 (procédure PRO-DD-ST-003, modèle « plancher-dd »). Ce plancher ne figure pas
// au manuel de la machine : il est montré parce qu'il porte la machine sur ses photos (le pied du mât d'une foreuse
// inclinée vers le bas descend plus bas que le traîneau, au bord du plancher). Rien d'autre de la place de travail
// n'est repris ici : ni garde-corps, ni marches, ni galerie, ni matériel posé sur le plancher.
//
// Aspect d'après les photos des unités : planches de longueurs courantes, bout à bout sur un madrier, joints décalés
// d'un rang à l'autre ; largeurs, jours et hauteurs un peu inégaux ; bois mouillé et boueux, brun à brun orangé, usé
// pâle aux passages ; joints bouchés par la boue. Planches et madriers : un seul maillage chacun.
//
// Ce dossier « unites » n'est pas un équipement (pas d'index.js) : il ne contient que des assistants communs aux
// unités réelles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';

const IN = 0.0254;
/** Planche 3 × 8 brute (épaisseur, largeur), madrier 6 × 6 brut et entraxe des madriers (environ 32 po), en mètres. */
export const PLANCHE = { ep: 3 * IN, larg: 8 * IN };
export const MADRIER = 6 * IN;
export const ENTRAXE = 32 * IN;

const hache = (a, b = 0, c = 0) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };

// Texture : 8 bandes de planche (veines étirées, nœuds, taches de boue, usure), chacune longue de LT mètres.
const BANDES = 8, LT = 2.6;
let BOIS = null;
function matiereBois() {
  if (BOIS) return BOIS;
  BOIS = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  BOIS.name = 'planches-usees';
  if (typeof document === 'undefined') { BOIS.color.setHex(0x7a5f42); return BOIS; }
  const W = 2048, H = 1024, h = H / BANDES;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  let g = 1;
  const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) & 0x7fffffff; return g / 0x7fffffff; };
  // Tache douce, répétée aux deux bouts de la bande (la texture boucle dans la longueur).
  const tache = (x, y, rx, ry, coul, a) => {
    for (const d of [-W, 0, W]) {
      if (x + d + rx < 0 || x + d - rx > W) continue;
      c.save(); c.translate(x + d, y); c.scale(rx, ry);
      const q = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      q.addColorStop(0, `rgba(${coul},${a})`); q.addColorStop(0.6, `rgba(${coul},${a * 0.6})`); q.addColorStop(1, `rgba(${coul},0)`);
      c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, 6.2832); c.fill(); c.restore();
    }
  };
  for (let b = 0; b < BANDES; b++) {
    const y0 = b * h;
    c.save();
    c.beginPath(); c.rect(0, y0, W, h); c.clip();
    c.fillStyle = ['#7a6148', '#6f5842', '#80684d', '#6a5440', '#775f49', '#7d6143', '#6b5a49', '#745b43'][b];
    c.fillRect(0, y0, W, h);
    // Nœuds d'abord choisis : les veines les contournent.
    const noeuds = Array.from({ length: b % 3 }, () => [rnd() * W, y0 + h * (0.15 + 0.7 * rnd()), 7 + 7 * rnd()]);
    for (let k = 0; k < 74; k++) {
      const y = y0 + ((k + rnd() * 0.8) / 74) * h, p1 = rnd() * 6.28, p2 = rnd() * 6.28, am = 1.5 + 3 * rnd();
      const somb = rnd() < 0.62;
      c.strokeStyle = somb ? `rgba(48,29,15,${0.05 + 0.2 * rnd()})` : `rgba(176,148,112,${0.05 + 0.12 * rnd()})`;
      c.lineWidth = 0.6 + 1.5 * rnd();
      c.beginPath();
      for (let x = 0; x <= W; x += 16) {
        let yy = y + am * Math.sin((x / W) * 6.2832 + p1) + 0.8 * Math.sin((x / W) * 6.2832 * 3 + p2);
        for (const [nx, ny, nr] of noeuds) { const e = Math.exp(-(((x - nx) / (nr * 4.5)) ** 2)); yy += e * Math.sign(yy - ny || 1) * nr * 1.1 * Math.exp(-Math.abs(yy - ny) / (nr * 2.2)); }
        if (x) c.lineTo(x, yy); else c.moveTo(x, yy);
      }
      c.stroke();
    }
    for (const [nx, ny, nr] of noeuds) { tache(nx, ny, nr * 1.4, nr, '45,28,17', 0.6); tache(nx, ny, nr * 0.6, nr * 0.45, '28,18,11', 0.6); }
    // Usure pâle et plages mouillées, larges et étirées ; boue séchée ; éclaboussures et gravillons.
    for (let k = 0; k < 7; k++) tache(rnd() * W, y0 + rnd() * h, 90 + 260 * rnd(), 14 + 40 * rnd(), '168,148,118', 0.12 + 0.2 * rnd());
    for (let k = 0; k < 12; k++) tache(rnd() * W, y0 + rnd() * h, 80 + 280 * rnd(), 18 + 50 * rnd(), '40,28,18', 0.16 + 0.26 * rnd());
    for (let k = 0; k < 44; k++) tache(rnd() * W, y0 + rnd() * h, 20 + 110 * rnd(), 5 + 18 * rnd(), rnd() < 0.5 ? '118,100,78' : '58,43,30', 0.18 + 0.34 * rnd());
    for (let k = 0; k < 420; k++) { c.fillStyle = rnd() < 0.6 ? `rgba(35,22,13,${0.25 + 0.4 * rnd()})` : `rgba(168,142,104,${0.2 + 0.35 * rnd()})`; const q = 1 + 2.6 * rnd() * rnd(); c.fillRect(rnd() * W, y0 + rnd() * h, q * 1.6, q); }
    // Gerces : fentes fines dans le fil.
    for (let k = 0; k < 7; k++) { const x = rnd() * W, y = y0 + rnd() * h, l = 60 + 260 * rnd(); c.strokeStyle = 'rgba(22,13,8,0.6)'; c.lineWidth = 1 + rnd(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 4 * (rnd() - 0.5), x + l, y + 5 * (rnd() - 0.5)); c.stroke(); }
    // Rives salies.
    for (const [ya, yb] of [[y0, y0 + 12], [y0 + h, y0 + h - 12]]) { const q = c.createLinearGradient(0, ya, 0, yb); q.addColorStop(0, 'rgba(28,17,10,0.6)'); q.addColorStop(1, 'rgba(28,17,10,0)'); c.fillStyle = q; c.fillRect(0, Math.min(ya, yb), W, 12); }
    c.restore();
  }
  // Voile de boue séchée sur le tout : bois terni, taches moins tranchées (sinon l'ensemble fait parquet verni).
  c.fillStyle = 'rgba(98,88,76,0.36)'; c.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  BOIS.map = t;
  return withFinish(BOIS, 'wood', { grain: 0, tint: 0.16 });
}

/**
 * Pièce de bois chanfreinée : géométrie dans le repère (u, y, v), longueur selon v. Coordonnées de texture d'une bande
 * de la texture, teinte par sommet, bois de bout plus foncé.
 */
function piece(S, u, v, y, larg, ep, long, graine) {
  const g = S.box(larg, ep, long, 'wood', { r: 0.004 }).geometry.clone();
  const G = g.index ? g.toNonIndexed() : g;
  Object.keys(G.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal') G.deleteAttribute(k); });
  const p = G.attributes.position, N = G.attributes.normal;
  const uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3);
  const b = Math.floor(hache(graine, 1) * BANDES), d0 = hache(graine, 2), sens = hache(graine, 3) < 0.5 ? 1 : -1;
  const ton = 0.8 + 0.3 * hache(graine, 4), chaud = 0.96 + 0.1 * hache(graine, 5);
  for (let k = 0; k < p.count; k++) {
    const cote = Math.abs(N.getX(k)) > 0.7, bout = Math.abs(N.getZ(k)) > 0.7;
    const tv = cote ? 0.5 + (p.getY(k) / ep) * 0.4 : 0.5 + (p.getX(k) / larg) * 0.96;
    uv[k * 2] = d0 + (sens * (p.getZ(k) + (bout ? p.getY(k) * 0.3 : 0))) / LT;
    uv[k * 2 + 1] = 1 - (b + Math.min(0.985, Math.max(0.015, tv))) / BANDES;
    const f = ton * (bout ? 0.6 : cote ? 0.8 : 1);
    col.set([f * chaud, f, f * (2 - chaud) * 0.98], k * 3);
  }
  G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  G.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return G.translate(u, y, v);
}

/**
 * Plancher rectangulaire, dessus des planches à y = 0 (les patins de la machine y reposent).
 * @param S formes de l'API des builders (api.S)
 * @param o.x0 o.x1 o.z0 o.z1 emprise, en mètres, dans le repère de la vue
 * @param o.planches 'z' (par défaut) : planches allongées selon Z, madriers selon X ; 'x' : l'inverse
 * @param o.jour jour moyen laissé entre deux planches (5 mm par défaut)
 * @returns groupe à poser tel quel (api.part ou add) ; userData.dessous : hauteur du dessous des madriers (négative)
 */
export function plancherUnite(S, { x0, x1, z0, z1, planches = 'z', jour = 0.005 }) {
  const g = S.group();
  // u : direction où les planches se suivent ; v : longueur des planches.
  const [u0, u1, v0, v1] = planches === 'z' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const n = Math.max(1, Math.round((u1 - u0) / PLANCHE.larg)), pas = (u1 - u0) / n;
  const m = Math.max(2, Math.round((v1 - v0 - MADRIER) / ENTRAXE) + 1);
  const vm = Array.from({ length: m }, (_, k) => v0 + MADRIER / 2 + (k * (v1 - v0 - MADRIER)) / (m - 1));
  // Rives des rangs : planches de 7 3/4 à 8 1/4 po (sciage brut).
  const rive = Array.from({ length: n + 1 }, (_, i) => u0 + i * pas + (i && i < n ? (hache(i, 7) - 0.5) * 0.012 : 0));
  const haut = [], bas = [];
  for (let i = 0; i < n; i++) {
    // Coupes sur un madrier : planches de 3 à 5 entraxes (8 à 13 pi), départ décalé d'un rang à l'autre.
    const coupes = [v0];
    let k = 1 + ((i * 2 + Math.floor(hache(i, 8) * 2)) % 5);
    while (k < m - 1) { if (k > 0) coupes.push(vm[k]); k += 3 + Math.floor(hache(i, k, 9) * 3); }
    coupes.push(v1);
    for (let j = 1; j < coupes.length; j++) {
      const graine = i * 13 + j, ju = jour * (0.5 + hache(graine, 11));
      const a = coupes[j - 1] + (j > 1 ? 0.002 : hache(graine, 12) * 0.012), b = coupes[j] - (j < coupes.length - 1 ? 0.002 : hache(graine, 13) * 0.012);
      // Dessus à y = 0 au plus haut : bois plus ou moins usé (3 mm au plus).
      haut.push(piece(S, (rive[i] + rive[i + 1]) / 2, (a + b) / 2, -PLANCHE.ep / 2 - 0.003 * hache(graine, 14), rive[i + 1] - rive[i] - ju, PLANCHE.ep, b - a, graine));
    }
  }
  const fini = (geos) => {
    const geo = mergeGeometries(geos, false);
    if (planches !== 'z') geo.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    return geo;
  };
  // Madriers : pièces allongées selon u (repère de piece tourné d'un quart de tour).
  vm.forEach((v, k) => {
    const q = piece(S, 0, 0, 0, MADRIER, MADRIER, u1 - u0, 900 + k);
    q.rotateY(Math.PI / 2).translate((u0 + u1) / 2, -PLANCHE.ep - MADRIER / 2, v);
    bas.push(q);
  });
  const boue = S.box(u1 - u0 - 0.04, 0.002, v1 - v0 - 0.04, 'black').geometry.clone().translate((u0 + u1) / 2, -0.03, (v0 + v1) / 2);
  for (const [geos, mat] of [[haut, matiereBois()], [bas, matiereBois()], [[boue], matiereBoue()]]) {
    const o = new THREE.Mesh(fini(geos), mat);
    g.add(o);
  }
  if (planches !== 'z') {
    // Repère (u, v) = (z, x) : la rotation d'un quart de tour donne x = v, z = −u ; les planches sont symétriques, on
    // replace le plancher sur son emprise.
    g.children.forEach((o) => o.geometry.translate(0, 0, u0 + u1));
  }
  g.children[2].userData.noEdges = true;
  g.userData.dessous = -PLANCHE.ep - MADRIER;
  return g;
}

// Boue tassée dans les joints des planches (photos) : on ne voit pas le jour au travers. Matière sans éclairage (fond de
// joint à l'ombre), repoussée derrière les planches pour ne jamais percer en vue rasante.
let BOUE = null;
function matiereBoue() {
  BOUE ??= Object.assign(new THREE.MeshBasicMaterial({ color: 0x120c08, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 }), { name: 'boue-joints' });
  return BOUE;
}
