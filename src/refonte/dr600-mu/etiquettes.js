// Autocollants, plaques et bandes réfléchissantes de la DR600-MU, relevés sur une photo de la machine réelle fournie par le client
// (26 décembre 2026) : textes, couleurs et places. Dessinés sur canevas ; hors navigateur (scripts/), plaque unie.
import { S, THREE, PI, arrondi, boite, boulons, disque, fus } from './outils.js';

const NOIR = '#17181a', ROUGE = '#b8161c', JAUNE = '#e3c81f';
const images = new Map();
/** Image dessinée sur un canevas de w × h mètres : dessin(ctx, W, H). fin : réglages de la matière. */
function image(cle, w, h, dessin, fond, fin = {}) {
  if (images.has(cle)) return images.get(cle);
  const p = { roughness: 0.52, metalness: 0, ...fin };
  let m;
  if (typeof document === 'undefined') m = new THREE.MeshStandardMaterial({ color: fond, ...p });
  else {
    const c = document.createElement('canvas'), k = Math.min(3200, 1400 / Math.max(w, h));
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = fond; g.fillRect(0, 0, W, H); dessin(g, W, H);
    // Un peu sale : voile gris au bas, éclaboussures de boue sèche, toujours les mêmes.
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(120,114,104,0.04)'); v.addColorStop(1, 'rgba(120,114,104,0.2)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0, a = 7; i < 90; i++) { const n = () => (a = (a * 16807) % 2147483647) / 2147483647, r = (0.0003 + 0.0012 * n() ** 4) * k; g.fillStyle = `rgba(150,143,130,${0.25 + 0.4 * n()})`; g.beginPath(); g.ellipse(n() * W, n() * H, r, r * (0.7 + 0.6 * n()), 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    m = new THREE.MeshStandardMaterial({ map: t, ...p });
  }
  m.name = `imprime-dr600-${cle}`;
  images.set(cle, m);
  return m;
}
/** Vinyle de face +Z, centré, découpé suivant un contour [x, y] (mètres). */
function vinyle(cle, w, h, contour, dessin, fond, fin) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(contour.map((q) => new THREE.Vector2(...q)))), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5);
  return new THREE.Mesh(g, image(cle, w, h, dessin, fond, fin));
}
const cadre = (w, h, r = 0.003) => arrondi([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, 4);
/** Mot centré en (x, y), hauteur de police k et largeur l, en fractions de l'image. */
function mot(g, W, H, t, x, y, k, l, couleur = NOIR, police = 'Arial Black, Arial') {
  g.save(); g.fillStyle = couleur; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${k * H}px ${police}, sans-serif`;
  g.translate(x * W, y * H); if (l) g.scale((l * W) / g.measureText(t).width, 1); g.fillText(t, 0, 0); g.restore();
}
const bloc = (g, W, H, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * W, y * H, w * W, h * H); };
const rond = (g, x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const triangle = (g, x, y, r, c, trait) => { const p = [[x, y - r], [x + r * 1.05, y + r * 0.8], [x - r * 1.05, y + r * 0.8]]; if (trait) poly(g, [[x, y - r * 1.25], [x + r * 1.3, y + r * 0.95], [x - r * 1.3, y + r * 0.95]], trait); poly(g, p, c); };
const eclair = (g, x, y, r) => poly(g, [[0.15, -0.6], [-0.35, 0.15], [-0.05, 0.15], [-0.15, 0.7], [0.35, -0.08], [0.05, -0.08]].map(([a, b]) => [x + a * r, y + b * r]), NOIR);

/** « ROGER INTERNATIONAL » découpé, liseré blanc, « O » rouge à trois billes. */
export function roger(w) {
  const h = w * 0.44, a = w / 2, b = h / 2, e = w * 0.31, m = -h * 0.22;
  const c = arrondi([[-e, -b], [e, -b], [e, m], [a, m], [a, b], [-a, b], [-a, m], [-e, m]], w * 0.018, 4);
  return vinyle('roger', w, h, c, (g, W, H) => {
    const lettres = [['R', 0.135, 0.19], ['GER', 0.69, 0.53]];
    for (const [t, x, l] of lettres) mot(g, W, H, t, x, 0.38, 0.72, l);
    rond(g, W * 0.325, H * 0.37, W * 0.103, ROUGE, H * 0.255);
    for (const q of [-1, 0, 1]) rond(g, W * (0.325 + q * 0.04), H * (0.37 - q * 0.07), W * 0.017, '#f3f3ee');
    bloc(g, W, H, 0.215, 0.735, 0.57, 0.215, NOIR); mot(g, W, H, 'INTERNATIONAL', 0.5, 0.85, 0.17, 0.52, '#f3f3ee', 'Arial');
  }, '#f3f3ee');
}
/** « CAUTION, WEAR PROTECTIVE EQUIPMENT » et ses quatre pictogrammes. */
export const caution = (w, h) => vinyle('caution', w, h, cadre(w, h, 0.006), (g, W, H) => {
  g.strokeStyle = NOIR; g.lineWidth = W * 0.012; g.strokeRect(W * 0.05, H * 0.035, W * 0.9, H * 0.93);
  bloc(g, W, H, 0.05, 0.035, 0.9, 0.185, NOIR); mot(g, W, H, 'CAUTION', 0.5, 0.133, 0.13, 0.8, JAUNE, 'Arial');
  mot(g, W, H, 'WEAR', 0.5, 0.29, 0.085, 0.36, NOIR, 'Arial'); mot(g, W, H, 'PROTECTIVE', 0.5, 0.38, 0.085, 0.8, NOIR, 'Arial'); mot(g, W, H, 'EQUIPMENT', 0.5, 0.47, 0.085, 0.76, NOIR, 'Arial');
  bloc(g, W, H, 0.494, 0.54, 0.012, 0.4, NOIR); bloc(g, W, H, 0.14, 0.735, 0.72, 0.008, NOIR);
  const r = W * 0.125;
  [[0.29, 0.635], [0.71, 0.635], [0.29, 0.845], [0.71, 0.845]].forEach(([x, y], i) => {
    const X = x * W, Y = y * H; rond(g, X, Y, r, NOIR, r * 1.12);
    if (i === 3) { poly(g, [[-0.45, -0.6], [0.05, -0.6], [0.05, 0.05], [0.6, 0.25], [0.65, 0.5], [-0.45, 0.5]].map(([a, b]) => [X + a * r, Y + b * r]), JAUNE); return; }
    rond(g, X, Y + r * 0.1, r * 0.48, JAUNE, r * 0.66);
    if (i === 0) for (const s of [-1, 1]) rond(g, X + s * r * 0.55, Y, r * 0.2, JAUNE, r * 0.3); // protecteurs d'oreilles
    if (i === 1) { bloc(g, 1, 1, X - r * 0.5, Y - r * 0.18, r, r * 0.3, NOIR); } // lunettes
    if (i === 2) { poly(g, [[-0.7, -0.12], [-0.5, -0.62], [0, -0.82], [0.5, -0.62], [0.7, -0.12]].map(([a, b]) => [X + a * r, Y + b * r]), JAUNE); bloc(g, 1, 1, X - r * 0.7, Y - r * 0.12, r * 1.4, r * 0.09, NOIR); } // casque
  });
}, JAUNE);
/** « EMERGENCY STOP », bordure à rayures rouges. */
export const arretUrgence = (w, h) => vinyle('urgence', w, h, cadre(w, h), (g, W, H) => {
  g.save(); g.fillStyle = ROUGE; const p = W / 9; for (let i = -9; i < 18; i++) poly(g, [[i * p, H], [i * p + p * 0.5, H], [i * p + p * 0.5 + H * 0.55, 0], [i * p + H * 0.55, 0]], ROUGE); g.restore();
  bloc(g, W, H, 0.09, 0.13, 0.82, 0.74, '#efece2'); mot(g, W, H, 'EMERGENCY', 0.5, 0.31, 0.24, 0.76, ROUGE, 'Arial'); mot(g, W, H, 'STOP', 0.5, 0.64, 0.42, 0.74, ROUGE, 'Arial');
}, '#efece2');
const danger = (g, W, H, h0) => { bloc(g, W, H, 0.03, 0.03 * W / H, 0.94, h0, ROUGE); triangle(g, W * 0.14, H * (h0 * 0.62), Math.min(W * 0.055, H * h0 * 0.3), '#f1efe6'); mot(g, W, H, 'DANGER', 0.59, h0 * 0.6, h0 * 0.72, 0.68, '#f1efe6', 'Arial'); };
/** « DANGER, Lock Out for Safety. » */
export const cadenasser = (w, h) => vinyle('cadenasser', w, h, cadre(w, h), (g, W, H) => {
  danger(g, W, H, 0.21); rond(g, W / 2, H * 0.47, W * 0.29, '#1d4c9e'); bloc(g, 1, 1, W * 0.4, H * 0.47, W * 0.2, H * 0.1, '#f1efe6');
  g.strokeStyle = '#f1efe6'; g.lineWidth = W * 0.04; g.beginPath(); g.arc(W / 2, H * 0.47, W * 0.075, PI, 0); g.stroke();
  bloc(g, W, H, 0, 0.7, 1, 0.012, NOIR); mot(g, W, H, 'Lock Out', 0.46, 0.79, 0.1, 0.62, NOIR, 'Arial'); mot(g, W, H, 'for Safety.', 0.5, 0.9, 0.1, 0.74, NOIR, 'Arial');
}, '#f1efe6');
/** « DANGER, High voltage inside. DO NOT OPEN ». */
export const hauteTension = (w, h) => vinyle('haute-tension', w, h, cadre(w, h), (g, W, H) => {
  danger(g, W, H, 0.34); triangle(g, W * 0.24, H * 0.7, H * 0.2, JAUNE, NOIR); eclair(g, W * 0.24, H * 0.73, H * 0.17); bloc(g, W, H, 0.44, 0.4, 0.008, 0.54, NOIR);
  mot(g, W, H, 'High', 0.56, 0.45, 0.13, 0.2, NOIR, 'Arial'); mot(g, W, H, 'voltage', 0.64, 0.58, 0.13, 0.36, NOIR, 'Arial'); mot(g, W, H, 'inside.', 0.61, 0.72, 0.13, 0.3, NOIR, 'Arial'); mot(g, W, H, 'DO NOT OPEN', 0.71, 0.88, 0.1, 0.48, NOIR, 'Arial');
}, '#f1e9c9');
/** Petite étiquette du linteau : triangle d'avertissement sur fond blanc (texte illisible sur la photo). */
export const avertissement = (w, h) => vinyle('avertissement', w, h, cadre(w, h, 0.002), (g, W, H) => { triangle(g, W / 2, H * 0.36, W * 0.3, JAUNE, NOIR); eclair(g, W / 2, H * 0.4, W * 0.26); for (const [y, l] of [[0.7, 0.7], [0.79, 0.56], [0.88, 0.64]]) bloc(g, W, H, 0.5 - l / 2, y, l, 0.035, NOIR); }, '#efece2');
/** Bande réfléchissante à nid d'abeilles : segments [largeur, 'b' blanc | 'r' rouge]. */
export function reflechissante(segments, h) {
  const w = segments.reduce((a, [l]) => a + l, 0);
  return vinyle(`bande-${segments.flat().join('-')}-${h}`, w, h, cadre(w, h, 0.002), (g, W, H) => {
    let x = 0; for (const [l, c] of segments) { bloc(g, W, H, x / w, 0, l / w, 1, c === 'r' ? '#e2232c' : '#dcdacd'); x += l; }
    g.strokeStyle = 'rgba(90,86,76,0.28)'; g.lineWidth = Math.max(1, H * 0.012); const p = H / 6;
    for (let i = -7; i * p < W + H; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p + s * H, H); g.stroke(); }
  }, '#dcdacd', { roughness: 0.34 });
}
/** Plaque d'acier estampée du constructeur, quatre vis (« UD » ; ligne du bas à demi effacée sur la photo). */
export const plaqueUD = (c) => S.group(boite(-c / 2, c / 2, -c / 2, c / 2, 0, 0.0025, 'steel', 0.001), S.at(vinyle('ud', c * 0.985, c * 0.985, cadre(c * 0.985, c * 0.985, 0.006), (g, W, H) => {
  for (const [d, col] of [[0.008, '#4d4a46'], [-0.005, '#d2cfc8'], [0, '#aaa69f']]) {
    g.strokeStyle = col; g.lineWidth = W * 0.075; g.lineJoin = 'round'; g.save(); g.translate(d * W, d * H);
    g.beginPath(); g.moveTo(W * 0.19, H * 0.2); g.lineTo(W * 0.19, H * 0.47); g.quadraticCurveTo(W * 0.19, H * 0.6, W * 0.32, H * 0.6); g.quadraticCurveTo(W * 0.46, H * 0.6, W * 0.46, H * 0.47); g.lineTo(W * 0.46, H * 0.2); g.lineTo(W * 0.64, H * 0.2); g.quadraticCurveTo(W * 0.83, H * 0.2, W * 0.83, H * 0.4); g.quadraticCurveTo(W * 0.83, H * 0.6, W * 0.64, H * 0.6); g.lineTo(W * 0.57, H * 0.6); g.lineTo(W * 0.57, H * 0.34); g.stroke(); g.restore();
  }
  mot(g, W, H, 'UNI-DRILL', 0.507, 0.777, 0.13, 0.64, '#4d4a46', 'Arial'); mot(g, W, H, 'UNI-DRILL', 0.5, 0.77, 0.13, 0.64, '#6d6963', 'Arial');
}, '#8d8983', { metalness: 0.55, roughness: 0.42 }), [0, 0, 0.0029]), boulons([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * c * 0.42, b * c * 0.42, 0.003])), 0.007, 'z', 'steel', 0.003));
/** Plaque rouge « DR600 MU » à lettres en relief, quatre vis. */
export const plaqueDR600 = (w, h, m) => S.group(boite(-w / 2, w / 2, -h / 2, h / 2, 0, 0.004, m, 0.001), S.at(vinyle('dr600', w * 0.97, h * 0.97, cadre(w * 0.97, h * 0.97, 0.003), (g, W, H) => {
  for (const [d, c] of [[0.009, '#5a0c10'], [0, '#ec8a80']]) { mot(g, W, H, 'DR600', 0.5 + d, 0.34 + d, 0.4, 0.78, c, 'Arial'); mot(g, W, H, 'MU', 0.5 + d, 0.7 + d, 0.36, 0.4, c, 'Arial'); }
}, '#a3151b', { roughness: 0.46 }), [0, 0, 0.0044]), boulons([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * w * 0.44, b * h * 0.42, 0.0045])), 0.008, 'z', 'steel', 0.003));
/** Clavier du variateur : façade claire, afficheur éteint, deux rangs de touches. */
export const clavier = (w, h) => fus(boite(-w / 2, w / 2, -h / 2, h / 2, 0, 0.009, 'lightGrey', 0.003), S.at(vinyle('clavier', w * 0.94, h * 0.95, cadre(w * 0.94, h * 0.95), (g, W, H) => {
  bloc(g, W, H, 0.4, 0.08, 0.2, 0.05, '#55595c'); bloc(g, W, H, 0.12, 0.22, 0.76, 0.17, '#101315');
  for (const [j, y] of [0.5, 0.63].entries()) for (let i = 0; i < 3; i++) rond(g, W * (0.24 + i * 0.26), H * y, W * 0.085, j && i === 2 ? ROUGE : i === 2 ? '#2f7a45' : '#4b5054');
  bloc(g, W, H, 0.18, 0.75, 0.24, 0.045, '#4b5054'); bloc(g, W, H, 0.56, 0.75, 0.24, 0.045, '#4b5054'); bloc(g, W, H, 0.3, 0.89, 0.4, 0.03, ROUGE);
}, '#d3d6d5'), [0, 0, 0.0094]));
/** Coup-de-poing d'arrêt d'urgence de 40 mm sur collerette jaune, saillie vers +Z. */
export const coupDePoing = () => fus(S.group(S.cyl(0.03, 0.004, 'yellow', { axis: 'z', seg: 40, pos: [0, 0, 0.002] }), disque(0.0125, 0.004, 0.02, 'black', 'z'), S.lathe([[0, 0.018], [0.0165, 0.018], [0.02, 0.022], [0.02, 0.029], [0.0165, 0.0345], [0, 0.036]], 'red', { axis: 'z', seg: 40 })));
