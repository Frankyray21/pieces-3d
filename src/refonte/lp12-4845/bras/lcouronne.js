// P009, structure en « L » GA058 et seconde couronne (manuel 6/10). Même origine que P008. La semelle est boulonnée sous la
// première couronne (axe X), la jambe porte la seconde couronne (axe Z, centre x = -0,1), la tablette du haut tient l'axe
// GA060 dans le palier sphérique 27. Entre la jambe et l'axe X, rien : ailes du support et moteurs y tournent (r < 0,235).
import { S, G, T, C, conge, arc, bloc, fondre, brancher, prise, prisePosee } from '../commun.js';
import { soud, tz, tx,  fixer, graisseur, vers, poser, repere, couronneWDH, moteurHBJ, freinWhite, manchon, blocYGI, cartouche, ecrouPose, HBJ, FREIN, WDH, YGI } from './pieces.js';

const X2 = -0.1, ZP = [0.31, 0.34], YJ = 0.28, XT = -0.39;                // centre de la couronne 2, tôle 3, joues, tablette
export const PALIER = -0.385;                                              // milieu du palier sphérique sur l'axe X
// Couronne 2 : face fixe sur la tôle 3, sortie vers +Z ; vis selon X, moteurs vers -X.
const M4 = repere([X2, 0, ZP[1]], [-1, 0, 0], [0, 0, 1]);
const ZV = ZP[1] + WDH.y, XV = X2 - WDH.bout;
const Mfrein = repere([XV, -WDH.ecart, ZV], [0, -1, 0], [-1, 0, 0]), Mm1 = repere([XV - FREIN.L, -WDH.ecart, ZV], [0, -1, 0], [-1, 0, 0]);
const Mm2 = repere([XV, WDH.ecart, ZV], [0, 1, 0], [-1, 0, 0]);
// Bloc YGI sur la joue +Y, au coin de la jambe ; orifices C vers -X (vers les moteurs), V vers +Y.
const Mb = repere([-0.13, 0.316, 0.285], [0, 1, 0], [1, 0, 0]);
export const PRISES_P009 = {
  ygiC: YGI.C.map((p) => prisePosee(prise(p, [0, -1, 0]), Mb)),
  ygiV: YGI.V.x.map((p) => prisePosee(prise(p, [1, 0, 0]), Mb)),
  moteur1: HBJ.ports.map((p) => prisePosee(prise(p, [1, 0, 0]), Mm1)),
  moteur2: HBJ.ports.map((p) => prisePosee(prise(p, [1, 0, 0]), Mm2)),
  frein: prisePosee(prise(FREIN.port, [1, 0, 0]), Mfrein),
};

function semelleEtJambe() {
  const o = [], r = C.rouge;
  // Joues en L, grand congé intérieur.
  for (const s of [-1, 1]) {
    const pts = conge([[0.245, -0.235, 0.025], [0.245, 0.332], [-0.355, 0.332], [-0.38, 0.312], [-0.38, 0.24], [-0.33, 0.24, 0.03], [-0.3, 0.247, 0.03], [0.074, 0.247, 0.09], [0.074, -0.235, 0.012]], 0, 8);
    o.push(T(S.extrude(pts, 0.02, r), [0, s * YJ, 0], [E2, 0, 0]));
    // Fer rapporté le long du bord de la semelle, plat sous la joue (dessin).
    o.push(bloc(0.06, 0.074, s * (YJ + 0.006) - 0.004, s * (YJ + 0.006) + 0.004, -0.2, 0.1, r, 0.001), bloc(0.245, 0.253, s * YJ - 0.008, s * YJ + 0.008, -0.12, 0.25, r, 0.001));
    o.push(bloc(0.098, 0.236, s * 0.262 - 0.008, s * 0.262 + 0.008, -0.225, 0.286, r, 0.001));
    o.push(soud([[-0.376, s * 0.268, 0.25], [-0.376, s * 0.268, 0.305]], 0.009, r));
  }
  // Table de la semelle (coins coupés au bout), bossage tourné, couronne de trous, deux fenêtres côté jambe.
  const trous = [[0, 0, 0.09]];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI; trous.push([Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.0075]); }
  for (const s of [-1, 1]) trous.push(conge([[0.2, s * 0.05], [0.262, s * 0.05], [0.262, s * 0.14], [0.2, s * 0.14]].map((p) => [...p, 0.015]), 0));
  o.push(tx([[0.31, -0.269], [0.31, 0.269], [-0.14, 0.269], [-0.238, 0.19], [-0.238, -0.19], [-0.14, -0.269]], 0.022, r, { x: 0.085, trous }));
  o.push(S.ring(0.094, 0.086, 0.034, r, { axis: 'x', seg: 48, pos: [0.057, 0, 0] }));
  for (const [z, y] of [[-0.228, 0.19], [0.298, 0.262]]) o.push(bloc(0.096, 0.24, -y, y, z - 0.011, z + 0.011, r, 0.002));
  for (const s of [-1, 1]) o.push(T(S.box(0.144, 0.126, 0.014, r), [0.168, s * 0.227, -0.184], [s * 0.89, 0, 0]));
  // Tablette du haut : pleine largeur sur la jambe seulement, languette vers l'axe X.
  o.push(tx(conge([[0.31, -0.29], [0.31, 0.29], [0.238, 0.29, 0.004], [0.238, 0.1, 0.02], [0.082, 0.1, 0.012], [0.082, -0.1, 0.012], [0.238, -0.1, 0.02], [0.238, -0.29, 0.004]], 0), 0.02, r, { x: XT, trous: [-1, 1].flatMap((a) => [0.108, 0.178].map((z) => [z, a * 0.052, 0.0115])) }));
  // Rebord à trois trous, contre la tôle 3, et ses deux goussets.
  o.push(tz(conge([[-0.38, -0.215], [-0.38, 0.215], [-0.455, 0.215, 0.012], [-0.475, 0.17, 0.012], [-0.475, -0.17, 0.012], [-0.455, -0.215, 0.012]], 0), 0.024, r, { z: 0.298 }));
  for (const y of [-0.165, 0.165]) o.push(T(S.extrude([[-0.4, 0.287], [-0.46, 0.287], [-0.4, 0.24]], 0.012, r), [0, y, 0], [E2, 0, 0]));
  o.push(soud([[-0.402, -0.2, 0.285], [-0.402, 0.2, 0.285]], 0.009, r));
  // Équerre des deux tiges de réglage.
  o.push(bloc(-0.45, -0.398, -0.055, 0.055, 0.238, 0.25, r, 0.004));
  return fondre(...o);
}
const E2 = Math.PI / 2;

export function P009(api) {
  const r = C.rouge;
  api.part('1', semelleEtJambe(), [0.12, 0, -0.35]);
  // 3 : tôle GP0189, oreille de levage, trous de la couronne.
  const trous = [[X2, 0, 0.11], [-0.53, 0, 0.017]];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI; trous.push([X2 + Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0.0095]); }
  for (const s of [-1, 1]) trous.push(...[0.13, -0.33].map((x) => [[x - 0.012, s * 0.215 - 0.01], [x + 0.012, s * 0.215 - 0.01], [x + 0.012, s * 0.215 + 0.01], [x - 0.012, s * 0.215 + 0.01]]));
  api.part('3', tz([...conge([[0.27, -0.269], [0.27, 0.269], [-0.3, 0.269, 0.05], [-0.38, 0.226, 0.05], [-0.48, 0.21, 0.04], [-0.5, 0.09, 0.05]], 0).slice(1), ...arc(-0.53, 0, 0.042, 60, 300, 16).map(([x, y]) => [x, y]), ...conge([[-0.5, -0.09, 0.05], [-0.48, -0.21, 0.04], [-0.38, -0.226, 0.05], [-0.3, -0.269, 0.05], [0.27, -0.269]], 0)], 0.03, r, { z: 0.325, trous }), [0, 0, 0.3]);
  api.part('4', poser(couronneWDH(), M4), [0, 0, 0.62]);
  // 18, 19, 20, 17 : huit vis de 1 po (trois en haut, cinq en bas), écrous côté L.
  for (const [x, y] of [[-0.43, -0.1], [-0.43, 0], [-0.43, 0.1], [0.19, -0.21], [0.19, -0.105], [0.19, 0], [0.19, 0.105], [0.19, 0.21]]) fixer(api, { v: '18', e: '17', re: '19', ge: '20' }, [x, y, ZP[1]], [0, 0, 1], 0.0254, 0.095, { serre: x < 0 ? 0.054 : 0.053, large: 1.0, ecl: 2.5 });
  // 11, 14, 15 : douze vis par joue (huit sur la semelle, quatre dans la tranche de la tôle 3) ; 12, 13 : six par joue, avec écrou.
  for (const s of [-1, 1]) {
    const y = s * 0.29, n = [0, s, 0];
    for (let i = 0; i < 8; i++) fixer(api, { v: '11', g: '14', r: '15' }, [0.128, y, -0.195 + i * 0.062], n, 0.0159, 0.045, { large: 1.3, ecl: 2.5 });
    for (const x of [-0.28, -0.19, -0.09, 0.03]) fixer(api, { v: '11', g: '14', r: '15' }, [x, y, 0.322], n, 0.0159, 0.045, { large: 0.62 * 1.3, ecl: 2.5 });
    for (let i = 0; i < 6; i++) fixer(api, { v: '12', e: '13', re: '15', ge: '14' }, [0.195, y, -0.145 + i * 0.07], n, 0.0159, 0.055, { serre: 0.036, large: 1.3, ecl: 2 });
  }
  // 2, 27, 24, 23 : porte-palier réglable, palier sphérique, anneau d'arrêt, graisseur.
  const o = [tx([[0.0, -0.075], [0.19, -0.075], [0.19, 0.075], [0.0, 0.075], ...arc(0, 0, 0.0748, 92, 268, 24)], 0.018, r, { x: XT - 0.019, trous: [[0, 0, 0.0604], ...[-1, 1].flatMap((a) => [0.108, 0.178].map((z) => conge([[z - 0.016, a * 0.052 - 0.0105], [z + 0.016, a * 0.052 - 0.0105], [z + 0.016, a * 0.052 + 0.0105], [z - 0.016, a * 0.052 + 0.0105]].map((p) => [...p, 0.0104]), 0)))] }),
    S.ring(0.0745, 0.0604, 0.076, r, { axis: 'x', seg: 48, pos: [-0.383, 0, 0] }),
    bloc(XT - 0.05, XT - 0.027, -0.055, 0.055, 0.2, 0.214, r, 0.003)];
  api.part('2', fondre(...o), [-0.2, 0, 0]);
  api.part('27', fondre(S.lathe([[0.048, -0.034], [0.058, -0.034], [0.0603, -0.032], [0.0603, -0.002], [0.0585, 0], [0.0603, 0.002], [0.0603, 0.032], [0.058, 0.034], [0.048, 0.034]], C.acier, { axis: 'x', seg: 40, pos: [PALIER, 0, 0] }), S.lathe([[0.0382, -0.034], [0.044, -0.034], [0.049, -0.02], [0.0505, 0], [0.049, 0.02], [0.044, 0.034], [0.0382, 0.034], [0.0382, -0.034]], 'chrome', { axis: 'x', seg: 40, pos: [PALIER, 0, 0] })), [-0.3, 0, 0]);
  // Le palier s'arrête sous l'anneau 24, logé dans sa gorge.
  const ann = []; for (let i = 0; i <= 26; i++) { const a = 0.18 + (i / 26) * (2 * Math.PI - 0.36); ann.push([PALIER - 0.0355, Math.sin(a) * 0.0572, Math.cos(a) * 0.0572]); }
  api.part('24', fondre(S.tube(ann, 0.0016, C.sombre, { seg: 60, radial: 6 }), ...[0, 26].map((i) => S.cyl(0.0032, 0.003, C.sombre, { axis: 'x', seg: 12, pos: [ann[i][0], ann[i][1] * 0.9, ann[i][2] * 0.94] }))), [-0.38, 0, 0]);
  api.part('23', vers(graisseur(), [-0.365, 0.0742, 0.0], [0, 1, 0]), [-0.2, 0.1, 0]);
  for (const a of [-1, 1]) for (const z of [0.108, 0.178]) fixer(api, { v: '7', r: '10', e: '8', ge: '9' }, [XT - 0.028, a * 0.052, z], [-1, 0, 0], 0.01905, 0.06, { serre: 0.038, large: 1.25, ecl: 3 });
  // 6, 16 : deux tiges filetées de réglage, trois écrous chacune.
  for (const y of [-0.036, 0.036]) {
    api.part('6', T(S.lathe(S.thread(0.0063, 0, 0.105), C.zinc, { axis: 'z', seg: 12 }), [XT - 0.039, y, 0.196]), [-0.12, 0, 0.12]);
    for (const [z, n] of [[0.214, 1], [0.238, -1], [0.25, 1]]) api.part('16', ecrouPose(0.0127, [XT - 0.039, y, z], [0, 0, n]), [-0.12, 0, 0.16], { noLabel: true });
  }
  // Entraînements de la seconde couronne : 22, 21, 5.
  for (const m of [Mfrein, Mm2]) api.part('22', poser(T(G(manchon()), [0, -0.02, 0]), m), [-0.12, 0, 0.62]);
  api.part('21', poser(freinWhite(), Mfrein), [-0.24, 0, 0.62]);
  api.part('5', poser(moteurHBJ(), Mm1), [-0.42, 0, 0.62]);
  api.part('5', poser(moteurHBJ(), Mm2), [-0.42, 0, 0.62]);
  api.part('25', poser(blocYGI(), Mb), [0, 0.2, 0]);
  for (const z of [0.265, 0.305]) api.part('26', vers(cartouche(), [-0.105, 0.316, z], [1, 0, 0]), [0.12, 0.2, 0]);
  // Boyaux du bloc anti-choc aux deux moteurs.
  const P = PRISES_P009;
  for (let i = 0; i < 4; i++) {
    const m = i < 2 ? 'moteur2' : 'moteur1', k = i % 2, A = P.ygiC[i], B = P[m][k];
    const via = m === 'moteur2' ? [[-0.3 - 0.06 * k, 0.4 + 0.02 * k, 0.33 + 0.05 * k]] : [[-0.37, 0.345 + 0.012 * k, 0.312 - 0.02 * k], [-0.52 - 0.02 * k, 0.32 + 0.012 * k, 0.312 - 0.015 * k], [-0.605 - 0.022 * k, 0.17, 0.318], [-0.612 - 0.022 * k, -0.1, 0.33], [-0.575 - 0.03 * k, -0.25, 0.37]];
    api.add(brancher(A, B, 0.009, { sol: false, via, colliers: m === 'moteur1' ? [via[0], via[1], via[2], via[3]] : [], mou: 1.0, versB: m === 'moteur1' ? [-1, 0, -0.2] : null, circuit: [`rot2-${k ? 'B' : 'A'}`, `Rotation, seconde couronne (${k ? 'B' : 'A'})`, 'bloc anti-choc YGI', 'moteur HBJ-24'] }));
  }
  return { view: { dir: [-0.75, 0.45, 0.9] } };
}
