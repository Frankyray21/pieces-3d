// Panneau de grillage rigide de la cage refait à neuf d'après la photo (P01), le relevé de la maille (P02), la page de la
// traverse et du poteau (P03) et les données publiées du type de panneau : voir RELEVE.md.
// Repère : X largeur (0 au milieu), Y vers le haut (0 à l'axe du fil du bas), +Z vers l'avant (côté des plis) ; mètres.
import * as THREE from 'three';
import * as K from '../_racks/acier.js';
import { atelier } from '../_racks/surface.js';
import * as Z from './zinc.js';

const { IN, maille } = K;
const FIL = 0.192, N = 48, PAS = 1 + 31 / 32, MAILLE = 6, PLIS = [0, 5, 10], ANGLE = Math.PI / 6, POINTE = 1;
// APPUI : ce que les fils horizontaux couvrent du poteau ; sur la photo agrandie, le treillis s'arrête à son bord.
const TUBE = { cote: 1.5, r: 0.17, paroi: 0.12 }, APPUI = 0.25, ARRET = 3;
const LARGE = (N - 1) * PAS, R = FIL / 2, DZ = R * 0.86; // fils soudés croisés, un peu écrasés l'un dans l'autre

// Zinc clair : sur la photo, fils et tubes sont gris pâle, luisants au jour, ternis et tachés par plages (zinc.js).
const ZINC = { env: 1.9, fleur: 0, tache: 0.3, tint: 0.04, rough: 0.15 };
const fil = (niveaux) => Z.fil(atelier('grillage-fil', 'galva', { color: 0xe6eae8, roughness: 0.27, metalness: 0.86 }, 'galva', { ...ZINC, env: 2.5, fs: 30 },
  { dessus: 0.14, pied: 0.75, hautPied: 0.1, gouttes: 0.5, variation: 0.25, terre: 0x837767 }), niveaux.map((y) => y * IN), PAS * IN);
const point = () => Z.soudure(atelier('grillage-point', 'galva', { color: 0xc6cac8, roughness: 0.55, metalness: 0.5 }, 'galva', { ...ZINC, fs: 60, fine: 0.05 },
  { dessus: 0.25, pied: 0.75, hautPied: 0.1, variation: 0.3, terre: 0x837767 }));
const tubeG = (bords, attaches) => Z.tube(atelier('grillage-tube', 'galva', { color: 0xc9d2cb, roughness: 0.42, metalness: 0.66 }, 'galva', ZINC,
  { dessus: 0.3, pied: 0.85, hautPied: 0.13, gouttes: 0.8, arete: 0.0003, rayures: 0.5, variation: 0.2, terre: 0x837767, fond: 0xd8dada, fondMetal: 0.7 }), bords, attaches);
// Colliers de nylon blanc de la photo, un peu jaunis et poussiéreux.
const blanc = () => atelier('grillage-collier', 'plastic', { color: 0xe9e9e2, roughness: 0.42 }, 'plastic', null, { dessus: 0.2, voile: 0.1, variation: 0.08, terre: 0x98948b });
const jaune = () => atelier('grillage-attache', 'plastic', { color: 0xd8cf3c, roughness: 0.5 }, 'plastic', null, { dessus: 0.2, variation: 0.2, terre: 0x98948b });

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
  const { pts, courants, creux, haut } = profil(), m = fil([...courants, ...creux.map((q) => q[0])]), sec = K.rondN(R, 9);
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
  // Fils horizontaux devant, et leurs points de soudure (bourrelet au croisement).
  const grain = new THREE.SphereGeometry(1, 9, 6).toNonIndexed(), ms = point(), points = niveaux.map(() => []);
  const horizontal = ([y, z], k) => {
    const l = [[-LARGE / 2 - R, y + dy(0, k), z + DZ], ...xs.filter((_, i) => i % 4 === 2).map((x, j) => [x, y + dy(j * 4 + 2, k), z + DZ]), [LARGE / 2 + R, y + dy(47, k), z + DZ]];
    xs.forEach((x, i) => {
      let j = 0; while (j < l.length - 2 && l[j + 1][0] < x) j++;
      const f = (x - l[j][0]) / (l[j + 1][0] - l[j][0]), o = new THREE.Mesh(grain, ms), e = 0.88 + 0.28 * K.alea(i * 5 + k);
      o.position.set((x + dx(i, k)) * IN, (l[j][1] * (1 - f) + l[j + 1][1] * f) * IN, z * IN);
      // Bourrelet refoulé par le courant : il déborde des deux fils dans leurs angles, mat, plus terne que le zinc.
      o.rotation.z = Math.PI / 4; o.scale.set(R * 1.75 * e * IN, R * 1.75 * e * IN, R * 0.95 * IN);
      points[k].push(o);
    });
    return maille(K.balayage(l, sec, [0, 0, 1]), m, { angle: 0.9 });
  };
  // Une pièce par fil (48, 13 et 3 à la liste) ; une seule bulle de repère par sorte.
  const piece = (o, pts2 = null) => { o.userData.noEdges = true; o.geometry.userData.edgeAngle = 180; const h = new THREE.Group().add(o); if (pts2) h.add(K.cordons(pts2, ms)); return appreter(h); };
  verticaux.forEach((o, i) => api.part('1', piece(o), [0, 0, -0.18], { noLabel: i !== 14 }));
  niveaux.forEach((q, k) => {
    const pli = q[1] > 0;
    api.part(pli ? '3' : '2', piece(horizontal(q, k), points[k]), [0, 0, pli ? 0.12 : 0], { noLabel: k !== (pli ? 7 : 5) });
  });

  // Traverse devant le haut du grillage ; poteaux derrière le bord du panneau, dont les fils horizontaux portent sur leur
  // face avant (photo : le fil clair sous le premier pli couvre le poteau). Tubes carrés creux.
  const c = TUBE.cote, dehors = K.rectRond(c, c, TUBE.r, 5), dedans = K.rectRond(c - 2 * TUBE.paroi, c - 2 * TUBE.paroi, 0.06, 2);
  // Attaches du treillis (photo agrandie) : deux colliers blancs autour du poteau de droite, à 14 1/2 et 65 po sous les
  // pointes. Les ligatures de fil, à d'autres hauteurs, au poteau de gauche et sur la traverse, sont supposées ; elles
  // évitent les plis, où le fil quitte le poteau, et butent contre un fil horizontal qui les empêche de glisser.
  const COLLIERS = [[1, haut + POINTE - 14.5, 3], [1, haut + POINTE - 64.3, -2]], LIGATURES = [[1, 46.8, 0], [1, 22.8, 1], [-1, 57.95, 2], [-1, 40.85, 3], [-1, 17.65, 4], [-1, 5.7, 5]];
  const bord0 = LARGE / 2 + R, xp0 = bord0 - APPUI + c / 2, xl0 = [-LARGE / 2 + 5 * PAS, -LARGE / 2 + 17 * PAS, -LARGE / 2 + 30 * PAS];
  const g = tubeG({ poteau: (xp0 - c / 2 - 0.02) * IN, bas: -R * IN, haut: (haut + 0.13) * IN, gauche: (-xp0 - c / 2) * IN, droite: (xp0 - c / 2 - ARRET) * IN, dehors: (xp0 + c / 2) * IN },
    [...[...COLLIERS, ...LIGATURES].map(([s, y]) => [s * xp0 * IN, y * IN]), ...xl0.slice(0, 2).map((x) => [x * IN, haut * IN])]);
  const tube = (a, b, B) => { const o = maille(K.balayage([a, b], dehors, B, { creux: dedans }), g); o.userData.hasInterior = true; return o; };
  const bord = LARGE / 2 + R, xp = bord - APPUI + c / 2, zt = DZ + R + 0.02 + c / 2, zp = -DZ - R - c / 2, yt = haut + 0.13 - c / 2, xb = xp - c / 2 - ARRET;
  const G = (...o) => new THREE.Group().add(...o);
  const rond = (pts, r, mat, B, n = 12) => maille(K.balayage(pts, K.rondN(r, n), B), mat, { angle: 0.9, sansContour: true });
  // Attache jaune de la photo, à 4 1/2 po du bout : collier plat serré autour de la traverse et du fil vertical voisin.
  const fa = xs.reduce((q, x) => (Math.abs(x - xb + 4.5) < Math.abs(q - xb + 4.5) ? x : q)), e = 0.03, h = c / 2 + e, zf = -DZ - R - e;
  const tourJaune = K.conger([[fa, yt + h, zt + h], [fa, yt + h, DZ], [fa, yt + 0.22, zf], [fa, yt - 0.22, zf], [fa, yt - h, DZ], [fa, yt - h, zt + h]], 0.16, 4, true);
  const attache = maille(K.balayage(tourJaune, K.rectRond(0.055, 0.2, 0.02, 2), [1, 0, 0], { ferme: true }), jaune(), { angle: 0.7, sansContour: true });
  const tete = K.bloc(fa - 0.15, fa + 0.15, yt - 0.42, yt - 0.1, zt + h - 0.02, zt + h + 0.16, jaune(), 0.04);
  const queue = maille(K.balayage(K.conger([[fa, yt - 0.26, zt + h + 0.1], [fa, yt - 0.26, zt + h + 0.3], [fa, yt - 0.95, zt + h + 0.55]], 0.15, 4), K.rectRond(0.05, 0.17, 0.02, 2), [1, 0, 0]), jaune(), { angle: 0.7, sansContour: true });
  // Fil d'attache de la photo : il sort du bout ouvert de la traverse, serré autour du tube, et fait deux tours au sommet du poteau.
  const rf = 0.055, k0 = c / 2 + rf, boucle = (x0, y0, z0, plan, tours, pas) => Array.from({ length: tours * 24 + 1 }, (_, i) => {
    const a = (i / 24) * 2 * Math.PI, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), q = k0 * Math.min(1 / m, 1.24), s = (i / 24) * pas;
    return plan === 'x' ? [x0 + s, y0 + q * Math.sin(a), z0 + q * Math.cos(a)] : [x0 + q * Math.sin(a), y0 + s, z0 + q * Math.cos(a)];
  });
  const yb = yt + 0.1, chemin = [...boucle(xb - 0.75, yt, zt, 'x', 2, 0.13), [xb - 0.2, yt + 0.35, zt + k0 - 0.02], [xb + 0.9, yb + 0.12, zt + 0.35], [xp - 1.15, yb - 0.02, zp + k0 + 0.5], ...boucle(xp, yb - 0.25, zp, 'y', 2, -0.13)];
  const courbe = new THREE.CatmullRomCurve3(chemin.map(([x, y, z]) => new THREE.Vector3(x * IN, y * IN, z * IN)), false, 'centripetal');
  const lien = maille(new THREE.TubeGeometry(courbe, 260, rf * IN, 7).toNonIndexed(), m, { angle: 0.9, sansContour: true });
  // Crochet au sommet du poteau de droite (photo, repère E) : rond d'environ 1/2 po plié en canne, retombant de 5 1/2 po vers la porte.
  const crochet = rond(K.conger([[xp, haut - 1.4, zp], [xp, haut + 0.75, zp], [xp + 2.3, haut + 0.75, zp], [xp + 2.3, haut - 4.75, zp]], 0.75, 8), 0.24, g, [0, 0, 1], 16);
  // Tour d'un lien : le poteau et le dernier fil vertical (en uf), qui passe devant lui ; plan (x vers l'intérieur du panneau, z).
  const uf = c / 2 + R - APPUI, tourPoteau = (e) => K.conger([[0.55, -c / 2 - e], [-0.42 - e, -c / 2 - e], [-c / 2 - e, -c / 2 + 0.33 - e], [-c / 2 - e, c / 2 - 0.33 + e], [-c / 2 + 0.33 - e, c / 2 + e], [uf - 0.25, c / 2 + e], [uf - 0.09, c / 2 + 2 * R + e], [uf + 0.09, c / 2 + 2 * R + e], [c / 2 + e, c / 2 + 0.1], [c / 2 + e, -c / 2 + 0.3]], 0.12, 3, true);
  const collier = ([s, y, pente]) => {
    const v = ([u, z]) => [xp - u, 0, zp + z], P = tourPoteau(0.03).map(v), W = blanc();
    const tete = K.bloc(xp - uf - 0.2, xp - uf + 0.24, -0.24, 0.24, zp + c / 2 + 2 * R + 0.02, zp + c / 2 + 2 * R + 0.3, W, 0.05);
    const queue = maille(K.balayage(K.conger([[xp - uf - 0.1, 0, zp + c / 2 + 2 * R + 0.17], [xp - uf - 0.7, 0, zp + c / 2 + 2 * R + 0.24], [xp - uf - 1.4, 0, zp + c / 2 + 2 * R + 0.02]], 0.5, 5), K.rectRond(0.05, 0.3, 0.02, 2), [0, 1, 0]), W, { angle: 0.7, sansContour: true });
    const h = G(maille(K.balayage(P, K.rectRond(0.05, 0.34, 0.02, 2), [0, 1, 0], { ferme: true }), W, { angle: 0.7, sansContour: true }), tete, queue);
    // Tirée à la main : la bande n'est jamais tout à fait d'équerre.
    const M = new THREE.Matrix4().makeTranslation(xp * IN, y * IN, 0).multiply(new THREE.Matrix4().makeRotationZ((pente * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-xp * IN, 0, 0));
    h.children.forEach((o) => { o.updateMatrix(); o.geometry = o.geometry.clone().applyMatrix4(o.matrix).applyMatrix4(M); o.position.set(0, 0, 0); o.userData.noEdges = true; });
    return h;
  };
  /** Ligature : trois tours de fil serrés à la pince, bouts torsadés rabattus. P : tour en plan fermé ; en(p, h) : point 3D. */
  const ligature = (P, en, dehors, graine) => {
    const L = [0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    const T = L.at(-1), n = 3, N = 96, spire = [], v = (p) => new THREE.Vector3(...p.map((x) => x * IN));
    for (let i = 0; i <= N; i++) {
      const s = ((i / N) * n * T) % T, k = Math.min(P.length - 1, Math.max(0, L.findIndex((l) => l > s) - 1)), f = (s - L[k]) / (L[k + 1] - L[k]), p = P[k], q = P[(k + 1) % P.length];
      spire.push(v(en([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], (i / N - 0.5) * n * 0.115 + 0.05 * (K.alea(graine * 9 + (i % 32)) - 0.5))));
    }
    const o = [maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spire, false, 'centripetal'), 190, 0.04 * IN, 6).toNonIndexed(), m, { angle: 0.9, sansContour: true })];
    const d = new THREE.Vector3(...dehors).normalize(), u = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), w = d.clone().cross(u), b = v(en(P[0], 0)), l = 0.7 + 0.3 * K.alea(graine);
    for (const a0 of [0, Math.PI]) {
      const c2 = Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = a0 + t * 13, r = 0.045 + 0.09 * Math.max(0, t - 0.85); return b.clone().addScaledVector(d, t * l * IN).addScaledVector(u, (r * Math.sin(a) - 0.35 * t * t) * IN).addScaledVector(w, r * Math.cos(a) * IN); });
      o.push(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c2), 44, 0.038 * IN, 5).toNonIndexed(), m, { angle: 0.9, sansContour: true }));
    }
    return o;
  };
  const debut = (P, k) => [...P.slice(k), ...P.slice(0, k)], plat = tourPoteau(0.045), i0 = plat.reduce((q, p, i) => (p[1] - 0.4 * Math.abs(p[0] - uf) > plat[q][1] - 0.4 * Math.abs(plat[q][0] - uf) ? i : q), 0);
  const auPoteau = ([s, y, k]) => ligature(debut(plat, i0), ([u, z], h) => [s * (xp - u), y + h, zp + z], [-s * 0.7, -0.25, 0.8], k + 3);
  for (const s of [-1, 1]) {
    const liens = [...COLLIERS.filter((q) => q[0] === s).map(collier), ...LIGATURES.filter((q) => q[0] === s).flatMap(auPoteau)];
    api.part('5', appreter(G(tube([s * xp, -R, zp], [s * xp, haut + 0.13, zp], [0, 0, 1]), ...liens, ...(s > 0 ? [crochet] : []))), [s * 0.15, 0, 0], { noLabel: s < 0 });
  }
  // Traverse : trois ligatures la tiennent aux fils verticaux, une quatrième au poteau de gauche (supposées).
  // Le lien passe en travers derrière le fil vertical : à droite de lui en haut, à gauche en bas.
  const tz = K.conger([[zt + c / 2 + 0.045, -c / 2 - 0.045], [zt + c / 2 + 0.045, c / 2 + 0.045], [zt - c / 2, c / 2 + 0.05], [-DZ, haut - yt + R + 0.06], [zf - 0.03, 0.45], [zf - 0.03, -0.45], [zt - c / 2, -c / 2 - 0.045]], 0.1, 3, true);
  const aTraverse = (x, k) => ligature(debut(tz, 1), ([z, v], h) => [x + 0.21 * THREE.MathUtils.clamp(v / 0.5, -1, 1) + 0.55 * h, yt + v, z], [0.2, -0.9, 0.6], k + 20);
  api.part('4', appreter(G(tube([-xp - c / 2, yt, zt], [xb, yt, zt], [0, 0, 1]), attache, tete, queue, lien, ...xl0.flatMap(aTraverse))), [0, 0.06, 0.25]);
  return { view: { dir: [-0.55, 0.22, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'Photo de la cage, relevé de la maille sur la photo, données publiées du type de panneau (treillis soudé 2 × 6 po à plis en V)' };
export default { P01 };
