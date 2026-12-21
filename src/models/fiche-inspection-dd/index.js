// Fiche d'inspection « Foreuse au diamant sous-terre » (formulaire MA4657056
// de Machines Roger International, août 2026) en 3D : une feuille de
// 5 1/2 × 8 1/2 po (format des deux pages du PDF) imprimée des deux côtés.
//
// Page 1 du PDF (recto) : en-tête (nom, date, no de la foreuse, quart, heures),
// légende, VÉRIFICATIONS AVANT DÉMARRAGE (1 à 25) et APRÈS DÉMARRAGE (1 à 4).
// Page 2 (verso) : APRÈS DÉMARRAGE (5 à 10), VÉRIFICATIONS SUPPLÉMENTAIRES
// (1 à 7), consigne des items rouges, signatures, inspection conjointe,
// commentaires.
//
// Les deux faces sont les pages du PDF elles-mêmes (images publiées avec la
// fiche), posées en texture : la fiche se lit telle qu'imprimée. Recto verso
// sur une seule feuille et épaisseur du papier (0,1 mm) : supposés.
//
// Repère : feuille debout face à l'observateur (Z vers lui), Y vers le haut,
// centrée en x, bas de la feuille à y = 0. Modèle en mètres.
import * as THREE from 'three';

const IN = 0.0254;
export const FEUILLE = { w: 5.5 * IN, h: 8.5 * IN, t: 0.0001 };

// Texture chargée après coup : la visionneuse (rendu à la demande) doit redessiner.
const redessiner = () => window.dispatchEvent(new Event('pieces3d:redessiner'));
const cache = new Map();
/** Page du PDF en texture. */
function page(nom) {
  if (cache.has(nom)) return cache.get(nom);
  let tex = null;
  if (typeof document !== 'undefined') {
    const base = (import.meta.env && import.meta.env.BASE_URL) || './';
    tex = new THREE.TextureLoader().load(`${base}equipment/fiche-inspection-dd/pages/${nom}.webp`, redessiner);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }
  cache.set(nom, tex);
  return tex;
}

const papier = (map) => new THREE.MeshStandardMaterial({ color: 0xf3f8ff, map, bumpMap: grain(), bumpScale: 0.5, vertexColors: true, roughness: 0.88, metalness: 0 });

/** Grain des fibres du papier (relief très léger), dessiné une fois. */
let fibres;
function grain() {
  if (fibres !== undefined || typeof document === 'undefined') return fibres ?? null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#808080';
  x.fillRect(0, 0, 256, 256);
  let g = 7;
  const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  for (let i = 0; i < 2600; i++) {
    const a = alea() * Math.PI, l = 3 + alea() * 9, px = alea() * 256, py = alea() * 256;
    x.strokeStyle = alea() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)';
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  fibres = new THREE.CanvasTexture(c);
  fibres.wrapS = fibres.wrapT = THREE.RepeatWrapping;
  fibres.repeat.set(4, 6);
  return fibres;
}

/** Papier manipulé : bords et coins du bas un peu ternis par les doigts (couleur des sommets), texte intact. */
function ternir(geo, w, h) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getX(i)) / (w / 2), v = -p.getY(i) / (h / 2);
    const bord = Math.max(u, Math.abs(v)) ** 10, coin = Math.max(0, u * v) ** 5 * (v > 0 ? 1 : 0);
    const inegal = 0.6 + 0.4 * Math.sin(p.getY(i) * 97 + p.getX(i) * 61);
    const k = Math.min(1, (0.6 * bord + 0.9 * coin) * inegal);
    c.set([1 - 0.17 * k, 1 - 0.2 * k, 1 - 0.27 * k], 3 * i);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

/**
 * La feuille : deux faces minces, recto (+Z, page 1) et verso (−Z, page 2,
 * retournée pour se lire sans miroir vue de derrière), un matériau par
 * maillage (la visionneuse ne gère pas les maillages à plusieurs matériaux).
 */
function feuille() {
  const { w, h, t } = FEUILLE;
  const g = new THREE.Group();
  const face = (nom, dos) => {
    const geo = new THREE.PlaneGeometry(w, h, 20, 30);
    if (dos) geo.rotateY(Math.PI);
    geo.translate(0, 0, dos ? -t / 2 : t / 2);
    // Feuille de papier jamais tout à fait plane : léger galbe et coin du bas qui rebique (3 mm au plus).
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
      p.setZ(i, p.getZ(i) + 0.0012 * (u * u - 0.4) + 0.0022 * Math.max(0, (u - v) / 2 - 0.45) ** 2 * 3.3);
    }
    geo.computeVertexNormals();
    ternir(geo, w, h);
    const m = new THREE.Mesh(geo, papier(page(nom)));
    m.userData.noEdges = true;
    m.name = dos ? 'verso' : 'recto';
    return m;
  };
  g.add(face('P01', false), face('P02', true));
  g.position.y = h / 2;
  return g;
}

/** P01 — Recto : en-tête, vérifications avant démarrage. */
export function P01(api) {
  api.part('1', feuille(), [0, 0, 0.04]);
  return { view: { dir: [0.25, 0.15, 1] } };
}

/** P02 — Verso : fin des vérifications après démarrage, supplémentaires, signatures. */
export function P02(api) {
  const f = feuille();
  // Feuille retournée de côté (demi-tour sur l'axe vertical) : le verso face à soi.
  f.rotation.y = Math.PI;
  api.part('1', f, [0, 0, 0.04]);
  return { view: { dir: [-0.25, 0.15, 1] } };
}

export default { P01, P02 };
