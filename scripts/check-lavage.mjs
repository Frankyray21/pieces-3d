// Contrôle du lavage au pistolet du simulateur DU (sans navigateur) : le calcul (src/simulateur-du/lavage/lavage.js),
// le dépôt des cuttings du forage (forage.js), la grille (grille.js) et le boyau (boyau.js).
//
// Ce que le contrôle vérifie :
//   - rien n'apparaît, rien ne disparaît : toute la roche forée ressort au collet, foisonnée, et le jet la déplace sans
//     en changer le volume (écart nul au millilitre) ;
//   - le gravier soufflé au loin fait un semis, pas des galettes ; rien ne tombe sur un obstacle ni dans le trou ;
//   - le jet dégage le tour du trou et pousse le gravier devant lui ; l'eau quitte la zone par ses bouts ouverts, le
//     gravier qu'elle portait reste ;
//   - un nouveau départ remet la zone à nu et redonne la même couronne ;
//   - le boyau de 15 m : lové à pas constant, il se déroule sans s'étirer quand on marche avec le pistolet, traîne au
//     sol, retient le foreur une fois tout déroulé et retrouve exactement sa place quand on le relove.
//
// Usage : node scripts/check-lavage.mjs
import * as THREE from 'three';
import { SimLavage } from '../src/simulateur-du/lavage/lavage.js';
import { deposeForage, volumeFore, tirage, FOISONNE } from '../src/simulateur-du/lavage/forage.js';
import { casesDuTriangle, fermePoches } from '../src/simulateur-du/lavage/grille.js';
import { Boyau, tracerRepos, L_BOYAU, PAS, R_BOYAU } from '../src/simulateur-du/lavage/boyau.js';

let echecs = 0;
const verifier = (ok, texte) => { if (!ok) { echecs++; console.log(`  ✕ ${texte}`); } return ok; };
const etape = (titre, f) => { const e0 = echecs; const detail = f(); console.log(`${echecs === e0 ? '✓' : '✕'} ${titre}${detail ? ` (${detail})` : ''}`); };
const DT = 1 / 60, RAYON = 0.06;                      // taillant du simulateur (MARTEAU.bit)
const TROU = { x: 9, z: 0.35 }, MACHINE = { x: 4.59, z: 0 };
const litres = (v) => `${v.toFixed(2)} L`;
const valide = (S) => [S.s, S.w, S.c, S.mouille, S.m].every((a) => a.every((x) => Number.isFinite(x) && x >= 0));

/** Zone du simulateur (15 m × 5,4 m, cases de 2,5 cm), sol en légère pente, bouche du trou et pied du mât fermés. */
function zone(pas = 0.025) {
  const x0 = TROU.x - 10.5, x1 = TROU.x + 4.5, z0 = -2.7, z1 = 2.7;
  const S = new SimLavage({ nx: Math.round((x1 - x0) / pas), nz: Math.round((z1 - z0) / pas), pas, x0, z0, puitsX: true });
  S.definisSol((x, z) => 0.004 * (x - TROU.x) + 0.01 * Math.sin(x * 1.7) * Math.cos(z * 2.3));
  // bouche du trou, et pied du mât posé au sol du côté de la machine
  S.definisObstacles((x, z) => Math.hypot(x - TROU.x, z - TROU.z) < RAYON + 0.015 || (x > TROU.x - 0.42 && x < TROU.x - 0.16 && Math.abs(z - TROU.z) < 0.22));
  return S;
}
/** Cuttings de `metres` de forage, par pas de 2 mm (comme depart() dans index.js). Renvoie le volume foré (m³). */
function fore(S, metres, alea, hum = 0.6) {
  const n = Math.ceil(metres / 0.002), dir = Math.atan2(TROU.z - MACHINE.z, TROU.x - MACHINE.x); let attente = 0, tout = 0;
  for (let k = 0; k < n; k++) { const v = volumeFore(RAYON, metres / n); tout += v; attente = deposeForage(S, TROU.x, TROU.z, v + attente, { rayon: RAYON, dir, hum, alea }); }
  S._eboule({ i0: Math.max(1, S.i(TROU.x - 2.2)), j0: 1, i1: Math.min(S.nx - 2, S.i(TROU.x + 2.2)), j1: S.nz - 2 }, 12, false);
  return { tout, attente };
}
const vise = (S, x, z, depuis = [10.5, 1.6]) => { const dx = x - depuis[0], dz = z - depuis[1], n = Math.hypot(dx, dz); Object.assign(S.jet, { actif: true, x, z, dx: dx / n, dz: dz / n, pousse: 0.9, debit: 0.001, rayon: 0.08 }); };
const pres = { collet: (x, z) => Math.hypot(x - TROU.x, z - TROU.z) < 0.45 };

// ------------------------------------------------------------------ forage : toute la roche ressort
let S0 = null, V0 = 0;
etape('forage : toute la roche forée ressort au collet, foisonnée', () => {
  const S = S0 = zone(), { tout, attente } = fore(S, 0.514, tirage()), B = S.bilan(pres); V0 = tout;
  verifier(Math.abs(tout - Math.PI * RAYON ** 2 * 0.514 * FOISONNE) < 1e-9, `volume foré ${litres(tout * 1000)}`);
  verifier(attente === 0, `tout a trouvé place (${attente * 1e6} cm³ en attente)`);
  verifier(Math.abs(B.total - tout * 1000) < 1e-3 && Math.abs(B.ecart) < 1e-6, `au sol ${litres(B.total)} pour ${litres(tout * 1000)} forés (écart ${B.ecart})`);
  verifier(B.collet > 0.6 * B.total, `la couronne garde la plus grande part : ${litres(B.collet)} sur ${litres(B.total)}`);
  for (let k = 0; k < S.s.length; k++) if (S.solide[k] && (S.s[k] || S.w[k] || S.c[k])) { verifier(false, 'du gravier ou de l\'eau sur un obstacle'); break; }
  // le gravier soufflé au loin : un semis mince, jamais une galette (une case ne dépasse pas ses voisines de plus de 4 mm)
  let loin = 0, saut = 0, hmax = 0;
  for (let j = 1; j < S.nz - 1; j++) for (let i = 1; i < S.nx - 1; i++) {
    const k = j * S.nx + i, d = Math.hypot(S.x(i) - TROU.x, S.z(j) - TROU.z); hmax = Math.max(hmax, S.s[k]);
    if (d < 0.75 || S.solide[k] || S.solide[k + 1]) continue;
    loin = Math.max(loin, S.s[k]); saut = Math.max(saut, Math.abs(S.s[k] - S.s[k + 1]));
  }
  verifier(hmax > 0.02 && hmax < 0.08, `crête de la couronne ${(hmax * 1000).toFixed(0)} mm`);
  verifier(loin < 0.012 && saut < 0.004, `semis au loin : au plus ${(loin * 1000).toFixed(1)} mm, marche de ${(saut * 1000).toFixed(1)} mm entre voisines`);
  return `${litres(B.total)} pour 0,51 m de trou, dont ${litres(B.collet)} à moins de 45 cm ; crête ${(hmax * 1000).toFixed(0)} mm`;
});

// ------------------------------------------------------------------ lavage : le jet déplace, il n'efface pas
etape('lavage : le jet dégage le tour du trou sans changer le volume de cuttings', () => {
  const S = S0, avant = S.bilan(pres);
  let gx0 = 0, m0 = 0; for (let k = 0; k < S.s.length; k++) { gx0 += S.s[k] * S.x(k % S.nx); m0 += S.s[k]; }
  let ms = 0, n = 0;
  // 30 s de balayage autour du collet, du côté du foreur vers le large
  for (let k = 0; k < 30 / DT; k++) { const t = k * DT, a = t / 30 * Math.PI * 2 * 3, r = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.9)); vise(S, TROU.x + r * Math.cos(a), TROU.z + r * Math.sin(a)); const t0 = performance.now(); S.avance(DT); ms += performance.now() - t0; n++; }
  S.jet.actif = false;
  for (let k = 0; k < 20 / DT; k++) S.avance(DT);
  const B = S.bilan(pres);
  verifier(valide(S), 'valeurs finies et positives');
  verifier(Math.abs(B.total - V0 * 1000) < 1e-3 && Math.abs(B.ecart) < 1e-3, `cuttings : ${litres(B.total)} après lavage pour ${litres(V0 * 1000)} (écart ${B.ecart.toExponential(1)} L)`);
  verifier(B.collet < 0.5 * avant.collet, `le tour du trou est dégagé : ${litres(avant.collet)} → ${litres(B.collet)}`);
  verifier(B.suspension < 0.05, `le gravier s'est redéposé : ${litres(B.suspension)} en suspension`);
  for (let k = 0; k < S.s.length; k++) if (S.solide[k] && (S.s[k] || S.w[k] || S.c[k])) { verifier(false, 'du gravier ou de l\'eau sur un obstacle'); break; }
  verifier(ms / n < 4, `calcul : ${(ms / n).toFixed(2)} ms par pas`);
  return `${litres(avant.collet)} → ${litres(B.collet)} à moins de 45 cm, total ${litres(B.total)}, ${(ms / n).toFixed(2)} ms par pas`;
});

etape('repos : le calcul arrêté, le sol boit les flaques et le gravier ne change pas', () => {
  const S = S0, eau0 = S.bilan().eau;
  for (let k = 0; k < 120; k++) S.repos(0.5);
  const B = S.bilan();
  verifier(valide(S), 'valeurs finies et positives');
  verifier(Math.abs(B.total - V0 * 1000) < 1e-3, `cuttings ${litres(B.total)}`);
  verifier(B.eau <= eau0 + 1e-9, `l'eau ne revient pas : ${litres(eau0)} → ${litres(B.eau)}`);
  let mouilles = 0; for (let k = 0; k < S.mouille.length; k++) if (S.mouille[k] > 0.3) mouilles++;
  verifier(mouilles > 200, `le sol reste mouillé là où l'eau est passée (${mouilles} cases)`);
  return `eau ${litres(eau0)} → ${litres(B.eau)}, ${mouilles} cases encore mouillées`;
});

etape('nouveau départ : zone remise à nu, même couronne', () => {
  const S = S0; S.vide();
  const B0 = S.bilan();
  verifier(B0.total === 0 && B0.eau === 0 && B0.apports === 0 && S.mouille.every((x) => x === 0), 'zone vide après vide()');
  fore(S, 0.514, tirage());
  const T = zone(); fore(T, 0.514, tirage());
  let ecart = 0; for (let k = 0; k < S.s.length; k++) ecart = Math.max(ecart, Math.abs(S.s[k] - T.s[k]));
  verifier(ecart < 1e-9, `même couronne qu'au premier départ (écart ${ecart})`);
  return `${litres(S.bilan().total)}`;
});

etape('bouts de la zone ouverts : l\'eau s\'en va dans la galerie, le gravier reste', () => {
  const S = new SimLavage({ nx: 60, nz: 60, pas: 0.025, x0: 0, z0: 0, puitsX: true });
  S.definisSol((x) => 0.03 * (1.5 - x)); S.definisObstacles(() => false); S.definisCuttings((x) => (x > 1.0 ? 0.01 : 0), 0);
  const v0 = S.bilan().total;
  for (let n = 0; n < 2400; n++) { Object.assign(S.jet, { actif: n < 900, x: 0.9 + 0.4 * (n % 200) / 200, z: 0.5 + 0.5 * ((n / 200) % 1), dx: 1, dz: 0, pousse: 1, debit: 0.001, rayon: 0.07 }); S.avance(DT); }
  const B = S.bilan();
  verifier(valide(S), 'valeurs finies et positives');
  verifier(Math.abs(B.total - v0) < 1e-3, `gravier : écart ${(B.total - v0).toExponential(1)} L`);
  verifier(B.eau < 3, `il reste ${litres(B.eau)} sur 15 L versés`);
  return `il reste ${litres(B.eau)} d'eau sur 15 L, gravier ${litres(B.total)}`;
});

// ------------------------------------------------------------------ grille
etape('grille : cases d\'un triangle, poches fermées', () => {
  const G = { x0: 0, z0: 0, pas: 0.1, nx: 20, nz: 20 }; let n = 0, somme = 0;
  casesDuTriangle(G, 0.2, 0.2, 1.2, 0.2, 0.2, 1.2, (k, a, b, c) => { n++; somme += Math.abs(a + b + c - 1); });
  verifier(n >= 45 && n <= 60 && somme < 1e-9, `${n} cases dans un triangle de 0,5 m² (50 attendues), poids de somme 1`);
  // un anneau fermé : son dedans devient obstacle ; ouvert d'une case, il ne l'est plus
  const m = new Uint8Array(400), anneau = (trou) => { m.fill(0); for (let j = 5; j <= 12; j++) for (let i = 5; i <= 12; i++) if (i === 5 || i === 12 || j === 5 || j === 12) m[j * 20 + i] = 1; if (trou) m[5 * 20 + 8] = 0; return fermePoches(m, 20, 20); };
  verifier(anneau(false)[8 * 20 + 8] === 1, 'le dedans d\'un anneau fermé devient obstacle');
  verifier(anneau(true)[8 * 20 + 8] === 0, 'un anneau ouvert reste libre dedans');
  return `${n} cases`;
});

// ------------------------------------------------------------------ boyau
etape('boyau : 15 m lovés à pas constant sur le crochet', () => {
  const n = Math.round(L_BOYAU / PAS) + 1, P = tracerRepos(n); let min = 9, max = 0, l = 0;
  for (let i = 1; i < n; i++) { const d = Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]); min = Math.min(min, d); max = Math.max(max, d); l += d; }
  verifier(P.every(Number.isFinite), 'points finis');
  // (un tronçon est une corde : là où le boyau tourne court sur son crochet, elle est un peu plus courte que l'arc)
  verifier(min > PAS * 0.85 && max < PAS * 1.02, `tronçons de ${(min * 1000).toFixed(1)} à ${(max * 1000).toFixed(1)} mm (${PAS * 1000} mm)`);
  verifier(Math.abs(l - L_BOYAU) < 0.25, `longueur ${l.toFixed(2)} m`);
  return `${n} points, ${l.toFixed(2)} m`;
});

etape('boyau : tiré par le pistolet, il se déroule sans s\'étirer et traîne au sol', () => {
  const racine = new THREE.Object3D(); racine.updateWorldMatrix(true, false);
  const B = new Boyau({ racine, sol: () => 0 });
  const main = B.bout(new THREE.Vector3()), depart = main.clone(); B.decroche(3);
  // le pistolet vient dans la main (0,35 s), puis le foreur longe la machine à 1,3 m/s, la main à 1,1 m du sol
  const cible = new THREE.Vector3(depart.x - 0.6, 1.1, 2.1); let tMax = 0, sousSol = 0, fini = true;
  let mMax = 0;
  const SORTIE = new THREE.Vector3(-0.3, -0.95, 0).normalize();   // le boyau tombe du pistolet tenu
  const pas = () => { B.avance(DT, main, true, SORTIE); tMax = Math.max(tMax, B.tension()); mMax = Math.max(mMax, B.manque); for (let i = B.libre; i < B.n; i++) { const y = B.p[i * 3 + 1]; if (!Number.isFinite(y)) fini = false; if (y < R_BOYAU - 1e-4) sousSol++; } };
  for (let k = 1; k <= 21; k++) { main.lerpVectors(depart, cible, k / 21); pas(); }
  const deroule = [];
  for (let k = 0; k < 9 / DT; k++) { main.x += 1.3 * DT; pas(); if (k % 60 === 59) deroule.push(B.deroule()); }
  verifier(fini, 'points finis');
  verifier(tMax < 1.01 && mMax < 0.02, `allongement au plus ${((tMax - 1) * 100).toFixed(1)} % pendant la marche, il ne manque jamais plus de ${(mMax * 1000).toFixed(0)} mm à la main`);
  verifier(sousSol === 0, `${sousSol} point(s) sous le sol`);
  // (9 s à 1,3 m/s : 11,7 m de marche ; le boyau en donne autant, à 1,5 m près, jamais d'un coup)
  verifier(deroule.every((d, i) => i === 0 || (d >= deroule[i - 1] && d - deroule[i - 1] < 2.6)) && Math.abs(deroule[deroule.length - 1] - 11.7 - 1.6) < 1.5, `déroulé au fil de la marche : ${deroule.map((d) => d.toFixed(1)).join(', ')} m`);
  // arrêté 3 s : presque tout le boyau déroulé repose au sol (sauf la descente du crochet et la montée vers la main)
  for (let k = 0; k < 3 / DT; k++) pas();
  let auSol = 0, libres = 0; for (let i = B.libre; i < B.n; i++) { libres++; if (B.p[i * 3 + 1] < 0.08) auSol++; }
  verifier(auSol > 0.6 * libres, `${auSol} points sur ${libres} au sol`);
  // il continue : tout est déroulé, le boyau se tend et retient le foreur (seuil de index.js : il manque 3 cm)
  let x1 = null;
  for (let k = 0; k < 6 / DT && x1 === null; k++) { main.x += 1.3 * DT; B.avance(DT, main, true, SORTIE); if (B.libre <= B.FIXES && B.manque > 0.03) x1 = main.x; }
  verifier(x1 !== null, 'tout déroulé, le boyau se tend');
  // portée mesurée depuis la prise (le boyau en part ; ses 3 premiers points restent dans la jupe du raccord)
  const k2 = (B.FIXES - 1) * 3, portee = x1 === null ? 0 : Math.hypot(x1 - B.p[k2], 1.1 - B.p[k2 + 1], 2.1 - B.p[k2 + 2]);
  verifier(portee > 13.5 && portee < (B.n - B.FIXES) * PAS, `portée ${portee.toFixed(1)} m de la prise (${((B.n - B.FIXES) * PAS).toFixed(1)} m de boyau libre)`);
  // lâché puis relové : chaque point retrouve sa place
  for (let k = 0; k < 2 / DT; k++) B.avance(DT, null);
  let tours = 0; while (!B.rembobine(DT) && tours < 4000) { B.avance(DT, null, false); tours++; }
  B.range();
  let ecart = 0; for (let i = 0; i < B.n * 3; i++) ecart = Math.max(ecart, Math.abs(B.p[i] - B.repos[i]));
  verifier(B.estRange() && ecart < 1e-6, `relové en ${(tours * DT).toFixed(1)} s, écart ${ecart}`);
  return `allongement ${((tMax - 1) * 100).toFixed(1)} %, manque ${(mMax * 1000).toFixed(0)} mm, portée ${portee.toFixed(1)} m, ${auSol}/${libres} points au sol à l'arrêt, relové en ${(tours * DT).toFixed(1)} s`;
});

/** Boyau neuf, pistolet pris en main (0,35 s) ; renvoie de quoi marcher avec et ce qu'on a mesuré en marchant. */
function prendPistolet() {
  const racine = new THREE.Object3D(); racine.updateWorldMatrix(true, false);
  const B = new Boyau({ racine, sol: () => 0 }), main = B.bout(new THREE.Vector3()), depart = main.clone(); B.decroche(3);
  const SORTIE = new THREE.Vector3(-0.3, -0.95, 0).normalize(), cible = new THREE.Vector3(depart.x - 0.6, 1.1, 2.1);
  const m = { tMax: 0, retenu: 0, fini: true };
  const pas = () => { B.avance(DT, main, true, SORTIE); m.tMax = Math.max(m.tMax, B.tension()); if (B.manque > 0.03) m.retenu++;
    for (let i = B.libre; i < B.n; i++) if (!Number.isFinite(B.p[i * 3 + 1])) m.fini = false; };
  for (let k = 1; k <= 21; k++) { main.lerpVectors(depart, cible, k / 21); pas(); }
  // marche en x à `vitesse` m/s sur `metres` (négatif : en revenant)
  const marche = (metres, vitesse) => { const n = Math.ceil(Math.abs(metres) / vitesse / DT), d = metres / n; for (let k = 0; k < n; k++) { main.x += d; pas(); } };
  return { B, main, pas, marche, m, x0: main.x };
}

etape('boyau : à pas rapide ou à peu d\'images par seconde, il ne donne que ce que la marche demande', () => {
  // 3,9 m/s : 6,5 cm par pas de calcul, comme un foreur qui marche vite à 20 images par seconde
  const { B, marche, m } = prendPistolet();
  marche(6.6, 3.9);
  const d1 = B.deroule();
  for (let k = 0; k < 2 / DT; k++) B.avance(DT, B.bout(new THREE.Vector3()), true, new THREE.Vector3(-0.3, -0.95, 0).normalize());
  verifier(m.fini, 'points finis');
  verifier(m.tMax < 1.01, `allongement au plus ${((m.tMax - 1) * 100).toFixed(1)} %`);
  verifier(B.libre > B.FIXES && d1 < 6.6 + 3.4, `${d1.toFixed(1)} m déroulés pour 6,6 m de marche (le boyau n'est pas épuisé)`);
  verifier(m.retenu === 0, `le foreur n'est jamais retenu (${m.retenu} pas)`);
  return `${d1.toFixed(1)} m déroulés après 6,6 m à 3,9 m/s, allongement ${((m.tMax - 1) * 100).toFixed(1)} %`;
});

etape('boyau : le foreur revient sur ses pas, le mou reste au sol et sert au retour', () => {
  const { B, marche, m, main, x0 } = prendPistolet();
  marche(7, 1.3); const d7 = B.deroule();
  marche(-4, 1.3); const dRetour = B.deroule();
  let auSol = 0; const libres = B.n - B.libre; for (let i = B.libre; i < B.n; i++) if (B.p[i * 3 + 1] < 0.08) auSol++;
  marche(6, 1.3); const d9 = B.deroule();
  verifier(m.fini, 'points finis');
  verifier(m.tMax < 1.01, `allongement au plus ${((m.tMax - 1) * 100).toFixed(1)} %`);
  verifier(dRetour - d7 < 0.6, `en revenant de 4 m, le crochet ne donne presque rien (${d7.toFixed(1)} → ${dRetour.toFixed(1)} m)`);
  verifier(auSol > 0.6 * libres, `${auSol} points sur ${libres} au sol après le retour`);
  verifier(m.retenu === 0 && B.libre > B.FIXES, `jamais retenu, boyau pas épuisé (${d9.toFixed(1)} m déroulés à ${(main.x - x0).toFixed(1)} m du départ)`);
  verifier(d9 < (main.x - x0) + 4, `déroulé à la fin ${d9.toFixed(1)} m pour ${(main.x - x0).toFixed(1)} m de marche`);
  return `${d7.toFixed(1)} m à 7 m, ${dRetour.toFixed(1)} m après 4 m de retour, ${d9.toFixed(1)} m à 9 m`;
});

console.log(echecs ? `✕ ${echecs} écart(s)` : '✓ lavage au pistolet : rien ne se perd, le boyau se déroule et se relove');
process.exit(echecs ? 1 : 0);
