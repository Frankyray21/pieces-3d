// Buse de lavage réglable en laiton, au bout du boyau d'eau (1 po) : refaite à neuf par Opus 5.6 d'après la photo
// fournie par François (page P01) et les cotes de la fiche. Voir RELEVE.md. Demande : quand on tourne la buse, le jet
// passe de concentré à diffus (P02, animée).
//
// Repère, en millimètres : y le long de l'axe, 0 au bout du pare-chocs (sortie de l'eau, vers −Y), le boyau vers +Y.
import * as THREE from 'three';
import { MM, TAU, borne, doux, mel, teinte, alea, fbm, bruit, conges, courbe, tour, hexa, cuire, unie } from '../_graisse/outils.js';

// ------------------------------------------------------------------ cotes (mm ; fiche, sauf mention dans RELEVE.md)
const PC = { r: 25.5, h: 12 };                                          // pare-chocs
const MA = { r: 18.4, y1: 71, collet: 20, bandes: [[27, 35], [41, 49]], rBande: 19.4, nez: 8 }; // manchon
const CO = { r: 15.5, passage: 9.5 };                                   // corps, col visible
const ET = { y0: 76, y1: 98, r: 25, bandes: [[77, 84], [90, 97]] };     // écrou tournant
const CE = { y0: 102, y1: 113, s: 46 };                                 // contre-écrou
const SP = { y0: 119, y1: 128, epaule: 132, s: 36 };                    // six-pans du raccord et son épaulement
const EM = { y0: 132, y1: 160, r: 15.6, passage: 10 };                  // embout cannelé
const REG = { tour: 180, recul: 2.5 };                                  // réglage (supposé)
const JET = { r: 4.5, long: 0.9, cone: 0.34, demi: 35 };                // jet (supposé)

// ------------------------------------------------------------------ matières, d'après la photo
const LAITON = [176, 146, 94], LAITON_VIF = [216, 184, 118], BRUN = [92, 66, 40], NOIR = [44, 36, 30], ROUILLE = [138, 84, 46], TERRE = [146, 128, 100];
/** Laiton terni : fond doré, brunissures, noir dans les creux (creux(p) : 0 à 1), métal frotté (vif(p)). */
const laiton = (nom, creux = () => 0, vif = () => 0, { bruni = 0.42, w = 640, h = 320 } = {}) => cuire(`buse-${nom}`, (p) => {
  const g = fbm(p.x, p.y * 0.7, p.z, 0.09, 4), m = fbm(p.x + 40, p.y, p.z, 0.45, 3), fin = bruit(p.x * 2.2, p.y * 2.2, p.z * 2.2);
  const b = borne(doux(0.62 - bruni * 0.45, 0.88 - bruni * 0.3, g) * 0.75 + doux(0.55, 0.78, m) * 0.35);
  let c = teinte(LAITON, BRUN, b);
  const v = borne(vif(p) * (0.5 + m)); c = teinte(c, LAITON_VIF, v * 0.8);
  const n = borne(creux(p) * (0.55 + 0.9 * m)); c = teinte(c, NOIR, n * 0.9);
  const k = 0.93 + 0.14 * fin;
  return [c[0] * k, c[1] * k, c[2] * k, 0.33 + 0.22 * b + 0.3 * n - 0.1 * v + 0.06 * fin, 1 - 0.75 * n - 0.15 * b];
}, { w, h });
/** Acier noirci : gris bleuté sombre, arêtes frottées, un peu de rouille et de terre. */
const acier = (nom, creux = () => 0, vif = () => 0, terre = 0.25, fond = [138, 141, 148]) => cuire(`buse-${nom}`, (p) => {
  const g = fbm(p.x, p.y, p.z, 0.12, 4), m = fbm(p.x, p.y + 30, p.z, 0.6, 3), fin = bruit(p.x * 2.5, p.y * 2.5, p.z * 2.5);
  let c = teinte(fond, [92, 94, 99], doux(0.35, 0.7, g));
  const v = borne(vif(p) * (0.35 + 1.1 * m)); c = teinte(c, [186, 188, 190], v);
  const t = borne(doux(0.62 - terre * 0.3, 0.85, m * 0.6 + g * 0.4) * 0.8 + creux(p) * (0.4 + m)); c = teinte(c, teinte(ROUILLE, TERRE, g), t * 0.75);
  const k = 0.93 + 0.14 * fin;
  return [c[0] * k, c[1] * k, c[2] * k, 0.46 - 0.14 * v + 0.34 * t, 0.9 - 0.75 * t];
}, { w: 512, h: 256 });
/** Caoutchouc : noir mat, gris de poussière de roc sur le dessus et par traînées. */
const gomme = (nom) => cuire(`buse-${nom}`, (p) => {
  const g = fbm(p.x, p.y, p.z, 0.1, 4), m = fbm(p.x, p.y, p.z, 0.8, 3), t = borne(doux(0.42, 0.8, g * 0.6 + m * 0.4) * 0.4);
  const c = teinte([40, 41, 43], [112, 108, 101], t);
  return [...c, 0.62 + 0.3 * t, 0];
}, { w: 384, h: 192, fini: 'rubber' });
const eauM = (nom, o) => new THREE.MeshPhysicalMaterial({ name: nom, color: 0xffffff, vertexColors: true, metalness: 0, roughness: 0.12, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);

// ------------------------------------------------------------------ pièces

/** 1. Raccord du boyau : filet mâle, six-pans à épaulement rond, embout à trois cannelures. */
function raccord() {
  const pas = 25.4 / 11.5, y0 = ET.y0 + 7;
  // Filet hélicoïdal : le rayon suit (y / pas − angle), crêtes émoussées comme sur la photo.
  const pf = []; for (let y = y0; y <= SP.y0 + 0.01; y += pas / 8) pf.push([16.6, y]);
  const filet = tour([[EM.passage, y0], ...pf, [16, SP.y0], [EM.passage, SP.y0]], acier('filet', (p) => pres((p.y / pas - p.a / TAU) % 1, 0, 0.35) * 0.9, () => 0.1, 0.55, [120, 118, 114]), {
    seg: 72, pli: 1.1, rayon: (a, r, y) => (r < 16.5 ? r : r - 1.25 * doux(0.15, 0.85, Math.abs((((y / pas - a / TAU) % 1) + 1) % 1 * 2 - 1))),
  });
  const six = hexa(SP.s, SP.y0, SP.y1, EM.passage, acier('six', () => 0, (p) => (pres(p.y, SP.y0, 2) + pres(p.y, SP.y1, 2)) * 0.3 + pres(((p.a + 0.3) % (TAU / 6)) / (TAU / 6), 0.5, 0.06) * 0.2), { phase: 0.3, ch: 2 });
  const epaule = tour(conges([[17.6, SP.y1 - 0.3], [17.6, SP.epaule, 1], [EM.passage, SP.epaule]]), acier('epaule', (p) => pres(p.y, SP.y1, 1.6) * 0.8, () => 0.1, 0.5));
  // Embout : deux bourrelets arrondis entre des gorges, puis large bande lisse et noircie (photo).
  const e = EM.y0, ext = courbe([[14.1, e], [14.0, e + 2.6], [14.5, e + 5.2], [15.5, e + 6.6], [15.0, e + 7.8], [13.7, e + 9], [13.8, e + 11.2], [14.7, e + 13.6], [15.6, e + 15], [15, e + 16.2], [14.4, e + 17.2], [15, e + 18.6], [15.6, e + 19.8], [15.6, e + 23]], 60);
  const embout = tour([...ext, ...conges([[15.6, e + 23.5], [15.6, EM.y1, 2.2], [EM.passage, EM.y1, 0.8], [EM.passage, y0]])], cuire('buse-embout', (p) => {
    const y = p.y - e, dehors = p.r > 12 ? 1 : 0, g = fbm(p.x, p.y, p.z, 0.16, 4), m = fbm(p.x, p.y * 2.5, p.z, 0.4, 3);
    const noir = dehors * doux(17.5, 21, y + (g - 0.5) * 5);
    const cr = dehors * borne(pres(y, 6.7, 1.1) + pres(y, 15, 1.1)); // crêtes frottées, grises
    let c = teinte([158, 122, 76], [104, 86, 66], doux(0.3, 0.72, g)); c = teinte(c, [118, 112, 106], cr * 0.8); c = teinte(c, NOIR, doux(0.6, 0.8, m) * 0.45 * (1 - noir));
    c = teinte(c, [56, 57, 64], noir * 0.95);
    return [...c, 0.5 - 0.16 * noir - 0.1 * cr + 0.15 * m, mel(0.72, 0.95, Math.max(noir, cr))];
  }, { w: 512, h: 512 }), { seg: 96 });
  const g = G(filet, six, epaule, embout);
  g.userData.hasInterior = true;
  return g;
}

/** 2. Contre-écrou : large six-pans plat, chanfrein tourné dessous et dessus. */
function contreEcrou() {
  return hexa(CE.s, CE.y0, CE.y1, 16.7, acier('contre-ecrou', (p) => pres(p.r, 17.7, 3.5) * (p.y > CE.y1 - 0.5 ? 0.9 : 0.2),
    (p) => (pres(p.y, CE.y0, 1.6) + pres(p.y, CE.y1, 1.2)) * 0.35, 0.3), { cb: 2.6, ch: 1.2 });
}

/** 3. Écrou tournant : deux bandes rayées, gorge lisse entre elles ; joint et bague d'appui rouillés. */
function tournant() {
  const { y0, y1, r, bandes: [b0, b1] } = ET, N = 104;
  const rainure = (a) => doux(0.62, 0.86, Math.abs(((a / TAU) * N) % 1 * 2 - 1));
  const bande = ([a, b], nom) => tour(conges([[r - 1.4, a - 0.9], [r, a, 0.8], [r, (a + b) / 2], [r, b, 0.8], [r - 1.4, b + 0.9]], 3),
    laiton(nom, (p) => rainure(p.a) * 0.85 + pres(p.y, a - 1, 1) * 0.6 + pres(p.y, b + 1, 1) * 0.6, (p) => (1 - rainure(p.a)) * 0.5, { bruni: 0.5, w: 1248, h: 96 }),
    { seg: N * 5, pli: 0.7, rayon: (t, q, y) => q - 0.6 * rainure(t) * doux(a - 0.6, a + 0.8, y) * (1 - doux(b - 0.8, b + 0.6, y)) });
  const milieu = tour(conges([[r - 1.4, b0[1] + 0.6], [r - 0.5, b0[1] + 1.4, 0.5], [r - 1, (b0[1] + b1[0]) / 2, 6], [r - 0.5, b1[0] - 1.4, 0.5], [r - 1.4, b1[0] - 0.6]]),
    laiton('milieu', (p) => pres(p.y, b0[1] + 0.7, 0.9) * 0.9 + pres(p.y, b1[0] - 0.7, 0.9) * 0.9, () => 0.55, { bruni: 0.55, w: 768, h: 48 }));
  const dedans = tour(conges([[16.8, y0], [r - 2.4, y0, 0.6], [r - 1.4, b0[0] - 0.9]]).concat([]), laiton('dessous', () => 0.35));
  const dessus = tour([[r - 1.4, b1[1] + 0.9], [r - 2.2, y1 + 0.3], [16.8, y1 + 0.3], [16.8, y0]], laiton('dessus', (p) => pres(p.r, 21.5, 2) * 0.9));
  // Joint écrasé et bague d'appui : brun-rouge, bords mangés (photo).
  const sale = (nom) => cuire(`buse-${nom}`, (p) => {
    const g = fbm(p.x, p.y * 2, p.z, 0.25, 4), m = fbm(p.x, p.y * 4, p.z, 0.8, 3);
    return [...teinte(teinte([120, 78, 48], [66, 50, 42], doux(0.35, 0.65, g)), [168, 122, 76], doux(0.58, 0.8, m) * 0.7), 0.72, 0.25];
  }, { w: 768, h: 64 });
  const joint = tour(conges([[17, y1 + 0.2], [22.6, y1 + 0.2, 0.4], [22.9, y1 + 1.2, 0.5], [22.4, y1 + 1.7], [17, y1 + 1.7]]), sale('joint'), { seg: 180, rayon: (a, q) => (q > 20 ? q + (fbm(Math.sin(a) * 23, 3, Math.cos(a) * 23, 0.5, 3) - 0.5) * 1.6 : q) });
  const bague = tour(conges([[17, y1 + 1.6], [22.6, y1 + 1.6, 0.7], [23, y1 + 2.8, 0.8], [22.5, CE.y0 + 0.05], [17, CE.y0 + 0.05]]), sale('bague'));
  const g = G(bande(b0, 'bande-t0'), bande(b1, 'bande-t1'), milieu, dedans, dessus, joint, bague);
  g.userData.hasInterior = true;
  return g;
}

/** 4. Corps : col visible, noyau dans le manchon, pointeau au centre tenu par trois bras (intérieur supposé). */
function corps() {
  const P = CO.passage, col = tour(conges([
    [P, 26], [12.4, 26, 0.6], [12.4, 60], [13, 61], [13, 66], [CO.r, 67.5, 0.5], [CO.r, 73.5, 1.2], [14.2, 75, 1], [14.6, ET.y0 + 6], [P, ET.y0 + 6], [P, 26]]),
  laiton('corps', (p) => pres(p.y, 70, 2.5) * 0.7 + 0.15, () => 0, { bruni: 0.65 }), { seg: 72 });
  const ptx = tour(conges([[0, 5], [3.6, 5, 1], [6.2, 8.5, 1.2], [6.2, 10.5, 1.5], [3, 16, 3], [3, 34, 1], [1.6, 36, 0.8], [0, 36]]), laiton('pointeau', () => 0.1, () => 0.3, { w: 256, h: 128 }), { seg: 48 });
  const bras = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry((P - 2) * MM, 6 * MM, 1.8 * MM), unie('buse-bras', 0xa8874e, { metal: 0.9, rug: 0.45 })); const a = (i * TAU) / 3 + 0.5; m.position.set(Math.cos(a) * 6.2 * MM, 30 * MM, -Math.sin(a) * 6.2 * MM); m.rotation.y = a; return m; });
  const torique = new THREE.Mesh(new THREE.TorusGeometry(12.3 * MM, 0.95 * MM, 10, 60), unie('buse-torique', 0x1d1d1e, { rug: 0.7, fini: 'rubber' }));
  torique.rotation.x = Math.PI / 2; torique.position.y = 56 * MM;
  const g = G(col, ptx, bras, torique);
  g.userData.hasInterior = true;
  return g;
}

/** 5. Manchon réglable : collet évasé sur le pare-chocs, deux bandes de prise à stries, lèvre mince en haut. */
function manchon() {
  const { r, y1, collet: rc, bandes, rBande, nez } = MA, N = 68;
  // Taches sombres de la photo : angle, hauteur, demi-largeurs.
  const taches = [[-0.62, 62.5, 2.4, 2.2], [-0.18, 57.5, 3.4, 1.4], [-0.7, 17, 2.2, 1.4], [2.4, 60, 2, 1.6], [3.5, 20, 2.6, 1.3]];
  const tache = (p) => taches.reduce((s, [a, y, l, h]) => {
    let d = p.a - a; d -= TAU * Math.round(d / TAU);
    return Math.max(s, doux(1.5, 0.6, Math.hypot((d * r) / l, (p.y - y) / h) + (fbm(p.x, p.y, p.z, 0.5, 3) - 0.5) * 1.5));
  }, 0);
  // Repère de réglage : une seule strie frottée, qui laisse voir la rotation.
  const ext = tour(conges([
    [nez, 3], [rc - 3, 3], [rc - 1.2, 8, 0.5], [20.2, 11.4, 0.4], [20.5, 12.4, 0.5], [19.6, 12.8, 0.8], [r, 15.5, 3], [r, bandes[0][0]], [r, bandes[0][1]], [r, bandes[1][0]], [r, bandes[1][1]],
    [r, 60], [r, y1 - 0.2, 1], [r - 1.7, y1, 0.5], [r - 1.9, y1 - 1.6], [16, y1 - 6], [13.4, y1 - 9], [13.4, 24], [nez + 1.6, 10, 2], [nez, 6, 1], [nez, 3]]),
  laiton('manchon', (p) => (p.r < r - 1.5 ? 0.35 : borne(tache(p) + bandes.reduce((s, [a, b]) => s + pres(p.y, a - 0.6, 2.2) * 0.85 + pres(p.y, b + 0.5, 1.4) * 0.7, 0) + pres(p.y, 13, 1.2) * 0.35)),
    (p) => pres(p.y, y1, 1.3) * 1.2 + pres(p.y, 12.3, 0.8) * 0.6 + (p.y > 50 && p.y < 69 ? 0.12 : 0), { bruni: 0.55, w: 768, h: 768 }), { seg: 120 });
  const cote = (a) => doux(0.95, 0.45, Math.abs(((a / TAU) * N) % 1 * 2 - 1));
  const stries = bandes.map(([a, b], i) => tour(conges([[r - 0.3, a], [rBande - 0.2, a + 0.2, 0.3], [rBande, a + 1], [rBande, b - 1], [rBande - 0.2, b - 0.2, 0.3], [r - 0.3, b]], 3),
    laiton(`strie-${i}`, (p) => (1 - cote(p.a)) * 0.95 + pres(p.y, a, 1.4) * 0.5, (p) => cote(p.a) * 0.35, { bruni: 0.75, w: 1088, h: 96 }),
    { seg: N * 7, pli: 0.8, rayon: (t, q) => (q < r ? q : q - 0.95 * (1 - cote(t))) }));
  const g = G(ext, stries);
  g.userData.hasInterior = true;
  return g;
}

/** 6. Pare-chocs : gros bourrelet de caoutchouc au nez du manchon. */
function pareChocs() {
  const { r, h } = PC;
  return tour(conges([[nezPC, 0.6], [12.5, 0, 0.8], [r - 5, 0, 5.5], [r, h * 0.5, 5.8], [r - 3, h + 1, 3.4], [19.9, h - 1.2, 0.6], [19.1, 8], [17.4, 2.85], [nezPC, 2.85], [nezPC, 0.6]], 9), gomme('pare-chocs'), { seg: 96 });
}
const nezPC = 9.4;

// ------------------------------------------------------------------ buse et jet (même interface que l'ancien modèle)

/** Buse montée : { groupe, reglage(k) }, k de 0 (jet concentré) à 1 (diffus) : manchon et pare-chocs tournent et avancent. */
export function buse(S, { parts = null } = {}) {
  const fixes = [raccord(), contreEcrou(), tournant(), corps()], mobile = G(manchon(), pareChocs()), groupe = G(...fixes, mobile);
  const reglage = (k) => { mobile.rotation.y = (-REG.tour * Math.PI / 180) * k; mobile.position.y = -REG.recul * MM * k; };
  reglage(0);
  if (parts) parts({ fixes, mobile });
  return { groupe, reglage };
}

/**
 * Jet sortant vers −Y depuis y = 0 : { groupe, reglage(k) }. k = 0 : filet clair, à peine ridé, qui se défait en
 * gouttes au loin ; k = 1 : nappe conique de 70° rayée de filets, qui se déchire en gouttes. `gouttes`, `echelle` : comme avant.
 */
export function jet(S, { gouttes = 220, echelle = 1 } = {}) {
  const groupe = new THREE.Group();
  groupe.name = 'Jet de la buse';
  const NA = 60, NL = 22, rnd = alea(5), stries = Array.from({ length: NA }, () => rnd());
  const nappe = (nom, o) => {
    const g = new THREE.CylinderGeometry(1, 1, 1, NA, NL, true);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
    const m = new THREE.Mesh(g, eauM(nom, o)); m.frustumCulled = false; groupe.add(m); return m;
  };
  const filet = nappe('buse-jet-filet', 0.85), cone = nappe('buse-jet-cone', 0.75);
  const gM = eauM('buse-jet-gouttes', 0.8); gM.vertexColors = false; gM.color.set(0xa9cfe2);
  const pluie = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), gM, gouttes);
  pluie.frustumCulled = false; groupe.add(pluie);
  groupe.children.forEach((m) => { m.userData.noEdges = true; m.renderOrder = 2; });
  const graines = Array.from({ length: gouttes }, () => [rnd(), rnd(), rnd(), rnd()]);
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), d = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, -1, 0);
  /** f(t, j) → [rayon, distance, opacité, blancheur] d'un point de la nappe (t : 0 au nez, 1 au bout). */
  const plier = (m, f) => {
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color;
    for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
      const [r, l, o, b] = f(i / NL, j % NA), a = (j / NA) * TAU, n = i * (NA + 1) + j;
      p.setXYZ(n, Math.sin(a) * r * echelle, -l * echelle, Math.cos(a) * r * echelle);
      c.setXYZW(n, mel(0.22, 0.8, b), mel(0.5, 0.9, b), mel(0.68, 0.96, b), o);
    }
    p.needsUpdate = c.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  const reglage = (k) => {
    const s = k * k * (3 - 2 * k), ang = Math.max(0.004, s) * JET.demi * Math.PI / 180, tg = Math.tan(ang), L = mel(JET.long, JET.cone, Math.pow(s, 0.6));
    filet.visible = s < 0.75;
    if (filet.visible) plier(filet, (t, j) => {
      const l = t * L, onde = 1 + (0.05 + 0.3 * t) * (bruit(j * 0.35 * (1 - Math.abs(j / NA - 0.5)), l * 95, 3) - 0.5);
      return [JET.r * MM * (1 + 0.5 * t) * onde + l * tg * 0.5, l, (1 - s * 1.33) * (1 - doux(0.55, 1, t) * 0.9), 0.25 + 0.65 * t];
    });
    cone.visible = s > 0.02;
    if (cone.visible) plier(cone, (t, j) => {
      const l = t * L * (0.9 + 0.2 * stries[j]);
      return [JET.r * MM * 1.3 + l * tg, l, doux(0, 0.25, s) * (0.3 + 0.7 * stries[j] * stries[(j * 7) % NA]) * (1 - doux(0.35, 1, t) * 0.95), 0.2 + 0.7 * t];
    });
    const n = Math.round(gouttes * mel(0.22, 1, s));
    for (let i = 0; i < n; i++) {
      const [u, w, t, z] = graines[i], a = t * TAU, av = (u + k * 2.5) % 1; // les gouttes avancent pendant le réglage
      const dist = mel(0.45 + 0.6 * av, 0.12 + 1.05 * av, s) * L, th = mel(0.012 * w, ang * (0.72 + 0.34 * w), s);
      d.set(Math.sin(th) * Math.sin(a), -Math.cos(th), Math.sin(th) * Math.cos(a));
      v.copy(d).multiplyScalar(dist * echelle);
      const e = (0.6 + 1.3 * z * z) * MM * echelle * mel(1, 0.95, s) * Math.sin(Math.PI * borne(av, 0.12, 0.9));
      mat.compose(v, q.setFromUnitVectors(Y, d), sc.set(e, e * (2.6 - z), e));
      pluie.setMatrixAt(i, mat);
    }
    pluie.count = n; pluie.instanceMatrix.needsUpdate = true;
  };
  // Tampons remplis une première fois à pleine ouverture, puis bornes justes (cadrage) au jet concentré.
  reglage(1); reglage(0);
  [filet, cone].forEach((m) => { m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); });
  pluie.computeBoundingBox(); pluie.computeBoundingSphere();
  return { groupe, reglage };
}

// ------------------------------------------------------------------ assemblages

/** P01 : la buse debout sur son pare-chocs, comme sur la photo. */
export function P01(api) {
  const ex = (y) => [0, y, 0], lab = (y, r) => ({ labelAt: [0, y * MM, r * MM] });
  api.part('1', raccord(), ex(0.14), lab(146, EM.r));
  api.part('2', contreEcrou(), ex(0.09), lab(107, CE.s / 2));
  api.part('3', tournant(), ex(0.045), lab(87, ET.r));
  api.part('4', corps(), ex(0.0), lab(72, CO.r));
  api.part('5', manchon(), ex(-0.085), lab(54, MA.r));
  api.part('6', pareChocs(), ex(-0.12), lab(6, PC.r));
  return { view: { dir: [0.25, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}

/** Étapes de P02. */
export const ETAPES = [
  { label: 'Concentré', title: 'Manchon vissé : jet concentré', text: 'Le manchon est vissé à fond sur le corps : son nez serre le pointeau, l\'eau sort en un filet droit et lisse qui porte loin. C\'est le réglage pour décoller la boue à distance.' },
  { title: 'Tourner le manchon : le jet s\'ouvre', text: 'On tourne le manchon d\'un demi-tour (180°) : il se dévisse de 2,5 mm sur le corps, son nez s\'écarte du pointeau et l\'eau sort en cône. Jet diffus : il mouille large, de près, sans éclabousser.' },
  { title: 'Revisser : de nouveau concentré', text: 'On revisse le manchon : le cône se referme et le filet revient. Entre les deux, tous les réglages intermédiaires.' },
];

/** P02 : la buse au bout de son boyau, à l'horizontale ; on tourne le manchon, le jet passe de concentré à diffus. */
export function P02(api) {
  const { S } = api, b = buse(S), j = jet(S), tout = G(b.groupe, j.groupe);
  // Boyau de 1 po : bout franc gonflé par les cannelures, puis il retombe.
  const y0 = EM.y0 + 1.5, bout = tour(conges([[14.6, y0], [19, y0, 1], [19.4, y0 + 6], [19, y0 + 11], [19.4, y0 + 15], [19, y0 + 30], [19, y0 + 40]], 4), gomme('boyau-bout'), { seg: 64 });
  const pts = [[0, y0 + 38, 0], [0, y0 + 75, 0], [-6, y0 + 135, 0], [-38, y0 + 205, 0], [-96, y0 + 255, 0], [-160, y0 + 280, 0]].map((p) => new THREE.Vector3(...p).multiplyScalar(MM));
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), boyau = new THREE.Mesh(new THREE.TubeGeometry(c, 64, 19 * MM, 40), unie('buse-boyau', 0x2b2b2d, { rug: 0.7, fini: 'rubber' }));
  boyau.userData.noEdges = true;
  // Bout coupé : tranche et âme du boyau.
  const tranche = tour(conges([[12.7, -30], [12.7, 0, 0.6], [19, 0, 0.8], [19, -1.5]]).reverse(), gomme('boyau-tranche'), { seg: 48 });
  tranche.position.copy(c.getPointAt(1)); tranche.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangentAt(1));
  tout.add(bout, boyau, tranche);
  tout.rotation.z = Math.PI / 2; // le jet vers +X, le boyau tombe vers −Y
  tout.position.set(-0.12, 0.25, 0);
  api.part('1', tout, [0, 0, 0]);
  const k = [0, 0], maj = () => { const v = borne(k[0] - k[1]); b.reglage(v); j.reglage(v); };
  [1, 2].forEach((step, i) => { const g = new THREE.Group(); g.userData.stepAnim = { step, delay: 200, dur: 2600, update: (u) => { k[i] = u; maj(); } }; api.add(g); });
  maj();
  const cam = { pos: [0.16, 0.4, 0.66], tgt: [0.08, 0.24, 0] };
  return { view: { dir: [0.15, 0.3, 1], steps: ETAPES.map((s) => ({ ...s, cam })), stepsAuto: true, stepsPlay: true } };
}

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'photo de la buse fournie par le client (page P01) et cotes de la fiche relevées sur cette photo' };
