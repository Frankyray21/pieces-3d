// P016 — Mât MA021 de 102 po et ce qu'il porte (page 16), repère foreuse, position de transport : mât couché le
// long de X, pied (plaque de pied, serre-tiges) vers l'avant, tête de rotation du côté +Z, unité de retenue et
// treuil du côté −Z.
// Mât (rep. 1) : caisson ouvert du côté +Z (deux lèvres où coulisse la table de forage), âme à lumières du côté −Z,
// plaque d'about arrière avec les oreilles du pivot du kit de poulie, plaque de pied percée sur l'axe de forage.
// Kit de poulie (rep. 2, P017) en travers du bout arrière. Vérin d'avance HF-026 (rep. 3, course de 40 po) dans le
// caisson : fond au pied sur le pin MA019 (rep. 8), tige sur la plaque de retenue MP0036 (rep. 14) de la table de
// forage MA023 (rep. 12) ; la table glisse sur les lèvres par deux patins de téflon MP0037 (rep. 15) portés par les
// supports MP0053 (rep. 16) et se guide sur le dessus et le dessous du mât par les butées de téflon MA022
// (rep. 13). Unité de rotation (rep. 4, P018) sur la table ; serre-tiges (rep. 5, P020) dans sa base 55-4000
// (rep. 6, même pièce que la base de la DR1500-U, dont la forme est reprise) avec son pin 55-0083 (rep. 17), contre
// la plaque de pied. Unité de retenue GA011 (rep. 11) : plaque horizontale boulonnée sur la couronne du twin slew
// drive (P026), longue platine contre l'âme du mât, six clamps MP0007 (rep. 9) qui retiennent les ailes du mât,
// bride verticale du treuil wireline (rep. 10, P024) ; le vérin d'extension HF-011 (rep. 7, pins MP0215 rep. 19)
// fait coulisser le mât dans l'unité de retenue ; collier de boyaux GA015 (rep. 18) sur la bride.
// Cotes : MAT, AXE, TETE, SERRE, TREUIL, TILT (layout.js) ; KIT (P017) ; sections, épaisseurs et alésages [estimé]
// d'après la page 16 et la couverture. Éclaté comme la page 16 : tête et table vers +Z, unité de retenue et treuil
// vers −Z, vérins sortis du mât.
import { MAT, AXE, TETE, SERRE, TREUIL, TILT } from '../layout.js';
import { J, bx, profilX, profilY, profilZ, rect, arc, hull, circle, slot, verin, pinZ, headPin } from './_mat.js';
import { tetesVis } from './_compartiment.js';
import { KIT } from './P017.js';
import { mat as materiau } from '../../../viewer/materials.js';
import BaseDR1500 from '../../dr1500-u/parts/P025.js';
import { enJaune } from '../peinture.js';

export default enJaune(P016);
function P016(api, opts = {}) {
  const S = api.S;
  const { at, group, box, cyl } = S;
  const q = opts.quality; // facettes des sous-assemblages
  const { x0, x1 } = MAT;
  const z0 = MAT.z - MAT.w / 2, z1 = MAT.z + MAT.w / 2, yb = MAT.y - MAT.h / 2, yt = MAT.y + MAT.h / 2;
  const e = 0.012; // tôle du mât
  const xT = [TETE.pos[0] - 0.25, TETE.pos[0] + 0.25]; // table de forage
  const zTab = AXE.z - TETE.mountZ; // face d'appui de la tête

  // 1 — Mât.
  const xPinExt = x0 + 0.25, yExt = MAT.y + 0.06, zExt = z0 - 0.065; // vérin d'extension
  const xPied = x1 - 0.09; // pin du vérin d'avance
  {
    const m = [];
    const lum = [];
    for (let k = 0; k < 5; k++) lum.push(slot([x0 + 0.35 + k * 0.47, MAT.y], 0.1, 0.03));
    m.push(profilZ(api, rect(x0, yb, x1, yt), lum, e, z0 + e / 2));
    m.push(bx(api, [x0, yb, z0], [x1, yb + e, z1]), bx(api, [x0, yt - e, z0], [x1, yt, z1]));
    m.push(bx(api, [x0, yb, z1 - e], [x1, yb + 0.06, z1]), bx(api, [x0, yt - 0.06, z1 - e], [x1, yt, z1]));
    // Cornières des lèvres et leurs vis (couverture), hors de la course de la table de forage.
    {
      const v = [];
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) v.push([x0 + 0.12 + k * 0.2, MAT.y + s * (MAT.h / 2 - 0.03), z1 + 0.003]);
      m.push(tetesVis(S, v, 'z', { r: 0.008 }));
    }
    // Plaque d'about arrière (appui du ressort du kit de poulie) et oreilles du pivot.
    const zs = KIT.zGrosse + KIT.ressort[0];
    m.push(bx(api, [x0 - e, yb, zs - 0.05], [x0, yt, z1]));
    const xp = x0 - KIT.yMat + KIT.pivot[1];
    for (const s of [-1, 1]) m.push(profilY(api, hull([[x0, MAT.z - 0.05], [x0, MAT.z + 0.05], ...circle([xp, MAT.z], 0.03, 14)]), [[xp, MAT.z, 0.0125]], 0.01, MAT.y + s * (KIT.zF + KIT.tF + 0.008)));
    // Plaque de pied : couvre le caisson et s'élargit autour de l'axe de forage (couverture), trou de passage des tiges.
    // Couverture et p. 16 : deux grandes oreilles percées de part et d'autre de l'axe de forage, passage des tiges
    // ouvert vers l'extérieur, goussets en biais derrière les oreilles.
    const hO = 0.45, zE = AXE.z + 0.13, rP = 0.075;
    const demiPied = [[z0 - 0.02, 0.16], [z0 + 0.06, 0.18], [AXE.z - 0.1, 0.24], [AXE.z - 0.05, hO - 0.03], [AXE.z - 0.02, hO], [zE - 0.03, hO], [zE, hO - 0.03], [zE, 0.17], [zE - 0.03, 0.12], [AXE.z + 0.06, rP]];
    const passage = arc([AXE.z, 0], rP, Math.PI / 2, 1.5 * Math.PI, 14);
    const pied = [...demiPied, ...passage, ...demiPied.map(([z, y]) => [z, -y]).reverse()].map(([z, y]) => [z, AXE.y + y]);
    const trous = [];
    for (const s of [-1, 1]) trous.push([AXE.z + 0.05, AXE.y + s * (hO - 0.07), 0.02], [AXE.z + 0.05, AXE.y + s * 0.2, 0.016], [MAT.z + 0.16, AXE.y + s * 0.14, 0.011]);
    m.push(profilX(api, pied, trous, 0.025, x1 + 0.0125));
    for (const s of [-1, 1]) {
      const y0 = MAT.y + s * MAT.h / 2, y1 = AXE.y + s * (hO - 0.12);
      m.push(profilZ(api, [[x1 - 0.2, y0 - s * 0.01], [x1, y0 - s * 0.01], [x1, y0 + s * 0.055]], [], 0.012, z1 - 0.02));
      m.push(profilZ(api, [[x1 - 0.12, y0 + s * 0.05], [x1, y0 + s * 0.05], [x1, y1], [x1 - 0.01, y1]], [], 0.012, AXE.z + 0.02));
    }
    m.push(profilY(api, [[x1 - 0.2, z1], [x1, z1], [x1, z1 + 0.2]], [], 0.012, yt - 0.006), profilY(api, [[x1 - 0.2, z1], [x1, z1], [x1, z1 + 0.2]], [], 0.012, yb + 0.006));
    // Patte du vérin d'extension sur l'âme, bossages du pin du vérin d'avance.
    m.push(bx(api, [xPinExt - 0.035, yExt - 0.035, zExt + 0.027], [xPinExt + 0.035, yExt + 0.035, z0]));
    for (const y of [yb - 0.006, yt + 0.006]) m.push(S.ring(0.04, 0.0225, 0.012, J, { pos: [xPied, y, MAT.z] }));
    api.part('1', group(...m), [0, 0, 0]);
  }
  // 2 — Kit de poulie (X local → +Z, Y local → +X, Z local → +Y).
  {
    const k = api.sub('P017', { quality: q });
    k.position.set(x0 - KIT.yMat, MAT.y, KIT.zGrosse);
    k.quaternion.setFromAxisAngle(new api.THREE.Vector3(1, 1, 1).normalize(), -2 * Math.PI / 3);
    api.part('2', k, [-0.45, 0, 0]);
  }
  // 3 — Vérin d'avance (fond au pied, tige vers la table) ; 8 — son pin ; 14 — plaque de retenue.
  const xTige = xT[0] + 0.04;
  api.part('3', verin(api, [xPied, MAT.y], [xTige, MAT.y], MAT.z, 0.1, { rodR: 0.03, rod: 0.1, mat: 'black' }), [-0.3, 0.45, 0]);
  api.part('8', at(headPin(api, 0.022, MAT.h + 0.03, 'steel'), [xPied, yt + 0.012, MAT.z]), [0, 0.3, 0]);
  api.part('14', group(
    bx(api, [xTige - 0.03, MAT.y - 0.05, z1 - 0.03], [xTige + 0.03, MAT.y + 0.05, zTab - 0.022], 'steel'),
    bx(api, [xTige - 0.012, MAT.y - 0.035, MAT.z + 0.02], [xTige + 0.012, MAT.y + 0.035, z1 - 0.03], 'steel'),
  ), [0, 0, 0.18]);
  // 12 — Table de forage : plaque d'appui de la tête, retours et crochets sur le dessus et le dessous du mât.
  {
    const t = [];
    const trous = [];
    for (const dx of [-0.2, -0.07, 0.07, 0.2]) for (const dy of [-0.15, 0.15]) trous.push([TETE.pos[0] + dx, MAT.y + dy, 0.009]);
    t.push(profilZ(api, rect(xT[0], yb - 0.045, xT[1], yt + 0.045), trous, 0.022, zTab - 0.011));
    for (const s of [-1, 1]) {
      const ye = s > 0 ? yt : yb;
      t.push(bx(api, [xT[0], ye + s * 0.013, z0 + 0.05], [xT[1], ye + s * 0.045, zTab - 0.022]));
      t.push(bx(api, [xT[0], ye, z1 + 0.012], [xT[1], ye + s * 0.013, zTab - 0.022]));
    }
    api.part('12', group(...t), [0, 0, 0.3]);
    // 15 — Patins de téflon (sur les lèvres du mât) ; 16 — leurs supports ; 13 — butées de téflon (dessus, dessous).
    for (const s of [-1, 1]) {
      const ya = MAT.y + s * (MAT.h / 2 - 0.03);
      api.part('15', bx(api, [xT[0] + 0.01, ya - 0.025, z1], [xT[1] - 0.01, ya + 0.025, z1 + 0.012], 'white', 0.001), [0, s * 0.05, 0.12]);
      api.part('16', bx(api, [xT[0] + 0.01, ya - 0.025, z1 + 0.012], [xT[1] - 0.01, ya + 0.025, zTab - 0.022], 'steel', 0.001), [0, s * 0.05, 0.2]);
      const ye = s > 0 ? yt : yb;
      api.part('13', bx(api, [xT[0] + 0.01, ye, z0 + 0.06], [xT[1] - 0.01, ye + s * 0.013, z1 + 0.01], 'white', 0.001), [0, s * 0.2, 0.1]);
    }
  }
  // 4 — Unité de rotation ; 5 — serre-tiges.
  api.part('4', at(api.sub('P018', { quality: q }), TETE.pos), [0, 0, 0.75]);
  api.part('5', at(api.sub('P020', { quality: q }), SERRE.pos), [0.25, 0, 0.75]);
  // 6 — Base du serre-tiges 55-4000 et 17 — son pin 55-0083 : forme de la base de la DR1500-U (son dessous contre la
  // face +Z du mât, berceau autour de l'axe de forage), repeinte en jaune.
  {
    const pieces = [];
    BaseDR1500({ S, THREE: api.THREE, part: (ref, obj) => { pieces.push([String(ref), obj]); return obj; }, add: (o) => o, sub: api.sub });
    const rouge = materiau('red'), jaune = materiau(J);
    const base = group(), pin = group();
    for (const [ref, o] of pieces) {
      o.traverse((n) => { if (n.isMesh && n.material === rouge) n.material = jaune; });
      (ref === '3' ? pin : base).add(o);
    }
    const pose = [SERRE.pos[0] - 0.16, AXE.y, z1], rot = [Math.PI / 2, 0, 0];
    api.part('6', at(base, pose, rot), [0.1, 0, 0.35]);
    api.part('17', at(pin, pose, rot), [-0.3, -0.2, 0.35]);
  }
  // 11 — Unité de retenue GA011.
  const R = MAT.retenue, B = R.bride, yD = TILT.slewTop, tD = 0.025, zR = z0 - 0.02;
  const xRet = R.x1 - 0.2; // patte du vérin d'extension sur la platine
  {
    const g = [];
    const c = TILT.axe, trous = [[c.x, c.z, 0.07]];
    for (let k = 0; k < 12; k++) trous.push([c.x + 0.105 * Math.cos(k * Math.PI / 6), c.z + 0.105 * Math.sin(k * Math.PI / 6), 0.007]);
    const xa = c.x - 0.45, xb = c.x + 0.45;
    g.push(profilY(api, [[xa + 0.1, B.z], [xb - 0.1, B.z], [xb, B.z + 0.12], [xb, zR], [xa, zR], [xa, B.z + 0.12]], trous, tD, yD + tD / 2));
    g.push(S.boltCircle(12, 0.105, 0.012, 0.02, 'zinc', { pos: [c.x, yD + tD, c.z] }));
    // Platine le long de l'âme du mât.
    const perc = [];
    for (let x = R.x0 + 0.1; x < R.x1; x += 0.26) perc.push([x, MAT.y, 0.02]);
    g.push(profilZ(api, rect(R.x0, yb, R.x1, yt), perc, 0.02, zR + 0.01));
    for (const x of [xa + 0.02, c.x, xb - 0.02]) g.push(profilX(api, [[zR, yD + tD], [zR - 0.2, yD + tD], [zR, yt - 0.03]], [], 0.012, x));
    // Bride du treuil et ses goussets.
    const tb = 0.012, pb = [];
    for (const x of [B.x[0] + 0.05, (B.x[0] + B.x[1]) / 2, B.x[1] - 0.05]) for (const y of [B.y[0] + 0.06, B.y[1] - 0.05]) pb.push([x, y, 0.009]);
    g.push(profilZ(api, rect(B.x[0], yD, B.x[1], B.y[1]), pb, tb, B.z - tb / 2));
    for (const x of [B.x[0] + 0.006, B.x[1] - 0.006]) g.push(profilX(api, [[B.z, yD + tD], [B.z + 0.22, yD + tD], [B.z, B.y[1] - 0.1]], [], 0.012, x));
    g.push(bx(api, [xRet - 0.035, yExt - 0.035, zExt + 0.027], [xRet + 0.035, yExt + 0.035, zR]));
    api.part('11', group(...g), [0, 0, -0.35]);
  }
  // 9 — Clamps (3 sur l'aile du dessus, 3 sur celle du dessous), vissés sur la platine.
  for (const s of [-1, 1]) for (const x of [R.x0 + 0.12, (R.x0 + R.x1) / 2, R.x1 - 0.12]) {
    const ye = s > 0 ? yt : yb;
    api.part('9', group(
      bx(api, [x - 0.06, ye, zR - 0.005], [x + 0.06, ye + s * 0.03, z0 + 0.045]),
      S.bolt(0.016, 0.04, 'zinc', { axis: s > 0 ? 'y' : '-y', pos: [x, ye + s * 0.03, zR + 0.01] }),
    ), [0, s * 0.15, -0.12]);
  }
  // 7 — Vérin d'extension du mât (fond sur la platine, tige sur le mât) ; 19 — ses pins.
  api.part('7', verin(api, [xRet, yExt], [xPinExt, yExt], zExt, 0.075, { rod: 0.08, mat: 'black' }), [0, 0.35, -0.2]);
  for (const x of [xRet, xPinExt]) api.part('19', pinZ(api, 0.0125, 0.07, [x, yExt, zExt - 0.035], -1), [0, 0.35, -0.4]);
  // 10 — Treuil wireline, debout contre la bride.
  api.part('10', at(api.sub('P024', { quality: q }), TREUIL.pos, TREUIL.rot), [0, 0.1, -0.8]);
  // 18 — Collier de boyaux, sur le dessus de la bride.
  api.part('18', group(
    bx(api, [B.x[0] + 0.1, B.y[1], B.z - 0.03], [B.x[0] + 0.16, B.y[1] + 0.008, B.z + 0.03]),
    S.ring(0.04, 0.032, 0.03, J, { axis: 'x', pos: [B.x[0] + 0.13, B.y[1] + 0.046, B.z] }),
    S.bolt(0.008, 0.02, 'zinc', { axis: 'z', pos: [B.x[0] + 0.13, B.y[1] + 0.09, B.z + 0.008] }),
    bx(api, [B.x[0] + 0.118, B.y[1] + 0.08, B.z - 0.008], [B.x[0] + 0.142, B.y[1] + 0.1, B.z + 0.008]),
  ), [0, 0.25, -0.1]);
  return { view: { dir: [0.6, 0.6, 1] } };
}
