// Porte de la boîte électrique du groupe hydraulique de l'unité MRI 2873 (photos de François du 16 décembre 2026 :
// panneau de commande du groupe et vue d'ensemble de la porte).
//
// Le manuel (page 3.2) dessine une porte à remplissage gris perforé, percée de deux petites fenêtres (voyants,
// poignée du sectionneur). Sur la 2873, la porte du cadre est garnie de métal déployé rouge et ses deux fenêtres sont
// bien plus grandes, bordées d'un rebord en caisson rouge :
//   — à gauche (vue de face), le panneau de commande crème : gyrophare ambre POWER ON, arrêt d'urgence EMERGENCY STOP,
//     boutons noirs GC START et GAZ DETECTOR RESET, voyants SOFTSTART FAULT/RESET (jaune) et LOW OIL LEVEL (rouge),
//     clavier du démarreur progressif WEG SSW07 (afficheur rouge), compteur d'heures HOUR METER ;
//   — à droite, la poignée noire du sectionneur rotatif sur une plaque grise, autocollant « DANGER 600 ».
// Bande pleine rouge en haut de la porte. Cotes relevées sur les photos d'après le cadre du manuel (porte de
// 0,865 × 0,915 m), à quelques centimètres. La ligne du manuel (30, boîte électrique) garde son repère : la porte
// retouchée est rangée sous elle.
import * as THREE from 'three';
import REFS from '../stm-1500/refs.js';

// Porte du cadre (powerpack.js) : de x −1,03 à −0,165, y 0,47 à 1,385 ; cadre de 4 cm ; face extérieure à z −0,6375.
const DR = { x0: -0.99, x1: -0.205, y0: 0.51, y1: 1.345, z: -0.6375 };
// Fenêtres (x0, y0, x1, y1), repère du groupe : panneau de commande (bout −X de la porte… à gauche vue de face, côté
// x le plus grand) et sectionneur.
const WIN_CMD = [-0.565, 0.6, -0.245, 1.09];
const WIN_SEC = [-0.95, 0.78, -0.61, 1.1];
const BANDE = 1.17; // bas de la bande pleine du haut

const mats = {};
function grillage() {
  if (mats.grillage) return mats.grillage;
  if (typeof document === 'undefined') return (mats.grillage = 'red');
  const W = 128, H = 64, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, W, H);
  c.strokeStyle = '#a5221d'; c.lineWidth = 11; c.lineJoin = 'round';
  // Maille losange (métal déployé) : une maille par tuile, losange allongé horizontalement.
  const losange = (cx, cy) => { c.beginPath(); c.moveTo(cx - W / 2, cy); c.lineTo(cx, cy - H / 2); c.lineTo(cx + W / 2, cy); c.lineTo(cx, cy + H / 2); c.closePath(); c.stroke(); };
  for (const [cx, cy] of [[W / 2, H / 2], [0, 0], [W, 0], [0, H], [W, H]]) losange(cx, cy);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.045, 1 / 0.022); // maille de 45 × 22 mm (UV en mètres)
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.2 });
  m.name = 'grillage-deploye-2873';
  return (mats.grillage = m);
}

function texte(c, s, x, y, px, poids = 700, coul = '#1d1d1d') {
  c.font = `${poids} ${px}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = coul; c.fillText(s, x, y);
}
function marquage(api, nom, w, h, px, dessine, fond) {
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, fond);
  if (!mats[nom]) {
    const cv = document.createElement('canvas');
    cv.width = px; cv.height = Math.round((px * h) / w);
    dessine(cv.getContext('2d'), cv.width, cv.height);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    mats[nom] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mats[nom].name = nom;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats[nom]);
  m.userData.decal = true;
  return m;
}

/** Porte retouchée, dans le repère du groupe (face vers −Z). */
function porte(api) {
  const { box, cyl, lathe, group, at } = api.S;
  const g = [];
  const z = DR.z - 0.016; // devant le remplissage du manuel, qu'il cache
  const flip = (o) => { o.rotation.y = Math.PI; return o; }; // plans tournés vers −Z
  // Métal déployé rouge, percé des deux fenêtres, sous la bande pleine.
  const forme = new THREE.Shape([new THREE.Vector2(DR.x0, DR.y0), new THREE.Vector2(DR.x1, DR.y0), new THREE.Vector2(DR.x1, BANDE), new THREE.Vector2(DR.x0, BANDE)]);
  for (const [a, b, c, d] of [WIN_CMD, WIN_SEC]) forme.holes.push(new THREE.Path([new THREE.Vector2(a, b), new THREE.Vector2(a, d), new THREE.Vector2(c, d), new THREE.Vector2(c, b)]));
  const gm = grillage();
  if (typeof gm === 'string') {
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 0.002, bevelEnabled: false });
    const m = api.S.merged([new THREE.Mesh(geo)], 'red');
    m.position.z = z - 0.002;
    g.push(m);
  } else {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forme), gm);
    m.position.z = z;
    g.push(m);
  }
  // Remplissage sombre derrière le grillage (intérieur de la porte), pour qu'on n'y voie pas les trous du manuel.
  {
    const fond = new THREE.Shape(forme.getPoints());
    fond.holes = forme.holes;
    const m = api.S.merged([new THREE.Mesh(new THREE.ExtrudeGeometry(fond, { depth: 0.002, bevelEnabled: false }))], 'black');
    m.position.z = DR.z - 0.012;
    g.push(m);
  }
  // Bande pleine du haut.
  g.push(at(box(DR.x1 - DR.x0, DR.y1 - BANDE, 0.004, 'red'), [(DR.x0 + DR.x1) / 2, (BANDE + DR.y1) / 2, z - 0.002]));
  // Rebords en caisson des fenêtres (5 cm de saillie), plus profonds en haut (visière) et en bas (tablette).
  for (const [a, b, c, d] of [WIN_CMD, WIN_SEC]) {
    const e = 0.025, p = 0.05, zc = z - p / 2;
    g.push(at(box(c - a + 2 * e, e, p + 0.02, 'red'), [(a + c) / 2, d + e / 2, zc - 0.01]));
    g.push(at(box(c - a + 2 * e, e, p + 0.02, 'red'), [(a + c) / 2, b - e / 2, zc - 0.01]));
    g.push(at(box(e, d - b, p, 'red'), [a - e / 2, (b + d) / 2, zc]), at(box(e, d - b, p, 'red'), [c + e / 2, (b + d) / 2, zc]));
  }

  // Panneau de commande crème, au fond de sa fenêtre.
  {
    const [a, b, c, d] = WIN_CMD, w = c - a, h = d - b, zp = DR.z - 0.013;
    const U = (u, v) => [c - u * w, d - v * h]; // u depuis la gauche vue de face (x décroissant), v depuis le haut
    const pl = flip(marquage(api, 'panneau-groupe-2873', w, h, 400, (cx, W, H) => {
      cx.fillStyle = '#e3dda6'; cx.fillRect(0, 0, W, H);
      cx.strokeStyle = '#222'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0.06 * W, 0.08 * H); cx.lineTo(0.06 * W, 0.95 * H); cx.stroke();
      [['POWER ON', 0.22, 0.05], ['EMERGENCY STOP', 0.22, 0.2], ['GC START', 0.22, 0.38], ['GAZ DETECTOR', 0.22, 0.555], ['RESET', 0.22, 0.58],
        ['SOFTSTART', 0.22, 0.73], ['FAULT/RESET', 0.22, 0.755], ['LOW', 0.5, 0.73], ['OIL LEVEL', 0.5, 0.755], ['HOUR METER', 0.64, 0.42]]
        .forEach(([s, u, v]) => texte(cx, s, u * W, v * H, 13));
    }, 'cream'));
    pl.position.set(a + w / 2, b + h / 2, zp);
    g.push(pl);
    const zf = zp - 0.0006;
    const sur = (o, u, v) => { const [x, y] = U(u, v); o.position.set(x, y, zf); return o; };
    // Gyrophare ambre POWER ON.
    g.push(sur(group(at(cyl(0.022, 0.012, 'black', { axis: 'z', seg: 20 }), [0, 0, -0.006]),
      at(lathe([[0, 0], [0.019, 0], [0.019, 0.03], [0.012, 0.04], [0, 0.042]], 'lampAmber', { axis: '-z', seg: 24 }), [0, 0, -0.012])), 0.22, 0.12));
    // Arrêt d'urgence rouge.
    g.push(sur(group(at(cyl(0.022, 0.015, 'black', { axis: 'z', seg: 20 }), [0, 0, -0.0075]),
      at(lathe([[0, 0], [0.028, 0], [0.028, 0.012], [0.022, 0.022], [0, 0.024]], 'lampRed', { axis: '-z', seg: 24 }), [0, 0, -0.015])), 0.22, 0.29));
    // Boutons noirs GC START et GAZ DETECTOR RESET, voyants SOFTSTART (jaune) et LOW OIL LEVEL (rouge).
    for (const v of [0.46, 0.64]) g.push(sur(group(at(cyl(0.02, 0.01, 'chrome', { axis: 'z', seg: 20 }), [0, 0, -0.005]), at(cyl(0.017, 0.022, 'black', { axis: 'z', seg: 20 }), [0, 0, -0.02])), 0.22, v));
    for (const [u, m] of [[0.22, 'lampAmber'], [0.5, 'lampRed']]) g.push(sur(group(at(cyl(0.02, 0.012, 'chrome', { axis: 'z', seg: 20 }), [0, 0, -0.006]), at(cyl(0.016, 0.02, m, { axis: 'z', seg: 20 }), [0, 0, -0.02])), u, 0.85));
    // Clavier du démarreur progressif WEG SSW07 (boîtier gris clair, afficheur rouge).
    const kw = 0.07, kh = 0.1;
    const kp = flip(marquage(api, 'clavier-ssw07-2873', kw, kh, 140, (cx, W, H) => {
      cx.fillStyle = '#cfd3d6'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = '#a9c4dd'; cx.fillRect(0.08 * W, 0.12 * H, 0.84 * W, 0.62 * H);
      cx.fillStyle = '#2a0b0b'; cx.fillRect(0.14 * W, 0.17 * H, 0.72 * W, 0.12 * H);
      texte(cx, '19.6', 0.62 * W, 0.235 * H, 22, 700, '#ff3a2a');
      [['#4a6fa5', 0.25, 0.42], ['#4a6fa5', 0.5, 0.42], ['#3ba44a', 0.75, 0.42], ['#4a6fa5', 0.25, 0.56], ['#4a6fa5', 0.5, 0.56], ['#d33', 0.75, 0.56], ['#4a6fa5', 0.35, 0.69], ['#4a6fa5', 0.62, 0.69]]
        .forEach(([co, u, v]) => { cx.fillStyle = co; cx.beginPath(); cx.ellipse(u * W, v * H, 0.08 * W, 0.045 * H, 0, 0, Math.PI * 2); cx.fill(); });
      texte(cx, 'SSW07', 0.5 * W, 0.86 * H, 16, 800, '#333');
    }, 'lightGrey'));
    const [kx, ky] = U(0.64, 0.17);
    g.push(at(box(kw, kh, 0.018, 'lightGrey', { r: 0.004 }), [kx, ky, zf - 0.009]));
    kp.position.set(kx, ky, zf - 0.0185);
    g.push(kp);
    // Compteur d'heures (boîtier rond noir).
    g.push(sur(group(at(cyl(0.034, 0.012, 'black', { axis: 'z', seg: 28 }), [0, 0, -0.006]), at(cyl(0.026, 0.004, 'glass', { axis: 'z', seg: 28 }), [0, 0, -0.014])), 0.64, 0.55));
  }

  // Sectionneur : plaque grise, embase carrée noire et poignée, autocollant « DANGER 600 ».
  {
    const [a, b, c, d] = WIN_SEC, w = c - a, h = d - b, zp = DR.z - 0.013;
    g.push(at(box(w, h, 0.003, 'grey'), [a + w / 2, b + h / 2, zp + 0.0015]));
    const hx = a + w * 0.52, hy = b + h * 0.66; // embase (vue de face, au milieu, en haut)
    g.push(at(box(0.11, 0.11, 0.04, 'black', { r: 0.008 }), [hx, hy, zp - 0.02]));
    const poignee = at(box(0.035, 0.17, 0.03, 'black', { r: 0.01 }), [0, -0.07, 0]);
    const pg = group(at(cyl(0.035, 0.03, 'black', { axis: 'z', seg: 24 }), [0, 0, 0]), poignee);
    pg.position.set(hx, hy, zp - 0.055);
    pg.rotation.z = -0.45; // poignée tournée vers le bas à droite (vue de face), comme sur la photo
    g.push(pg);
    const st = flip(marquage(api, 'danger-600-2873', 0.13, 0.075, 260, (cx, W, H) => {
      cx.fillStyle = '#f0d23a'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = '#111'; cx.fillRect(0, 0, W, 0.42 * H);
      cx.fillStyle = '#d02020'; cx.beginPath(); cx.ellipse(W / 2, 0.21 * H, 0.42 * W, 0.17 * H, 0, 0, Math.PI * 2); cx.fill();
      texte(cx, 'DANGER', W / 2, 0.21 * H, 34, 800, '#fff');
      texte(cx, '600', W / 2, 0.71 * H, 58, 800, '#c81d1d');
    }, 'yellow'));
    st.position.set(hx - 0.0, b + h * 0.2, zp - 0.001);
    g.push(st);
  }
  return group(g);
}

/** Retouche du groupe posé (option « groupe » de vueEnsembleUnite) : porte d'après les photos, rangée sous la ligne 30. */
export function groupe2873(api) {
  const ref = REFS.P068['A30HS2412GQRLP'];
  return (pack) => {
    let cible = null;
    pack.traverse((o) => { if (!cible && o.userData.partRef === ref) cible = o; });
    if (!cible) return;
    pack.updateMatrixWorld(true);
    const p = porte(api);
    p.applyMatrix4(new THREE.Matrix4().copy(cible.matrixWorld).invert().multiply(pack.matrixWorld));
    cible.add(p);
  };
}
