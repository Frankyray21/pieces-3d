// Marquage en relief des outils forgés : lettres extrudées, arête adoucie, posées sur la face y = 0 et lues d'en haut.
import * as THREE from 'three';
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
export function relief(texte, h, saillie = 0.5, { pied = 0.3, courbe = 3, gris = 1 } = {}) {
  const k = h / CAP, L = longueur(texte, h), pos = [], b = Math.min(0.3, saillie * 0.5); let x = -L / 2;
  for (const c of texte) {
    if (c === ' ') { x += 360 * k; continue; }
    const e = new THREE.ExtrudeGeometry(formes(c), { depth: (saillie + pied - b) / k, bevelEnabled: true, bevelThickness: b / k, bevelSize: b / k, bevelOffset: -b / k / 2, bevelSegments: 1, curveSegments: courbe });
    const g = e.index ? e.toNonIndexed() : e, a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      if (Math.max(a[i + 2], a[i + 5], a[i + 8]) < 1e-3) continue;             // dessous noyé : inutile
      for (let j = 0; j < 9; j += 3) pos.push((a[i + j] * k + x) / 1000, (a[i + j + 2] * k - pied) / 1000, (h / 2 - a[i + j + 1] * k) / 1000);
    }
    x += G[c].ha * k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(gris), 3));
  geo.computeVertexNormals();
  geo.userData.edgeAngle = 179;
  return geo;
}
