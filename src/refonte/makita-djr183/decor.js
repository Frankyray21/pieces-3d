// Ce que les deux scènes de sciage partagent : bois, sciure, commande de la scie de la page P01.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { MM, borne } from '../_scies/coque.js';
import { AXE, PUBLIE } from './scie.js';

export const doux = (u) => { const t = borne(u); return t * t * (3 - 2 * t); };
export const entre = (a, b, t) => a + (b - a) * t;
/** Nombre pseudo-aléatoire de 0 à 1, toujours le même pour les mêmes entiers. */
export const hasard = (a, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

/**
 * Place du bois dans son tronc (voir bois.js) : fil le long de l'axe 0, 1 ou 2 ; coeur : un point du cœur de l'arbre, dans
 * le repère de la géométrie (mm). Une pièce sciée garde ses veines d'un morceau à l'autre.
 */
export function fil(geo, axe, coeur = [0, 0, 0]) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), t = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3 + axe] = 1; t.set(coeur, i * 3); }
  geo.setAttribute('aGrain', new THREE.BufferAttribute(a, 3));
  geo.setAttribute('aTronc', new THREE.BufferAttribute(t, 3));
  return geo;
}
/** Bois scié : boîte (cotes et centre en mm), arêtes légèrement cassées. place : centre de la pièce quand coeur a été mesuré. */
export function bois(S, l, h, p, c, matiere, axe, coeur, r = 1.2, place = c) {
  const m = S.box(l * MM, h * MM, p * MM, matiere, { r: r * MM });
  fil(m.geometry, axe, coeur.map((v, i) => v - place[i]));
  m.userData.noEdges = true;
  m.position.set(c[0] * MM, c[1] * MM, c[2] * MM);
  return m;
}

/** Grains de sciure : n points au plus, remplis par poser(i, x, y, z) en mm. */
export function sciure(n, taille) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd9bf93, size: taille * MM, sizeAttenuation: true }));
  p.name = 'sciure';
  p.frustumCulled = false;
  p.raycast = () => {};
  const a = g.attributes.position;
  return { objet: p, max: n, poser: (i, x, y, z) => a.setXYZ(i, x * MM, y * MM, z * MM), montrer: (k) => { g.setDrawRange(0, Math.min(k, n)); a.needsUpdate = true; } };
}

/** Commande d'une scie insérée par api.sub('P01') : lame, interrupteur, lampe, et pose par l'axe du coulisseau au patin. */
export function commander(scie) {
  const de = (r) => scie.userData.parts.filter((p) => p.userData.partRef === r);
  const mobiles = [...de('1'), ...de('4'), ...de('5')], [gachette] = de('13'), [bouton] = de('14');
  const depart = new Map([...mobiles, gachette, bouton].map((p) => [p, p.position.clone()]));
  const feu = mat('lamp').clone();
  feu.name = 'lampe-djr183';
  for (const p of de('7')) p.traverse((o) => { if (o.isMesh && o.material.name === 'lamp') o.material = feu; });
  const v = new THREE.Vector3();
  return {
    /** phase : angle du mécanisme (rad) ; presse : gâchette de 0 à 1 ; lampe : de 0 à 1. */
    regler({ phase = 0, presse = 0, surete = 0, lampe = 0 }) {
      for (const p of mobiles) { p.position.copy(depart.get(p)); p.position.x += ((PUBLIE.course * (1 - Math.cos(phase))) / 2) * MM; }
      gachette.position.copy(depart.get(gachette)); gachette.position.x += 1.2 * MM * presse; gachette.position.y += 3 * MM * presse;
      bouton.position.copy(depart.get(bouton)); bouton.position.z -= 2.2 * MM * surete;
      feu.emissiveIntensity = 0.08 + 1.8 * lampe;
    },
    /** Met le point (0, axe, 0) de la scie en (x, y, z) mm, avec l'orientation donnée. */
    placer(x, y, z, q) {
      scie.quaternion.copy(q);
      v.set(0, AXE * MM, 0).applyQuaternion(q);
      scie.position.set(x * MM - v.x, y * MM - v.y, z * MM - v.z);
    },
  };
}
