// P218 injecteur de graisse, P220 panneau de manomètres, P270 vanne de décharge, P238/P240 lance de lavage et dévidoir de boyau.
import { S, THREE, V, M, G, T, P, PI, rad, fondre, tz, tx, ty, bloc, hss, vis, visDir, soud, bague, disque, cylE, conge, rr, arc, poser, visCreuse, imprime, barre, torique, pliage } from '../outils.js';
import { prise, vers, plus, hexa, cylY, maleJic, droitJ, coudeJ, J6, tuyau } from './pieces.js';

const N4 = 0.0067, N8 = 0.0105; // filets NPT 1/4 et 1/2
const mamelon = (r1, r2, L, m = 'zinc') => G(cylY(r1, 0, L * 0.4, m), hexa(Math.max(r1, r2) * 2.35, L * 0.36, L * 0.64, m), cylY(r2, L * 0.6, L, m));

// P218 : origine entre les deux manchons du support, à mi-hauteur ; injecteurs vers le haut, sorties vers la gauche (-Z), platine à l'arrière (-X).
export const P218 = (api, o = {}) => {
  const l = !!o.ensemble, XA = 0.035, XB = -0.035, pr = {};
  const g = G();
  for (const x of [XA, XB]) g.add(S.shell(0.0145, 0.0112, 0.046, 'rougeMRI', { seg: 26, pos: [x, 0, 0] }));
  g.add(tz(conge([[-0.0215, -0.019], [0.0215, -0.019], [0.0215, 0.019], [-0.0215, 0.019]], 0), 0.008, 'rougeMRI'), bloc(-0.12, XB - 0.0135, -0.019, 0.019, -0.004, 0.004, 'rougeMRI', 0.001));
  g.add(tx(rr(0.034, 0.135, 0.014, 6), 0.008, 'rougeMRI', { x: -0.124, trous: [[0, 0.035, 0.0055], [0, -0.03, 0.0055]] }));
  if (!l) for (const s of [-1, 1]) g.add(soud([[-0.12, -0.018, s * 0.005], [-0.12, 0.018, s * 0.005]], 0.005));
  api.part('4', fondre(g), [0, 0, 0]);
  [XA, XB].forEach((x, i) => {
    api.part('8', T(fondre(mamelon(N8, N8, 0.044)), [x, 0.012, 0]), [0, 0.09, 0]);
    api.part('9', T(fondre(vers([0, 0, 0], [0, -1, 0], mamelon(N8, N4, 0.04))), [x, -0.011, 0]), [0, -0.07, 0]);
    // injecteur : base et tête six-pans, corps, vis de réglage et contre-écrou, petit indicateur au-dessus de la sortie
    const inj = G(hexa(0.057, 0.042, 0.066, 'zinc'), S.lathe([[0, 0.064], [0.0262, 0.064], [0.0264, 0.066], [0.0264, 0.234], [0, 0.234]], 'zinc', { seg: l ? 24 : 40 }), hexa(0.057, 0.232, 0.249, 'zinc'), cylY(0.0165, 0.247, 0.257, 'zinc', 24), hexa(0.028, 0.257, 0.268, 'zinc'), cylY(0.0068, 0.262, 0.296, 'zinc', 14), hexa(0.021, 0.294, 0.31, 'zinc'));
    inj.add(vers([0, 0.128, -0.0262], [0, 0, -1], cylY(0.005, -0.003, 0.008, 'zinc', 12), hexa(0.0115, 0.006, 0.014, 'zinc'), cylY(0.004, 0.012, 0.018, 'brass', 12)));
    inj.add(vers([0, 0.1, -0.0258], [0, 0, -1], cylY(0.009, -0.003, 0.002, 'zinc', 18)));
    api.part('2', T(fondre(inj), [x, 0, 0]), [0, 0.18, 0]);
    const c = coudeJ([x, 0.1, -0.028], [0, 0, -1], [0, -1, 0]);
    api.part('5', fondre(c.o), [0, 0.16, -0.08]); pr[i ? 'sortieStd' : 'sortieV30'] = c.q;
  });
  const clapet = (x) => T(G(hexa(0.031, -0.113, -0.047, 'zinc'), hexa(0.034, -0.122, -0.111, 'zinc')), [x, 0, 0]);
  api.part('3', fondre(clapet(XA)), [0, -0.12, 0]);
  // second clapet et bouchon de purge : fournis avec la pompe à graisse (dessinés, hors liste)
  const pt = [XB, -0.1385, 0], fourni = G(clapet(XB), cylY(N4, -0.03, 0, 'zinc'));
  fourni.children[1].position.set(XB, -0.158, 0);
  fourni.add(T(hexa(0.02, -0.2, -0.166, 'brass'), [XB, 0, 0]), vers([XB, -0.181, -0.008], [0, 0, -1], cylY(0.006, 0, 0.012, 'brass', 14), cylY(0.0085, 0.01, 0.018, 'zinc', 16)));
  api.add(fondre(fourni));
  api.part('7', T(fondre(mamelon(N4, N4, 0.032)), [XA, -0.148, 0]), [0, -0.18, 0]);
  // té : mâle vers le haut, deux femelles
  api.part('10', fondre(G(T(cylY(N4, 0, 0.03, 'zinc'), [XB, -0.145, 0]), T(hexa(0.02, -0.165, -0.13, 'zinc'), [XB, 0, 0]), vers([XB, -0.148, 0], [0, 0, 1], cylY(0.0105, 0, 0.017, 'zinc', 20)))), [0, -0.18, 0]);
  const ct = coudeJ([XB, -0.148, 0.017], [0, 0, 1], [0, -1, 0]); api.part('5', fondre(ct.o), [0, -0.18, 0.08], { noLabel: true }); pr.pompeB = ct.q;
  // robinet à bille, manette vers la gauche
  const yv = -0.17, rb = G(bloc(XA - 0.0185, XA + 0.0185, yv - 0.019, yv + 0.019, -0.0165, 0.0165, 'zinc', 0.002), T(hexa(0.024, 0.017, 0.034, 'zinc'), [XA, yv, 0]), T(hexa(0.024, -0.034, -0.017, 'zinc'), [XA, yv, 0]));
  rb.add(vers([XA, yv, -0.0165], [0, 0, -1], cylY(0.009, 0, 0.004, 'zinc'), cylY(0.0125, 0.004, 0.008, 'zinc'), hexa(0.011, 0.008, 0.013, 'zinc')));
  rb.add(T(tz(conge([[-0.009, 0.008], [0.009, 0.008], [0.009, -0.012], [0.0065, -0.03], [0.0065, -0.1], [-0.0065, -0.1], [-0.0065, -0.03], [-0.009, -0.012]].reverse(), 0.003), 0.0035, 'zinc'), [XA, yv, -0.026]), T(cylY(0.0078, -0.108, -0.045, 'black', 16), [XA, yv, -0.026]));
  api.part('1', fondre(rb), [0, -0.2, 0]);
  const d1 = droitJ([XA, yv - 0.034, 0], [0, -1, 0]), d2 = droitJ([XB, -0.2, 0], [0, -1, 0]);
  api.part('6', fondre(d1.o), [0, -0.27, 0]); api.part('6', fondre(d2.o), [0, -0.27, 0]); pr.entreeA = d1.q; pr.entreeB = d2.q;
  for (const [i, y] of [0.035, -0.03].entries()) {
    api.part('11', fondre(T(S.bolt(0.0095, 0.07, 'zinc', { axis: '-x' }), [-0.128 - 0.03, y, 0])), [-0.16, 0, 0], { noLabel: i > 0 });
    if (l) continue;
    api.part('12', bague(0.0085, 0.005, -0.1202, -0.1178, 'zinc', 'x', [0, y, 0], 20), [0.03, 0, 0], { noLabel: i > 0 });
    api.part('13', T(S.nut(0.0143, 0.0083, 'zinc', { axis: 'x' }), [-0.1136, y, 0]), [0.05, 0, 0], { noLabel: i > 0 });
  }
  return { view: { prises: pr } };
};

const cadran = (psi, w) => imprime(`cadran-${psi}`, w, w, (g, W) => {
  const c = W / 2, R = W * 0.47; g.fillStyle = '#f4f4ef'; g.fillRect(0, 0, W, W); g.strokeStyle = g.fillStyle = '#15161a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= 50; i++) { const a = rad(135 + i * 5.4), k = i % 10 === 0 ? 0.8 : i % 5 === 0 ? 0.86 : 0.91; g.lineWidth = W * (i % 5 ? 0.004 : 0.01); g.beginPath(); g.moveTo(c + Math.cos(a) * R * k, c + Math.sin(a) * R * k); g.lineTo(c + Math.cos(a) * R * 0.97, c + Math.sin(a) * R * 0.97); g.stroke(); }
  g.font = `600 ${W * 0.07}px Arial`; for (let i = 0; i <= 5; i++) { const a = rad(135 + i * 54); g.fillText(String((psi / 5) * i), c + Math.cos(a) * R * 0.62, c + Math.sin(a) * R * 0.62); }
  g.font = `700 ${W * 0.09}px Arial`; g.fillText('PSI', c, c + R * 0.45);
  const a = rad(135); g.lineWidth = W * 0.014; g.beginPath(); g.moveTo(c - Math.cos(a) * R * 0.2, c - Math.sin(a) * R * 0.2); g.lineTo(c + Math.cos(a) * R * 0.74, c + Math.sin(a) * R * 0.74); g.stroke(); g.beginPath(); g.arc(c, c, R * 0.08, 0, 7); g.fill();
}, { fond: '#f4f4ef', px: 4200 });
const disqueImp = (o, r) => { o.geometry = new THREE.CircleGeometry(r, 40); return o; };
/** Tourne une plaque imprimée (face +Z) vers -X. */
const faceMX = (o, p) => T(G(o), p, [0, -PI / 2, 0]);

// P220 : panneau face à l'arrière (-X) ; origine au centre de la face, au dos les raccords (+X), retour boulonné au poteau côté -Z.
export const P220 = (api, o = {}) => {
  const l = !!o.ensemble, H = 0.65, W = 0.15, t = 0.0048, zg = W / 2 - 0.05, Y = (k) => H / 2 - 0.061 - k * 0.0874, pr = {};
  const g = G(tx(conge([[-W / 2 + 0.008, -H / 2], [W / 2, -H / 2, 0.01], [W / 2, H / 2, 0.01], [-W / 2 + 0.008, H / 2]], 0), t, 'rougeMRI', { x: t / 2, trous: [[zg, Y(0), 0.026], ...[1, 2, 3, 4, 5].map((k) => [zg, Y(k), 0.0305]), [zg, Y(6), 0.0235], [zg - 0.031, Y(6) + 0.026, 0.0055], [zg + 0.031, Y(6) + 0.026, 0.0055]] }));
  // retour plié vers l'avant de la machine, percé ; patte basse fendue
  g.add(ty(pliage([[0.045, -W / 2 + t / 2], [t / 2, -W / 2 + t / 2], [t / 2, -W / 2 + 0.01]], t, 0.007), H, 'rougeMRI'));
  g.add(ty(conge([[t / 2, -W / 2 + 0.01], [0.105, -W / 2 + 0.01, 0.01], [0.105, -W / 2 + 0.045, 0.01], [0.055, -W / 2 + 0.045, 0.012], [0.035, 0.0, 0.02], [0.055, W / 2 - 0.035, 0.012], [0.105, W / 2 - 0.035, 0.01], [0.105, W / 2, 0.01], [t / 2, W / 2]], 0).reverse(), t, 'rougeMRI', { y: -H / 2 + 0.045, trous: [[0.085, -W / 2 + 0.028, 0.005], [0.085, W / 2 - 0.018, 0.005]] }));
  api.part('1', fondre(g), [0, 0, 0]);
  const refs = [['3', 5000], ['5', 400], ['6', 160], ['4', 100], ['3', 5000]], noms = ['rotation', 'airReservoir', 'airMine', 'huileCompresseur', 'hydraulique'];
  refs.forEach(([ref, psi], i) => {
    const y = Y(i + 1), m = G(S.lathe([[0, 0.028], [0.027, 0.028], [0.0302, 0.024], [0.0302, -0.0002], [0.035, -0.0002], [0.036, -0.002], [0.035, -0.0075], [0.032, -0.009], [0.0305, -0.0055], [0, -0.0055]].reverse(), 'inox', { axis: 'x', seg: l ? 26 : 48 }), vers([0.028, 0, 0], [1, 0, 0], hexa(0.0143, 0, 0.012, 'brass'), cylY(N4, 0.01, 0.026, 'brass', 14)));
    api.part(ref, T(G(fondre(m), faceMX(disqueImp(cadran(psi, 0.0605), 0.0302), [-0.0058, 0, 0])), [0, y, zg]), [-0.16, 0, 0]);
    const c = coudeJ([0.042, y, zg], [1, 0, 0], [0, 0, -1], J6, { femelle: true, a: 0.019 });
    api.part('9', fondre(c.o), [0.14, 0, 0], { noLabel: i > 0 }); pr[noms[i]] = c.q;
  });
  // limiteur de couple : bride devant la tôle, corps derrière, bouton
  const y0 = Y(0);
  api.part('2', T(fondre(G(S.lathe([[0, 0.125], [0.027, 0.125], [0.03, 0.122], [0.03, 0.03], [0.0255, 0.028], [0.0255, 0], [0.0355, 0], [0.036, -0.001], [0.036, -0.008], [0.034, -0.0095], [0.028, -0.0095], [0.027, -0.03], [0.022, -0.036], [0.0105, -0.036], [0.0105, -0.052], [0.009, -0.055], [0, -0.055]].reverse(), 'castAlu', { axis: 'x', seg: l ? 28 : 52 }), vers([0.09, -0.026, 0], [0, -1, 0], cylY(0.0095, 0, 0.006, 'castAlu', 18)))), [0, y0, zg]), [-0.2, 0, 0]);
  const c8 = droitJ([0.125, y0, zg], [1, 0, 0]); api.part('8', fondre(c8.o), [0.2, 0, 0]); pr.coupleP = c8.q;
  const c7 = coudeJ([0.09, y0 - 0.032, zg], [0, -1, 0], [0.707, -0.707, 0], J6, { a: 0.012, b: 0.012 }); api.part('7', fondre(c7.o), [0.16, 0, 0]); pr.coupleT = c7.q;
  if (l) { api.part('10', vis([0, 1, 2, 3].map((i) => [-0.0095, y0 + Math.cos(i * PI / 2) * 0.0315, zg + Math.sin(i * PI / 2) * 0.0315]), 0.0064, { axis: '-x', rondelle: false }), [0, 0, 0]); }
  else for (let i = 0; i < 4; i++) {
    const y = y0 + Math.cos(i * PI / 2) * 0.0315, z = zg + Math.sin(i * PI / 2) * 0.0315, nl = { noLabel: i > 0 };
    api.part('10', T(S.bolt(0.0064, 0.022, 'zinc', { axis: '-x' }), [-0.0095, y, z]), [-0.28, 0, 0], nl);
    api.part('12', bague(0.0058, 0.0034, t, t + 0.0016, 'zinc', 'x', [0, y, z], 18), [0.05, 0, 0], nl);
    api.part('14', T(S.nut(0.0111, 0.0055, 'zinc', { axis: 'x' }), [t + 0.0044, y, z]), [0.07, 0, 0], nl);
  }
  [H / 2 - 0.012 - 0.01, 0.0, -H / 2 + 0.022].forEach((y, i) => {
    const nl = { noLabel: i > 0 }, x = 0.03, z = -W / 2;
    api.part('11', T(S.bolt(0.0095, 0.024, 'zinc', { axis: 'z' }), [x, y, z + t]), [0, 0, 0.09], nl);
    if (l) return;
    api.part('13', bague(0.0085, 0.005, z - 0.0024, z, 'zinc', 'z', [x, y, 0], 18), [0, 0, -0.06], nl);
    api.part('15', T(S.nut(0.0143, 0.0083, 'zinc', { axis: 'z' }), [x, y, z - 0.0066]), [0, 0, -0.09], nl);
  });
  return { view: { prises: pr } };
};

// P270 : origine au centre du bloc navette ; soupape de décharge vers l'avant (+X), verticale.
export const P270 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {}, xu = 0.069, zi = 'zinc';
  api.part('1', fondre(G(bloc(-0.013, 0.013, -0.0195, 0.0195, -0.013, 0.013, zi, 0.0012), vers([-0.013, 0.004, 0], [-1, 0, 0], hexa(0.0205, 0, 0.012, zi)), vers([0.013, 0.004, 0], [1, 0, 0], hexa(0.0205, 0, 0.012, zi)))), [0, 0, 0]);
  const c5 = coudeJ([-0.025, 0.004, 0], [-1, 0, 0], [0, -1, 0]); api.part('5', fondre(c5.o), [-0.07, 0, 0]); pr.pilote1 = c5.q;
  const c6 = droitJ([0, -0.0195, 0], [0, -1, 0]); api.part('6', fondre(c6.o), [0, -0.07, 0]); pr.pilote2 = c6.q;
  api.part('8', fondre(vers([0.022, 0.004, 0], [1, 0, 0], mamelon(N4, N4, 0.03))), [0.03, 0.05, 0]);
  const y = 0.004, u = G(S.lathe([[0, -0.034], [0.0122, -0.034], [0.0132, -0.033], [0.0132, -0.017], [0.0142, -0.015], [0.0148, -0.012], [0.0148, 0.03], [0, 0.03]], zi, { seg: l ? 24 : 40, pos: [xu, y, 0] }), T(hexa(0.0265, -0.046, -0.034, zi), [xu, y, 0]), T(hexa(0.031, 0.029, 0.036, zi), [xu, y, 0]), T(cylY(0.0138, 0.036, 0.046, zi, 24), [xu, y, 0]), T(hexa(0.028, 0.045, 0.057, zi), [xu, y, 0]), T(cylY(0.0108, 0.056, 0.074, zi, 22), [xu, y, 0]), T(hexa(0.0235, 0.073, 0.084, zi), [xu, y, 0]));
  u.add(vers([xu, y, 0], [-1, 0, 0], cylY(0.0118, 0, 0.022, zi, 22)), vers([xu, y, 0], [0, 0, 1], S.lathe([[0, 0], [0.0118, 0], [0.0118, 0.0235], [0.0108, 0.0245], [0.0072, 0.0245], [0.0072, 0.018], [0, 0.018]], zi, { seg: 28 })));
  api.part('2', fondre(u), [0.07, 0, 0]);
  api.part('9', fondre(vers([xu, y, 0.0232], [0, 0, 1], S.extrude(arc(0, 0, 0.0071, 0, 354, 24), 0.009, zi, { holes: [arc(0, 0, 0.0036, 0, 300, 5)] })).rotateX(0)), [0.07, 0, 0.06]);
  // passe-cloison, coude et té tournants
  const yb = y - 0.046;
  api.part('7', fondre(G(T(cylY(N4, -0.006, 0.006, zi), [xu, yb, 0]), T(hexa(0.0225, -0.013, -0.004, zi), [xu, yb, 0]), T(cylY(0.0072, -0.034, -0.012, zi), [xu, yb, 0]), T(hexa(0.0215, -0.0235, -0.0175, zi), [xu, yb, 0]))), [0.07, -0.05, 0]);
  const yc = yb - 0.05, tr = G(T(hexa(0.0185, 0.013, 0.026, zi), [xu, yc, 0]), tuyau([[xu, yc + 0.014, 0], [xu, yc, 0], [xu, yc, -0.016]], 0.0088, zi, { rc: 0.007 }), bloc(xu - 0.0082, xu + 0.0082, yc - 0.0082, yc + 0.0082, -0.0082, 0.0082, zi, 0.002), vers([xu, yc, -0.015], [0, 0, -1], maleJic(J6, 0, zi)));
  api.part('3', fondre(tr), [0.07, -0.1, 0]);
  const zt = -0.047, te = G(vers([xu, yc, -0.018], [0, 0, -1], hexa(0.0185, 0, 0.0125, zi)), bloc(xu - 0.008, xu + 0.008, yc - 0.008, yc + 0.008, zt - 0.0125, zt + 0.018, zi, 0.002), bloc(xu - 0.008, xu + 0.008, yc - 0.015, yc, zt - 0.008, zt + 0.008, zi, 0.002), vers([xu, yc, zt - 0.0125], [0, 0, -1], maleJic(J6, 0, zi)), vers([xu, yc - 0.015, zt], [0, -1, 0], maleJic(J6, 0, zi)));
  api.part('4', fondre(te), [0.07, -0.1, -0.07]);
  pr.decharge1 = prise([xu, yc, zt - 0.0125], [0, 0, -1]); pr.decharge2 = prise([xu, yc - 0.015, zt], [0, -1, 0]);
  return { view: { prises: pr } };
};

// P240 : lance ; origine au raccord pistolet-lance, axe vers +X, poignée vers -Y. PAS : décalage du pistolet.
export const P240 = (api, o = {}) => {
  const l = !!o.ensemble;
  // pistolet moulé : corps en deux coques, poignée inclinée, pontet, gâchette
  const corps = conge([[0.005, 0.02, 0.008], [0.0, -0.022, 0.01], [-0.03, -0.028, 0.01], [-0.05, -0.022, 0.02], [-0.085, -0.055, 0.02], [-0.108, -0.125, 0.012], [-0.112, -0.14, 0.006], [-0.142, -0.13, 0.006], [-0.14, -0.105, 0.015], [-0.112, -0.03, 0.02], [-0.118, 0.012, 0.01], [-0.1, 0.03, 0.012], [-0.05, 0.036, 0.02]].reverse(), 0, 5);
  const g = G(tz(corps, 0.026, 'plastic', { bevel: 0.004 }));
  g.add(S.tube([[-0.006, -0.024, 0], [-0.012, -0.075, 0], [-0.05, -0.135, 0], [-0.075, -0.146, 0], [-0.108, -0.137, 0]], 0.0065, 'plastic', { seg: 28, ends: 'none' }), tz(conge([[-0.045, -0.02], [-0.03, -0.02], [-0.034, -0.05], [-0.056, -0.11], [-0.068, -0.108], [-0.05, -0.055]].reverse(), 0.005), 0.014, 'black', { bevel: 0.002 }));
  if (!l) g.add(vis([[-0.09, 0.012, 0.0172], [-0.02, 0.0, 0.0172], [-0.095, -0.07, 0.0172]], 0.004, { axis: 'z', tete: 'socket', rondelle: false }));
  g.add(vers([0.002, 0, 0], [1, 0, 0], hexa(0.02, 0, 0.022, 'brass')), vers([-0.127, -0.134, 0], [-0.35, -0.94, 0], hexa(0.021, 0, 0.017, 'brass')));
  api.part('3', fondre(g), [-0.15, 0, 0]);
  // tube, gaine isolante à pans, coude léger, protège-buse
  const x1 = 0.38, x2 = 0.86, a = rad(20), xf = x2 + 0.11 * Math.cos(a), yf = -0.11 * Math.sin(a), d = [Math.cos(a), -Math.sin(a), 0];
  const t = G(tuyau([[0.012, 0, 0], [x2, 0, 0], [xf, yf, 0]], 0.0068, 'zinc', { rc: 0.05 }), tx(conge([[-0.021, -0.021], [0.021, -0.021], [0.021, 0.021], [-0.021, 0.021]], 0.009), x1 - 0.045, 'plastic', { x: (x1 + 0.045) / 2, bevel: 0.004 }), vers([0.014, 0, 0], [1, 0, 0], hexa(0.0165, 0.012, 0.024, 'brass')), vers([x1, 0, 0], [1, 0, 0], cylY(0.012, 0, 0.009, 'black')));
  t.add(vers([xf, yf, 0], d, S.lathe([[0.007, -0.02], [0.0175, -0.02], [0.019, -0.018], [0.019, 0.008], [0.0165, 0.011], [0.0165, 0.02], [0.0215, 0.048], [0.02, 0.05], [0.0145, 0.022], [0.007, 0.018], [0.007, -0.02]], 'plastic', { seg: 32 })));
  api.part('2', fondre(t), [0, 0, 0]);
  if (!l) api.part('1', fondre(vers([xf, yf, 0], d, cylY(0.0065, -0.004, 0.006, 'brass', 16), hexa(0.0135, 0.005, 0.013, 'brass'), S.lathe([[0, 0.013], [0.006, 0.013], [0.0045, 0.02], [0.0015, 0.02], [0.0015, 0.016], [0, 0.016]], 'steel', { seg: 18 }))), [0.12, -0.05, 0]);
  return { view: { prises: { entree: prise([-0.127 - 0.35 * 0.017, -0.134 - 0.94 * 0.017, 0], [-0.35, -0.94, 0]) } } };
};

// P238 : origine au centre du dessous de l'embase du dévidoir ; axe de la bobine selon X, bras côté +X.
// o.pendu : comme sur la TVK (P186), dévidoir suspendu sous la traverse du portique (tête en bas), lance couchée derrière le poteau,
// pointe vers l'arrière, coupleur pendant.
export const P238 = (api0, o = {}) => {
  const MR = new THREE.Matrix4().makeRotationX(PI), ML = new THREE.Matrix4().makeRotationY(PI).setPosition(-0.28, 0.015, 0.402), rot = (e, M) => (Array.isArray(e) ? new THREE.Vector3(...e).transformDirection(M).multiplyScalar(Math.hypot(...e)).toArray() : e);
  const api = !o.pendu ? api0 : { ...api0, part: (r, q, e, k) => { const M = ['5', '8', '11', '12'].includes(r) ? MR : ML, g = q.userData.isAssembly ? q : G(q); g.applyMatrix4(M); return api0.part(r, g, rot(e, M), k); } };
  const l = !!o.ensemble, R = 0.245, yc = 0.33, xb = -0.045, w = 0.092, sg = l ? 36 : 72, m = 'black';
  const g = G(ty(conge([[-0.105, -0.115], [0.055, -0.115], [0.055, 0.115], [-0.105, 0.115]], 0.018), 0.006, m, { y: 0.003, trous: [[-0.08, -0.095], [0.035, -0.095], [0.035, 0.095], [-0.08, 0.095]].map(([x, z]) => [x, z, 0.0068]) }));
  // montant plié : âme ajourée, deux ailes, haut arrondi autour du moyeu
  const xm = 0.028, am = conge([[-0.085, 0.004], [0.085, 0.004], [0.072, yc - 0.02, 0.03], [0.06, yc + 0.055, 0.045], [-0.06, yc + 0.055, 0.045], [-0.072, yc - 0.02, 0.03]], 0);
  g.add(tx(am, 0.005, m, { x: xm, trous: [rr(0.02, 0.12, 0.0095, 5, -0.035, 0.11), rr(0.02, 0.12, 0.0095, 5, 0.035, 0.11)] }));
  for (const s of [-1, 1]) g.add(tz(conge([[xm + 0.002, 0.004], [xm - 0.045, 0.004], [xm - 0.028, 0.09, 0.05], [xm - 0.022, yc - 0.02], [xm + 0.002, yc - 0.02]], 0).reverse(), 0.005, m, { z: 0 }).translateX(0).translateZ(0));
  g.children.splice(-2).forEach((q, i) => { q.position.z = (i ? 1 : -1) * 0.0775; q.rotation.y = (i ? -1 : 1) * 0.0; g.add(q); });
  // bras de guidage : caisson incliné du moyeu au guide à galets
  const A = [xm + 0.012, yc, 0], B = [xm + 0.012, yc + 0.215, -0.085], C = [xb, yc + 0.292, -0.105];
  g.add(hss([A[0], A[1] - 0.02, A[2]], B, 0.024, 0.062, m, { haut: [0, 0.36, 0.93], r: 0.008 }), cylE('x', xm + 0.0, xm + 0.024, 0.058, yc, 0, m, 36), S.tube([B, [xm + 0.012, yc + 0.255, -0.1], [xm - 0.015, yc + 0.287, -0.105], C], 0.027, m, { seg: 24 }));
  // guide : cadre et quatre galets
  g.add(ty(rr(0.105, 0.105, 0.014, 4), 0.008, m, { y: C[1] + 0.028, trous: [rr(0.05, 0.05, 0.006, 3)] }).translateX(C[0]).translateY(C[2]), ty(rr(0.105, 0.105, 0.014, 4), 0.006, m, { y: C[1], trous: [rr(0.05, 0.05, 0.006, 3)] }).translateX(C[0]).translateY(C[2]));
  for (const s of [-1, 1]) g.add(cylE('z', C[2] - 0.036, C[2] + 0.036, 0.0095, C[0] + s * 0.031, C[1] + 0.014, M.polymereBlanc, 16), cylE('x', C[0] - 0.024, C[0] + 0.024, 0.0095, C[1] + 0.014, C[2] + s * 0.031, M.polymereBlanc, 16));
  if (!l) g.add(vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [C[0] + a * 0.041, C[1] + 0.032, C[2] + b * 0.041]), 0.006), vis([0, 1, 2, 3].map((i) => [xm + 0.024, yc + Math.cos(i * PI / 2) * 0.043, Math.sin(i * PI / 2) * 0.043]), 0.0095, { axis: 'x' }), vis([[xm + 0.0025, yc - 0.085, 0]], 0.0127, { axis: 'x' }), vis([[xm + 0.0025, yc - 0.135, 0]], 0.008, { axis: 'x' }));
  // bobine : deux joues roulées, moyeu à ressort, boyau enroulé, axe tournant
  const joue = (x, s) => S.lathe([[0.02, x], [0.15, x], [0.165, x + s * 0.004], [R - 0.012, x + s * 0.004], [R - 0.004, x + s * 0.01], [R, x + s * 0.006], [R - 0.004, x + s * 0.002], [R - 0.012, x], [0.165, x], [0.02, x - s * 0.003], [0.02, x]], m, { axis: 'x', seg: sg });
  const bo = G(joue(xb + w / 2, 1), joue(xb - w / 2, -1));
  bo.add(S.lathe([[0.02, xb - w / 2 + 0.002], [0.13, xb - w / 2 + 0.002], [0.13, xb + w / 2 + 0.006], [0.115, xb + w / 2 + 0.019], [0.02, xb + w / 2 + 0.019]], m, { axis: 'x', seg: sg }));
  const rh = 0.0085, p = [[0.13, xb - w / 2 + 0.003]]; for (let i = 0; i < 5; i++) for (let k = 0; k <= (l ? 3 : 6); k++) { const a = (PI * k) / (l ? 3 : 6); p.push([0.206 + (i % 2) * 0.004 + Math.sin(a) * rh, xb - 0.034 + i * 0.017 - Math.cos(a) * rh]); }
  p.push([0.13, xb + w / 2 - 0.003]); bo.add(S.lathe(p, 'hose', { axis: 'x', seg: sg }), cylE('x', xb - w / 2 - 0.012, xm + 0.034, 0.016, yc - yc, 0, 'steel', 22), vers([xm + 0.03, 0, 0], [1, 0, 0], cylY(0.022, 0, 0.012, 'brass', 26), hexa(0.03, 0.01, 0.024, 'brass')));
  if (!l) bo.add(vis([0, 1, 2, 3, 4, 5].map((i) => [xb + w / 2 + 0.006, Math.cos(i * PI / 3 + 0.4) * 0.122, Math.sin(i * PI / 3 + 0.4) * 0.122]), 0.006, { axis: 'x' }));
  // boyau entier sur la bobine : la feuille ne montre aucun brin sorti du guide
  bo.position.y = yc; g.add(bo);
  api.part('5', fondre(g), [0, 0.12, 0]);
  const c8 = coudeJ([xm + 0.054, yc, 0], [1, 0, 0], [0, 0, -1], J6, { a: 0.021, b: 0.017 }); api.part('8', fondre(c8.o), [0.12, 0.12, 0]);
  [[-0.08, -0.095], [0.035, -0.095], [0.035, 0.095], [-0.08, 0.095]].forEach(([x, z], i) => {
    if (l) return;
    api.part('12', bague(0.0135, 0.0068, 0.006, 0.0085, 'zinc', 'y', [x, 0, z], 22), [0, 0.03, 0], { noLabel: i > 0 });
    api.part('11', T(S.bolt(0.0127, 0.019, 'zinc'), [x, 0.0085, z]), [0, 0.06, 0], { noLabel: i > 0 });
  });
  if (l) api.part('11', vis([[-0.08, -0.095], [0.035, -0.095], [0.035, 0.095], [-0.08, 0.095]].map(([x, z]) => [x, 0.006, z]), 0.0127), [0, 0, 0]);
  // porte-lance : tube rectangulaire creux, lance traversante, deux vis d'arrêt
  const L0 = [-0.21, -0.16, 0.03], x0 = L0[0] + 0.02, x1 = x0 + 0.375, yL = L0[1];
  api.part('7', fondre(hss([x0, yL - 0.004, L0[2]], [x1, yL - 0.004, L0[2]], 0.056, 0.078, 'rougeMRI', { t: 0.0045, creux: true })), [0, -0.05, 0.12]);
  api.part('6', poser(api, 'P240', L0, null, o), [0, -0.05, 0]);
  [x0 + 0.02, x1 - 0.035].forEach((x, i) => {
    api.part('10', T(S.bolt(0.0095, 0.0698, 'zinc', { axis: 'z' }), [x, yL + 0.0275, L0[2] + 0.028]), [0, -0.05, 0.24], { noLabel: i > 0 });
    if (!l) api.part('13', T(S.nut(0.0143, 0.011, 'zinc', { axis: 'z' }), [x, yL + 0.0275, L0[2] - 0.0338]), [0, -0.05, -0.09], { noLabel: i > 0 });
  });
  // coupleur rapide sous la poignée, avec ses deux cache-poussière à lanière
  const e = plus([L0[0] - 0.127, yL - 0.134, L0[2]], [-0.35, -0.94, 0], 0.013), d = [-0.349, -0.937, 0], q = (k) => plus(e, d, k);
  if (!l) api.part('9', fondre(vers(e, d, mamelon(0.0085, N4, 0.034, 'brass'))), [-0.03, -0.09, 0]);
  api.part('2', fondre(vers(q(0.026), d, hexa(0.019, 0, 0.012, 'zinc'), S.lathe([[0, 0.012], [0.0125, 0.012], [0.0135, 0.014], [0.0135, 0.02], [0.0125, 0.0215], [0.0135, 0.023], [0.0135, 0.03], [0.012, 0.032], [0, 0.032]], 'zinc', { seg: 28 }))), [-0.05, -0.13, 0]);
  api.part('1', fondre(vers(q(0.056), d, cylY(0.0068, 0, 0.012, 'steel', 20), hexa(0.0175, 0.011, 0.023, 'zinc'), cylY(0.0068, 0.022, 0.03, 'zinc', 16))), [-0.08, -0.18, 0]);
  const lan = (k, dir, obj) => { const c = q(k), f = plus(c, dir, 0.125); return fondre(G(vers(c, d, S.shell(0.0155, 0.0122, 0.003, 'plastic', { seg: 24 })), barre(plus(c, dir, 0.014), plus(f, dir, -0.012), 0.0022, 'plastic', 8), T(obj, f))); };
  api.part('4', lan(0.036, [-0.92, 0.12, 0.37], G(cylY(0.0135, 0, 0.004, 'plastic', 22), cylY(0.0068, -0.016, 0.001, 'plastic', 16))), [-0.05, -0.13, 0.05]);
  api.part('3', lan(0.075, [-0.92, 0.02, 0.39], S.lathe([[0, -0.002], [0.013, -0.002], [0.013, 0.022], [0.0095, 0.022], [0.0095, 0.002], [0, 0.002]], 'plastic', { seg: 24 })), [-0.08, -0.18, 0.05]);
  const sort = (x, M) => (o.pendu ? { ...x, p: V(x.p).applyMatrix4(M), d: V(x.d).transformDirection(M) } : x);
  return { view: { prises: { alimentation: sort(c8.q, MR), coupleur: sort(prise(q(0.086), d), ML) } } };
};
