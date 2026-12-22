// P264 — Trousse de filtre à huile déporté CP001971 rév. 1 (page 264) : « OIL
// FILTER KIT », repère 7 de P262. L'adaptateur sandwich (2) se visse à la
// place de la cartouche sur la console de filtre à huile du moteur, joint
// torique (5) dessus ; deux flexibles 3/4 po × 4 pi (6) le relient à la tête
// de filtre déportée (3), suspendue par sa patte coudée (4) à la cornière des
// filtres (P256 rep. 8) ; deux adaptateurs droits MNPT-JIC -12 (7) sur la
// tête, cartouche vissée dessous (1).
// Repère : repère moteur ENG (_moteur_surpresseur.js) — trousse posée sur le
// moteur, insérée telle quelle par P262 (et donc P256) à l'origine : origine
// sur l'axe du vilebrequin au plan SAE du carter de volant, +X vers la
// soufflante, Y haut, +Z côté injection. Tête déportée d'axe vertical en
// (ENG.filters.axisX, ENG.filters.oilZ), dessus à headTopY ; adaptateur 2
// sous la console du moteur (x = 0.47, y = −0.106, z = 0.215).
// Encombrement ≈ 0.57 (X) × 0.47 (Y) × 0.24 (Z) m.
// Cotes : flexibles 3/4 po (Ø ext. 30 mm) de 4 pi (1,22 m) ; cartouche Ø 94 ×
// 170 mm (Deutz) ; tête et adaptateur d'après les proportions de la page 264.
// Limite : la cartouche d'origine du moteur (P260 rep. 3) reste dessinée à la
// même place que l'adaptateur 2 quand les deux sont assemblés dans P256.
import { ENG } from './_moteur_surpresseur.js';
import { boyau, prise } from './_boyaux.js';

export default function P264(api) {
  const { box, lathe, plate, bolt, nut, washer, torus, merged, at, group } = api.S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const F = ENG.filters;
  const HX = F.axisX, HZ = F.oilZ, HT = F.headTopY;
  const AX = 0.47, AY = -0.106, AZ = 0.215; // console de filtre à huile du moteur

  // 1 — cartouche vissée sous la tête : fond embouti, bourrelet de sertissage.
  const R1 = 0.047, H1 = 0.17, Y1 = HT - 0.045;
  P('1', lathe([
    [0, Y1 - H1], [R1 - 0.008, Y1 - H1], [R1, Y1 - H1 + 0.01], [R1, Y1 - 0.016],
    [R1 + 0.0015, Y1 - 0.012], [R1 + 0.0015, Y1 - 0.006], [R1 - 0.004, Y1], [0, Y1],
  ], 'black', { seg: 36, pos: [HX, 0, HZ] }), [0, -0.12, 0]);

  // 3 — tête de filtre : collerette, corps, deux bossages d'orifices dessus, à 47 mm d'entraxe (place des
  // écrous tournants -12 : 38 mm sur plats).
  const E = 0.0235, YB = HT + 0.024; // demi-entraxe des orifices, face des bossages
  const head = [
    lathe([[0.012, Y1], [0.052, Y1], [0.052, Y1 + 0.012], [0.047, Y1 + 0.016], [0.047, HT - 0.006], [0.043, HT], [0.012, HT]], 'castAlu', { seg: 36, pos: [HX, 0, HZ] }),
  ];
  for (const s of [-1, 1]) head.push(at(lathe([[0, 0], [0.0215, 0], [0.0195, 0.021], [0.0175, 0.024], [0, 0.024]], 'castAlu', { seg: 20 }), [HX + s * E, HT, HZ - 0.012]));
  head.push(box(2 * E, 0.02, 0.022, 'castAlu', { pos: [HX, HT + 0.01, HZ - 0.012] }));
  P('3', merged(head, 'castAlu'), [0, -0.04, 0]);

  // 4 — patte coudée : languette sous le dessus de la tête (deux vis 10 de
  // P262), aile verticale percée de trois trous contre la cornière.
  const FX = F.flangeX;
  const tongue = at(plate(0.05, 0.05, 0.005, 'black', { holes: [[-0.008, -0.012, 0.004], [-0.008, 0.012, 0.004]] }), [FX - 0.026, HT + 0.0025, HZ + 0.02]);
  const wing = box(0.005, 0.065, 0.06, 'black', { r: 0.001, pos: [FX - 0.0025, HT + 0.032, HZ + 0.02] });
  P('4', group(merged([tongue, wing], 'black')), [0.04, 0.02, 0]);

  // 7 — adaptateurs droits MNPT-JIC -12 vissés dans les orifices de la tête : six-pans, cône mâle sous l'écrou.
  const R6 = 0.015; // 3/4 po deux tresses, Ø ext. 30 mm
  const adapt = (d) => merged([
    lathe([[0, 0], [0.012, 0], [0.012, 0.004]], 'zinc', { seg: 16 }),
    lathe([[0, 0.003], [0.0155, 0.003], [0.0178, 0.005], [0.0178, 0.014], [0.0155, 0.016], [0, 0.016]], 'zinc', { seg: 6 }),
    lathe([[0, 0.016], [0.0133, 0.016], ...api.S.thread(0.0133, 0.018, 0.03, { pitch: 0.0016, maxTurns: 6, chamferBottom: false }), [0.0105, 0.034], [0, 0.034]], 'zinc', { seg: 16 }),
  ], 'zinc', d);
  const ports = [-1, 1].map((s) => prise([HX + s * E, YB, HZ - 0.012], [0, 1, 0]));
  for (const q of ports) P('7', at(group(adapt()), q.p.toArray()), [0, 0.05, 0]);

  // 2 — adaptateur sandwich vissé sur la console du moteur : galette usinée, deux bossages dessous (page 264)
  // équipés de leurs raccords JIC.
  const ad = [lathe([[0.012, AY - 0.04], [0.049, AY - 0.04], [0.052, AY - 0.037], [0.052, AY - 0.004], [0.046, AY], [0.02, AY], [0.02, AY - 0.01], [0.012, AY - 0.01]], 'castAlu', { seg: 36, pos: [AX, 0, AZ] })];
  const adPorts = [-1, 1].map((s) => prise([AX, AY - 0.052, AZ + s * E], [0, -1, 0]));
  for (const q of adPorts) ad.push(at(lathe([[0, 0], [0.0215, 0], [0.0195, 0.01], [0.0175, 0.012], [0, 0.012]], 'castAlu', { seg: 20 }), [q.p.x, AY - 0.04, q.p.z], [Math.PI, 0, 0]));
  P('2', group(merged(ad, 'castAlu'), ...adPorts.map((q) => at(group(adapt()), q.p.toArray(), [Math.PI, 0, 0]))), [0, -0.1, 0]);
  // 5 — joint torique sur le dessus de l'adaptateur.
  P('5', at(torus(0.036, 0.0025, 'rubber'), [AX, AY + 0.0015, AZ]), [0, 0.04, 0]);

  // 6 — flexibles 3/4 po × 4 pi (page 264) : ils montent de la tête, passent en crosse par-dessus la cornière,
  // redescendent en dehors de la jauge et du capot d'air, puis remontent par une boucle basse sous l'adaptateur 2.
  // Écrous tournants vissés sur les adaptateurs (16 mm : épaulement du six-pans).
  const mâle = (q) => prise(q.p.clone().addScaledVector(q.d, 0.016), q.d);
  for (const k of [0, 1]) {
    const z = 0.365 + 0.036 * (1 - k), h = 0.03 * (1 - k);
    P('6', boyau(`P264.6${'ab'[k]}`, mâle(ports[k]), mâle(adPorts[1 - k]), R6, {
      raccordA: { adapt: false }, raccordB: { adapt: false },
      via: [[HX + 0.05 + 0.02 * k, 0.47 + h, 0.29 + 0.4 * h], [0.12, 0.34 + h, z - 0.01], [0.2, 0.05, z], [0.27, -0.24, z], [0.4, -0.36, 0.3]],
      circuit: [`huile-filtre-${k ? 'retour' : 'aller'}`, `Huile moteur, ${k ? 'filtre vers moteur' : 'moteur vers filtre'}`, k ? '3' : '2', k ? '2' : '3'],
    }), [0.08, 0, 0.08]);
  }

  // Vis de la languette (repère 10 de P262) : dessinées par P262.
  void bolt; void nut; void washer;
  return { view: { dir: [-0.9, 0.55, 1.0] } };
}
