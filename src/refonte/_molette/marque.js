// Marquage en relief des outils forgés : lettres à flancs en dépouille, comme sorties d'une matrice, posées sur la face y = 0 et lues d'en haut.
import * as THREE from 'three';
import { facesPlanes } from '../../viewer/shapes.js';
import G from './glyphes.js';

function formes(c) {
  const t = G[c].o.split(' '), p = new THREE.ShapePath(); let i = 0;
  const n = () => +t[i++];
  while (i < t.length) {
    const k = t[i++];
    if (k === 'm') p.moveTo(n(), n());
    else if (k === 'l') p.lineTo(n(), n());
    else if (k === 'q') { const x = n(), y = n(), a = n(), b = n(); p.quadraticCurveTo(a, b, x, y); }
  }
  return p.toShapes();
}

const CAP = 1013;
/** Longueur du texte pour une hauteur de capitale h. */
export const longueur = (texte, h) => [...texte].reduce((s, c) => s + (c === ' ' ? 360 : G[c].ha), 0) * (h / CAP);

/**
 * Texte centré sur l'origine : ligne le long de X, haut des lettres vers −Z, saillie vers +Y (mm → géométrie en mètres).
 * h : hauteur des capitales ; relief : saillie ; pied : partie noyée sous la face.
 */
export function relief(texte, h, saillie = 0.5, { pied = 0.3, courbe = 5, gris = 1 } = {}) {
  const k = h / CAP, L = longueur(texte, h), pos = [], b = saillie * 0.78, depouille = saillie * 0.42; let x = -L / 2;
  for (const c of texte) {
    if (c === ' ') { x += 360 * k; continue; }
    const e = facesPlanes(new THREE.ExtrudeGeometry(formes(c), { depth: (saillie + pied - b) / k, bevelEnabled: true, bevelThickness: b / k, bevelSize: depouille / k, bevelOffset: -depouille / k / 2, bevelSegments: 2, curveSegments: courbe }));
    const g = e.index ? e.toNonIndexed() : e, a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      if (Math.max(a[i + 2], a[i + 5], a[i + 8]) < 1e-3) continue;             // dessous noyé : inutile
      for (let j = 0; j < 9; j += 3) pos.push((a[i + j] * k + x) / 1000, (a[i + j + 2] * k - pied) / 1000, (h / 2 - a[i + j + 1] * k) / 1000);
    }
    x += G[c].ha * k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Dessus des lettres poli par la main, pied encrassé.
  const col = pos.map((_, i) => gris * (0.55 + 0.45 * Math.min(1, Math.max(0, pos[i - (i % 3) + 1] * 1000 / saillie))));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aCreux', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 === 1).map((y) => 0.62 * Math.max(0, 1 - Math.max(0, y * 1000) / (0.45 * saillie))), 1));
  // Normales adoucies entre facettes voisines de moins de 43°, vives au-delà ; coordonnées au micron pour retrouver les voisines.
  const n = pos.length / 3, F = new Float32Array(n), voisins = new Map(), nor = new Float32Array(n * 3), u = new THREE.Vector3(), v = new THREE.Vector3(), cle = (i) => (Math.round((pos[i * 3] + 0.1) * 1e6) * 1e4 + Math.round((pos[i * 3 + 1] + 0.001) * 1e6)) * 1e5 + Math.round((pos[i * 3 + 2] + 0.02) * 1e6);
  for (let i = 0; i < n; i += 3) {
    u.fromArray(pos, i * 3 + 3).sub(v.fromArray(pos, i * 3)); const w = new THREE.Vector3().fromArray(pos, i * 3 + 6).sub(v); u.cross(w).normalize(); F.set([u.x, u.y, u.z], i);
    for (let k = i; k < i + 3; k++) { const c = cle(k), l = voisins.get(c); if (l) l.push(i); else voisins.set(c, [i]); }
  }
  for (let k = 0; k < n; k++) {
    // Chaque plan ne compte qu'une fois : le découpage du dessus en triangles ne doit pas tordre le reflet des courbes.
    const i = k - (k % 3), deja = []; u.set(0, 0, 0);
    for (const j of voisins.get(cle(k))) if (F[i] * F[j] + F[i + 1] * F[j + 1] + F[i + 2] * F[j + 2] > 0.73 && !deja.some((q) => F[q] * F[j] + F[q + 1] * F[j + 1] + F[q + 2] * F[j + 2] > 0.9995)) { deja.push(j); u.x += F[j]; u.y += F[j + 1]; u.z += F[j + 2]; }
    u.normalize(); nor.set([u.x, u.y, u.z], k * 3);
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex([...Array(n).keys()]); geo.userData.edgeAngle = 179;
  return geo;
}
