// Marquage du DA201 relevé sur les photos de l'unité MRI 1078 : autocollants « DA201 » et « SANDVIK » du flanc
// gauche (trousse d'autocollants ISO CX006274B), tôle perforée du même flanc et grille ajourée en lettres
// « MRI » du caisson rouge du moteur (flanc droit). Chaque marque est un plan mince à texture dessinée (canvas) ;
// hors navigateur (vérification des modèles), aucune image : la marque garde sa forme, sans dessin.
import * as THREE from 'three';

const cache = new Map();

/** Matériau à texture dessinée par dessin(g, W, H), mis en cache sous son nom. */
function materiau(nom, W, H, dessin, opts = {}) {
  let m = cache.get(nom);
  if (m) return m;
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    dessin(g, W, H);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
  }
  m = new THREE.MeshStandardMaterial({
    map, transparent: !!map, alphaTest: map ? 0.4 : 0, opacity: map ? 1 : 0, depthWrite: !!map,
    metalness: opts.metalness ?? 0, roughness: opts.roughness ?? 0.6,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  m.name = `da201-${nom}`;
  cache.set(nom, m);
  return m;
}

/** Plan w × h (m), face vers +Z local ; pos et rotation y (rad). */
function plan(w, h, mat, pos, ry = 0) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  o.position.set(...pos);
  o.rotation.y = ry;
  return o;
}

const police = (px, gras = 900) => `${gras} ${px}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;

/** Autocollant blanc à lettres pleines (texte seul, fond transparent), légèrement usé. */
function texteBlanc(g, W, H, s, { italique = false } = {}) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#eeeee8';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = H * 0.95;
  g.font = (italique ? 'italic ' : '') + police(px);
  while (g.measureText(s).width > W * 0.98) { px -= 4; g.font = (italique ? 'italic ' : '') + police(px); }
  g.fillText(s, W / 2, H / 2 + px * 0.04);
  // usure : petites éraflures dans le blanc
  g.globalCompositeOperation = 'destination-out';
  let r = 7;
  const alea = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + alea() * 0.6; g.fillRect(alea() * W, alea() * H, 1 + alea() * 5, 1 + alea() * 2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

/** « DA201 » (gras) et « SANDVIK » (large) du flanc gauche. */
export function autocollantsFlancGauche(xDA, xSV, y, z) {
  const da = materiau('da201', 512, 160, (g, W, H) => texteBlanc(g, W, H, 'DA201'));
  const sv = materiau('sandvik', 1024, 180, (g, W, H) => texteBlanc(g, W, H, 'SANDVIK'));
  const ry = Math.PI; // face vers −Z
  return [plan(0.22, 0.07, da, [xDA, y + 0.34, z], ry), plan(0.56, 0.1, sv, [xSV, y, z], ry)];
}

/** Grille ajourée en lettres « MRI » du caisson moteur : lettres sombres, treillis visible au travers. */
export function grilleMRI(w, h, pos, ry) {
  const m = materiau('mri', 1024, 400, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#080808';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = police(H * 1.0);
    const lx = W / g.measureText('MRI').width;
    g.save(); g.translate(W / 2, H / 2 + H * 0.05); g.scale(Math.min(lx * 0.98, 1.4), 1); g.fillText('MRI', 0, 0); g.restore();
    // lettres découpées en fentes horizontales (photo) : barrettes de la tôle rouge laissées entre les fentes
    g.globalCompositeOperation = 'destination-out';
    for (let y = 6, k = 0; y < H; y += 26, k++) { g.fillRect(0, y, W, 8); for (let x = (k % 2) * 50; x < W; x += 100) g.fillRect(x, y, 7, 26); }
    g.globalCompositeOperation = 'source-over';
  }, { roughness: 0.95 });
  return plan(w, h, m, pos, ry);
}

/** Tôle perforée de trous ronds en quinconce (flanc droit, photo de côté) : seuls les trous sont dessinés. */
export function grillePerforee(nom, w, h, pos, ry) {
  const p = 0.0125, nx = Math.floor(w / p), ny = Math.floor(h / (p * 0.866)), E = 26;
  const m = materiau(`perforee-${nom}`, Math.round(nx * E), Math.round(ny * E * 0.866), (g) => {
    g.fillStyle = '#0d0d0d';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) / 2) * E, (j + 0.5) * E * 0.866, E * 0.4, 0, 7); g.fill(); }
  });
  return plan(w, h, m, pos, ry);
}

/** Grille ronde du ventilateur (photo arrière) : fentes horizontales découpées dans la tôle du caisson, diamètre d. */
export function grilleVentilateur(d, pos, ry) {
  const m = materiau('ventilateur', 768, 768, (g, W, H) => {
    g.fillStyle = '#121212'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.495, 0, 7); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let y = 0, k = 0; y < H; y += 24, k++) { g.fillRect(0, y, W, 8); for (let x = (k % 2) * 38; x < W; x += 76) g.fillRect(x, y, 6, 24); }
    // trois disques pleins de la tôle, en diagonale
    for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(W / 2 + k * W * 0.235, H / 2 - k * H * 0.215, W * 0.135, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  });
  return plan(d, d, m, pos, ry);
}

/**
 * Tableau de charge de la grue Hiab T-CLX 018, redessiné d'après la photo du client (autocollant sur la colonne) :
 * logo, quadrillage en pieds (portée 0 à 10, hauteur −6 à 14), enveloppe de travail, silhouette de la grue et
 * charges permises aux trois portées : 3400, 2030 et 1340 lb.
 */
export function tableauChargeHiab(w, h, pos, ry) {
  const m = materiau('charge-hiab', 620, 1000, (g, W, H) => {
    g.fillStyle = '#141516'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e8e8e2'; g.lineWidth = 8;
    g.beginPath(); g.roundRect(14, 14, W - 28, H - 28, 26); g.stroke();
    g.fillStyle = '#e8e8e2'; g.textBaseline = 'middle';
    g.font = '900 54px Arial, sans-serif'; g.textAlign = 'left';
    g.fillRect(40, 44, 50, 50); g.strokeStyle = '#141516'; g.lineWidth = 7; g.beginPath(); g.arc(62, 72, 13, -0.3, 3.6); g.moveTo(75, 72); g.lineTo(80, 52); g.stroke(); g.strokeStyle = '#e8e8e2'; g.lineWidth = 8;
    g.fillStyle = '#e8e8e2'; g.font = '900 54px Arial, sans-serif'; g.fillText('HIAB', 104, 70);
    g.font = '600 30px Arial, sans-serif'; g.fillText('T-CLX 018', 270, 72);
    // quadrillage : x 0..10 pi, y −6..14 pi
    const X0 = 150, X1 = 560, Y0 = 150, Y1 = 830;
    const px = (x) => X0 + ((X1 - X0) * x) / 10, py = (y) => Y1 - ((Y1 - Y0) * (y + 6)) / 20;
    g.fillStyle = '#d8d8d2'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    // enveloppe de travail (zone claire)
    g.fillStyle = '#f4f4f0';
    g.beginPath(); g.moveTo(px(1.1), py(12.6));
    g.quadraticCurveTo(px(9.4), py(11), px(9.2), py(2));
    g.quadraticCurveTo(px(8.6), py(-4.5), px(4.2), py(-6));
    g.lineTo(px(1.6), py(-6)); g.lineTo(px(1.6), py(-1)); g.quadraticCurveTo(px(5.5), py(3), px(1.4), py(9)); g.closePath(); g.fill();
    g.strokeStyle = '#555'; g.lineWidth = 2;
    for (let x = 0; x <= 10; x += 1) { g.beginPath(); g.moveTo(px(x), Y0); g.lineTo(px(x), Y1); g.stroke(); }
    for (let y = -6; y <= 14; y += 1) { g.beginPath(); g.moveTo(X0, py(y)); g.lineTo(X1, py(y)); g.stroke(); }
    g.strokeStyle = '#222'; g.lineWidth = 4;
    for (const r of [4.1, 6.1, 8.4]) { g.beginPath(); g.arc(px(0.8), py(0), ((X1 - X0) * r) / 10, -1.35, 1.2); g.stroke(); }
    // silhouette de la grue
    g.fillStyle = '#1a1a1a';
    g.fillRect(px(0.4), py(5.2), px(4.2) - px(0.4), 18); g.fillRect(px(0.4), py(5.2), 18, py(0) - py(5.2));
    g.fillRect(px(-0.2), py(0) - 4, 70, 16);
    for (const [x, y] of [[0.9, 0.1], [4.8, 0.1], [7.6, -2.6]]) { g.beginPath(); g.arc(px(x), py(y), 9, 0, 7); g.fillStyle = '#f4f4f0'; g.fill(); g.lineWidth = 3; g.stroke(); }
    g.fillStyle = '#e8e8e2'; g.font = '600 28px Arial'; g.textAlign = 'right';
    for (let y = -6; y <= 14; y += 2) g.fillText(String(y), X0 - 12, py(y));
    g.textAlign = 'center';
    for (let x = 0; x <= 10; x += 2) g.fillText(String(x), px(x), Y0 - 22);
    g.textAlign = 'left'; g.fillText('ft', X0 - 50, py(14) - 30);
    // charges
    const cases = [['lbs', 90], ['3400', 230], ['2030', 360], ['1340', 490]];
    g.font = '600 32px Georgia, serif'; g.textAlign = 'center';
    for (const [t, cx] of cases) {
      g.fillStyle = '#f4f4f0'; g.fillRect(cx - 52, 880, 104, 52); g.fillStyle = '#141516'; g.fillText(t, cx, 907);
    }
    g.strokeStyle = '#e8e8e2'; g.lineWidth = 3;
    for (const [x, cx] of [[0.9, 230], [4.8, 360], [7.6, 490]]) { g.beginPath(); g.moveTo(px(x), Y1); g.lineTo(px(x), 860); g.lineTo(cx, 860); g.lineTo(cx, 880); g.stroke(); }
  });
  return plan(w, h, m, pos, ry);
}

/** Pictogramme rond d'interdiction ou d'information, centre (x, y), rayon r. */
function rond(g, x, y, r, { fond = '#f4f3ee', bord = '#c4141b', barre = true, dessin }) {
  g.fillStyle = fond; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (dessin) { g.save(); g.translate(x, y); g.scale(r, r); dessin(g); g.restore(); }
  g.strokeStyle = bord; g.lineWidth = r * 0.15; g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.stroke();
  if (barre) { g.beginPath(); g.moveTo(x - r * 0.62, y - r * 0.62); g.lineTo(x + r * 0.62, y + r * 0.62); g.stroke(); }
}

/** Étiquettes du coffre des batteries (photo arrière) : flammes et étincelles interdites, 24 volts. */
export function etiquettesBatterie(w, h, pos, ry) {
  const m = materiau('batterie', 1040, 790, (g) => {
    g.clearRect(0, 0, 1040, 790); g.textAlign = 'center'; g.textBaseline = 'middle';
    rond(g, 160, 130, 72, { dessin: (c) => { c.fillStyle = '#222'; c.fillRect(-0.15, -0.35, 0.18, 0.5); c.fillRect(-0.4, 0.2, 0.8, 0.12); c.beginPath(); c.arc(-0.06, -0.48, 0.14, 0, 7); c.fill(); } });
    rond(g, 330, 420, 72, { dessin: (c) => { c.fillStyle = '#222'; c.beginPath(); c.moveTo(-0.1, 0.5); c.quadraticCurveTo(-0.5, 0.1, -0.05, -0.55); c.quadraticCurveTo(0.05, -0.1, 0.25, -0.25); c.quadraticCurveTo(0.5, 0.25, 0.1, 0.5); c.fill(); } });
    rond(g, 160, 510, 74, { fond: '#1c74b8', bord: '#f0f0ea', barre: false, dessin: (c) => { c.strokeStyle = '#f4f4f0'; c.lineWidth = 0.08; c.strokeRect(-0.48, -0.22, 0.96, 0.5); c.fillStyle = '#f4f4f0'; c.fillRect(-0.36, -0.34, 0.2, 0.1); c.fillRect(0.16, -0.34, 0.2, 0.1); c.font = '700 0.36px Arial'; c.fillText('24V', 0, 0.06); } });
    g.fillStyle = '#c4141b'; g.fillRect(40, 300, 210, 100); g.fillStyle = '#f4f3ee'; g.font = '700 25px Arial'; ['Keep FLAMES and', 'SPARKS away from', 'BATTERY'].forEach((t, i) => g.fillText(t, 145, 322 + i * 29));
    g.fillStyle = '#f4f3ee'; g.fillRect(780, 70, 150, 100); g.fillStyle = '#c4141b'; g.beginPath(); g.ellipse(855, 96, 66, 20, 0, 0, 7); g.fill();
    g.fillStyle = '#f4f3ee'; g.font = '800 23px Arial'; g.fillText('DANGER', 855, 97); g.fillStyle = '#151515'; g.font = '800 28px Arial'; g.fillText('24 VOLTS', 855, 146);
  });
  return plan(w, h, m, pos, ry);
}

/** Étiquette d'un extincteur à poudre, enroulée sur le corps (rayon r) et tournée vers l'arrière. */
export function etiquetteExtincteur(r, h, pos) {
  const m = materiau('extincteur', 420, 460, (g, W, H) => {
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#151515'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 44px Arial'; g.fillText('INSTRUCTIONS', W / 2, 36);
    for (let i = 0; i < 3; i++) { const y = 74 + i * 82; g.strokeStyle = '#1c5fa8'; g.lineWidth = 5; g.strokeRect(30, y, 150, 68); g.beginPath(); g.arc(80, y + 22, 10, 0, 7); g.fill(); g.fillRect(72, y + 32, 16, 28); g.fillRect(110, y + 40, 46, 8); g.fillStyle = '#6a6a66'; for (let k = 0; k < 4; k++) g.fillRect(200, y + 6 + k * 16, 190 - ((k * 37 + i * 19) % 70), 7); g.fillStyle = '#151515'; }
    ['A', 'B', 'C'].forEach((t, i) => { g.fillStyle = '#1c74b8'; g.fillRect(46 + i * 116, 340, 92, 92); g.fillStyle = '#fff'; g.font = '800 62px Arial'; g.fillText(t, 92 + i * 116, 388); });
  });
  // Arc de cylindre centré sur −X (vers l'arrière).
  const l = 1.5, o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, true, -Math.PI / 2 - l / 2, l), m);
  o.position.set(...pos);
  return o;
}

/** Plastron des leviers de translation (photo arrière) : bande des sections et trois pictogrammes. a : inclinaison (rad). */
export function plastronLeviers(w, h, pos, a) {
  const m = materiau('plastron', 1056, 312, (g, W) => {
    g.clearRect(0, 0, W, 312); g.fillStyle = '#d9d8d0'; g.fillRect(150, 34, 730, 74); g.fillStyle = '#1b1b1b';
    for (let i = 0; i < 6; i++) { const x = 176 + i * 120; g.fillRect(x, 46, 82, 8); g.fillRect(x + 28, 62, 24, 14); g.fillRect(x, 86, 60 + ((i * 29) % 24), 7); }
    g.fillStyle = '#e5b80f'; g.beginPath(); g.moveTo(330, 160); g.lineTo(390, 262); g.lineTo(270, 262); g.closePath(); g.fill(); g.fillStyle = '#1b1b1b'; g.fillRect(325, 196, 10, 36); g.fillRect(325, 240, 10, 10);
    rond(g, 520, 212, 54, { fond: '#1c74b8', bord: '#f0f0ea', barre: false, dessin: (c) => { c.fillStyle = '#f4f4f0'; c.beginPath(); c.arc(0, -0.1, 0.32, 0, 7); c.fill(); c.fillRect(-0.42, -0.28, 0.84, 0.12); c.fillRect(-0.2, 0.2, 0.4, 0.24); } });
    rond(g, 700, 212, 54, { dessin: (c) => { c.fillStyle = '#222'; c.fillRect(-0.4, -0.12, 0.8, 0.22); } });
  });
  const g2 = new THREE.Group(), o = plan(w, h, m, [0, 0, 0], -Math.PI / 2);
  g2.add(o); g2.rotation.z = -a; g2.position.set(...pos);
  return g2;
}

/** « HIAB T-CLX 018 » du bras de grue (photos de côté) : lettres rouges et blanches sur le bras noir. */
export function marqueHiab(w, h, pos, ry) {
  const m = materiau('hiab', 960, 160, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#b3261e'; g.font = police(104); g.fillText('HIAB', 10, H / 2 + 6);
    g.fillStyle = '#d6d5cd'; g.font = '800 92px Arial'; g.fillText('T-CLX 018', 420, H / 2 + 6, 530);
  });
  return plan(w, h, m, pos, ry);
}

/** Étiquette des neuf leviers du distributeur de la grue (photo de face), sur deux rangs. */
export function etiquetteDistributeur(w, h, pos, ry) {
  const m = materiau('distributeur', 1416, 120, (g, W, H) => {
    g.fillStyle = '#cfcec6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 21px Arial';
    ['POSITIONNEMENT|BRAS', 'EXTENSION|BRAS', 'POSITIONNEMENT|POIGNET', 'PINCE|POIGNET', 'POSITIONNEMENT|BRAS COLLIER'].forEach((t, i) => t.split('|').forEach((l, k) => g.fillText(l, 150 + i * 280, 17 + k * 23)));
    ['MONTÉE/DESCENTE|BRAS', 'ROTATION|POIGNET', 'ROTATION 2|POIGNET', 'PINCE|BRAS'].forEach((t, i) => t.split('|').forEach((l, k) => g.fillText(l, 290 + i * 280, 77 + k * 23)));
  });
  return plan(w, h, m, pos, ry);
}
