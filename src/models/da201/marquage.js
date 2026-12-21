// Marquage du DA201 relevé sur les photos de l'unité MRI 1078 : autocollants « DA201 » et « SANDVIK » du flanc
// gauche (trousse d'autocollants ISO CX006274B), grille en losanges du même flanc et grille ajourée en lettres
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

/** Grille en losanges (métal déployé) vue au travers d'une ouverture : fond sombre, mailles. */
export function grilleLosanges(w, h, pos, ry) {
  const m = materiau('losanges', 512, 512, (g, W, H) => {
    g.fillStyle = '#121314'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#5a2a2a'; g.lineWidth = 5;
    const p = 22;
    for (let k = -H; k < W + H; k += p) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H * 0.6, H); g.stroke();
      g.beginPath(); g.moveTo(k, H); g.lineTo(k + H * 0.6, 0); g.stroke();
    }
    g.strokeStyle = '#9a1a1e'; g.lineWidth = 14; g.strokeRect(0, 0, W, H);
  }, { metalness: 0.3, roughness: 0.7 });
  return plan(w, h, m, pos, ry);
}

/** Grille ajourée en lettres « MRI » du caisson moteur : lettres sombres, treillis visible au travers. */
export function grilleMRI(w, h, pos, ry) {
  const m = materiau('mri', 1024, 400, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#151515';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = police(H * 1.0);
    const lx = W / g.measureText('MRI').width;
    g.save(); g.translate(W / 2, H / 2 + H * 0.05); g.scale(Math.min(lx * 0.98, 1.4), 1); g.fillText('MRI', 0, 0); g.restore();
    // lettres découpées en fentes horizontales (photo) : barrettes de la tôle rouge laissées entre les fentes
    g.globalCompositeOperation = 'destination-out';
    for (let y = 6, k = 0; y < H; y += 26, k++) { g.fillRect(0, y, W, 8); for (let x = (k % 2) * 50; x < W; x += 100) g.fillRect(x, y, 7, 26); }
    g.globalCompositeOperation = 'source-over';
  });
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
