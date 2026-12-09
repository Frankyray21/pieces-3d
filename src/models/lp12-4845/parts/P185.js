// P185 — Autocollants 628-2448 « Decals Installation » (manuel 2011076, pages 160 et 161).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, z vers la droite). Chaque autocollant est une plaque mince (0,5 mm) posée à sa place, d'après les trois
// vues de la page 160 (vue de dessus : haut de la page = gauche de la machine ; vue de côté droite ; vue arrière)
// ramenées aux cotes de la machine (P028 AR, P047 capots, P055 cabine et console, P003 cadre avant), et d'après
// les photos quand l'autocollant y est lisible (filtre de pression hydraulique sur le capot droit, filtre de
// retour sur le caisson droit, extinction d'incendie et manomètre principal sur la console, avertissements
// d'articulation, carburant).
// Dessins : ceux de decals.js quand ils existent (avertissement d'articulation, carburant, écusson) ; les autres
// sont dessinés ici sur une toile (fond, bandeau, pictogramme, texte). Dimensions estimées (étiquettes du
// commerce, 50 à 150 mm) ; bande réfléchissante 1013268 de 2 po de haut, 192 po au total (≈ 4,8 m) répartis
// comme sur le dessin (bas de la paroi arrière de la cabine, flanc droit de la plate-forme, caisson droit, coins
// des caissons). L'écusson « BTI » (20) est remplacé sur la MRI 4845 par l'écusson Machines Roger (photos).
// Une silhouette transparente de la carrosserie (hors liste) situe les autocollants.
import * as THREE from 'three';
import { inch, RAIL } from '../dim.js';
import { AR } from './P028.js';
import { CAB } from './P055.js';
import { CONSOLE } from './P057.js';
import { CAPOT } from './P047.js';
import { decal } from '../outils.js';

const POLICE = 'Arial, Helvetica, sans-serif';
const cache = new Map();

/** Texte centré ajusté à la largeur. */
function texte(c, t, x, y, px, maxW, couleur = '#111', poids = 700) {
  c.font = `${poids} ${px}px ${POLICE}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = couleur;
  const w = c.measureText(t).width;
  c.save();
  c.translate(x, y);
  if (w > maxW) c.scale(maxW / w, 1);
  c.fillText(t, 0, 0);
  c.restore();
}

/** Pictogrammes simples (traits noirs). */
const PICTOS = {
  filtre(c, x, y, s) { c.strokeRect(x - s * 0.3, y - s * 0.45, s * 0.6, s * 0.9); c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.2); c.lineTo(x + s * 0.3, y - s * 0.2); c.stroke(); c.beginPath(); c.arc(x, y + s * 0.15, s * 0.12, 0, Math.PI * 2); c.fill(); },
  goutte(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s * 0.45); c.quadraticCurveTo(x + s * 0.4, y + s * 0.1, x, y + s * 0.4); c.quadraticCurveTo(x - s * 0.4, y + s * 0.1, x, y - s * 0.45); c.fill(); },
  batterie(c, x, y, s) { c.strokeRect(x - s * 0.4, y - s * 0.25, s * 0.8, s * 0.55); c.fillRect(x - s * 0.3, y - s * 0.35, s * 0.12, s * 0.1); c.fillRect(x + s * 0.18, y - s * 0.35, s * 0.12, s * 0.1); },
  manometre(c, x, y, s) { c.beginPath(); c.arc(x, y, s * 0.4, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.25, y - s * 0.22); c.stroke(); },
  graisseur(c, x, y, s) { c.fillRect(x - s * 0.4, y - s * 0.1, s * 0.55, s * 0.2); c.fillRect(x + s * 0.15, y - s * 0.04, s * 0.3, s * 0.08); c.fillRect(x - s * 0.3, y + s * 0.1, s * 0.08, s * 0.3); },
  fleches(c, x, y, s) { c.beginPath(); c.moveTo(x - s * 0.45, y); c.lineTo(x - s * 0.15, y - s * 0.25); c.lineTo(x - s * 0.15, y + s * 0.25); c.fill(); c.beginPath(); c.moveTo(x + s * 0.45, y); c.lineTo(x + s * 0.15, y - s * 0.25); c.lineTo(x + s * 0.15, y + s * 0.25); c.fill(); },
  triangle(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s * 0.4); c.lineTo(x + s * 0.42, y + s * 0.35); c.lineTo(x - s * 0.42, y + s * 0.35); c.closePath(); c.stroke(); texte(c, '!', x, y + s * 0.08, s * 0.5, s, c.strokeStyle); },
  thermometre(c, x, y, s) { c.fillRect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.6); c.beginPath(); c.arc(x, y + s * 0.25, s * 0.14, 0, Math.PI * 2); c.fill(); },
};

/**
 * Étiquette : fond, bandeau de titre facultatif, pictogramme encadré à gauche, lignes de texte.
 * o = { fond, encre, bandeau, couleurBandeau, encreBandeau, picto, lignes, ratio }
 */
function dessinEtiquette(o) {
  const W = 400, H = Math.round(400 * (o.ratio ?? 0.5));
  return { px: [W, H], fond: o.fondNom ?? 'white', dessine(c) {
    c.fillStyle = o.fond ?? '#f2f2ee'; c.fillRect(0, 0, W, H);
    c.strokeStyle = o.encre ?? '#111'; c.fillStyle = o.encre ?? '#111'; c.lineWidth = 5;
    c.strokeRect(6, 6, W - 12, H - 12);
    let y0 = 10;
    if (o.bandeau) {
      const hb = H * 0.3;
      c.fillStyle = o.couleurBandeau ?? '#f08a1c'; c.fillRect(10, 10, W - 20, hb);
      texte(c, o.bandeau, W / 2, 10 + hb / 2, hb * 0.62, W - 50, o.encreBandeau ?? '#111', 900);
      y0 = 10 + hb;
    }
    let x0 = 16;
    if (o.picto) {
      const s = Math.min(H - y0 - 20, 120);
      c.strokeStyle = o.encre ?? '#111'; c.fillStyle = o.encre ?? '#111'; c.lineWidth = 6;
      c.strokeRect(x0 + 4, y0 + 8, s, s);
      PICTOS[o.picto](c, x0 + 4 + s / 2, y0 + 8 + s / 2, s * 0.8);
      x0 += s + 14;
    }
    const lignes = o.lignes ?? [];
    const hl = (H - y0 - 16) / Math.max(1, lignes.length);
    lignes.forEach((t, i) => texte(c, t, (x0 + W - 12) / 2, y0 + 8 + hl * (i + 0.5), Math.min(hl * 0.62, 46), W - x0 - 20, o.encre ?? '#111', i === 0 ? 800 : 600));
  } };
}

const ETIQ = {
  avertissement: dessinEtiquette({ bandeau: 'WARNING', lignes: ['READ OPERATOR\'S MANUAL', 'BEFORE OPERATING', 'THIS MACHINE'], ratio: 0.7 }),
  direction: dessinEtiquette({ picto: 'fleches', lignes: ['STEER', 'LEFT  ·  RIGHT'], ratio: 0.45 }),
  manometre: dessinEtiquette({ picto: 'manometre', lignes: ['MAIN', 'HYDRAULIC', 'PRESSURE'], ratio: 0.55 }),
  batterie: dessinEtiquette({ picto: 'batterie', lignes: ['BATTERY', 'DISCONNECT'], ratio: 0.5 }),
  separateur: dessinEtiquette({ picto: 'goutte', lignes: ['DIESEL FUEL', 'WATER SEPARATOR', 'DRAIN DAILY'], ratio: 0.55 }),
  huile: dessinEtiquette({ picto: 'goutte', lignes: ['HYDRAULIC', 'OIL'], ratio: 0.5 }),
  graisse: dessinEtiquette({ picto: 'graisseur', lignes: ['GREASE PINS', 'WEEKLY'], ratio: 0.5 }),
  boucleFermee: dessinEtiquette({ picto: 'goutte', lignes: ['HYDRAULIC', 'CLOSED LOOP', 'TANK'], ratio: 0.55 }),
  filtrePression: dessinEtiquette({ picto: 'filtre', lignes: ['HYDRAULIC', 'PRESSURE', 'FILTER'], ratio: 1.3 }),
  incendie: dessinEtiquette({ fond: '#c8141c', fondNom: 'lampRed', encre: '#fff', picto: 'triangle', lignes: ['FIRE', 'SUPPRESSION', 'ACTUATOR'], ratio: 0.5 }),
  reservoir: dessinEtiquette({ picto: 'goutte', lignes: ['HYDRAULIC OIL', 'TANK', 'USE ISO 46'], ratio: 0.55 }),
  filtreRetour: dessinEtiquette({ picto: 'filtre', lignes: ['HYDRAULIC RETURN', 'FILTER', 'BYPASS 15 PSI (1 BAR)'], ratio: 0.5 }),
  refroidissement: dessinEtiquette({ picto: 'thermometre', lignes: ['ENGINE', 'COOLANT'], ratio: 0.5 }),
  vitesseFrein: dessinEtiquette({ lignes: ['SPEED & BRAKE', 'CONTROL', 'HI / LO   ·   PARK'], ratio: 0.55 }),
};

function materiau(nom) {
  if (cache.has(nom)) return cache.get(nom);
  const d = ETIQ[nom];
  const [W, H] = d.px;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  d.dessine(cv.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = `autocollant-${nom}`;
  cache.set(nom, m);
  return m;
}

/** Autocollant de ce lot : plaque mince face +Z, largeur w (hauteur selon le dessin). */
function etiquette(api, nom, w) {
  const d = ETIQ[nom];
  const h = (w * d.px[1]) / d.px[0];
  const support = api.S.box(w, h, 0.0005, d.fond === 'lampRed' ? 'lampRed' : 'white');
  if (typeof document === 'undefined') return support;
  const g = api.S.group(support);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.995, h * 0.995), materiau(nom));
  m.position.z = 0.0003;
  m.userData.decal = true;
  g.add(m);
  return g;
}

// Orientations : face de l'autocollant (+Z) tournée vers la normale donnée.
const FACE = { '+z': null, '-z': [0, Math.PI, 0], '+x': [0, Math.PI / 2, 0], '-x': [0, -Math.PI / 2, 0], '+y': [-Math.PI / 2, 0, 0], '+y-x': [-Math.PI / 2, 0, Math.PI / 2] };

export default function P185(api) {
  const { S } = api;
  const { at, group, box } = S;
  const I = inch;
  const { ZE, cab, capot, aile, caisson } = AR;
  const e = 0.0012; // décollement des surfaces
  const pose = (o, p, f) => at(group(o), p, typeof f === 'string' ? FACE[f] : f);

  // Surfaces de pose.
  const ys = aile.haut + e; // tablette des garde-boue
  const yc = caisson.haut + e; // couvercle du caisson gauche (P145, dessus à 1,23)
  const zD = 0.802 + e; // face extérieure du réservoir droit 628-3848 (P157)
  const xi = cab.x0 + CAB.tole + e; // paroi arrière, face intérieure
  const xcons = cab.x1 - CAB.tole - 0.084 - CONSOLE.L / 2, zNez = CAB.consoleZ + CONSOLE.nez + e;
  // Flancs en V du cadre avant (comme les marquages du repère 15 de P028).
  const av = Math.atan2(I(19.19 - 0.375 - 12.5), I(35));
  const flancV = (s, x, y, o) => {
    const z = s * (I(12.5) + (x - I(5)) * Math.tan(av) + I(0.375) + e);
    return pose(o, [x, y, z], [0, s > 0 ? -av : Math.PI + av, 0]);
  };

  // ------------------------------------------------------------ silhouette discrète de la carrosserie (hors liste)
  {
    const fantome = new THREE.MeshStandardMaterial({ color: 0x9a9ea4, transparent: true, opacity: 0.13, depthWrite: false, roughness: 0.8 });
    const g = group(
      box(cab.x1 - cab.x0, cab.haut - cab.sol, 2 * cab.z, fantome, { pos: [(cab.x0 + cab.x1) / 2, (cab.sol + cab.haut) / 2, 0] }),
      box(capot.x1 - capot.x0, capot.haut - aile.haut, 2 * CAPOT.ZB, fantome, { pos: [(capot.x0 + capot.x1) / 2, (capot.haut + aile.haut) / 2, 0] }),
      box(cab.x1 - (cab.x0 - 0.25), 0.12, 2.0, fantome, { pos: [(cab.x1 + cab.x0 - 0.25) / 2, 0.59, 0] }),
    );
    for (const s of [-1, 1]) {
      g.add(box(aile.x1 - aile.x0, aile.haut - 0.5, ZE - CAPOT.ZB, fantome, { pos: [(aile.x0 + aile.x1) / 2, (aile.haut + 0.5) / 2, s * (ZE + CAPOT.ZB) / 2] }));
      g.add(box(caisson.x1 - caisson.x0, caisson.haut - caisson.bas, ZE - 0.45, fantome, { pos: [(caisson.x0 + caisson.x1) / 2, (caisson.haut + caisson.bas) / 2, s * (ZE + 0.45) / 2] }));
      g.add(at(box(1.0, 0.45, 0.02, fantome), [0.45, RAIL - 0.22, s * (I(12.5) + (0.45 - I(5)) * Math.tan(av))], [0, s > 0 ? -av : av, 0]));
    }
    api.add(g);
  }

  // 1 — avertissement général (500-1467) : paroi arrière de la cabine, face intérieure, côté droit.
  api.part('1', pose(etiquette(api, 'avertissement', 0.12), [xi, 0.95, 0.2], '+x'), [0.25, 0, 0]);
  // 2 — direction (500-1179) : nez de la console, côté avant.
  api.part('2', pose(etiquette(api, 'direction', 0.09), [xcons + 0.2, cab.sol + 0.52, zNez], '+z'), [0, 0, 0.25]);
  // 3 — manomètre principal (500-1458) : nez de la console, sous les manomètres.
  api.part('3', pose(etiquette(api, 'manometre', 0.08), [xcons - 0.27, cab.sol + 0.52, zNez], '+z'), [0, 0, 0.25]);
  // 4 — coupe-batterie (500-1181) : couvercle du caisson gauche, à l'arrière.
  //     → recalé sur la face du coffre du capot de transmission gauche, au-dessus du coupe-batterie (ph26).
  api.part('4', pose(etiquette(api, 'batterie', 0.1), [-0.92, 1.47, -(CAPOT.trans.ZL + e)], '-z'), [0, 0, -0.25]);
  // 6 — séparateur d'eau du gazole (500-1441) : tablette du garde-boue gauche, côté cabine.
  api.part('6', pose(etiquette(api, 'separateur', 0.11), [-2.53, ys, -0.79], '+y'), [0, 0.25, 0]);
  // 7 — gazole (500-1184) : goulotte de remplissage à droite, devant la cabine (photo).
  //     → bout droit de la cuve P037 (z = 0,884), au-dessus de la goulotte, face vers la droite (ph05).
  api.part('7', pose(decal(api, 'diesel', 0.13), [-2.67, 1.28, 0.884 + e], '+z'), [0, 0, 0.25]);
  // 8 — huile hydraulique (500-1185) : face droite du caisson droit.
  api.part('8', pose(etiquette(api, 'huile', 0.1), [-0.76, 1.0, zD], '+z'), [0, 0, 0.25]);
  // 9 — graissage hebdomadaire des axes (500-1186, ×2) : flancs en V du cadre avant, sous l'avertissement.
  for (const s of [-1, 1]) api.part('9', flancV(s, 0.42, RAIL - 0.34, etiquette(api, 'graisse', 0.1)), [0, 0, s * 0.25]);
  // 10 — graissage hebdomadaire (500-1187) : couvercle du caisson gauche, près de l'articulation.
  api.part('10', pose(etiquette(api, 'graisse', 0.1), [-0.47, yc, -0.56], '+y'), [0, 0.25, 0]);
  // 11 — avertissement d'articulation (500-1188, ×4) : flancs en V du cadre avant et faces des deux caissons.
  for (const s of [-1, 1]) api.part('11', flancV(s, 0.4, RAIL - 0.23, decal(api, 'warning', 0.28)), [0, 0, s * 0.3]);
  api.part('11', pose(decal(api, 'warning', 0.15), [-0.62, 1.08, -(ZE + e)], '-z'), [0, 0, -0.3]);
  api.part('11', pose(decal(api, 'warning', 0.15), [-0.88, 0.7, zD], '+z'), [0, 0, 0.3]);
  // 12 — réservoir hydraulique en boucle fermée (500-1469) : couvercle du caisson gauche, bord extérieur.
  api.part('12', pose(etiquette(api, 'boucleFermee', 0.1), [-0.5, yc, -0.75], '+y'), [0, 0.25, 0]);
  // 13 — filtre de pression hydraulique (500-1468) : couvercle du caisson gauche, bord intérieur.
  api.part('13', pose(etiquette(api, 'filtrePression', 0.06), [-0.7, yc, -0.55], '+y'), [0, 0.25, 0]);
  // 14 — commande d'extinction (500-1225, ×2) : tablette gauche à l'avant du capot ; paroi arrière de la cabine.
  api.part('14', pose(etiquette(api, 'incendie', 0.1), [-1.3, ys, -0.72], '+y'), [0, 0.25, 0]);
  api.part('14', pose(etiquette(api, 'incendie', 0.1), [xi, 0.95, 0.42], '+x'), [0.25, 0, 0]);
  // 15 — réservoir d'huile hydraulique (500-1470) : tablette gauche, bord extérieur, à l'avant.
  api.part('15', pose(etiquette(api, 'reservoir', 0.11), [-1.45, ys, -0.9], '+y-x'), [0, 0.25, 0]);
  // 16 — filtre de pression hydraulique (500-1193) : flanc droit du capot, à l'avant de la fenêtre (photo).
  {
    const y = 1.76, psi = Math.asin((CAPOT.ZB - CAPOT.ZT) / Math.hypot(capot.haut - aile.haut, CAPOT.ZB - CAPOT.ZT));
    const z = CAPOT.ZB - (y - aile.haut) * Math.tan(psi) + I(3 / 32) + e;
    api.part('16', pose(etiquette(api, 'filtrePression', 0.075), [-1.23, y, z], [-psi, 0, 0]), [0, 0, 0.25]);
  }
  // 17 — filtre de retour (500-1194) : face droite du caisson droit (photo).
  api.part('17', pose(etiquette(api, 'filtreRetour', 0.13), [-0.9, 1.0, zD], '+z'), [0, 0, 0.25]);
  // 18 — liquide de refroidissement (500-1195) : dessus du capot moteur, devant le vase.
  api.part('18', pose(etiquette(api, 'refroidissement', 0.1), [-1.42, capot.haut + e, -0.33], '+y'), [0, 0.25, 0]);
  // 19 — plaque de numéro de série (500-0004) : cloison avant de la cabine, face intérieure.
  api.part('19', pose(S.nameplate(0.1, 0.065, { material: 'zinc' }), [cab.x1 - CAB.tole - e, cab.sol + 0.62, 0.38], '-x'), [-0.25, 0, 0]);
  // 20 — écusson (500-0929, ×2) : panneaux bas des flancs de la cabine (écusson Machines Roger sur la MRI 4845).
  for (const s of [-1, 1]) api.part('20', pose(decal(api, 'roger', 0.42), [-3.08, cab.sol + 0.55, s * (cab.z + e)], s > 0 ? '+z' : '-z'), [0, 0, s * 0.3]);
  // 21 — commande de vitesse et de frein (500-1471), « INSIDE » : face intérieure de la tôle avant du capot de
  //      transmission.
  api.part('21', pose(etiquette(api, 'vitesseFrein', 0.12), [CAPOT.trans.x1 - I(3 / 16) - e, 1.32, 0.2], '-x'), [-0.25, 0, 0]);

  // 22 — bande réfléchissante ambre et argent 1013268 : 192 po (liste en pouces). Chaque pouce est un objet
  //      (192 objets, une seule bulle), tronçons de 32, 30, 26 et 8 po, ambre et argent tous les 3 po.
  {
    const argent = new THREE.MeshStandardMaterial({ color: 0xe8eae8, emissive: 0x4d4f4d, emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const ambre = new THREE.MeshStandardMaterial({ color: 0xf0a020, emissive: 0x5a3600, emissiveIntensity: 0.5, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const h = I(2), p = I(1);
    // Tronçon : n pouces le long de x local, posé par une fonction (groupe local → place).
    let k = 0;
    const troncon = (n, placer, ex) => {
      for (let i = 0; i < n; i++, k++) {
        const o = box(p, h, 0.0006, Math.floor(i / 3) % 2 ? ambre : argent);
        o.position.x = -n * p / 2 + p * (i + 0.5);
        api.part('22', placer(group(o)), ex, k ? { noLabel: true } : {});
      }
    };
    // Bas de la paroi arrière de la cabine (vue arrière) : deux bandes de 32 po.
    for (const y of [cab.sol + 0.06, cab.sol + 0.13]) troncon(32, (o) => pose(o, [cab.x0 - e, y, 0], '-x'), [-0.3, 0, 0]);
    // Flanc droit de la plate-forme sous la cabine (vue de côté) : deux bandes de 30 po.
    for (const y of [0.565, 0.625]) troncon(30, (o) => pose(o, [-3.65, y, 1.0 + e], '+z'), [0, 0, 0.3]);
    // Caisson droit (vue de côté) : deux bandes de 26 po, debout sur l'arrière de la face plate du réservoir
    // (0,45 m de face plate seulement entre le bout arrière et le pan coupé avant).
    for (const x of [-1.085, -1.03]) troncon(26, (o) => at(group(at(o, [0, 0, 0], [0, 0, Math.PI / 2])), [x, 0.8, zD]), [0, 0, 0.3]);
    // Pans coupés avant des deux caissons (vue de dessus) : bandes verticales de 8 po.
    for (const [c, n] of [[[-0.477, -0.775], [0.857, -0.514]], [[-0.562, 0.65], [0.8, 0.6]]]) {
      const a = Math.atan2(n[0], n[1]);
      troncon(8, (o) => at(group(at(o, [0, 0, 0], [0, 0, Math.PI / 2])), [c[0] + n[0] * e, 0.9, c[1] + n[1] * e], [0, a, 0]), [0.3, 0, Math.sign(n[1]) * 0.2]);
    }
  }

  return { view: { dir: [-0.5, 0.6, 1] } };
}
