// Boîtier « CONSOLE SYSTEM » de la console de l'unité MRI 2873 (photo 60920 de François, 16 décembre 2026).
//
// Sur cette console, le contrôleur de sécurité monté sur le dessus des commandes (repère UM-CIT-SC-UG de la page 4.3,
// dessiné au manuel comme un petit coffret SECFOR gris) est un coffret d'acier inoxydable plus grand, de Machines
// Roger International : plaque crème « CONSOLE SYSTEM » à liseré noir, arrêt d'urgence rouge (ESTOP), boutons START
// (vert), STOP (rouge) et RESET (bleu), huit voyants (POWER ON, DOOR, TRANSMISSION, DEAD MEN, RESET ON, SLOW
// ROTATION, FAST ROTATION, DEAD MEN VALVE, PERMISSIVE TO OPERATE). Il est posé juste au-dessus des quatre manomètres
// Stauff. Cotes estimées sur la photo d'après les manomètres (cadran Ø 63 mm) : 0,32 × 0,40 m, 0,095 m d'épaisseur.
// La ligne du manuel garde son repère : seul son contenu change, dans la vue de l'unité.
import * as THREE from 'three';
import REFS from '../stm-1500/refs.js';

const B = { x: 0.14, y0: 1.225, w: 0.32, h: 0.40, zb: 0.1265, zf: 0.2215 };

let MARQUE = null;
function plaque(api, w, h) {
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, 'cream');
  if (!MARQUE) {
    const W = 640, H = 800, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = '#e7e2bf'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#d8cc55'; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14);
    c.strokeStyle = '#1b1b1b'; c.lineWidth = 7;
    c.beginPath(); c.roundRect(26, 26, W - 52, H - 52, 34); c.stroke();
    const t = (s, x, y, px, poids = 700) => { c.font = `${poids} ${px}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1d1d1d'; c.fillText(s, x, y); };
    // Libellés (positions en fractions de la plaque, relevées sur la photo).
    [['ESTOP', 0.13, 0.065], ['START', 0.36, 0.065], ['STOP', 0.55, 0.065], ['RESET', 0.75, 0.065]].forEach(([s, x, y]) => t(s, x * W, y * H, 22));
    [['POWER', 0.16, 0.265], ['ON', 0.16, 0.29], ['RESET', 0.74, 0.265], ['ON', 0.74, 0.29], ['DOOR', 0.2, 0.37], ['TRANSMISSION', 0.47, 0.37],
      ['DEAD MEN', 0.71, 0.37], ['SLOW', 0.12, 0.45], ['ROTATION', 0.12, 0.475], ['FAST', 0.36, 0.45], ['ROTATION', 0.36, 0.475],
      ['DEAD MEN', 0.55, 0.45], ['VALVE', 0.55, 0.475], ['PERMISSIVE', 0.76, 0.45], ['TO OPERATE', 0.76, 0.475]].forEach(([s, x, y]) => t(s, x * W, y * H, 17));
    t('CONSOLE SYSTEM', W / 2, 0.665 * H, 54, 800);
    // Plaquettes du fabricant (bas gauche) et de l'électricien (bas droite).
    c.fillStyle = '#2d6a3a'; c.fillRect(0.12 * W, 0.84 * H, 0.2 * W, 0.025 * H);
    c.fillStyle = '#b8201c'; t('ROGER', 0.22 * W, 0.895 * H, 34, 900);
    c.fillStyle = '#f3efd6'; c.fillRect(0.12 * W, 0.925 * H, 0.2 * W, 0.035 * H);
    t('0300045-ASS', 0.22 * W, 0.943 * H, 18);
    c.fillStyle = '#4c84c9'; c.fillRect(0.6 * W, 0.86 * H, 0.22 * W, 0.04 * H);
    t('MRI-039', 0.8 * W, 0.94 * H, 14, 600);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    MARQUE = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.65, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    MARQUE.name = 'marquage-console-system-2873';
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MARQUE);
  m.userData.decal = true;
  return m;
}

/** Boîtier construit dans le repère de la console. */
function boitier(api) {
  const { box, cyl, lathe, group, at } = api.S;
  const { x, y0, w, h, zb, zf } = B;
  const yc = y0 + h / 2, d = zf - zb;
  const pw = w - 0.03, ph = h - 0.03; // plaque
  const P = (u, v) => [x - pw / 2 + u * pw, yc + ph / 2 - v * ph]; // fractions de la plaque → x, y
  const zp = zf + 0.0012;
  const g = [
    at(box(w, h, d - 0.004, 'inox', { r: 0.006 }), [x, yc, zb + (d - 0.004) / 2]),
    at(box(w + 0.004, h + 0.004, 0.004, 'inox', { r: 0.004 }), [x, yc, zf - 0.002]), // couvercle
    at(box(0.012, h * 0.7, 0.02, 'inox'), [x + w / 2 + 0.006, yc, zf - 0.01]), // charnière côté +X
  ];
  const pl = plaque(api, pw, ph);
  pl.position.set(x, yc, zp);
  g.push(pl);
  // Arrêt d'urgence (champignon rouge sur collerette noire) et trois boutons-poussoirs à lunette chromée.
  const [ex, ey] = P(0.13, 0.15);
  g.push(at(cyl(0.025, 0.012, 'black', { axis: 'z', seg: 24 }), [ex, ey, zp + 0.006]),
    at(lathe([[0, 0], [0.031, 0], [0.031, 0.011], [0.025, 0.02], [0, 0.022]], 'lampRed', { axis: 'z', seg: 28 }), [ex, ey, zp + 0.012]));
  [[0.36, 'green'], [0.55, 'red'], [0.75, 'blue']].forEach(([u, m]) => {
    const [bx, by] = P(u, 0.15);
    g.push(at(cyl(0.024, 0.008, 'chrome', { axis: 'z', seg: 24 }), [bx, by, zp + 0.004]),
      at(cyl(0.019, 0.01, m, { axis: 'z', seg: 24 }), [bx, by, zp + 0.011]));
  });
  // Voyants : POWER ON (ambre, allumé), DOOR et PERMISSIVE TO OPERATE (verts, allumés), les autres éteints.
  [[0.16, 0.325, 'lampAmber'], [0.74, 0.325, 'black'], [0.2, 0.41, 'green'], [0.47, 0.41, 'black'], [0.71, 0.41, 'black'],
    [0.12, 0.515, 'black'], [0.36, 0.515, 'black'], [0.55, 0.515, 'black'], [0.76, 0.515, 'green']].forEach(([u, v, m]) => {
    const [lx, ly] = P(u, v);
    g.push(at(cyl(0.011, 0.006, 'chrome', { axis: 'z', seg: 18 }), [lx, ly, zp + 0.003]),
      at(cyl(0.007, 0.004, m, { axis: 'z', seg: 16 }), [lx, ly, zp + 0.007]));
  });
  return group(g);
}

/** Retouche de la console posée (option « console » de vueEnsembleUnite) : remplace le contenu du repère UM-CIT-SC-UG. */
export function consoleSystem2873(api) {
  const ref = REFS.P078['UM-CIT-SC-UG'];
  return (cons) => {
    let cible = null;
    cons.traverse((o) => { if (!cible && o.userData.partRef === ref && o.parent?.userData.assemblyId === 'P078') cible = o; });
    if (!cible) cons.traverse((o) => { if (!cible && o.userData.partRef === ref) cible = o; });
    if (!cible) return;
    for (const c of [...cible.children]) cible.remove(c);
    // Le repère est placé dans la console : le boîtier est décrit dans le repère de la console.
    cons.updateMatrixWorld(true);
    const b = boitier(api);
    b.applyMatrix4(new THREE.Matrix4().copy(cible.matrixWorld).invert().multiply(cons.matrixWorld));
    cible.add(b);
  };
}
