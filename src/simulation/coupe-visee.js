// Visée d'un nom : quelle pièce la caméra voit-elle d'abord au point du nom ? Le point d'un nom doit toujours être sur SA pièce
// (critiques du 2026-12-22 : « Core » posé sur le core lifter, « Spearhead » dans l'eau). Un rayon part de la caméra vers ce point ;
// la première pièce touchée doit être la bonne. Ne comptent pas : ce qui est caché ou enlevé par un plan de coupe, le verre des
// pièces transparentes, l'eau, la roche en voile, les flèches et les traits. Une tranche de coupe compte : le rayon entre dans la
// pièce coupée et touche sa paroi par l'intérieur (d'où les deux faces des triangles).
// Sert à deux choses : poser un nom (coupe-noms.js, option voir) et le contrôle des noms montrés (controler, pour les essais).
import * as THREE from 'three';
import { visable, viser } from './coupe-rayon.js'; // (triangles rangés en tranches : un rayon n'en essaie que quelques centaines)

const rayon = new THREE.Raycaster(), _n = new THREE.Vector2(), touches = [], lot = [];
// opacité au-dessous de laquelle on voit à travers (la roche en voile : 0,13 ; valeur non validée, à l'œil)
const PLEIN = 0.6;
const solide = (m) => !!m && m.visible && (m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) && !(m.transparent && m.opacity < PLEIN);
/** Ce point est-il enlevé par les plans de coupe de sa matière ? */
function enleve(m, p) {
  const l = m.clippingPlanes;
  if (!l || !l.length) return false;
  let n = 0;
  for (const q of l) if (q.distanceToPoint(p) < 0) n++;
  return m.clipIntersection ? n === l.length : n > 0;
}
// La carotte est étirée dans son nuanceur (coupe-carotte.js : sommets en vraie longueur, arrêtés à uFin, ramenés à 0..1) : visée
// comme un cylindre de longueur 1 dans son repère
const _inv = new THREE.Matrix4(), _r = new THREE.Ray();
function viserCarotte(o) {
  _r.copy(rayon.ray).applyMatrix4(_inv.copy(o.matrixWorld).invert()); // (direction normée par Ray : t en unités locales)
  const { origin: p, direction: d } = _r, R = o.geometry.boundingBox.max.y, a = d.y * d.y + d.z * d.z, b = p.y * d.y + p.z * d.z, q = b * b - a * (p.y * p.y + p.z * p.z - R * R);
  if (q < 0 || a < 1e-9) return;
  for (const t of [(-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a]) {
    const x = p.x + t * d.x;
    if (t <= 0 || x < 0 || x > 1) continue;
    const point = _r.at(t, new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    touches.push({ object: o, point, distance: point.distanceTo(rayon.ray.origin), face: null });
    return;
  }
}
let loin = Infinity; // pièce la plus proche trouvée jusqu'ici sur ce rayon
function visiter(o) {
  if (!o.visible) return;
  if (o.isMesh && !o.userData.verre && !o.userData.contour && !o.userData.pasVise) {
    const m = o.material;
    if (Array.isArray(m) ? m.some(solide) : solide(m)) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); // (écarte tout de suite les pièces loin du rayon)
      if (m.userData?.roc?.uFin.value > 0) viserCarotte(o);
      else if (visable(o)) loin = viser(o, m, rayon.ray, enleve, touches, loin);
      else {
        lot.length = 0;
        if (Array.isArray(m)) lot.push(...m); else lot.push(m);
        const faces = lot.map((x) => x.side);
        for (const x of lot) x.side = THREE.DoubleSide;
        o.raycast(rayon, touches);
        lot.forEach((x, i) => { x.side = faces[i]; });
      }
    }
  }
  for (const c of o.children) visiter(c);
}
/** Première pièce vue sous racine au point (x, y) d'un calque l × h : { objet, point }, ou null. */
export function vuAuPoint(racine, camera, x, y, l, h) {
  rayon.setFromCamera(_n.set((2 * x) / l - 1, 1 - (2 * y) / h), camera);
  touches.length = 0; loin = Infinity;
  visiter(racine);
  let mieux = null;
  for (const t of touches) {
    if (mieux && t.distance >= mieux.distance) continue;
    const m = Array.isArray(t.object.material) ? t.object.material[t.face?.materialIndex || 0] : t.object.material;
    if (solide(m) && !enleve(m, t.point)) mieux = t;
  }
  touches.length = 0;
  return mieux ? { objet: mieux.object, point: mieux.point } : null;
}

/** Pièce d'un maillage de la coupe du trou (userData.foyer ou userData.piece, du maillage vers la racine). */
export function pieceTrou(o) {
  for (let a = o; a; a = a.parent) if (a.userData.foyer || a.userData.piece) return a.userData.foyer || a.userData.piece;
  return null;
}
// nom écrit → pièces où son point peut tomber (termes anglais ; un nom sans pièce, comme « Kerf » ou l'eau, n'est pas contrôlé)
const PIECES_DE = [
  [/\bcase\b/, 'boitier'], [/core lifter(?! case)/, 'arrache'], [/stop ring/, 'arretoir'], [/reaming shell/, 'alesoir'],
  [/\bbit\b|waterways|matrix|inner shoulder/, 'couronne'], [/full inner tube|empty inner tube|tubes/, 'boitier arrache arretoir carotte'], [/overshot and .*inner tube|rods and tubes/, 'tete'], // (« Full inner tube » seul : jamais sur la tête)
  [/inner tube|tubes/, 'interieur'], [/outer tube|tubes/, 'exterieur'],
  [/\brods?\b/, 'tiges raccords exterieur'], [/couplings?/, 'raccords'], [/landing ring/, 'bague'], [/overshot/, 'overshot'], [/head|spearhead|\bball\b|latches/, 'tete'],
  [/\bcore\b(?! (?:lifter|barrel))/, 'carotte'],
], _pieces = new Map();
/** « Outer tube and bit (…) » → ['couronne', 'exterieur'] ; null : rien à contrôler. */
export function piecesDuNom(nom) {
  if (!_pieces.has(nom)) {
    const en = nom.split('(')[0].toLowerCase(), l = PIECES_DE.filter(([r]) => r.test(en)).flatMap(([, p]) => p.split(' '));
    _pieces.set(nom, l.length ? l : null);
  }
  return _pieces.get(nom);
}

// à côté du point aussi (px) : un point posé juste au bord de sa pièce est bon
const AUTOUR = [[0, 0], [0, 3], [0, -3], [3, 0], [-3, 0]];
/** creerVisee(camera) : voit(racine, piece, p, l, h, pieceDe) → la caméra voit-elle une des pièces (ids) au point p du calque ? */
export function creerVisee(camera) {
  const quoi = (racine, p, l, h, pieceDe) => { const t = vuAuPoint(racine, camera, p.x, p.y, l, h); return t ? pieceDe(t.objet) || '?' : null; };
  return {
    quoi,
    voit(racine, pieces, p, l, h, pieceDe) {
      for (const [dx, dy] of AUTOUR) { const q = quoi(racine, { x: p.x + dx, y: p.y + dy }, l, h, pieceDe); if (pieces.includes(q)) return true; }
      return false;
    },
    /** Contrôle des noms montrés (ancres : creerNoms().ancres) : ceux dont le point ne tombe pas sur leur pièce, avec ce qu'il touche. */
    controler(racine, ancres, l, h, pieceDe) {
      return ancres.filter((a) => a.piece).map((a) => ({ nom: a.nom, mot: a.mot, genre: a.genre, attendu: a.piece.join(' '), touche: quoi(racine, a, l, h, pieceDe), garde: a.garde, x: Math.round(a.x), y: Math.round(a.y), bon: this.voit(racine, a.piece, a, l, h, pieceDe) }));
    },
  };
}
