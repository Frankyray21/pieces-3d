// Panneau de grillage rigide de la cage refait à neuf d'après la photo (P01), le relevé de la maille (P02), la page de la
// traverse et du poteau (P03) et les données publiées du type de panneau : voir RELEVE.md.
// Repère : X largeur (0 au milieu), Y vers le haut (0 à l'axe du fil du bas), +Z vers l'avant (côté des plis) ; mètres.
import * as THREE from 'three';
import * as K from '../_racks/acier.js';

const { IN, maille } = K;
const FIL = 0.192, N = 48, PAS = 1 + 31 / 32, MAILLE = 6, PLIS = [0, 5, 10], ANGLE = Math.PI / 6, POINTE = 1;
const TUBE = { cote: 1.5, r: 0.17, paroi: 0.12 }, JEU = 1 / 4, ARRET = 3;
const LARGE = (N - 1) * PAS, R = FIL / 2, DZ = R * 0.86; // fils soudés croisés, un peu écrasés l'un dans l'autre

const BAS = { haut: 0.14, force: 0.55 };
const fil = () => K.matiere('grillage-fil', 'galva', { color: 0xa9adae, roughness: 0.46, metalness: 0.85 }, 'galva', { env: 1.6, fs: 30 },
  { arete: 0, eclats: 0, eraflures: 0, poussiere: 0.26, crasse: 0.5, f: 5, terre: 0x857b6b }, BAS);
const tubeG = () => K.matiere('grillage-tube', 'galva', { color: 0xacb0af, roughness: 0.48, metalness: 0.85 }, 'galva', { env: 1.6 },
  { arete: 0.0003, eclats: 0, eraflures: 0.6, poussiere: 0.22, crasse: 0.45, f: 5, terre: 0x857b6b, fond: 0xd0d2d2, fondMetal: 0.9 }, BAS);

/** Tracé développé d'un fil vertical : sommets [y, z], hauteurs des fils horizontaux courants et de creux de pli. */
function profil() {
  const pan = MAILLE / 2, s = pan * Math.sin(ANGLE), c = pan * Math.cos(ANGLE), pts = [[0, 0]], courants = [0], creux = [];
  let y = 0;
  for (let i = 0; i < 12; i++) {
    if (PLIS.includes(i)) { pts.push([y + c, s]); creux.push([y + c, s]); y += 2 * c; } else y += MAILLE;
    pts.push([y, 0]); courants.push(y);
  }
  return { pts, courants, creux, haut: y };
}

export function P01(api) {
  const { pts, courants, creux, haut } = profil(), m = fil(), g = tubeG(), sec = K.rondN(R, 9);
  const xs = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * PAS);
  // Niveaux où un fil horizontal croise : le jeu de chaque croisement est partagé par les deux fils.
  const niveaux = [...courants.map((y) => [y, 0]), ...creux].sort((a, b) => a[0] - b[0]);
  const dx = (i, k) => (K.alea(i * 31 + k * 7) - 0.5) * 0.09 + 0.05 * Math.sin(i * 0.9 + k * 1.7), dy = (i, k) => 0.05 * Math.sin(i * 0.23 + k * 2.1) + (K.alea(i * 13 + k * 57) - 0.5) * 0.05;
  const appreter = (o) => K.appreter(o, -R * IN);

  // Fils verticaux : pliés en V avec un petit rayon, coupés droit en pointe au-dessus du fil du haut.
  const verticaux = xs.map((x, i) => {
    const p = niveaux.map(([y, z], k) => [y, z, dx(i, k)]);
    p[0][0] = -R; p.push([haut + POINTE + (K.alea(i + 500) - 0.5) * 0.08, (K.alea(i + 90) - 0.5) * 0.08, dx(i, 40)]);
    const plan = K.conger(p.map(([y, z]) => [z, y]), 0.45, 3), ligne = [];
    let k = 0;
    for (const [z, y] of plan) { while (k < p.length - 2 && p[k + 1][0] < y) k++; const f = THREE.MathUtils.clamp((y - p[k][0]) / (p[k + 1][0] - p[k][0]), 0, 1); ligne.push([y, z, p[k][2] * (1 - f) + p[k + 1][2] * f]); }
    const geo = K.balayage(ligne.map(([y, z]) => [x, y, z - DZ]), sec, [1, 0, 0]);
    // Le balayage est plan : l'écart latéral s'ajoute après, par interpolation sur la hauteur.
    const P = geo.attributes.position;
    for (let v = 0; v < P.count; v++) { const y = P.getY(v) / IN; let j = 0; while (j < ligne.length - 2 && ligne[j + 1][0] < y) j++; const f = THREE.MathUtils.clamp((y - ligne[j][0]) / (ligne[j + 1][0] - ligne[j][0] || 1), 0, 1); P.setX(v, P.getX(v) + (ligne[j][2] * (1 - f) + ligne[j + 1][2] * f) * IN); }
    return maille(geo, m, { angle: 0.9 });
  });
  // Fils horizontaux devant, et leurs points de soudure (bourrelet aplati au croisement).
  const point = new THREE.SphereGeometry(1, 7, 4).toNonIndexed(), points = niveaux.map(() => []);
  const horizontal = ([y, z], k) => {
    const l = [[-LARGE / 2 - R, y + dy(0, k), z + DZ], ...xs.filter((_, i) => i % 4 === 2).map((x, j) => [x, y + dy(j * 4 + 2, k), z + DZ]), [LARGE / 2 + R, y + dy(47, k), z + DZ]];
    xs.forEach((x, i) => {
      let j = 0; while (j < l.length - 2 && l[j + 1][0] < x) j++;
      const f = (x - l[j][0]) / (l[j + 1][0] - l[j][0]), o = new THREE.Mesh(point, m), e = 0.85 + 0.3 * K.alea(i * 5 + k);
      o.position.set((x + dx(i, k)) * IN, (l[j][1] * (1 - f) + l[j + 1][1] * f) * IN, z * IN);
      o.scale.set(R * 1.35 * e * IN, R * 1.35 * e * IN, R * 0.8 * IN);
      points[k].push(o);
    });
    return maille(K.balayage(l, sec, [0, 0, 1]), m, { angle: 0.9 });
  };
  // Une pièce par fil (48, 13 et 3 à la liste) ; une seule bulle de repère par sorte.
  const piece = (o, pts2 = null) => { o.userData.noEdges = true; o.geometry.userData.edgeAngle = 180; const h = new THREE.Group().add(o); if (pts2) h.add(K.cordons(pts2, m)); return appreter(h); };
  verticaux.forEach((o, i) => api.part('1', piece(o), [0, 0, -0.18], { noLabel: i !== 14 }));
  niveaux.forEach((q, k) => {
    const pli = q[1] > 0;
    api.part(pli ? '3' : '2', piece(horizontal(q, k), points[k]), [0, 0, pli ? 0.12 : 0], { noLabel: k !== (pli ? 7 : 5) });
  });

  // Traverse devant le haut du grillage, poteaux au bord du panneau : tubes carrés creux.
  const c = TUBE.cote, dehors = K.rectRond(c, c, TUBE.r, 5), dedans = K.rectRond(c - 2 * TUBE.paroi, c - 2 * TUBE.paroi, 0.06, 2);
  const tube = (a, b, B) => { const o = maille(K.balayage([a, b], dehors, B, { creux: dedans }), g); o.userData.hasInterior = true; return new THREE.Group().add(o); };
  const bord = LARGE / 2 + R, xp = bord + JEU + c / 2, zt = DZ + R + 0.02 + c / 2, zp = zt - c, yt = haut + 0.13 - c / 2;
  api.part('4', appreter(tube([-xp - c / 2, yt, zt], [xp - c / 2 - ARRET, yt, zt], [0, 0, 1])), [0, 0.06, 0.25]);
  for (const s of [-1, 1]) api.part('5', appreter(tube([s * xp, -R, zp], [s * xp, haut + 0.13, zp], [0, 0, 1])), [s * 0.15, 0, 0], { noLabel: s < 0 });
  return { view: { dir: [-0.55, 0.22, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'Photo de la cage, relevé de la maille sur la photo, données publiées du type de panneau (treillis soudé 2 × 6 po à plis en V)' };
export default { P01 };
