// Arrière de la console P078 d'après les photos de François (14 décembre 2026, dos d'une console de STM 1500 en
// service) : boîte « CONSOLE JUNCTION BOX » vissée dehors, en haut côté +X ; plaque d'étiquettes crème des
// raccords du haut (WATER PUMP OUT, MUD MIX OUT, WIRE LINE, PRESSION 3) et ses 4 gros coupleurs, en haut côté -X ;
// panneau bas en acier percé d'une grande fenêtre (on y voit les blocs) et d'une rangée de trous ; plaque crème
// « UM STM-1500 » des traversées, chaque traversée finie par un coupleur rapide bagué de couleur ; deux coupleurs
// « SETUP » sur le bord -X. Marquages dessinés sur une toile 2D ; hors navigateur (contrôle des modèles dans Node),
// une plaque de la couleur de fond les remplace.
// Repère de la console : origine au sol au centre, commandes vers +Z (le dos est en z0 = -CON.d / 2), Y vers le haut.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

const POLICE = "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
const cache = new Map();

/** Texte centré en (x, y), réduit à la largeur maxW. */
function texte(c, t, x, y, px, maxW, { poids = 700, couleur = '#111', police = POLICE } = {}) {
  c.font = `${poids} ${px}px ${police}`;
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

// Dessins (toile en pixels, couleur de fond pour le rendu hors navigateur).
const DESSINS = {
  // Autocollant jaune de la boîte de jonction (lettres noires condensées sur deux lignes).
  junction: { px: [600, 260], fond: 'safety', dessine(c, W, H) {
    c.fillStyle = '#f2cf1d';
    c.fillRect(0, 0, W, H);
    texte(c, 'CONSOLE', W / 2, H * 0.3, 92, W * 0.6, { poids: 800, police: "Impact, 'Arial Narrow', sans-serif" });
    texte(c, 'JUNCTION BOX', W / 2, H * 0.68, 104, W * 0.9, { poids: 800, police: "Impact, 'Arial Narrow', sans-serif" });
    texte(c, 'MRO-048', W * 0.92, H * 0.92, 18, 80, { poids: 400 });
  } },
  // Plaque d'étiquettes du haut : 4 raccords, nom, repère et pastille de couleur sous chacun (photo : bleu, vert,
  // orange, rouge-orangé). Les coupleurs sont dans le haut de chaque quart, au-dessus du texte.
  raccords: { px: [520, 460], fond: 'cream', dessine(c, W, H) {
    c.fillStyle = '#e4d896';
    c.fillRect(0, 0, W, H);
    const quarts = [['WATER PUMP', 'OUT', 'M12', '#2b5d9a'], ['MUD MIX OUT', '', 'F8', '#3b8c4a'],
      ['WIRE LINE', '', 'F12', '#e39a2d'], ['PRESSION 3', '', 'F12', '#d9622b']];
    quarts.forEach(([a, b, r, coul], i) => {
      const cx = (i % 2 + 0.5) * W / 2, cy = (Math.floor(i / 2) + 0.5) * H / 2;
      texte(c, a, cx, cy + 34, 28, W * 0.44, { poids: 600, couleur: '#333' });
      texte(c, b ? `${b} ${r}` : r, cx + 14, cy + 66, 24, W * 0.3, { poids: 600, couleur: '#333' });
      c.fillStyle = coul;
      c.beginPath(); c.arc(cx - 52, cy + 80, 14, 0, Math.PI * 2); c.fill();
    });
    texte(c, 'UM-064-CA10', W * 0.82, H * 0.965, 14, 120, { poids: 400, couleur: '#555' });
  } },
  // Plaque des traversées : logo UM, « STM-1500 », « MADE IN CANADA », au milieu entre les deux groupes de coupleurs.
  stm: { px: [300, 220], fond: 'cream', dessine(c, W, H) {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = '#4a4430'; c.lineWidth = 6;
    c.strokeRect(W / 2 - 34, 22, 68, 64);
    texte(c, 'UM', W / 2, 56, 56, 60, { poids: 400, couleur: '#4a4430', police: "Georgia, 'Times New Roman', serif" });
    texte(c, 'USINAGE MARCOTTE', W / 2, 108, 18, W * 0.7, { poids: 500, couleur: '#4a4430' });
    texte(c, 'STM-1500', W / 2, 144, 40, W * 0.7, { poids: 800, couleur: '#2e2a1d' });
    texte(c, 'MADE IN CANADA', W / 2, 182, 18, W * 0.6, { poids: 500, couleur: '#4a4430' });
  }, transparent: true },
  // Petite étiquette « SETUP » (flèche vers les deux coupleurs de réglage).
  setup: { px: [240, 70], fond: 'white', dessine(c, W, H) {
    c.fillStyle = '#eceae2';
    c.beginPath(); c.moveTo(0, H / 2); c.lineTo(36, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(36, H); c.closePath(); c.fill();
    texte(c, 'SETUP', W * 0.58, H / 2, 46, W * 0.7, { poids: 700, couleur: '#222' });
  } },
};

function matiere(nom) {
  if (cache.has(nom)) return cache.get(nom);
  const d = DESSINS[nom];
  const [W, H] = d.px;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  d.dessine(cv.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: !!d.transparent, alphaTest: d.transparent ? 0.3 : 0, roughness: 0.6, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = `marquage-console-${nom}`;
  cache.set(nom, m);
  return m;
}

// Gaine de nylon tressée des gros boyaux (photos : tissu noir mat à chevrons, usé gris aux frottements). Texture
// répétée tous les 4 cm le long du boyau ; hors navigateur, simple matière mate.
let tresse = null;
function texTresse() {
  if (tresse) return tresse;
  const W = 64, H = 64, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#26282a'; c.fillRect(0, 0, W, H);
  c.lineWidth = 3;
  for (let k = -H; k < W + H; k += 8) {
    c.strokeStyle = '#3a3d40'; c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke();
    c.strokeStyle = '#1a1b1c'; c.beginPath(); c.moveTo(k + 4, H); c.lineTo(k + 4 + H, 0); c.stroke();
  }
  tresse = new THREE.CanvasTexture(cv);
  tresse.colorSpace = THREE.SRGBColorSpace;
  tresse.wrapS = tresse.wrapT = THREE.RepeatWrapping;
  tresse.anisotropy = 4;
  return tresse;
}
const GAINES = new Map();
/** Habille un boyau (objet rendu par tube(), userData.hose = { pts, r }) de la gaine tressée. */
export function gainer(t) {
  const h = t.userData.hose;
  let L = 0;
  if (h) for (let k = 1; k < h.pts.length; k++) L += h.pts[k].distanceTo(h.pts[k - 1]);
  const rep = Math.max(1, Math.round(L / 0.04));
  if (!GAINES.has(rep)) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    if (typeof document !== 'undefined') {
      m.map = texTresse().clone();
      m.map.needsUpdate = true;
      m.map.repeat.set(rep, 3);
    } else m.color.setHex(0x2a2c2e);
    m.name = 'gaine-tressee';
    GAINES.set(rep, m);
  }
  const m = GAINES.get(rep);
  t.traverse((o) => { if (o.isMesh && !o.userData.isTubeEnds && !o.userData.habillage) o.material = m; });
  t.userData.gaine = true;
  return t;
}

/** Marquage plan de largeur w (la hauteur suit le dessin), face vers +Z, centré à l'origine. */
function marquage(api, nom, w) {
  const d = DESSINS[nom];
  const h = (w * d.px[1]) / d.px[0];
  if (typeof document === 'undefined') return d.transparent ? new THREE.Group() : api.S.box(w, h, 0.0006, d.fond);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matiere(nom));
  m.userData.decal = true;
  return m;
}

/**
 * Coupleur rapide à visser dans une traversée, construit selon +Y depuis la plaque (y = 0) : écrou de cloison,
 * corps, bague de verrouillage moletée, puis soit l'embout serti du boyau (avec collier de couleur), soit une face
 * plate ouverte (coupleur sans boyau). r : rayon du boyau qui s'y branche.
 */
export function coupleur(api, r, { bague = null, ouvert = false, long = 1 } = {}) {
  const { group, at, nut, lathe, ring, cyl } = api.S;
  const rc = r + 0.006, k = long;
  const g = [
    at(nut(2 * rc + 0.008, 0.012, 'zinc'), [0, 0.006, 0]),
    at(lathe([[0, 0], [rc, 0], [rc, 0.03 * k], [rc * 1.12, 0.032 * k], [rc * 1.12, 0.058 * k], [rc * 0.95, 0.062 * k], [rc * 0.95, 0.07 * k], [0, 0.07 * k]], 'steel', { seg: 22 }), [0, 0.012, 0]),
    ...[0.018, 0.024, 0.03, 0.036].map((y) => at(ring(rc * 1.13, rc * 1.05, 0.0018, 'darkSteel', { seg: 22 }), [0, 0.012 + y * k, 0])),
  ];
  const y1 = 0.012 + 0.07 * k;
  if (ouvert) {
    // face plate : anneau d'acier et clapet noir au centre
    g.push(at(ring(rc * 0.95, rc * 0.55, 0.003, 'chrome', { seg: 22 }), [0, y1 + 0.0015, 0]));
    g.push(at(cyl(rc * 0.55, 0.002, 'black', { seg: 18 }), [0, y1 + 0.001, 0]));
  } else {
    g.push(at(nut(2 * rc * 0.92, 0.016, 'steel'), [0, y1 + 0.008, 0]));
    g.push(at(cyl(r + 0.0035, 0.03, 'zinc', { seg: 18 }), [0, y1 + 0.031, 0])); // embout serti
    [].concat(bague || []).forEach((b, j) => g.push(at(ring(r + 0.0055, r + 0.003, 0.006, b, { seg: 18 }), [0, y1 + 0.036 - j * 0.009, 0])));
  }
  return group(...g);
}

// Raccords du dos sans boyau au manuel : rayons des boyaux, places, longueur d'un coupleur fermé (écrou de cloison,
// corps, écrou et embout serti) : le boyau part du bout de l'embout.
const Z0 = -30.625 * 0.0254 / 2; // face arrière du corps (CON.d / 2, console.js)
const R_HAUT = 0.016, R_SETUP = 0.008;
// Attaches de couleur sur les embouts (photo) : WATER PUMP rouge et verte, WIRE LINE aucune, PRESSION 3 jaune.
// MUD MIX OUT est ouvert sur la photo (face plate visible, aucun boyau).
const BAGUES_HAUT = [['red', 'green'], null, null, ['safety']];
const OUVERT_HAUT = 1;
const longCoupleur = (k) => 0.012 + 0.07 * k + 0.046;
const SETUP = [[-0.255, 0.83], [-0.3, 0.765]], LONG_SETUP = 0.5; // petits coupleurs 3/8 po, deux fois plus courts que les gros
const SETUP_N = [0, -0.5, -Math.sqrt(0.75)];

/** Objet construit selon +Y posé au point p, son axe tourné selon la direction n (unitaire). */
function poser(obj, p, n) {
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
  g.position.set(...p);
  return g;
}

// Plaque d'étiquettes du haut (côté -X) : centre, taille, coupleurs (centres des quarts, au-dessus du texte).
export const RACCORDS_HAUT = { x: -0.2, y: 1.085, w: 0.25, h: 0.22 };
const coupleursHaut = () => {
  const { x, y, w, h } = RACCORDS_HAUT;
  // le dos de la plaque est vu de l'arrière : le quart « WATER PUMP » (gauche sur la photo) est côté +X
  const dy = 0.022;
  return [[x + w / 4, y + h / 4 + dy], [x - w / 4, y + h / 4 + dy], [x + w / 4, y - h / 4 + dy], [x - w / 4, y - h / 4 + dy]];
};

/**
 * Bouts des boyaux des raccords du dos (repère de la console) : { p, n, r, nom }. Les 4 du haut (plaque
 * d'étiquettes) puis les 2 « SETUP ».
 */
export function raccordsDos() {
  const haut = coupleursHaut().map(([x, y], i) => ({ p: [x, y, Z0 - 0.0015 - longCoupleur(1.2)], n: [0, 0, -1], r: R_HAUT,
    nom: ['WATER PUMP OUT', 'MUD MIX OUT', 'WIRE LINE', 'PRESSION 3'][i] }));
  const L = longCoupleur(LONG_SETUP);
  const setup = SETUP.map(([x, y], i) => ({ p: [x + SETUP_N[0] * L, y + SETUP_N[1] * L, Z0 - 0.001 + SETUP_N[2] * L], n: SETUP_N, r: R_SETUP, nom: `SETUP ${i + 1}` }));
  return [...haut.filter((_, i) => i !== OUVERT_HAUT), ...setup];
}

/**
 * Boyaux des raccords du dos (photos de François : un boyau sous gaine sur chaque gros coupleur du haut, un petit
 * boyau sur chaque coupleur « SETUP »). Ce qu'ils alimentent (pompe à eau, malaxeur à boue, treuil de câble…) n'est
 * pas dans le manuel ni sur les photos : chaque boyau tombe derrière la console, se couche au sol et file vers la
 * foreuse, puis s'arrête sur un bouchon. outils : { run(A, B, r), W, D, cons, cible (point du sol, monde,
 * vers lequel ils filent), long (longueur au sol, m) }.
 */
export function boyauxDos(api, { run, W, D, cons, cible, long = 1.4, branchements = {} }) {
  const { at, cyl, group } = api.S;
  const THREE = api.THREE;
  const pied = W(cons, [0, 0, Z0 - 0.45]).setY(0);
  const dir = cible.clone().setY(0).sub(pied).normalize();
  const lat = new THREE.Vector3(-dir.z, 0, dir.x);
  const tubes = [];
  raccordsDos().forEach((c, i) => {
    const p = W(cons, c.p), n = D(cons, c.n);
    const k = i - 2;
    const fin = pied.clone().addScaledVector(lat, k * 0.07).addScaledVector(dir, long + (i % 3) * 0.12).setY(0.025 + c.r);
    // Tombée du coupleur : sortie dans l'axe, coude vers le bas (rayon ≥ 4 diamètres), chute presque verticale
    // derrière la console, puis couché au sol.
    const nh = n.clone().setY(0);
    if (nh.lengthSq() < 1e-6) nh.copy(dir); else nh.normalize();
    const dn = new THREE.Vector3(0, -1, 0), y0 = 0.025 + c.r, R = Math.max(0.13, 8 * c.r) + ({ 'WATER PUMP OUT': 0.06, 'WIRE LINE': 0.12 }[c.nom] ?? 0); // passent devant ceux des raccords du dessous
    const a1 = p.clone().addScaledVector(n, 0.05);
    const a2 = a1.clone().addScaledVector(nh, R * 0.7).addScaledVector(dn, R * 0.3);
    const a3 = a1.clone().addScaledVector(nh, R).addScaledVector(dn, R);
    const sol = a3.clone().addScaledVector(nh, 0.06 + (i % 3) * 0.04).setY(y0 + 0.12);
    const pose = sol.clone().addScaledVector(nh, 0.12).addScaledVector(dir, 0.08).setY(y0);
    const via = (a3.y > sol.y + 0.05 ? [pose, sol, a3, a2, a1, p] : [pose, a2, a1, p]);
    // Raccord dont l'autre bout est connu (branchements[nom] = { p, n, vers } : orifice, monde ; ou { via, vers } : points du sol à l'orifice) : le boyau y va.
    const br = branchements[c.nom];
    const serti = [true, !!br]; // coupleurs fermés du dos et du bloc du traîneau : la douille y est déjà
    const t = br ? run({ via }, br.via ? { via: br.via } : { p: br.p, n: br.n, out: 0.35 }, c.r, { serti }) : run({ via }, { via: [fin] }, c.r, { serti });
    if (c.r === R_HAUT) gainer(t);
    t.userData.circuit = 'console-dos';
    t.userData.circuitLabel = br ? `Raccord ${c.nom} → ${br.vers}` : `Raccord ${c.nom} → bouchon au sol`;
    t.userData.circuitFrom = `Console : coupleur ${c.nom} du dos`;
    t.userData.circuitTo = br ? br.vers : 'Autre bout inconnu : bouchon';
    if (br) { tubes.push(t); return; }
    // Bouchon au bout, dans l'axe du dernier tronçon.
    const pts = t.userData.hose.pts, a = pts[pts.length - 2], b = pts[pts.length - 1];
    const u = b.clone().sub(a).normalize();
    const cap = group(at(cyl(c.r + 0.005, 0.045, 'steel', { seg: 16 }), [0, 0.0225, 0]), at(cyl(c.r + 0.007, 0.012, 'red', { seg: 16 }), [0, 0.05, 0]));
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
    cap.position.copy(b);
    tubes.push(t, cap);
  });
  return tubes;
}

/**
 * Boîte de jonction UM-CE-BDJ telle que sur les photos, avec son câble et son autocollant (z0 : face arrière).
 */
export function boiteJonction(api, z0) {
  const { box, group, at, cyl, bolt, cable } = api.S;
  const PI = Math.PI;
  // Boîte de jonction (UM-CE-BDJ) : coffret d'acier de 360 × 440 × 150 mm vissé sur le panneau du haut, côté +X,
  // charnière côté -X (aile pliée), 4 vis de couvercle ; câble sous gaine spirale qui sort dessous côté -X, descend
  // et rentre dans le panneau (photo : boucle sous la boîte).
  const bx = 0.125, by = 1.0, bw = 0.36, bh = 0.44, bd = 0.15, bz = z0 - bd / 2;
  const jb = [
    at(box(bw, bh, bd - 0.006, 'grey', { r: 0.006 }), [bx, by, bz + 0.003]),
    at(box(bw + 0.004, bh + 0.004, 0.006, 'lightGrey', { r: 0.004 }), [bx, by, z0 - bd + 0.003]), // couvercle
    at(box(0.012, bh - 0.06, 0.03, 'grey'), [bx - bw / 2 - 0.006, by, z0 - bd + 0.02]), // charnière
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sy]) => at(bolt(0.006, 0.01, 'zinc', { axis: '-z' }), [bx + sx * (bw / 2 - 0.02), by + sy * (bh / 2 - 0.02), z0 - bd - 0.002])),
    at(cyl(0.022, 0.03, 'black', { axis: 'y', seg: 16 }), [bx - bw / 2 + 0.05, by - bh / 2 - 0.012, bz]), // presse-étoupe
    // presse-étoupe gris du flanc +X (photo : en haut à gauche de la boîte vue de dos) et son câble, qui rentre dans
    // le flanc de la console
    at(cyl(0.02, 0.028, 'lightGrey', { axis: 'x', seg: 16 }), [bx + bw / 2 + 0.014, by + 0.14, bz]),
    at(api.S.nut(0.044, 0.01, 'lightGrey', { axis: 'x' }), [bx + bw / 2 + 0.005, by + 0.14, bz]),
  ];
  const cote = cable([[bx + bw / 2 + 0.028, by + 0.14, bz], [bx + bw / 2 + 0.07, by + 0.13, bz + 0.01], [0.37, by + 0.05, z0 + 0.05], [0.37, by - 0.05, z0 + 0.12]], 0.009, { material: 'black' });
  const ptsC = [[bx - bw / 2 + 0.05, by - bh / 2 - 0.02, bz], [bx - bw / 2 + 0.05, 0.735, bz + 0.01],
    [0.05, 0.705, z0 - 0.06], [0.125, 0.712, z0 - 0.03], [0.14, 0.725, z0 - 0.005], [0.14, 0.725, z0 + 0.03]];
  const cbl = cable(ptsC, 0.012, { material: 'black' });
  cbl.userData.pts = ptsC.map((q) => new THREE.Vector3(...q));
  // Autocollant jaune sur le couvercle (lisible de dos : face vers -Z).
  const marques = [at(marquage(api, 'junction', 0.22), [bx, by + 0.11, z0 - bd - 0.0008], [0, PI, 0])];

  // Gaine spirale noire à rubans jaunes du câble du dessous (photo) : bagues jaunes tous les 5 cm.
  const spir = [];
  const crb = new THREE.CatmullRomCurve3(cbl.userData.pts || [], false, 'catmullrom', 0.4);
  if (crb.points.length > 1) {
    const L = crb.getLength(), n = Math.floor(L / 0.05);
    for (let k = 1; k < n; k++) {
      const u = k / n, q = crb.getPointAt(u), tg = crb.getTangentAt(u);
      const b = api.S.ring(0.0145, 0.0115, 0.01, 'safety', { seg: 14 });
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
      b.position.copy(q);
      spir.push(b);
    }
  }
  return group(...jb, cbl, cote, ...spir, ...marques);
}

/**
 * Pièces de l'arrière vues sur les photos et absentes du dessin de dos du manuel : posées par P078.
 * z0 : face arrière du corps. Rend { raccords, setup, marquages }.
 */
export function arriereConsole(api, z0) {
  const { box, group, at, cyl } = api.S;
  const PI = Math.PI;
  const out = {};

  const marques = [];

  // Plaque d'étiquettes du haut (UM-064-CA10) et ses 4 gros coupleurs à face plate (1 po), vers l'arrière.
  const R = RACCORDS_HAUT;
  out.raccords = group(
    at(box(R.w, R.h, 0.0015, 'cream', { r: 0.004 }), [R.x, R.y, z0 - 0.00075]),
    ...coupleursHaut().map(([x, y], i) => poser(coupleur(api, R_HAUT, { bague: BAGUES_HAUT[i], ouvert: i === OUVERT_HAUT, long: 1.2 }), [x, y, z0 - 0.0015], [0, 0, -1])),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sy]) => at(cyl(0.004, 0.003, 'zinc', { axis: 'z', seg: 10 }), [R.x + sx * (R.w / 2 - 0.012), R.y + sy * (R.h / 2 - 0.012), z0 - 0.003])),
  );
  marques.push(at(marquage(api, 'raccords', R.w - 0.004), [R.x, R.y, z0 - 0.0017], [0, PI, 0]));

  // Deux coupleurs de réglage « SETUP » sur le bord -X du panneau bas, inclinés vers le bas, étiquette à côté.
  out.setup = group(...SETUP.map(([x, y], i) => poser(coupleur(api, R_SETUP, { bague: ['red', 'safety'][i], long: LONG_SETUP }), [x, y, z0 - 0.001], SETUP_N)));
  marques.push(at(marquage(api, 'setup', 0.075), [-0.29, 0.86, z0 - 0.002], [0, PI, 0]));
  out.marquages = group(...marques);
  return out;
}

/** Logo « UM STM-1500 » imprimé sur la plaque des traversées (face vers -Z), centré en (x, y). */
export function logoTraversees(api, x, y, z0) {
  return api.S.at(marquage(api, 'stm', 0.1), [x, y, z0 - 0.0016], [0, Math.PI, 0]);
}

/**
 * Console des unités (photos : tôles d'acier gris nu, tachées d'huile et de boue, sans peinture blanche) : les tôles
 * peintes en gris et gris clair de la console posée prennent un acier gris mat (clone propre à cette vue).
 */
let ACIER = null;
export function consoleAcier(cons) {
  if (!ACIER) {
    ACIER = mat('steel').clone();
    ACIER.name = 'acier-console-unite';
    ACIER.color.setHex(0xa4a6a2);
    ACIER.metalness = 0.6;
    ACIER.roughness = 0.62;
    withFinish(ACIER, 'cast');
  }
  const cibles = new Set(['grey', 'lightGrey']);
  cons.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (cibles.has(o.material?.name)) o.material = ACIER;
  });
  return cons;
}
