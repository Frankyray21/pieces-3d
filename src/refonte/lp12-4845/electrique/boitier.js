// P073 : boîtier électrique arrière 628-3098 (manuel p. 48 et 50). Origine : milieu du coffret, fond en z = 0, porte vers +Z.
import { S, G, T, bloc, tx, tz, conge, rr, fondre, PI, E, rail, borne, flasque, pont, butee, disjoncteur, embase, presse, contreEcrou, joint, circ, imprime, modele, tourne, tuyau, V } from './rep.js';

/** Presse-gaines du dessous : n° du dessin, repère, x, z, rayon de gaine, coude (degrés). */
export const SORTIES = [[1, '32', 0.259, 0.062, 0.0142, 45], [2, '31', 0.199, 0.055, 0.0106, 0], [3, '32', 0.138, 0.062, 0.0142, 45], [4, '30', 0.229, 0.113, 0.0079, 90], [5, '30', 0.168, 0.113, 0.0079, 90], [6, '30', -0.229, 0.113, 0.0079, 90], [7, '31', -0.138, 0.055, 0.0106, 0], [8, '31', -0.199, 0.055, 0.0106, 0], [9, '31', -0.259, 0.055, 0.0106, 0]];
export const BAS = -0.229;
const L = 0.61, H = 0.458, P = 0.165;

/** Porte, dessinée fermée : charnière en bas (y = BAS). Smart Drive vissé dessus, vers l'intérieur. */
const porte = () => fondre(tz(rr(L, H, 0.003), 0.002, 'lightGrey', { z: 0.0245 }), bloc(-L / 2, L / 2, H / 2 - 0.002, H / 2, 0, 0.0255, 'lightGrey'), bloc(-L / 2, L / 2, -H / 2, -H / 2 + 0.002, 0, 0.0255, 'lightGrey'), bloc(-L / 2, -L / 2 + 0.002, -H / 2, H / 2, 0, 0.0255, 'lightGrey'), bloc(L / 2 - 0.002, L / 2, -H / 2, H / 2, 0, 0.0255, 'lightGrey'),
  tz(rr(L - 0.012, H - 0.012, 0.004), 0.006, 'rubber', { z: 0.02, trous: [rr(L - 0.03, H - 0.03, 0.004)] }),
  // serrure quart de tour et son pêne
  T(S.lathe([[0.0145, 0], [0.0145, 0.002], [0.011, 0.0055], [0.0075, 0.0055], [0.0075, 0.002], [0, 0.002]], 'zinc', { axis: 'z', seg: 24 }), [0, H / 2 - 0.05, 0.0255]), T(S.box(0.013, 0.003, 0.003, 'zinc'), [0, H / 2 - 0.05, 0.029]), T(S.nut(0.026, 0.006, 'zinc', { axis: 'z' }), [0, H / 2 - 0.05, 0.02]), bloc(-0.0105, 0.0105, H / 2 - 0.058, H / 2 - 0.012, 0.0125, 0.0155, 'zinc'));

export function smartDrive() {
  // Contrôleur Smart Drive Off Road : carter nervuré à six pattes, marque lue sur le dessin.
  const c = conge([[-0.143, -0.105], [0.143, -0.105], [0.143, 0.105], [-0.143, 0.105]], 0.014, 4), o = [tz(c, 0.034, 'castAlu', { z: 0.021, bevel: 0.002 })];
  for (const x of [-0.153, 0.153]) for (const y of [-0.09, 0, 0.09]) o.push(T(S.ring(0.011, 0.0035, 0.012, 'castAlu', { axis: 'z', seg: 18 }), [x, y, 0.01]), T(S.cyl(0.0052, 0.005, 'zinc', { axis: 'z', seg: 6 }), [x, y, 0.0185]), bloc(Math.min(x, x * 0.92), Math.max(x, x * 0.92), y - 0.0085, y + 0.0085, 0.004, 0.016, 'castAlu'));
  for (let i = 0; i < 30; i++) o.push(bloc(-0.138 + i * 0.0061, -0.1352 + i * 0.0061, -0.102, 0.102, 0.036, 0.05, 'castAlu'));
  return G(fondre(...o), T(imprime('smartdrive', 0.075, 0.2, (g, W, H2) => {
    g.fillStyle = '#17181a'; g.save(); g.translate(W * 0.62, H2 * 0.47); g.rotate(PI / 2); g.font = `italic 800 ${W * 0.3}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#17181a'; g.lineWidth = W * 0.012; g.strokeText('SMART', -H2 * 0.17, 0); g.fillText('DRIVE', H2 * 0.18, 0);
    g.font = `600 ${W * 0.1}px Arial`; g.fillText('designed by', H2 * 0.13, W * 0.32); g.restore(); g.strokeRect(W * 0.72, H2 * 0.04, W * 0.12, H2 * 0.12); for (let i = 0; i < 4; i++) g.fillRect(W * 0.58, H2 * (0.05 + i * 0.03), W * 0.07, H2 * 0.012);
  }, { fond: '#b9bcbe' }), [0.09, 0, 0.0386]));
}
/** Connecteur principal 56 voies (bleu sur le schéma, p. 237) et sa sortie de câble ; prise vers -Y. */
const connecteurPrincipal = () => fondre(bloc(-0.0675, -0.003, -0.012, 0.02, -0.013, 0.013, E.bleu, 0.004), bloc(0.003, 0.0675, -0.012, 0.02, -0.013, 0.013, E.bleu, 0.004), bloc(-0.071, 0.071, 0.012, 0.02, -0.016, 0.016, 'castAlu', 0.003), ...[-0.035, 0.035].flatMap((x) => [bloc(x - 0.018, x + 0.018, 0.02, 0.05, -0.011, 0.011, E.noir, 0.004), T(S.cyl(0.0095, 0.014, E.cableN, { seg: 14 }), [x, 0.055, 0])]));

export function P073(api, { ferme = false } = {}) {
  const { part } = api, av = [0, 0, 0.4], bas = [0, -0.18, 0];
  const cadre = tz(rr(L, H, 0.004), P, 'lightGrey', { z: P / 2 + 0.001, trous: [rr(L - 0.004, H - 0.004, 0.003)] });
  const caisse = [cadre, tz(rr(L - 0.002, H - 0.002, 0.004), 0.002, 'lightGrey', { z: 0.001 }), tz(rr(L - 0.003, H - 0.003, 0.003), 0.0018, 'lightGrey', { z: P, trous: [rr(L - 0.046, H - 0.046, 0.006)] }), tz(rr(L - 0.044, H - 0.044, 0.006), 0.012, 'lightGrey', { z: P + 0.004, trous: [rr(L - 0.047, H - 0.047, 0.006)] })];
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { caisse.push(T(S.cyl(0.0042, 0.014, 'zinc', { axis: 'z', seg: 12 }), [x * 0.264, y * 0.196, 0.0085]), T(S.nut(0.0125, 0.006, 'zinc', { axis: 'z' }), [x * 0.264, y * 0.196, 0.0178])); caisse.push(T(fondre(bloc(-0.014, 0.014, -0.014, 0.014, -0.0015, 0, 'lightGrey')), [x * 0.32, y * 0.19, 0.0015])); }
  for (const x of [-0.2145, 0.2145]) caisse.push(T(S.cyl(0.0042, 0.052, 'zinc', { axis: 'x', seg: 12 }), [x, BAS - 0.001, P + 0.012]), bloc(x - 0.026, x - 0.009, BAS + 0.0005, BAS + 0.03, P - 0.002, P + 0.002, 'zinc'), bloc(x - 0.0085, x + 0.0085, BAS - 0.0055, BAS + 0.002, P + 0.006, P + 0.018, 'zinc'));
  // Porte fermée : les deux charnières du bas se voient de face, nœuds sous le bord et lames vissées sur la porte (page 48).
  if (ferme) for (const x of [-0.2145, 0.2145]) caisse.push(T(S.cyl(0.0068, 0.056, 'zinc', { axis: 'x', seg: 16 }), [x, BAS - 0.004, P + 0.0385]), bloc(x - 0.026, x + 0.026, BAS - 0.004, BAS + 0.026, P + 0.0365, P + 0.0385, 'zinc'), ...[-0.016, 0.016].map((d) => T(S.cyl(0.0042, 0.0022, 'zinc', { axis: 'z', seg: 12 }), [x + d, BAS + 0.015, P + 0.0394])), ...[-0.0095, 0.0095].map((d) => T(S.cyl(0.0072, 0.0012, 'black', { axis: 'x', seg: 12 }), [x + d, BAS - 0.004, P + 0.0385])));
  const ouv = G(porte()); const pose = (o) => { const g = G(o); if (ferme) g.position.set(0, 0, P + 0.011); else { g.position.set(0, 2 * BAS - 0.004, P + 0.0365 + 0.011); g.rotation.x = PI; } return g; };
  part('1', G(fondre(...caisse), pose(ouv)), [0, 0, 0]);
  // Presse-gaines, joints, contre-écrous
  for (const [n, ref, x, z, r, a] of SORTIES) {
    const p = modele(`pb${r}:${a}`, () => presse(r, { coude: a })); p.rotation.set(PI, 0, 0); const q = G(p); q.position.set(x, BAS - 0.0015, z);
    // coudés : la sortie part vers le fond (-Z), le long de la tôle du ponton
    part(ref, q, bas, { noLabel: n === 2 || n === 3 || n === 5 }); if (ferme) continue;
    const g3 = ref === '32'; part(g3 ? '36' : '34', T(joint(r), [x, BAS - 0.0008, z]), [0, -0.1, 0]);
    const e = G(contreEcrou(r)); e.rotation.x = PI / 2; e.position.set(x, BAS + 0.0042, z); part(g3 ? '35' : '33', e, [0, 0.06, 0.12]);
  }
  if (ferme) return { view: { dir: [0.35, 0.3, 1] } };

  // ---- intérieur
  part('2', fondre(tz(conge([[-0.282, -0.205], [-0.27, -0.217], [0.27, -0.217], [0.282, -0.205], [0.282, 0.205], [0.27, 0.217], [-0.27, 0.217], [-0.282, 0.205]], 0.004, 2), 0.002, 'white', { z: 0.014, trous: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => circ(0.0045, a * 0.264, b * 0.196, 14)) }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => S.ring(0.0045, 0.0028, 0.0022, 'zinc', { axis: 'z', seg: 14, pos: [a * 0.241, b * 0.196, 0.0142] }))), [0, 0, 0.12]);
  const z0 = 0.0152, yr = -0.06, sur = (o, x, y = yr, z = z0) => T(G(o), [x, y, z]);
  part('6', sur(rail(0.5), 0.004), [0, 0, 0.2]);
  let x = -0.235; const met = (ref, o, w, n = 1, jeu = 0) => { for (let i = 0; i < n; i++) { part(ref, sur(o(), x + w / 2, yr, z0 + 0.0012), av, { noLabel: i > 0 }); x += w + jeu; } };
  const ponts = (ref, x1, w, k, y, z, l) => l.forEach((i) => part(ref, sur(pont(k, w), x1 + (i + k / 2) * w, yr + y, z0 + z), [0, 0, 0.52]));
  met('7', butee, 0.0092); x += 0.004;
  const a = x; met('27', () => borne({ w: 0.0061, L: 0.09, h: 0.06, n: 2, m: 'gris', vert: true, cle: 'terre90' }), 0.0061, 12); met('28', () => flasque(0.09, 0.06, 2), 0.0018); ponts('29', a, 0.0061, 10, 0.003, 0.057, [0]);
  const b = x; met('8', () => borne({ w: 0.0081, L: 0.09, h: 0.062, n: 3, cle: '8' }), 0.0081, 7); met('9', () => flasque(0.09, 0.062, 3), 0.0018); ponts('10', b, 0.0081, 2, 0.004, 0.059, [0, 2]); ponts('11', b, 0.0081, 3, 0.004, 0.059, [4]); ponts('11', b, 0.0081, 4, -0.01, 0.059, [0]); ponts('11', b, 0.0081, 3, -0.01, 0.059, [4]);
  const c = x; met('13', () => borne({ w: 0.0061, L: 0.09, h: 0.058, n: 2, cle: '13' }), 0.0061, 19); met('14', () => flasque(0.09, 0.058, 2), 0.0018); ponts('15', c, 0.0061, 2, 0.004, 0.055, [2, 8]); ponts('15', c, 0.0061, 2, -0.009, 0.055, [5, 11]); ponts('16', c, 0.0061, 3, 0.004, 0.055, [14]);
  part('44', sur(fondre(tuyau([[-0.006, 0, 0], [-0.006, 0, 0.008], [0.006, 0, 0.008], [0.006, 0, 0]], 0.0005, 'steel', { rc: 0.002, radial: 5 }), S.lathe([[0, -0.0045], [0.0022, -0.004], [0.0017, -0.0025], [0.0017, 0.0025], [0.0022, 0.004], [0, 0.0045]], E.bleu, { axis: 'x', seg: 12, pos: [0, 0, 0.008] })), c + 0.11, yr - 0.03, z0 + 0.046), [0, -0.05, 0.55]);
  const bp = (L2 = 0.06, m = 'beige', w = 0.0052) => () => borne({ w, L: L2, h: 0.047, n: 1, m, cle: `g${L2}${m}${w}` });
  met('18', () => borne({ w: 0.0061, L: 0.06, h: 0.047, n: 1, diode: true, m: 'gris', cle: '18' }), 0.0061); met('42', () => disjoncteur(0.0123, '3A', 0.08, 0.084), 0.0125); met('43', () => disjoncteur(0.0123, '15A', 0.08, 0.084), 0.0125);
  met('19', () => borne({ w: 0.0061, L: 0.06, h: 0.047, n: 1, diode: true, cle: '19' }), 0.0061); met('22', bp(), 0.0056); met('21', () => flasque(0.06, 0.047, 1), 0.0014);
  met('41', () => disjoncteur(0.0175, '32A', 0.08, 0.084), 0.0177); const d = x; met('22', bp(), 0.0056, 2); met('21', () => flasque(0.06, 0.047, 1), 0.0014); ponts('23', d, 0.0056, 2, 0.003, 0.044, [0]);
  met('40', () => disjoncteur(0.0175, '50A', 0.08, 0.084), 0.0177); met('41', () => disjoncteur(0.0175, '32A', 0.08, 0.084), 0.0177);
  const f = x; met('24', bp(0.062, 'beige', 0.0082), 0.0083, 2); met('25', () => flasque(0.062, 0.047, 1), 0.0014); ponts('26', f, 0.0083, 2, 0.003, 0.044, [0]); x += 0.004; met('7', butee, 0.0092);
  // Relais R2, R3 : contacteurs à dôme, deux goujons latéraux, deux bornes de commande, patte à deux trous
  const contacteur = () => modele('contacteur', () => fondre(S.lathe([[0, -0.036], [0.0225, -0.036], [0.0235, -0.034], [0.0235, 0.02], [0.0262, 0.021], [0.0262, 0.025], [0.022, 0.0275], [0.012, 0.0335], [0, 0.035]], 'zinc', { seg: 32, pos: [0, 0, 0.026] }), T(S.cyl(0.005, 0.006, 'zinc', { seg: 14 }), [0, 0.0365, 0.026]), tz(conge([[-0.0375, -0.012], [0.0375, -0.012], [0.0375, 0.012], [-0.0375, 0.012]], 0.004), 0.0022, 'zinc', { z: 0.0011, trous: [circ(0.0032, -0.031, 0), circ(0.0032, 0.031, 0)] }),
    ...[-1, 1].flatMap((s) => [T(S.cyl(0.009, 0.012, E.noir, { axis: 'x', seg: 18 }), [s * 0.027, 0.009, 0.03]), T(S.cyl(0.004, 0.024, 'brass', { axis: 'x', seg: 12 }), [s * 0.0405, 0.009, 0.03]), T(S.nut(0.0125, 0.0055, 'brass', { axis: 'x' }), [s * 0.0365, 0.009, 0.03]), T(S.nut(0.0125, 0.0045, 'brass', { axis: 'x' }), [s * 0.0445, 0.009, 0.03]), T(S.cyl(0.0052, 0.007, E.noir, { axis: 'z', seg: 14 }), [s * 0.0115, 0.009, 0.0515]), T(S.cyl(0.0022, 0.014, 'brass', { axis: 'z', seg: 10 }), [s * 0.0115, 0.009, 0.056]), T(S.nut(0.0075, 0.003, 'brass', { axis: 'z' }), [s * 0.0115, 0.009, 0.0565])])));
  part('5', sur(contacteur(), 0.09, 0.15), [0, 0.05, 0.35]); part('5', sur(contacteur(), 0.204, 0.15), [0, 0.05, 0.35]);
  part('38', T(imprime('lp12-arriere-rep', 0.166, 0.086, (g, W, H2) => {
    g.strokeStyle = '#17181a'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H2 - 8); g.fillStyle = '#17181a'; g.textAlign = 'left'; g.font = `700 ${H2 * 0.082}px Arial`;
    ['1 - BATT DISCONNECT, STARTER, ALTERNATOR, GLOW PLUG', '2 - FRONT WHEELS SPEED SENSORS, STEERING SENSOR', '3 - DASH #1', '4 - GROUND', '5 - OIL FILL PUMP', '6 - CARRIER LUBE PUMP', '7 - REAR WHEELS SPEED SENSORS', '8 - REAR HEAD LIGHTS, MARKER LIGHTS, & BACKUP ALARM', '9 - TRACTION CONTROL VALVES'].forEach((t, i) => { g.font = `700 ${Math.min(H2 * 0.082, (W * 0.92) / (t.length * 0.6))}px Arial`; g.fillText(t, W * 0.04, H2 * (0.13 + i * 0.1)); });
  }), [-0.168, 0.112, 0.0158]), [0, 0, 0.3]);
  [[-0.2135, 0.03], [-0.15, 0.03], [-0.086, 0.03], [-0.022, 0.03], [0.041, 0.03], [0.105, 0.03], [0.168, 0.03], [0.232, 0.03], [-0.2085, -0.152], [-0.107, -0.152], [-0.006, -0.152], [0.095, -0.152], [0.196, -0.152], [0.024, 0.137], [0.267, 0.0965]].forEach(([u, v], i) => part('37', T(G(embase('z')), [u, v, 0.015]), [0, 0, 0.18], { noLabel: i > 0 }));
  // Smart Drive sur la porte ouverte : dans le repère du dessin, face visible vers +Z
  const zp = P + 0.011 + 0.0365 - 0.0235, yc = -0.497;
  part('3', T(G(smartDrive()), [0.077, yc, zp]), [0, -0.05, 0.3]);
  part('4', T(connecteurPrincipal(), [0.0495, yc + 0.107, zp + 0.0205]), [0, 0.09, 0.3]);
  part('45', T(fondre(S.lathe([[0.013, 0], [0.013, 0.012], [0.0165, 0.013], [0.0165, 0.034], [0.014, 0.038], [0.0095, 0.041], [0.0095, 0.05]], 'castAlu', { seg: 24 }), T(S.cyl(0.0052, 0.03, E.cableN, { seg: 12 }), [0, 0.06, 0]), T(S.cyl(0.016, 0.004, 'castAlu', { seg: 24 }), [0, 0.0015, 0])), [0.1775, yc + 0.104, zp + 0.023]), [0, 0.09, 0.3]);
  return { view: { dir: [0.25, 0.25, 1] } };
}
/** Pose du boîtier sur la machine : dos contre la face avant du ponton gauche, porte vers l'avant (+X). */
export const POSE_BOITIER = { p: [-0.116, 1.272, -0.66], r: [0, PI / 2, 0] };
/** Bout de gaine à la sortie du presse-gaine n° n, repère de la machine : [x, y, z], rayon. */
export function sortieBoitier(n) {
  const [, , x, z, r, a] = SORTIES.find((s) => s[0] === n), t = (a * PI) / 180, R = r * 1.9;
  const y = BAS - 0.0015 - (a ? r * 0.9 + R * Math.sin(t) + r * 3.8 * Math.cos(t) : r * 3.8), zz = z - (a ? R - R * Math.cos(t) + r * 3.8 * Math.sin(t) : 0);
  return { p: [POSE_BOITIER.p[0] + zz, POSE_BOITIER.p[1] + y, POSE_BOITIER.p[2] - x], d: [-Math.sin(t), -Math.cos(t), 0], r };
}
