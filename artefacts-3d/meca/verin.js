// Vérin à double effet, coupé comme une maquette d'atelier : fond soudé, tête vissée avec racleur, joint de tige et bagues, piston à joint et segments, orifices bossés, œillets à bague.
// Proportions de principe d'un vérin mobile soudé. Partagé par une douzaine de mécanismes : l'interface ne change pas.
import * as THREE from 'three';
import { M, alimenter, arrondir, bague, borne, groupe, ouvert, revol, souder, volume } from './outils.js';
import { ecrou, guide, jointU, soudure, torique } from './quincaillerie.js';
import { cuire, foret, pave, soustraire, unir } from './solide.js';

/** Vérin suivant X, ouvert. L : longueur du fût, re : rayon extérieur, rt : tige. regler(longueur totale A→B, sens) ; sens > 0 : la tige sort, < 0 : elle rentre, 0 : huile au repos.
 *  axe : 'z' ou 'y', direction des axes des œillets. oeils : deux œillets. ports : orifices et bouts de boyau ; vers : côté des orifices, [y, z]. */
export function verin({ L, re = 0.05, rt = 0.022, m = M.gris, o = ouvert(-60, 100), Lt = L * 1.03, oeils = true, ports = true, axe = 'z', vers = [-0.9, 0.42] }) {
  const ri = re * 0.84, f = Math.max(L * 0.03, re * 0.55), t = Math.max(L * 0.05, re * 1.15), jeu = Math.min(re * 0.62, L * 0.05), ep = Math.min(re * 0.95, L * 0.09), g = groupe(), mob = groupe();
  const xt = L - t, N = { n: 44, ...o };
  // Fond et fût d'une pièce, cordon de soudure, tête vissée dedans avec ses deux trous de clé
  const fixe = groupe(revol(arrondir([[0, 0], [0, re * 0.98, re * 0.12], [f, re * 0.98], [f, re], [xt - re * 0.1, re], [xt - re * 0.1, re * 1.07, re * 0.03], [L - t * 0.18, re * 1.07, re * 0.03], [L - t * 0.18, ri], [f, ri, re * 0.05], [f, 0]], 0), m, N), soudure(f * 0.96, re * 0.98, re * 0.1, -1, N),
    revol(arrondir([[xt, rt * 1.02], [xt, ri * 0.995], [L - t * 0.18, ri * 0.995], [L - t * 0.18, re * 1.02, re * 0.03], [L, re * 1.02, re * 0.06], [L, rt * 1.25], [L - t * 0.14, rt * 1.25], [L - t * 0.14, rt * 1.02]], 0), M.acier, N));
  fixe.add(guide(xt + t * 0.06, xt + t * 0.22, rt, rt * 1.13, N, M.bronze), jointU(xt + t * 0.3, xt + t * 0.44, rt, rt * 1.28, N, -1), guide(xt + t * 0.52, xt + t * 0.66, rt, rt * 1.13, N, M.bronze), jointU(L - t * 0.13, L + re * 0.03, rt * 0.995, rt * 1.24, N, 1, M.joint), torique(xt + t * 0.36, ri * 0.965, re * 0.08, N));
  // Tige chromée, piston d'acier, écrou de piston
  mob.add(revol(arrondir([[-ep * 0.96, 0], [-ep * 0.96, rt * 0.72], [0, rt * 0.72], [0, rt], [Lt, rt, rt * 0.1], [Lt, 0]], 0, 2), M.chrome, { n: 36 }), revol(arrondir([[-ep, rt * 0.72], [-ep, ri * 0.97, re * 0.03], [-ep * 0.62, ri * 0.97], [-ep * 0.62, ri * 0.86], [-ep * 0.38, ri * 0.86], [-ep * 0.38, ri * 0.97], [0, ri * 0.97, re * 0.03], [0, rt * 0.72]], 0, 2), M.sombre, { n: 44 }),
    bague(-ep * 0.62, -ep * 0.38, ri * 0.86, ri * 0.998, M.joint, { n: 44, coupe: M.joint }), guide(-ep * 0.9, -ep * 0.72, ri * 0.95, ri * 0.997, { n: 44 }), guide(-ep * 0.28, -ep * 0.1, ri * 0.95, ri * 0.997, { n: 44 }), ecrou(-ep - Math.min(jeu * 0.7, rt * 0.7), -ep, rt * 0.7, M.acier, rt * 1.05));
  if (oeils) {
    // Œillet forgé : anneau, pied et bague de bronze ; le trou suit l'axe d'articulation
    const oeil = (sens) => {
      const R = re * 0.78, l = re * 0.5, cle = ['oeil', re, sens].join();
      const q = cuire(cle, () => soustraire(unir(foret('z', -l, l, R, 0, 0, M.sombre, 32), pave(sens > 0 ? 0 : -R * 1.15, sens > 0 ? R * 1.15 : 0, -R * 0.72, R * 0.72, -l * 0.9, l * 0.9, M.sombre)), foret('z', -l * 1.5, l * 1.5, re * 0.42, 0, 0, M.bronze, 28)));
      q.add(...[-1, 1].map((s) => { const b = bague(0, l * 0.06, re * 0.34, re * 0.42, M.bronze, { n: 28 }); b.rotation.y = Math.PI / 2; b.position.z = s > 0 ? l * 0.98 : -l * 0.92; return b; }), (() => { const b = bague(-l * 0.98, l * 0.98, re * 0.34, re * 0.42, M.bronze, { n: 28 }); b.rotation.y = Math.PI / 2; return b; })());
      if (axe === 'y') q.rotation.x = Math.PI / 2; return q;
    };
    const a = oeil(1), b = oeil(-1); a.position.x = -re * 0.6; b.position.x = Lt + re * 0.5; fixe.add(a); mob.add(b);
  }
  // Bossages des orifices, entre le piston arrêté et le bout : jamais bouchés
  const lv = Math.hypot(...vers), v = vers.map((c) => c / lv), rp = Math.min(re * 0.22, jeu * 0.46), xA = f + jeu * 0.5, xB = xt - jeu * 0.5;
  const ang = Math.atan2(v[1], v[0]);
  if (ports) for (const x of [xA, xB]) { const b = revol(arrondir([[ri * 0.9, rp], [ri * 0.9, rp * 2], [re * 1.32, rp * 2, rp * 0.3], [re * 1.32, rp]], 0, 2), m, { n: 24 }); b.rotation.z = Math.PI / 2; const q = groupe(b); q.rotation.x = ang; q.position.x = x; fixe.add(q); }
  g.add(souder(fixe), souder(mob));
  const fond = volume(0, ri * 0.985, M.pression, o), annulaire = volume(rt * 1.01, ri * 0.985, M.retour, o);
  g.add(fond, annulaire);
  if (ports) for (const [vol, x] of [[fond, xA], [annulaire, xB]]) g.add(alimenter(vol, [3.1, 2.1, 1.05].map((k) => [x, v[0] * re * k, v[1] * re * k]), rp * 1.15, 2.4 / (L + 0.3)));
  const bas = re * 0.6, haut = re * 0.5, x0 = f + jeu + ep, x1 = xt - jeu;
  g.userData.bas = bas;
  Object.assign(g, { corps: g, mobile: mob, min: x0 + Lt + bas + haut, max: x1 + Lt + bas + haut, regler(D, sens) {
    const xp = borne(D - bas - haut - Lt, x0, x1), calme = Math.abs(sens) < 0.1;
    mob.position.x = xp;
    fond.regler(f, xp - ep, calme ? M.huile : sens > 0 ? M.pression : M.retour);
    annulaire.regler(xp, xt, calme ? M.huile : sens > 0 ? M.retour : M.pression);
  } });
  return g;
}
const _x = new THREE.Vector3(1, 0, 0);
/** Oriente un vérin du point A vers le point B ([x, y, z]) et règle sa longueur. */
export function tendre(v, A, B, sens) {
  const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length();
  d.normalize(); v.quaternion.setFromUnitVectors(_x, d);
  v.position.copy(a);
  v.regler(L, sens);
  v.position.addScaledVector(d, v.userData.bas ?? 0);
}
