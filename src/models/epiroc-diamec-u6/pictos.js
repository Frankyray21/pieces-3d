// Plaques imprimées des manuels : tableau de démarreur (Diamec Smart 6, 3.2) et panneaux du manipulateur (RHS, 3.2).
// Pictogrammes redessinés d'après les figures ; les numéros imprimés au bas des plaques ne sont pas repris.
import * as THREE from 'three';

const cache = new Map();
const NOIR = '#151517', BLANC = '#f4f4f1', JAUNE = '#f7d21a';

/** Dessins, dans un repère en millièmes : c = contexte, (x, y) = centre, s = demi-taille. */
const trait = (c, pts, ferme = false) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (ferme) c.closePath(); };
const D = {
  eclair(c, x, y, s) { trait(c, [[x + 0.25 * s, y - s], [x - 0.35 * s, y + 0.1 * s], [x + 0.25 * s, y - 0.05 * s], [x - 0.15 * s, y + s]]); c.stroke(); },
  triangle(c, x, y, s) { trait(c, [[x, y - s], [x + 1.1 * s, y + 0.85 * s], [x - 1.1 * s, y + 0.85 * s]], true); c.stroke(); },
  moteur(c, x, y, s) { c.strokeRect(x - 0.5 * s, y - 0.8 * s, s, 1.6 * s); c.beginPath(); c.moveTo(x, y - s); c.lineTo(x, y - 0.8 * s); c.moveTo(x, y + 0.8 * s); c.lineTo(x, y + s); c.stroke(); D.eclair(c, x, y, 0.45 * s); },
  thermo(c, x, y, s) { c.beginPath(); c.arc(x, y + 0.7 * s, 0.2 * s, 0, 7); c.fill(); c.stroke(); c.strokeRect(x - 0.1 * s, y - 0.9 * s, 0.2 * s, 1.4 * s); },
  phases(c, x, y, s) { for (let i = 0; i < 3; i++) { const a = -2.4 + i * 2.094; c.beginPath(); c.arc(x, y, 0.85 * s, a, a + 1.4); c.stroke(); } c.fillRect(x - 0.08 * s, y - 0.5 * s, 0.16 * s, 0.6 * s); c.fillRect(x - 0.08 * s, y + 0.25 * s, 0.16 * s, 0.16 * s); },
  huile(c, x, y, s) { trait(c, [[x - 0.75 * s, y - 0.9 * s], [x - 0.75 * s, y + 0.9 * s], [x + 0.75 * s, y + 0.9 * s], [x + 0.75 * s, y - 0.9 * s]]); c.stroke(); c.beginPath(); c.arc(x, y + 0.3 * s, 0.3 * s, -0.5, 3.64); c.lineTo(x, y - 0.4 * s); c.closePath(); c.stroke(); },
  arret(c, x, y, s) { c.beginPath(); c.arc(x, y, 0.9 * s, 0, 7); c.stroke(); trait(c, [[x - 0.6 * s, y - 0.35 * s], [x + 0.6 * s, y - 0.35 * s], [x, y + 0.6 * s]], true); c.stroke(); },
  marche(c, x, y, s) { c.beginPath(); c.arc(x, y, 0.8 * s, -0.95, Math.PI + 0.95); c.stroke(); c.beginPath(); c.moveTo(x, y - s); c.lineTo(x, y); c.stroke(); },
  coffret(c, x, y, s) { c.strokeRect(x - s, y - 0.7 * s, 2 * s, 1.4 * s); },
};

/** Bandeau des six voyants (A à F) ou plaque de commande (G, H, J, K). */
const DESSINS = {
  voyants(c, L, H) {
    c.fillStyle = NOIR; c.fillRect(0, 0, L, H);
    c.strokeStyle = c.fillStyle = BLANC; c.lineWidth = H * 0.022;
    const y = H * 0.25, s = H * 0.15, x = (i) => L * (0.5 + (i - 2.5) * (0.076 / 0.46));
    D.triangle(c, x(0), y, s); D.eclair(c, x(0), y + s * 0.2, s * 0.5);
    D.moteur(c, x(1) - s * 0.3, y, s); D.thermo(c, x(1) + s * 0.6, y, s);
    D.phases(c, x(2), y, s);
    D.huile(c, x(3), y, s); trait(c, [[x(3) - 1.5 * s, y], [x(3) - s, y + 0.35 * s], [x(3) - 1.5 * s, y + 0.7 * s]], true); c.stroke();
    D.huile(c, x(4) - s * 0.3, y, s); D.thermo(c, x(4) + s * 0.8, y, s);
    D.arret(c, x(5), y, s);
  },
  G(c, L, H) { fond(c, L, H); D.marche(c, L * 0.34, H * 0.15, L * 0.14); D.moteur(c, L * 0.68, H * 0.15, L * 0.19); },
  H(c, L, H) {
    fond(c, L, H); D.coffret(c, L * 0.28, H * 0.18, L * 0.14); D.eclair(c, L * 0.62, H * 0.18, L * 0.12);
    c.fillRect(L * 0.79, H * 0.12, L * 0.04, H * 0.12); D.coffret(c, L * 0.3, H * 0.84, L * 0.15); D.eclair(c, L * 0.28, H * 0.84, L * 0.07);
    c.beginPath(); c.arc(L * 0.74, H * 0.84, L * 0.09, 0, 7); c.stroke();
    c.beginPath(); c.arc(L * 1.4, H * 0.5, L * 0.72, Math.PI - 0.62, Math.PI + 0.62); c.stroke();
  },
  J(c, L, H) { fond(c, L, H); D.coffret(c, L * 0.32, H * 0.14, L * 0.17); trait(c, [[L * 0.12, H * 0.21], [L * 0.52, H * 0.21]]); c.stroke(); trait(c, [[L * 0.66, H * 0.23], [L * 0.76, H * 0.17], [L * 0.7, H * 0.08], [L * 0.86, H * 0.06]]); c.stroke(); },
  K(c, L, H) { fond(c, L, H); D.marche(c, L * 0.5, H * 0.11, L * 0.11); c.font = `700 ${L * 0.24}px sans-serif`; c.textAlign = 'center'; c.fillText('RCS', L / 2, H * 0.28); },
  // Panneaux du RHS : plaque grise à quatre vis, crochet de levage ou écrasement des mains.
  levage(c, L, H) {
    panneau(c, L, H, BLANC); c.strokeStyle = c.fillStyle = NOIR; c.lineWidth = L * 0.035;
    c.beginPath(); c.arc(L * 0.5, H * 0.33, L * 0.15, 0, 7); c.stroke();
    trait(c, [[L * 0.5, H * 0.23], [L * 0.58, H * 0.33], [L * 0.42, H * 0.33]], true); c.fill(); c.fillRect(L * 0.47, H * 0.32, L * 0.06, H * 0.1);
    c.lineWidth = L * 0.07; c.beginPath(); c.moveTo(L * 0.5, H * 0.49); c.lineTo(L * 0.5, H * 0.56); c.arc(L * 0.49, H * 0.67, L * 0.1, -1.2, 2.9); c.stroke();
  },
  mains(c, L, H) {
    panneau(c, L, H, JAUNE); c.strokeStyle = c.fillStyle = NOIR; c.lineWidth = L * 0.045; c.lineJoin = 'round';
    trait(c, [[L * 0.5, H * 0.18], [L * 0.83, H * 0.76], [L * 0.17, H * 0.76]], true); c.stroke();
    c.fillRect(L * 0.29, H * 0.55, L * 0.12, H * 0.13); c.fillRect(L * 0.59, H * 0.55, L * 0.12, H * 0.13);
    c.lineWidth = L * 0.03; for (const d of [-0.07, -0.025, 0.02, 0.065]) { c.beginPath(); c.moveTo(L * (0.5 + d), H * 0.4); c.lineTo(L * (0.5 + d * 0.6), H * 0.58); c.stroke(); }
    c.fillRect(L * 0.45, H * 0.55, L * 0.1, H * 0.15);
  },
};
function fond(c, L, H) { c.fillStyle = NOIR; c.fillRect(0, 0, L, H); c.strokeStyle = c.fillStyle = BLANC; c.lineWidth = L * 0.03; }
function panneau(c, L, H, couleur) {
  c.fillStyle = '#9ba2a6'; c.fillRect(0, 0, L, H);
  c.fillStyle = couleur; trait(c, [[0.2, 0.08], [0.8, 0.08], [0.92, 0.2], [0.92, 0.8], [0.8, 0.92], [0.2, 0.92], [0.08, 0.8], [0.08, 0.2]].map(([x, y]) => [x * L, y * H]), true); c.fill();
  c.fillStyle = '#e9ebec'; for (const x of [0.08, 0.92]) for (const y of [0.08, 0.92]) { c.beginPath(); c.arc(x * L, y * H, L * 0.03, 0, 7); c.fill(); }
}

function matiere(nom, l, h) {
  if (cache.has(nom)) return cache.get(nom);
  let map = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = l >= h ? 768 : Math.round((256 * l) / h) * 2; cv.height = l >= h ? Math.round((768 * h) / l) : 512;
    if (l === h) cv.width = cv.height = 256;
    const ctx = cv.getContext?.('2d');
    if (ctx) { DESSINS[nom](ctx, cv.width, cv.height); map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
  }
  const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0x202226, map, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, name: `diamec-picto-${nom}` });
  cache.set(nom, m);
  return m;
}

/** Plaque imprimée l × h centrée en pos, tournée de ry autour de y (0 : face vers +z). */
export function picto(nom, l, h, pos, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), matiere(nom, l, h));
  m.name = `picto-${nom}`;
  m.position.set(...pos);
  m.rotation.y = ry;
  return m;
}
