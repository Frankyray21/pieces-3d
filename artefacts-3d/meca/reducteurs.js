// Réducteur de roue et entraînement de chenille.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, bague, barre, boite, en, exemplaires, groupe, ouvert, polaire, revol, roulement } from './outils.js';
import { boucle, chaine } from './chaine.js';
import { moteurOrbital } from './moteurs.js';
import { planetaire } from './planetaire.js';

const O = ouvert(-25, 110);

/** Réducteur : moteur orbital, frein à disques, étages planétaires, sortie barbotin, roue ou bride. */
export function reducteur({ P, T }, { etages = 2, sortie = 'barbotin', frein = true, satellites = [3, 3, 3], m = M.rouge }) {
  const mo = moteurOrbital(-0.5, { e: 1, sortie: 0 }); // arbre retourné vers +X
  const g = groupe(mo.corps, mo.fond), o = [mo.anneau, mo.rotor, mo.cases, mo.arbre], ret = (q) => { const w = groupe(q); w.position.x = -0.62; w.rotation.y = Math.PI; w.children[0].position.x += 0; return w; };
  P('Moteur orbital : corps', ret(g)); P('Moteur orbital : stator, rotor et huile', ...o.map(ret));
  // x du moteur retourné : de −0,32 à −0,12 ; l'arbre sort vers +X
  let x = -0.1; const arbre = groupe(barre(-0.14, x + 0.11, 0.017, M.acier)); P("Arbre d'entrée", arbre);
  if (frein) {
    const fixes = groupe(), tour = groupe(); for (let i = 0; i < 4; i++) { fixes.add(bague(x + i * 0.014, x + i * 0.014 + 0.006, 0.045, 0.095, M.sombre, O)); tour.add(bague(x + 0.007 + i * 0.014, x + 0.013 + i * 0.014, 0.02, 0.08, M.bronze)); }
    arbre.add(tour); P('Frein à disques', fixes); x += 0.09;
  }
  const et = []; for (let i = 0; i < etages; i++) { const e = planetaire({ zs: i ? 18 : 15, zp: i ? 18 : 21, mo: 0.0047 + 0.0004 * i, x, e: 0.04 + 0.012 * i, re: 0.165, n: satellites[i] }); P(`Étage ${i + 1} : solaire`, e.solaire); P(`Étage ${i + 1} : satellites et porte-satellites`, e.porte); P(`Étage ${i + 1} : couronne`, e.couronne); et.push(e); x += 0.085 + 0.018 * i; }
  const rs1 = roulement(x - 0.012, x + 0.004, 0.036, 0.09, O); P('Palier et joint de sortie', rs1, bague(x + 0.006, x + 0.018, 0.0355, 0.16, M.caoutchouc, O));
  P('Carter du réducteur', revol([[-0.12, 0.1], [-0.12, 0.178], [x + 0.005, 0.178], [x + 0.005, 0.166], [-0.105, 0.166], [-0.105, 0.1]], m, O));
  const s = groupe(barre(x - 0.03, x + 0.12, 0.035, M.acier), bague(x + 0.02, x + 0.04, 0.03, 0.12, M.acier)); let suite = () => {};
  if (sortie === 'barbotin') {
    const pas = 0.092, ch = chaine({ z1: 13, z2: 11, pas, entraxe: 0.95, b: -Math.PI / 2, x: x + 0.09, large: 0.08 });
    s.add(ch.roue1(0.05, M.sombre)); const f = en(groupe(), 0, ...ch.c); const f2 = groupe(ch.roue2(0.05, M.sombre)); f.add(f2);
    const B = boucle(ch.r1 + 0.05, ch.r2 + 0.05, ch.c), n = Math.round(B.L / pas), tu = exemplaires(new THREE.BoxGeometry(0.3, 0.03, pas * 0.9).translate(0, 0, 0), M.noir, n);
    P('Barbotin et arbre de sortie', s); P('Roue folle', f); P('Chaîne de chenille', ch.groupe); P('Tuiles', tu);
    suite = (a) => { const s0 = a * ch.r1, [t1, t2] = ch.tourner(s0); s.rotation.x = t1; f2.rotation.x = t2; for (let i = 0; i < n; i++) { const u = (s0 / ch.r1) * (ch.r1 + 0.05) * (B.L / (n * pas)) + (i * B.L) / n, p = B.point(u), q = B.point(u + 0.01); tu.placer(i, x + 0.09, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + 0 - Math.PI / 2 + Math.PI / 2); } tu.fini(); };
  } else if (sortie === 'roue') {
    const pn = revol([[x + 0.03, 0.2], [x + 0.0, 0.25], [x + 0.01, 0.4], [x + 0.05, 0.43], [x + 0.21, 0.43], [x + 0.25, 0.4], [x + 0.26, 0.25], [x + 0.23, 0.2]], M.caoutchouc, O); s.add(pn, bague(x + 0.04, x + 0.22, 0.17, 0.2, M.gris, O), bague(x + 0.04, x + 0.055, 0.05, 0.18, M.gris));
    for (let i = 0; i < 30; i++) { const a = O.a0 + ((i + 0.5) / 30) * O.da, c = boite(0.17, 0.02, 0.035, M.caoutchouc); c.position.set(x + 0.13, ...polaire(0.435, a)); c.rotation.x = a; s.add(c); }
    P('Roue', s); suite = (a) => { s.rotation.x = a; };
  } else { P('Arbre de sortie', s); suite = (a) => { s.rotation.x = a; }; }
  T((t) => { let a = t * 4; mo.tourner(-a); arbre.rotation.x = a; for (const e of et) a = e.tourner(a); rs1.tourner(a); suite(a); });
}

reducteur.vue = (o) => (o.sortie === 'roue' ? [-0.9, 0.35, 0.8] : null);
