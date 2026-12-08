// Autocollants et marquages de la LP12 MRI 4845, relevés sur les photos de la machine : écusson « Machines Roger
// International », numéro d'unité « MRI4845 », lettres « LP12 » des garde-boue, avertissements d'articulation,
// plaque « UNI-DRILL », étiquettes. Dessinés sur une toile 2D (texture) ; hors navigateur (contrôle des modèles
// dans Node), une simple plaque de la couleur de fond les remplace.
import * as THREE from 'three';

const POLICE = "'Arial Black', 'Arial Bold', Impact, 'Helvetica Neue', Arial, sans-serif";
const cache = new Map();

/** Rectangle à coins arrondis sur la toile. */
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Texte ajusté à la largeur maxW, centré en (x, y). */
function texte(c, t, x, y, px, maxW, { poids = 900, police = POLICE, couleur = '#111', espacement = 0 } = {}) {
  c.font = `${poids} ${px}px ${police}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = couleur;
  if (espacement && 'letterSpacing' in c) c.letterSpacing = `${espacement}px`;
  const w = c.measureText(t).width;
  c.save();
  c.translate(x, y);
  if (w > maxW) c.scale(maxW / w, 1);
  c.fillText(t, 0, 0);
  c.restore();
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}

const DESSINS = {
  // Écusson Machines Roger International : plaque blanche à liseré noir, onglets noirs « MACHINES » et
  // « INTERNATIONAL », « ROGER » en capitales grasses, le O remplacé par un disque rouge à points blancs.
  roger: { px: [512, 300], fond: 'white', dessine(c, W, H) {
    c.fillStyle = '#111';
    rr(c, 96, 6, 320, 96, 14); c.fill();
    rr(c, 96, H - 102, 320, 96, 14); c.fill();
    c.fillStyle = '#111';
    rr(c, 6, 62, W - 12, H - 124, 30); c.fill();
    c.fillStyle = '#f4f4f2';
    rr(c, 18, 74, W - 36, H - 148, 20); c.fill();
    texte(c, 'MACHINES', W / 2, 36, 40, 280, { couleur: '#f4f4f2', poids: 700, police: 'Arial, Helvetica, sans-serif', espacement: 4 });
    texte(c, 'INTERNATIONAL', W / 2, H - 34, 30, 290, { couleur: '#f4f4f2', poids: 700, police: 'Arial, Helvetica, sans-serif', espacement: 3 });
    // R · disque · GER
    c.font = `900 128px ${POLICE}`;
    c.textBaseline = 'middle';
    c.fillStyle = '#111';
    const y = H / 2 + 6;
    const wR = c.measureText('R').width, wG = c.measureText('GER').width, d = 104;
    const k = Math.min(1, (W - 70) / (wR + d + wG + 12));
    c.save();
    c.translate(W / 2, y);
    c.scale(k, 1);
    const x0 = -(wR + d + wG + 12) / 2;
    c.textAlign = 'left';
    c.fillText('R', x0, 0);
    c.fillText('GER', x0 + wR + d + 12, 0);
    c.fillStyle = '#d2161e';
    c.beginPath(); c.arc(x0 + wR + 6 + d / 2, -2, d / 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f4f4f2';
    for (const [dx, dy, r] of [[-14, -10, 11], [16, 12, 11], [-20, 22, 6], [22, -22, 6]]) {
      c.beginPath(); c.arc(x0 + wR + 6 + d / 2 + dx, -2 + dy, r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  } },
  // Numéro d'unité : « MRI » gras et « 4845 » à empattements, noirs, sans fond.
  mri4845: { px: [640, 150], fond: null, dessine(c, W, H) {
    c.textBaseline = 'middle';
    c.fillStyle = '#141414';
    c.textAlign = 'left';
    c.font = `900 124px ${POLICE}`;
    const w1 = c.measureText('MRI').width;
    c.font = "700 132px Georgia, 'Times New Roman', serif";
    const w2 = c.measureText('4845').width;
    const k = Math.min(1, (W - 16) / (w1 + w2 + 8));
    c.save();
    c.translate(8, H / 2 + 4);
    c.scale(k, 1);
    c.font = `900 124px ${POLICE}`;
    c.fillText('MRI', 0, 0);
    c.font = "700 132px Georgia, 'Times New Roman', serif";
    c.fillText('4845', w1 + 8, 0);
    c.restore();
  } },
  // « LP12 » découpé au laser dans la tôle des garde-boue : traits fins sombres.
  lp12: { px: [512, 180], fond: null, dessine(c, W, H) {
    texte(c, 'LP12', W / 2, H / 2 + 6, 150, W - 20, { poids: 300, police: "'Helvetica Neue', Arial, sans-serif", couleur: '#3a0b0d', espacement: 14 });
  } },
  // Avertissement d'articulation (500-1188) : fond rouge, pictogramme et texte blancs.
  warning: { px: [420, 150], fond: 'lampRed', dessine(c, W, H) {
    c.fillStyle = '#c8141c'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, W - 12, H - 12);
    c.strokeRect(18, 22, 106, H - 44);
    c.beginPath(); c.moveTo(71, 40); c.lineTo(110, 108); c.lineTo(32, 108); c.closePath(); c.stroke();
    texte(c, 'WARNING', 268, 44, 46, 260, { couleur: '#fff', poids: 700, police: 'Arial, Helvetica, sans-serif' });
    c.font = '600 17px Arial, Helvetica, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center';
    ['TO AVOID SERIOUS INJURY', 'DO NOT ENTER ARTICULATION', 'AREA WHEN ENGINE IS RUNNING.'].forEach((t, i) => c.fillText(t, 268, 82 + i * 20));
  } },
  // Plaque gravée « UD UNI-DRILL » de la porte du panneau.
  unidrill: { px: [300, 300], fond: 'grey', dessine(c, W, H) {
    c.fillStyle = '#9a9c9e'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#5a5c5e'; c.lineWidth = 6; rr(c, 10, 10, W - 20, H - 20, 14); c.stroke();
    texte(c, 'UD', W / 2, 120, 150, 220, { couleur: '#55585b', poids: 700, police: 'Arial, Helvetica, sans-serif' });
    texte(c, 'UNI-DRILL', W / 2, 236, 44, 240, { couleur: '#55585b', poids: 700, police: 'Arial, Helvetica, sans-serif', espacement: 3 });
  } },
  // Étiquette noire à deux lignes du distributeur du bras.
  stinger: { px: [240, 240], fond: 'black', dessine(c, W, H) {
    c.fillStyle = '#151515'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#eee'; c.lineWidth = 4; c.strokeRect(8, 8, W - 16, H / 2 - 12); c.strokeRect(8, H / 2 + 4, W - 16, H / 2 - 12);
    const o = { couleur: '#eee', poids: 700, police: 'Arial, Helvetica, sans-serif' };
    texte(c, 'STINGER', W / 2, 42, 34, 200, o); texte(c, 'CYLINDER', W / 2, 82, 34, 200, o);
    texte(c, 'MAST', W / 2, 160, 34, 200, o); texte(c, 'EXTENSION', W / 2, 200, 34, 200, o);
  } },
  // Étiquette blanche du carburant.
  diesel: { px: [300, 170], fond: 'white', dessine(c, W, H) {
    c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#111'; c.lineWidth = 6; c.strokeRect(14, 26, 96, 118);
    c.fillStyle = '#111'; c.fillRect(34, 50, 46, 40);
    const o = { couleur: '#111', poids: 700, police: 'Arial, Helvetica, sans-serif' };
    texte(c, 'DIESEL', 204, 52, 40, 160, o); texte(c, 'FUEL', 204, 94, 40, 160, o);
    texte(c, 'DIN EN 590', 204, 134, 20, 160, o);
  } },
  // Bandeau « turbo II » du préfiltre.
  turbo: { px: [300, 90], fond: 'black', dessine(c, W, H) {
    c.fillStyle = '#17181a'; c.fillRect(0, 0, W, H);
    texte(c, 'turbo II', W / 2, H / 2 + 2, 62, W - 30, { couleur: '#f0f0f0', poids: 700, police: "Georgia, 'Times New Roman', serif" });
  } },
  // Repères A et B des orifices de l'unité de rotation.
  a: { px: [96, 96], fond: 'black', dessine(c, W, H) { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); texte(c, 'A', W / 2, H / 2 + 4, 76, 80, { couleur: '#fff', poids: 700, police: 'Arial, sans-serif' }); } },
  b: { px: [96, 96], fond: 'black', dessine(c, W, H) { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); texte(c, 'B', W / 2, H / 2 + 4, 76, 80, { couleur: '#fff', poids: 700, police: 'Arial, sans-serif' }); } },
  // Étiquette blanche générique (plaque d'huile, de capacité…) : lignes de texte suggérées.
  etiquette: { px: [200, 200], fond: 'white', dessine(c, W, H) {
    c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#222';
    for (let i = 0; i < 5; i++) c.fillRect(22, 28 + i * 22, W - 44 - (i % 2) * 30, 8);
    c.strokeStyle = '#222'; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, 160, 22, 0, Math.PI * 2); c.stroke();
  } },
};

function texture(nom) {
  if (cache.has(nom)) return cache.get(nom);
  const d = DESSINS[nom];
  const [W, H] = d.px;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  d.dessine(cv.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = `decal-${nom}`;
  cache.set(nom, m);
  return m;
}

/**
 * Autocollant plan, face vers +Z, centré à l'origine : nom du dessin, largeur w (m) ; la hauteur suit les
 * proportions du dessin.
 */
export function decal(api, nom, w) {
  const d = DESSINS[nom];
  if (!d) throw new Error(`Autocollant inconnu : ${nom}`);
  const h = (w * d.px[1]) / d.px[0];
  if (typeof document === 'undefined') {
    return d.fond ? api.S.box(w, h, 0.0006, d.fond) : new THREE.Group();
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texture(nom));
  m.userData.decal = true;
  return m;
}
