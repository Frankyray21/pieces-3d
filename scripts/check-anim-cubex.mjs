#!/usr/bin/env node
// Animations de la Cubex MRI 5200 (dévisser une tige, replier et déplier le mât) : même machine que sur sa page, et
// rien n'apparaît, ne disparaît ni ne se traverse. Usage : node scripts/check-anim-cubex.mjs
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import builders from '../src/refonte/cubex-mri-5200/index.js';
import { AXE } from '../src/refonte/cubex-mri-5200/tete.js';
import { animerMat } from '../src/anim/cubex-devissage.js';
import { DUREE, ETAPES, etat } from '../src/anim/cubex-mat.js';
import * as TR from '../src/anim/cubex-transport.js';

let ko = 0;
const dire = (ok, texte) => { if (!ok) ko++; console.log(`${ok ? '  ✓' : '  ✕'} ${texte}`); };
const piece = (n, r) => n.userData.parts.filter((p) => p.userData.partRef === r);
const boite = (o) => new THREE.Box3().setFromObject(o, true);
const compte = (o) => { let n = 0; o.traverse((q) => { if (q.isMesh && q.visible) n += (q.isInstancedMesh ? q.count : 1) * (q.geometry.index?.count ?? q.geometry.attributes.position.count); }); return n / 3; };
const v = new THREE.Vector3(), M = new THREE.Matrix4();
const sommets = (o, f) => o.traverse((q) => {
  if (!q.isMesh || !q.visible) return;
  const P = q.geometry.attributes.position;
  for (let k = 0; k < (q.isInstancedMesh ? q.count : 1); k++) {
    if (q.isInstancedMesh) { q.getMatrixAt(k, M); M.premultiply(q.matrixWorld); } else M.copy(q.matrixWorld);
    for (let i = 0; i < P.count; i++) f(v.fromBufferAttribute(P, i).applyMatrix4(M));
  }
});

console.log('Même machine que sur sa page');
for (const f of ['cubex-devissage', 'cubex-transport']) {
  const s = readFileSync(new URL(`../src/anim/${f}.js`, import.meta.url), 'utf8');
  dire(/from '\.\.\/refonte\/cubex-mri-5200\/index\.js'/.test(s) && !/from '\.\.\/models\//.test(s), `${f} : modèle refait, aucun ancien modèle`);
}

console.log('Dévisser une tige');
{
  const { root } = buildProcedural(builders, 'F14'), avant = compte(root), anim = animerMat(root), n0 = compte(root);
  const f15 = piece(root, '4')[0], f18 = piece(root, '1')[0], saver = piece(f18, '1')[0];
  const pres = (p) => { let d = 9; sommets(p, (q) => { d = Math.min(d, Math.hypot(q.x - AXE, q.z)); }); return d; };
  let constant = true, plaque = 9, centreur = 9, prise = 0, table = 9, fut = 9, chariot = 9, haut = 0;
  for (let t = 0; t <= DUREE + 1e-6; t += 0.75) {
    anim.poser(t); root.updateMatrixWorld(true);
    constant &&= compte(root) === n0;
    const dp = pres(piece(f15, '1')[0]), dc = piece(f15, '3').map(pres);
    plaque = Math.min(plaque, dp); centreur = Math.min(centreur, ...dc);
    if (etat(t).ouverture === 0) prise = Math.max(prise, dp, ...dc);
    for (const r of ['12', '26']) table = Math.min(table, pres(piece(f15, r)[0]));
    fut = Math.min(fut, boite(piece(root, '3')[0].children[0]).min.y);
    const c = boite(piece(root, 'F16')[0]); chariot = Math.min(chariot, c.min.y); haut = Math.max(haut, c.max.y);
  }
  dire(constant, `rien n'apparaît ni ne disparaît (${Math.round(n0)} triangles du début à la fin ; ${Math.round(avant)} sans les tiges)`);
  dire(plaque > 0.0381 && centreur > 0.0444 && prise < 0.05, `slip plate et centreurs contre la tige sans la traverser (${(plaque * 1000).toFixed(1)} mm de l'axe pour un méplat à 38,1 ; ${(centreur * 1000).toFixed(1)} pour une tige de 44,4)`);
  dire(table > 0.045, `les tables ne touchent pas la tige (${(table * 1000).toFixed(0)} mm de l'axe, tige de 44 mm)`);
  dire(fut >= 0.36 && chariot > 0.41 && haut < 3.13, `tête et vérin d'avance restent dans le mât (fût ${fut.toFixed(2)} m, chariot ${chariot.toFixed(2)} à ${haut.toFixed(2)} m)`);
  anim.poser(ETAPES[0].t + ETAPES[0].d); root.updateMatrixWorld(true);
  const j = boite(saver).min.y, t0 = boite(piece(f15, '12')[0]).max.y;
  dire(Math.abs(j - t0) < 0.12, `le joint du saver sub arrive juste au-dessus des tables (${j.toFixed(2)} m)`);
}

console.log('Replier et déplier le mât');
{
  const { root } = buildProcedural(builders, 'F04'), n0 = compte(root), anim = TR.animerTransport(root), n1 = compte(root);
  const mat = piece(root, 'F14')[0], fixes = root.children.filter((c) => c !== mat && !['5', '9'].includes(c.userData.partRef));
  root.updateMatrixWorld(true);
  const H = new Map(), cle = (q) => `${Math.round(q.x / 0.04)},${Math.round(q.z / 0.04)}`; // dessus de la machine, par carreaux de 4 cm
  for (const o of fixes) sommets(o, (q) => { const k = cle(q); if (!(H.get(k) > q.y)) H.set(k, q.y); });
  const pied = (t) => { anim.poser(TR.etat(t)); root.updateMatrixWorld(true); return boite(mat); };
  let constant = true, jeu = 9, sol = 9;
  for (let t = 0; t <= TR.DUREE + 1e-6; t += 1.5) {
    sol = Math.min(sol, pied(t).min.y);
    constant &&= compte(root) === n1;
    sommets(mat, (q) => { const h = H.get(cle(q)); if (h !== undefined) jeu = Math.min(jeu, q.y - h); });
  }
  dire(constant && n1 - n0 < 1000, `rien n'apparaît ni ne disparaît (${Math.round(n1)} triangles)`);
  const debout = pied(TR.ETAPES[3].t + 1), couche = pied(0);
  dire(Math.abs(debout.min.y) < 0.02 && sol > -0.02, `mât debout : pied au sol (${(debout.min.y * 1000).toFixed(0)} mm), jamais dessous`);
  dire(couche.max.y < 3 && couche.min.y > 1.7, `mât couché sur le toit (de ${couche.min.y.toFixed(2)} à ${couche.max.y.toFixed(2)} m)`);
  dire(jeu > 0.02, `le mât passe au-dessus de la machine sans la toucher (jeu ${(jeu * 1000).toFixed(0)} mm)`);
}
console.log(ko ? `\n${ko} défaut(s).` : '\nTout est bon.');
process.exit(ko ? 1 : 0);
