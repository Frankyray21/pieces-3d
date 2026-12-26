// P223 capteur de direction à bielle (page 198), P227 capteur d'angle sous l'axe supérieur (page 202), P229 son doigt (page 204).
// Repère machine : axe d'articulation en x = z = 0. Ni volant ni orbitrol au manuel : la machine se dirige au levier.
import { S, G, T, P, C, PI, conge, rr, fondre, sous, arc, pliage } from '../commun.js';
import { serie, boulonGeo, creuseGeo, rondelleGeo, ecrouGeo, cintre, cordon, cable, tx, ty, tz } from './petit.js';

export function P223(api) {
  const xp = -0.1, yb = 0.9175, zb = [0.122, 0.272], cap = [-0.024, 0.262], post = [0.05, 0.19];
  // Support soudé : platine cintrée à deux oreilles et bras plat ajouré.
  const g = G(tx(conge([[0.099, 0.895, 0.014], [0.146, 0.895, 0.012], [0.165, 0.912, 0.02], [0.229, 0.912, 0.02], [0.248, 0.895, 0.012], [0.295, 0.895, 0.014], [0.295, 0.94, 0.014], [0.099, 0.94, 0.014]], 0, 5), 0.008, 'black', { x: xp + 0.004, trous: zb.map((z) => [z, yb, 0.007]) }));
  g.add(ty(conge([[xp + 0.008, 0.148], [xp + 0.008, 0.246], [-0.05, 0.289, 0.008], [0.012, 0.289, 0.008], [0.012, 0.237, 0.008], [-0.045, 0.232, 0.03]], 0, 5), 0.006, 'black', { y: 0.932, trous: [rr(0.018, 0.034, 0.0085, 5, -0.074, 0.225), [cap[0], cap[1], 0.009], [cap[0] - 0.0185, cap[1] - 0.01, 0.004], [cap[0] + 0.0265, cap[1] + 0.006, 0.004]] }));
  g.add(cordon([[xp + 0.009, 0.928, 0.15], [xp + 0.009, 0.928, 0.244]], 0.006, 'black'));
  api.part('2', fondre(g), [-0.05, 0, 0]);
  // Capteur : corps en polymère à deux brides, axe rainuré, connecteur Deutsch au bout du fil.
  const c = G(T(S.box(0.056, 0.03, 0.04, 'plastic', { r: 0.004 }), [cap[0] + 0.004, 0.9135, cap[1] - 0.002]), T(S.cyl(0.0165, 0.02, 'plastic', { seg: 26 }), [cap[0], 0.888, cap[1]]), T(S.cyl(0.019, 0.005, 'black', { seg: 26 }), [cap[0], 0.876, cap[1]]), T(S.cyl(0.0052, 0.028, 'steel', { seg: 14 }), [cap[0], 0.938, cap[1]]));
  for (const a of [0, 1, 2]) c.add(T(S.cyl(0.0026, 0.003, 'zinc', { seg: 6 }), [cap[0] + 0.0125 * Math.cos(a * 2.09), 0.8725, cap[1] + 0.0125 * Math.sin(a * 2.09)]));
  c.add(cable([[cap[0] - 0.013, 0.888, cap[1]], [cap[0] - 0.036, 0.888, cap[1]], [-0.078, 0.898, 0.252], [-0.0835, 0.912, 0.236], [-0.084, 0.9175, 0.216]], 0.003), /* connecteur plaqué contre la platine 2 */ T(S.box(0.016, 0.017, 0.026, 'black', { r: 0.003 }), [-0.084, 0.9175, 0.203]), T(S.box(0.018, 0.02, 0.01, 'black', { r: 0.002 }), [-0.083, 0.9175, 0.196]));
  api.part('1', c, [0, -0.16, 0.05]);
  // Biellette 3 pincée sur l'axe du capteur, fendue au bout qui suit le doigt 4.
  const dx = post[0] - cap[0], dz = post[1] - cap[1], L = Math.hypot(dx, dz), a = Math.atan2(-dz, dx);
  api.part('3', T(G(ty(conge([[-0.014, -0.012, 0.004], [L + 0.022, -0.012, 0.004], [L + 0.022, 0.012, 0.004], [-0.014, 0.012, 0.004]], 0, 3), 0.007, 'black', { trous: [[0, 0, 0.0056], rr(0.036, 0.0105, 0.005, 5, L, 0)] })), [cap[0], 0.9475, cap[1]], [0, a, 0]), [0, 0.1, 0]);
  api.part('4', G(S.lathe([[0.005, 0.953], [0.0185, 0.953], [0.0185, 1.003], [0.0165, 1.005], [0, 1.005]], 'steel', { seg: 28 }).translateX(post[0]).translateZ(post[1])), [0, 0.2, 0]);
  const p = (y) => [post[0], y, post[1]];
  serie(api, '6', rondelleGeo(0.011, 0.002, 1.9), [[p(0.951), [0, 1, 0]], [p(0.944), [0, -1, 0]]], 0.06); serie(api, '5', creuseGeo(0.0095, 0.016), [[p(0.942), [0, -1, 0]]], 0.12);
  // Deux boulons traversent le capteur (7, 8, 9) ; le serrage de la biellette sur l'axe (10, 11, 9).
  const m = [[cap[0] - 0.0185, cap[1] - 0.01], [cap[0] + 0.0265, cap[1] + 0.006]], d = 0.00635;
  serie(api, '8', rondelleGeo(d, 0.0014), m.flatMap(([x, z]) => [[[x, 0.935, z], [0, 1, 0]], [[x, 0.8985, z], [0, -1, 0]]]), 0.05);
  serie(api, '7', boulonGeo(d, 0.046), m.map(([x, z]) => [[x, 0.9364, z], [0, 1, 0]]), 0.1);
  const u = [dx / L, 0, dz / L], w = [-u[2], 0, u[0]], q = (k) => [cap[0] + 0.011 * u[0] + w[0] * k, 0.9475, cap[1] + 0.011 * u[2] + w[2] * k], n = w.map((v) => -v);
  serie(api, '9', ecrouGeo(d), [...m.map(([x, z]) => [[x, 0.8971, z], [0, -1, 0]]), [q(-0.0138), n]], 0.12);
  serie(api, '11', rondelleGeo(d, 0.0018, 1.7), [[q(0.012), w], [q(-0.012), n]], 0.07); serie(api, '10', boulonGeo(d, 0.036), [[q(0.0138), w]], 0.12);
  serie(api, '13', rondelleGeo(0.0127), zb.map((z) => [[xp + 0.008, yb, z], [1, 0, 0]]), 0.06); serie(api, '12', boulonGeo(0.0127, 0.05), zb.map((z) => [[xp + 0.0105, yb, z], [1, 0, 0]]), 0.12);
  return { view: { dir: [0.35, 0.5, 0.95] } };
}

// ---------------------------------------------------------------- P227 : entretoises, capteur et plaque-drapeau
const PC = [[0.0395, 0.0735], [-0.0395, 0.0735], [0.0395, -0.0735], [-0.0395, -0.0735]];
export function P227(api) {
  // Plaque de guidage 5 : haut et bas droits, flancs ronds, alésage à deux dégagements.
  const lune = (R, h, n = 12) => { const a = (Math.asin(h / R) * 180) / PI; return [...arc(0, 0, R, -a, a, n), ...arc(0, 0, R, 180 - a, 180 + a, n)]; };
  const pl5 = lune(0.098, 0.064, 12).map(([a, b]) => [b, a]), al = [...arc(0, 0, 0.045, -52, 232, 20), [-0.034, -0.052], [0.034, -0.052]];
  api.part('5', ty(pl5, 0.01, 'black', { y: 0.916, trous: [al, ...PC.map(([x, z]) => [x, z * 1.0, 0.0052])] }), [0, 0.12, 0]);
  // Support soudé 2 : disque à un pan, quatre entretoises tubulaires, lumière du câble.
  const g = G(ty([...arc(0, 0, 0.107, 40, 320, 40)].map(([a, b]) => [-a * -1, b]), 0.007, 'black', { y: 0.7955, trous: [[0, 0, 0.017], ...PC.map(([x, z]) => [x, z, 0.0052]), ...[[0.045, 0.031], [-0.031, 0.045], [-0.045, -0.031], [0.031, -0.045]].map(([x, z]) => [x, z, 0.0024]), pliage(arc(0, 0, 0.0865, 162, 198, 10), 0.018, 0)] }));
  for (const [x, z] of PC) g.add(T(S.shell(0.0105, 0.0055, 0.112, 'black', { seg: 16 }), [x, 0.855, z]), T(S.lathe([[0.0105, 0.7985], [0.0135, 0.7985], [0.0105, 0.8025]], 'black', { seg: 16 }), [x, 0, z]));
  api.part('2', fondre(g), [0, -0.12, 0]);
  // Capteur : deux étages d'aluminium à quatre bossages, presse-étoupe et câble, axe vers le bas.
  const et = (k, y0, h) => { const p = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * PI, l = Math.max(0, 1 - Math.abs((((a * 4) / (2 * PI) + 0.52) % 1) - 0.5) / 0.14); const r = 0.0525 * k + 0.0075 * l * l * (3 - 2 * l); p.push([r * Math.cos(a), r * Math.sin(a)]); } return ty(p, h, 'castAlu', { y: y0 + h / 2 }); };
  const c = G(et(1, 0.799, 0.027), et(1, 0.827, 0.028), T(S.cyl(0.046, 0.004, 'castAlu', { seg: 40 }), [0, 0.857, 0]), T(S.cyl(0.006, 0.045, 'steel', { seg: 16 }), [0, 0.784, 0]));
  c.add(T(S.cyl(0.0105, 0.008, 'black', { seg: 6, axis: 'x' }), [-0.0555, 0.841, 0]), T(S.cyl(0.0085, 0.008, 'black', { seg: 16, axis: 'x' }), [-0.062, 0.841, 0]), cable([[-0.064, 0.841, 0], [-0.072, 0.8405, 0], [-0.0845, 0.832, 0], [-0.0865, 0.815, 0], [-0.0865, 0.795, 0], [-0.0865, 0.762, 0]], 0.0034),
    // Fiche M12 mâle au bout du câble, dans la prise du faisceau.
    S.lathe([[0, 0.734], [0.0055, 0.734], [0.0074, 0.735], [0.0074, 0.747], [0.0066, 0.748], [0.0066, 0.762], [0.0062, 0.766], [0, 0.767]], 'black', { seg: 16 }).translateX(-0.0865));
  for (let i = 0; i < 4; i++) { const a = i * (PI / 2) + 0.13 * 2 * PI / 4 - 0.02; c.add(T(S.cyl(0.0048, 0.003, 'zinc', { seg: 14 }), [0.0535 * Math.cos(a), 0.8565, 0.0535 * Math.sin(a)])); }
  c.add(...[[0.02, -0.022], [0.028, 0.012]].map(([x, z]) => T(S.cyl(0.003, 0.002, 'zinc', { seg: 12 }), [x, 0.86, z])));
  api.part('1', c, [0, 0.02, 0]);
  api.part('3', sous(api, 'P229', [0, 0.759, 0], null, {}, [-0.012, 0.066, 0, 0.031, -0.011, 0.011]), [0, -0.22, 0]);
  // Plaque-drapeau 4 : aile boulonnée au cadre avant, langue pliée et fendue qui entraîne le doigt.
  const lg = pliage([[0.074, 0.8], ...cintre([0.074, 0.792], [0.074, 0.783], [0.071, 0.776], 4), [0.062, 0.757], ...cintre([0.062, 0.757], [0.059, 0.7495], [0.05, 0.7495], 4), [0.028, 0.7495]], 0.005, 0);
  const f = G(tx(conge([[-0.087, 0.795, 0.01], [0.041, 0.795, 0.01], [0.041, 0.85, 0.01], [-0.087, 0.85, 0.01]].map(([a, b]) => [a + 0.0, b]), 0, 5), 0.006, 'black', { x: 0.074, trous: [[-0.0685, 0.8195, 0.007], [0.0175, 0.8195, 0.007]] }));
  f.add(tz(lg, 0.024, 'black', { z: -0.0205 }), tz(lg, 0.024, 'black', { z: 0.0135 }), T(S.box(0.012, 0.005, 0.012, 'black'), [0.0655, 0.7655, -0.0035]));
  api.part('4', fondre(f), [0.16, 0, 0]);
  serie(api, '7', rondelleGeo(0.0127), [-0.0685, 0.0175].map((z) => [[0.071, 0.8195, z], [-1, 0, 0]]), 0.05); serie(api, '6', boulonGeo(0.0127, 0.05), [-0.0685, 0.0175].map((z) => [[0.0685, 0.8195, z], [-1, 0, 0]]), 0.1);
  serie(api, '8', creuseGeo(0.0042, 0.025), [[0.045, 0.031], [-0.031, 0.045], [-0.045, -0.031], [0.031, -0.045]].map(([x, z]) => [[x, 0.792, z], [0, -1, 0]]), 0.1);
  serie(api, '10', rondelleGeo(0.0095, 0.0018), PC.map(([x, z]) => [[x, 0.792, z], [0, -1, 0]]), 0.05); serie(api, '11', rondelleGeo(0.0095, 0.0024, 1.75), PC.map(([x, z]) => [[x, 0.7902, z], [0, -1, 0]]), 0.08); serie(api, '9', boulonGeo(0.0095, 0.127), PC.map(([x, z]) => [[x, 0.7878, z], [0, -1, 0]]), 0.17);
  return { view: { dir: [-0.6, 0.65, 0.75] } };
}

// ---------------------------------------------------------------- P229 : collier fendu et plaque de contact
export function P229(api) {
  const g = G(ty([...arc(0, 0, 0.0115, 6, 354, 34), ...arc(0, 0, 0.006, 348, 12, 22)], 0.0145, 'steel', { y: 0.00725 }), ty([...arc(0, 0, 0.0115, 6, 354, 34), ...arc(0, 0, 0.006, 348, 12, 22)], 0.0145, 'steel', { y: 0.0237 }), ty([...arc(0, 0, 0.0113, 15, 345, 28), ...arc(0, 0, 0.006, 340, 20, 18)], 0.003, 'steel', { y: 0.0155 }));
  g.add(T(S.box(0.0195, 0.0265, 0.006, 'steel', { r: 0.0012 }), [0.0185, 0.0155, -0.0036 - 0.0035]));
  for (const y of [0.007, 0.024]) g.add(T(S.cyl(0.0024, 0.02, 'blackOxide', { axis: 'z', seg: 12 }), [0.0085, y, 0]));
  api.part('1', fondre(g), [-0.03, 0, 0]);
  const c = conge([[0.0095, 0.002], [0.066, 0.002, 0.004], [0.066, 0.023, 0.004], [0.049, 0.023, 0.003], [0.049, 0.031, 0.003], [0.0095, 0.031]].map((p) => p), 0, 4);
  api.part('2', tz(c, 0.007, 'steel', { z: -0.0006 }), [0.02, 0, 0.03]);
  const Y = [0.0095, 0.0215];
  serie(api, '4', rondelleGeo(0.0048, 0.001), Y.map((y) => [[0.0165, y, 0.0029], [0, 0, 1]]), 0.05); serie(api, '3', creuseGeo(0.0048, 0.019), Y.map((y) => [[0.0165, y, 0.0039], [0, 0, 1]]), 0.075);
  return { view: { dir: [0.75, 0.55, 0.9] } };
}
