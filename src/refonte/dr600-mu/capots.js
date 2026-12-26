// Page 13 : capot du châssis FA020 (repères 1 à 5 et 11) et capot de la table coulissante FA021 (6 à 10), dans le repère de la machine.
import { ROUGE_CAPOTS, teinte, S, THREE, PI, ROUGE, NOIR, fus, miroir, arrondi, rect, cercle, tole, boite, piano, pose, poignee, boulons } from './outils.js';

const E = 0.004;
/** Bande de tôle pliée suivant un profil ouvert [z, y] (arrondi), extrudée de x0 à x1 ; trous exclus. */
function pli(prof, x0, x1, e = E, m = ROUGE) {
  const P = prof.map(([z, y]) => new THREE.Vector2(z, y)), g = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = b.clone().sub(a).normalize();
    g.push([P[i].x - t.y * e, P[i].y + t.x * e]);
  }
  return tole('x', [...P.map((p) => [p.x, p.y]), ...g.reverse()], (x0 + x1) / 2, x1 - x0, m);
}
const conge = (cz, cy, r, a0, a1, n = 9) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [cz + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// Panneau plan défini par ses sommets 3D (convexe), épaissi vers l'intérieur.
function pan(pts, e = E, m = ROUGE) {
  const p = pts.map((q) => new THREE.Vector3(...q)), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize().multiplyScalar(-e);
  const q = p.map((v) => v.clone().add(n)), P = [], t = (...v) => v.forEach((w) => P.push(w.x, w.y, w.z));
  for (let i = 1; i < p.length - 1; i++) { t(p[0], p[i], p[i + 1]); t(q[0], q[i + 1], q[i]); }
  p.forEach((a, i) => { const j = (i + 1) % p.length; t(a, q[i], q[j]); t(a, q[j], p[j]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}
const tubeC = (pts, c = 0.025, o = {}) => S.tube(pts, c / 2, NOIR, { seg: 60, radial: 12, tension: 0.12, ...o });

export function P013(api) {
  teinte(ROUGE_CAPOTS);
  const { part } = api;
  // ------------------------------------------------ capot du châssis FA020
  const XR = -0.8, XM = -0.285, XV = 0.52, YB = 0.845, YH = 1.262, ZL = 0.585, R = 0.16;
  // demi-section, du bord bas extérieur vers la charnière
  const sec = (z0, yb = YB) => [[ZL, yb], ...conge(ZL - R, YH - R, R, 0, PI / 2, 11), [z0, YH]];
  const patte = (x) => tole('z', arrondi([[x - 0.034, YB + 0.02], [x + 0.034, YB + 0.02], [x + 0.024, YB - 0.055, 0.022], [x - 0.024, YB - 0.055, 0.022]], 0, 6), ZL - 0.0023, 0.0038, ROUGE, [[x, YB - 0.032, 0.009]]);
  const avant = () => {
    const o = [pli(sec(0.066), XM + 0.0015, XV), patte(XM + 0.16)];
    o.push(piano('x', XM + 0.03, XV - 0.03, YH + 0.006, 0.058, 0.006, 'darkSteel'), boite(XM + 0.02, XV - 0.02, YH + 0.0045, YH + 0.0065, 0.064, 0.09, 'darkSteel'), boite(XM + 0.02, XV - 0.02, YH + 0.0045, YH + 0.0065, 0.03, 0.052, 'darkSteel'));
    o.push(S.boltSet(Array.from({ length: 9 }, (_, i) => [XM + 0.06 + i * 0.085, YH + 0.0065, 0.078]), 0.005, 0.002, 'zinc', { head: 'button', washer: false }));
    o.push(pose(S.group(...poignee(0.15, 0.035, 0.0075)), [0.33, 1.01, ZL + 0.002]));
    return o;
  };
  const arriere = (echancre) => {
    const o = [pli(sec(echancre ? 0.24 : 0.03), XR, XR + 0.2), pli(sec(0.03), XR + 0.2, XM - 0.0015), patte(XR + 0.16), pli(sec(0.03).map(([z, y]) => [z - 0.0045, y - 0.0045]), XM - 0.02, XM + 0.02, 0.003, 'rubber')];
    o.push(S.boltSet([[XR + 0.05, YH + 0.004, 0.3], [XM - 0.05, YH + 0.004, 0.06], [XR + 0.25, YH + 0.004, 0.06]], 0.008, 0.002, 'zinc', { head: 'button' }));
    return o;
  };
  part('2', fus(avant()), [0.1, 0.12, 0.62]); part('3', fus(arriere(true)), [-0.1, 0.12, 0.62]);
  part('4', miroir(S.group(...avant().flat(9))), [0.1, 0.12, -0.62]); part('5', miroir(S.group(...arriere(false).flat(9))), [-0.1, 0.12, -0.62]);
  const zi = ZL - 0.028, yi = YH - 0.022, ri = R - 0.03;
  const arche = (x) => tubeC([[x, YB + 0.01, zi], [x, YB + 0.15, zi], ...conge(zi - ri, yi - ri, ri, 0, PI / 2, 7).map(([z, y]) => [x, y, z]), [x, yi, 0.15], [x, yi, -0.15], ...conge(-zi + ri, yi - ri, ri, PI / 2, PI, 7).map(([z, y]) => [x, y, z]), [x, YB + 0.15, -zi], [x, YB + 0.01, -zi]], 0.028, { seg: 90 });
  part('1', fus(arche(XV - 0.03), boite(XR, XV - 0.03, YH - 0.012, YH - 0.0005, -0.055, 0.055, NOIR, 0.002), boite(XR, XR + 0.012, YH - 0.24, YH - 0.012, -0.055, 0.055, NOIR, 0.002),
    S.weld([[XR + 0.013, YH - 0.013, -0.05], [XR + 0.013, YH - 0.013, 0.05]], 0.006, NOIR)), [0, 0, 0]);
  part('11', fus(tole('x', [[-ZL + 0.004, YB], [ZL - 0.004, YB], ...conge(ZL - R, YH - R, R - 0.004, 0, PI / 2, 11), ...conge(-ZL + R, YH - R, R - 0.004, PI / 2, PI, 11)], XV + 0.004, 0.005, ROUGE), boulons([[0.3, 1.18], [-0.3, 1.18], [0.52, 0.95], [-0.52, 0.95]].map(([z, y]) => [XV + 0.0065, y, z]), 0.008, 'x')), [0.35, 0, 0]);

  // ------------------------------------------------ capot de la table coulissante FA021
  const X1 = 1.935, X0 = 0.97, YL = 1.4, YT = 1.6, Z1 = 0.42, ZM = -0.33, Z0 = -0.75, YS = 1.075, r2 = 0.1;
  // 8 : dessus bas, bord tombé, angle arrondi et joue montante vers le haut capot
  const dessus = arrondi([[X0, ZM], [X1, ZM], [X1, Z1], [X0 + 0.02, Z1, 0.13]], 0, 10);
  part('8', fus(tole('y', dessus, YL, 0.005), tole('y', dessus.map(([x, z]) => [x, z]), YL - 0.012, 0.02), boite(X0 + 0.02, X1, YL, YT - 0.02, ZM - 0.002, ZM + 0.002),
    pan([[X0 + 0.02, YL, ZM], [X0 + 0.02, YT - 0.02, ZM], [X0 - 0.16, YL, ZM]]), S.boltSet([[1.2, YL + 0.0025, Z1 - 0.03], [1.8, YL + 0.0025, Z1 - 0.03]], 0.008, 0.002, 'zinc', { head: 'button' })), [0, 0.35, 0.18]);
  // 7 : jupe arrière inclinée, angle à facettes, flanc à échancrure avant
  // (page 13 : les plis de l'angle partent de l'arc du dessus et se rejoignent au coin bas arrière ; le flanc suit d'une pièce)
  const xb = 0.7, yb = 1.213, o7 = [], A7 = [xb, yb, Z1 - 0.012], NP = 7;
  const H7 = (k) => { const a = PI - (k / NP) * (PI / 2); return [X0 + 0.125 + Math.cos(a) * 0.125, YL - 0.004, Z1 - 0.125 + Math.sin(a) * 0.125]; };
  o7.push(pan([[X0, YL - 0.004, ZM], [xb, yb, ZM], A7, H7(0)]));
  for (let k = 0; k < NP; k++) o7.push(pan([H7(k), A7, H7(k + 1)]));
  o7.push(pan([H7(NP), A7, [1.02, YS, Z1], [1.075, YS, Z1]]));
  o7.push(tole('z', [[1.095, YL - 0.004], [1.075, YS], [1.64, YS], [1.64, YL - 0.05], [X1, YL - 0.05], [X1, YL - 0.004]], Z1 - E / 2, E), boulons([[1.15, YL - 0.05], [1.6, 1.22], [1.9, YL - 0.03]].map(([x, y]) => [x, y, Z1 + 0.0005]), 0.007, 'z'));
  // bord bas tombé (pli de raidissement) le long de la jupe et du flanc
  o7.push(boite(xb, xb + 0.004, yb - 0.018, yb, ZM, Z1 - 0.014), boite(1.075, 1.64, YS, YS + 0.004, Z1 - 0.022, Z1 - 0.001), S.weld([[X0 + 0.004, YL - 0.008, ZM + 0.02], [X0 + 0.004, YL - 0.008, Z1 - 0.13]], 0.004, ROUGE));
  part('7', fus(o7), [-0.15, 0, 0.55]);
  // 6 : haut capot, arête arrondie, retour arrière incliné
  const s6 = [[ZM, YT], ...conge(Z0 + r2, YT - r2, r2, PI / 2, PI, 10), [Z0, YS + 0.02]].reverse().map(([z, y]) => [z, y]);
  const A6 = [0.665, 1.215, Z0 + 0.008], o6 = [pli(s6.slice().reverse().map(([z, y]) => [z, y]), 1.0, X1), pan([[1.0, YT, ZM], [0.665, 1.215, ZM], A6, [1.0, YT, Z0 + r2]])];
  { // plis de l'angle : de l'arête arrondie du dessus au coin bas arrière (page 13)
    const c = conge(Z0 + r2, YT - r2, r2, PI / 2, PI, 8); for (let k = 0; k < 7; k++) o6.push(pan([[1.0, c[k][1], c[k][0]], A6, [1.0, c[k + 1][1], c[k + 1][0]]]));
    o6.push(pan([[1.0, YT - r2, Z0], A6, [0.78, YS + 0.02, Z0], [1.0, YS + 0.02, Z0]]));
    o6.push(boite(1.12, 1.18, YT + 0.002, YT + 0.008, ZM - 0.03, ZM + 0.012, ROUGE, 0.002), S.boltSet([[1.05, YT + 0.003, Z0 + 0.13], [1.85, YT + 0.003, Z0 + 0.13]], 0.008, 0.002, 'zinc', { head: 'button' }));
  }
  part('6', fus(o6), [0, 0.35, -0.55]);
  // 9 : cadre en tube carré, deux arceaux à gradin, traverses et barre plate percée
  const d = 0.018, arc = (x, bas) => [
    tubeC([[x, YS - 0.03, Z0 + d], [x, YT - r2 - d, Z0 + d], ...conge(Z0 + r2, YT - r2, r2 - d, PI, PI / 2, 6).map(([z, y]) => [x, y, z]), [x, YT - d, ZM - d]], 0.024),
    tubeC([[x, YT - d, ZM - d], [x, YL - d - 0.004, ZM - d]], 0.024), tubeC([[x, YL - d - 0.004, ZM - d], [x, YL - d - 0.004, Z1 - d]], 0.024), tubeC([[x, YL - d - 0.004, Z1 - d], [x, bas, Z1 - d]], 0.024)];
  const o9 = [arc(X1 - 0.03, YS - 0.03), arc(1.13, YL - 0.09), boite(1.05, X1 - 0.02, YT - 0.012, YT - 0.004, ZM - 0.045, ZM + 0.0, NOIR, 0.002)];
  for (const [y, z] of [[YL - d - 0.004, Z1 - d], [YL - d - 0.004, ZM - d], [YS + 0.05, Z0 + d]]) o9.push(tubeC([[1.13, y, z], [X1 - 0.03, y, z]], 0.024));
  o9.push(tubeC([[1.13, YS + 0.05, Z0 + d], [1.13, YS + 0.05, ZM - d]], 0.024), tubeC([[1.13, YT - d, ZM - d], [1.0, YT - 0.06, ZM - d], [0.96, YT - 0.1, ZM - d]], 0.024), S.boltSet([[1.2, YT - 0.004, ZM - 0.02], [1.6, YT - 0.004, ZM - 0.02], [1.85, YT - 0.004, ZM - 0.02]], 0.008, 0.002, 'zinc', { head: 'button' }));
  part('9', fus(o9), [0, 0, 0]);
  // 10 : plaque de fermeture avant de la table
  part('10', fus(tole('x', [[Z0 + 0.003, YS - 0.03], [Z1 - 0.003, YS - 0.03], [Z1 - 0.003, YL - 0.005], [ZM, YL - 0.005], [ZM, YT - 0.004], ...conge(Z0 + r2, YT - r2, r2 - 0.004, PI / 2, PI, 10)], X1 + 0.003, 0.004, ROUGE), boite(X1 - 0.02, X1 + 0.004, YS - 0.03, YL - 0.02, Z1 - 0.004, Z1), boite(X1 - 0.02, X1 + 0.004, YS - 0.03, YT - r2, Z0, Z0 + 0.004), boulons([[X1 + 0.005, 1.2, Z1 - 0.02], [X1 + 0.005, 1.3, Z0 + 0.02], [X1 + 0.005, 1.15, Z0 + 0.02]], 0.007, 'x')), [0.4, 0, 0]);
  teinte(null);
  return { view: { dir: [-0.6, 0.65, 1] } };
}
