// P008, support IMO horizontal GA051 (manuel 5/10). Repère propre : origine au centre de la première couronne, axe X ;
// « haut » du dessin = -X, avant (côté opposé au bras) = +Y, côté visible du dessin = -Z.
import { S, G, T, C, conge, arc, bloc, fondre, brancher, prisePosee, prise } from '../commun.js';
import { soud, tz, tx,  fixer, bague, graisseur, pastille, axeGoutte, encoche, vers, poser, repere, couronneWDH, moteurHBJ, freinWhite, manchon, blocYGI, cartouche, HBJ, FREIN, WDH, YGI } from './pieces.js';

export const AXE_C = [-0.2037, -0.2805], AXE_TH = [-0.7604, -0.0363];     // axe avant du bras, œil de tige du vérin 14
const Y0 = -0.1465, EV = 0.016;                                            // voile vertical
export const ETAGES = { bas: -0.31, haut: -0.475 };                       // tablettes de l'axe GA060 (plans médians)
const E = Math.PI / 2;

// Couronne : face fixe contre la platine (x = -0,068), axe de sortie vers +X ; vis selon Y, moteurs vers -Y (arrière).
const M6 = repere([-WDH.H / 2, 0, 0], [0, -1, 0], [1, 0, 0]);
const XV = -WDH.H / 2 + WDH.y, YV = -WDH.bout;
// Moteurs : axe vers -Y, orifices vers -X : la jambe de la structure en « L » passe à 1 cm de leur flanc extérieur.
const Mfrein = repere([XV, YV, -WDH.ecart], [-1, 0, 0], [0, -1, 0]);
const Mm1 = repere([XV, YV - FREIN.L, -WDH.ecart], [-1, 0, 0], [0, -1, 0]);
const Mm2 = repere([XV, YV, WDH.ecart], [-1, 0, 0], [0, -1, 0]);
// Bloc YGI : sous la platine, contre l'aile du côté -Z ; orifices C vers -Y.
const Mb = repere([-0.028, -0.222, 0], [1, 0, 0], [0, 1, 0]);

export const PRISES_P008 = {
  // Boyaux de 3/8 po (r = 0,009) ; desserrage du frein et pilotage 1/4 po (r = 0,007).
  ygiC: YGI.C.map((p) => prisePosee(prise(p, [0, -1, 0]), Mb)),
  ygiV: YGI.V.z.map((p) => prisePosee(prise(p, [0, 0, Math.sign(p[2])]), Mb)),
  moteur1: HBJ.ports.map((p) => prisePosee(prise(p, [1, 0, 0]), Mm1)),
  moteur2: HBJ.ports.map((p) => prisePosee(prise(p, [1, 0, 0]), Mm2)),
  frein: prisePosee(prise(FREIN.port, [1, 0, 0]), Mfrein),
};

function charpente() {
  const o = [], r = C.rouge;
  // Platine de la couronne : 22 trous sur 24 (ceux du voile sont supprimés), ouverture oblongue.
  const zl = 0.209, trous = [];
  for (let i = 0; i < 24; i++) { if (i === 10 || i === 14) continue; const a = (i / 24) * 2 * Math.PI; trous.push([Math.sin(a) * 0.175, Math.cos(a) * 0.175, 0.0095]); }
  const ov = [...arc(0, 0.03, 0.082, 0, 180, 14), ...arc(0, -0.03, 0.082, 180, 360, 14)];
  o.push(tx([...conge([[-zl, -0.205], [zl, -0.205]], 0), [zl, 0.05], ...arc(0, 0, 0.215, 15, 165, 28), [-zl, 0.05]], 0.025, r, { x: -0.0805, trous: [...trous, ov] }));
  // Voile vertical, resserré au-dessus des ailes, fendu en haut pour la tige du vérin.
  const Zv = conge([[-0.093, -0.193], [-0.093, 0.193], [-0.365, 0.193], [-0.43, 0.155, 0.02], [-0.5, 0.155, 0.02], [-0.56, 0.12, 0.02], [-0.83, 0.12, 0.045], [-0.83, 0.052, 0.02], [-0.66, 0.05, 0.035], [-0.66, -0.05, 0.035], [-0.83, -0.052, 0.02], [-0.83, -0.12, 0.045], [-0.56, -0.12, 0.02], [-0.5, -0.155, 0.02], [-0.43, -0.155, 0.02], [-0.365, -0.193]], 0);
  o.push(T(S.extrude(Zv, EV, r, { holes: [[[-0.2, 0.06], [-0.36, 0.06], [-0.36, 0.045], [-0.2, 0.045]].map(([a, b]) => [a, b + 0.06]), [[-0.2, -0.045], [-0.36, -0.045], [-0.36, -0.06], [-0.2, -0.06]].map(([a, b]) => [a, b - 0.06])] }), [0, Y0, 0], [E, 0, 0]));
  for (const s of [-1, 1]) {
    // Ailes triangulaires ajourées.
    const z = s * 0.201;
    o.push(tz(conge([[-0.093, -0.205], [-0.093, 0.15, 0.004], [-0.115, 0.15, 0.004], [-0.35, -0.1, 0.02], [-0.368, -0.135], [-0.368, -0.157], [-0.32, -0.175, 0.02]], 0), 0.016, r, { z, trous: [conge([[-0.115, 0.095, 0.012], [-0.115, 0.0, 0.012], [-0.2, 0.0, 0.012]], 0), conge([[-0.115, -0.178, 0.008], [-0.25, -0.168, 0.008], [-0.25, -0.162, 0.004], [-0.115, -0.162, 0.008]], 0)] }));
    // Fausses mortaises : tenons du voile visibles sur l'aile.
    for (const x of [-0.2, -0.3]) o.push(bloc(x - 0.017, x + 0.017, Y0 - 0.008, Y0 + 0.008, z + s * 0.0075, z + s * 0.0095, r, 0.001));
    // Oreilles de l'axe avant du bras, avec leur bec de butée.
    const R = 0.074, zc = s * 0.105;
    o.push(tz([[-0.12, Y0 - 0.004], [-0.1305, -0.2805], ...arc(...AXE_C, R, 0, -100, 14), [-0.262, -0.338], [-0.292, -0.315], [-0.2775, -0.2805], [-0.3, Y0 - 0.004]], 0.046, r, { z: zc, trous: [[...AXE_C, 0.0462]] }));
    o.push(S.ring(0.062, 0.0462, 0.006, r, { axis: 'z', pos: [...AXE_C, s * 0.127] }));
    // Oreilles du vérin d'inclinaison.
    o.push(tz(conge([[-0.7, Y0 + 0.006], [-0.7, 0.028, 0.03], [-0.815, 0.028, 0.03], [-0.822, -0.05, 0.03], [-0.79, -0.1, 0.02], [-0.79, Y0 + 0.006]], 0), 0.03, r, { z: s * 0.101, trous: [[...AXE_TH, 0.0262]] }));
    o.push(soud([[-0.704, Y0 + 0.01, s * 0.118], [-0.786, Y0 + 0.01, s * 0.118]], 0.008, r));
    o.push(soud([[-0.095, -0.2, s * 0.1905], [-0.095, 0.14, s * 0.1905]], 0.009, r), soud([[-0.11, Y0 + 0.01, s * 0.192], [-0.35, Y0 + 0.01, s * 0.192]], 0.008, r));
  }
  o.push(soud([[-0.095, Y0 + 0.01, -0.19], [-0.095, Y0 + 0.01, 0.19]], 0.01, r));
  // Tablette des oreilles, ajourée ; tablette haute (bout de l'axe GA060) ; tablette basse (platine à quatre trous).
  const cadre = (x, zb, za, y1, trous, ep = 0.02) => o.push(tx(conge([[-zb, Y0], [zb, Y0], [zb, Y0 + 0.05, 0.006], [za, y1, 0.02], [-za, y1, 0.02], [-zb, Y0 + 0.05, 0.006]], 0), ep, r, { x, trous }), soud([[x + ep / 2, Y0 + 0.009, -zb + 0.004], [x + ep / 2, Y0 + 0.009, zb - 0.004]], 0.008, r));
  cadre(-0.694, 0.118, 0.105, 0.02, [conge([[-0.05, -0.115, 0.01], [0.05, -0.115, 0.01], [0, -0.05, 0.01]], 0)], 0.014);
  cadre(ETAGES.haut, 0.15, 0.055, 0.075, [[0, 0, 0.0385]]);
  cadre(ETAGES.bas, 0.115, 0.085, 0.085, [[0, 0, 0.045], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.06, b * 0.06, 0.007]))]);
  // Patte du bloc YGI sous la platine.
  o.push(bloc(-0.072, -0.062, -0.2, -0.24, -0.045, 0.045, r, 0.001));
  return fondre(...o);
}

export function P008(api) {
  api.add(charpente());
  api.part('6', poser(couronneWDH(), M6), [0.35, 0, 0]);
  // Vis M16 de la couronne (19, 20, 21).
  for (let i = 0; i < 24; i++) { if (i === 10 || i === 14) continue; const a = (i / 24) * 2 * Math.PI; fixer(api, { v: '21', g: '20', r: '19' }, [-0.093, Math.cos(a) * 0.175, Math.sin(a) * 0.175], [-1, 0, 0], 0.016, 0.06, { large: 0.94, ecl: 2.2 }); }
  // Entraînements : manchons, frein White d'un côté, moteurs HBJ-24.
  for (const [s, m] of [[-1, Mfrein], [1, Mm2]]) api.part('11', poser(T(G(manchon()), [0, -0.02, 0]), m), [0, -0.12, 0]);
  api.part('10', poser(freinWhite(), Mfrein), [0, -0.24, 0]);
  api.part('9', poser(moteurHBJ(), Mm1), [0, -0.42, 0]);
  api.part('9', poser(moteurHBJ(), Mm2), [0, -0.42, 0]);
  api.part('7', poser(blocYGI('z'), Mb), [0.16, -0.1, 0]);
  for (const s of [-1, 1]) api.part('8', vers(cartouche(), [0.0095, -0.222, s * 0.022], [1, 0, 0]), [0.24, -0.1, 0]);
  // Axe avant du bras : 2, 3, 5, 12 à 15.
  for (const s of [-1, 1]) api.part('3', T(G(bague(0.046, 0.0381, 0.046, C.laiton)), [...AXE_C, s * 0.105]), [0, 0, s * 0.25]);
  api.part('2', T(S.cyl(0.038, 0.262, C.acier, { axis: 'z', seg: 40 }), [...AXE_C, 0]), [0, 0, -0.38]);
  for (const s of [-1, 1]) {
    api.part('5', T(G(pastille(0.066)), [...AXE_C, s * 0.131], [0, s < 0 ? Math.PI : 0, 0]), [0, 0, s * 0.46]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) fixer(api, { v: '14', g: '13', r: '12' }, [AXE_C[0] + a * 0.022, AXE_C[1] + b * 0.022, s * 0.145], [0, 0, s], 0.0095, 0.03, { large: 1.05, ecl: 5 });
    api.part('15', vers(graisseur(), [...AXE_C, s * 0.144], [0, 0, s]), [0, 0, s * 0.64]);
  }
  // Œil du vérin d'inclinaison : 1, 4, 16 à 18.
  for (const s of [-1, 1]) api.part('4', T(G(bague(0.026, 0.0207, 0.034, C.laiton)), [...AXE_TH, s * 0.101]), [0, 0, s * 0.2]);
  const a = -1.75, e = encoche(a, 0.07);
  api.part('1', T(G(axeGoutte(0.0203, -0.119, 0.121, a, { R: 0.036, L: 0.07 })), [...AXE_TH, 0]), [0, 0, -0.34]);
  fixer(api, { v: '18', g: '17', r: '16' }, [AXE_TH[0] + e[0], AXE_TH[1] + e[1], -0.131], [0, 0, -1], 0.0127, 0.035, { large: 1.05, ecl: 4 });
  // Boyaux du bloc anti-choc aux deux moteurs, orifices croisés : ils pendent sous les moteurs.
  const P = PRISES_P008, O = { sol: false, versB: [0, -1, 0.0], mou: 1.0 };
  const l = [[0, 'moteur1', 0, -0.52, -0.6], [1, 'moteur1', 1, -0.47, -0.55], [2, 'moteur2', 0, -0.45, -0.52], [3, 'moteur2', 1, -0.5, -0.58]];
  for (const [k, m, i, y] of l) {
    const s = m === 'moteur1' ? -1 : 1, A = P.ygiC[k], B = P[m][i];
    api.add(brancher(A, B, 0.009, { ...O, via: [[A.p.x + 0.01, y + 0.12, s * 0.045], [-0.03 - 0.0 * k, y - 0.03, s * 0.125], [-0.09, y + 0.05, s * 0.18]], circuit: [`rot1-${k % 2 ? 'B' : 'A'}`, `Rotation, première couronne (${k % 2 ? 'B' : 'A'})`, 'bloc anti-choc YGI', 'moteur HBJ-24'] }));
  }
  return { view: { dir: [-0.75, 0.75, -0.8] } };
}
