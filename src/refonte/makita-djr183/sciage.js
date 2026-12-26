// Sciage d'un 2 × 4 (P02), scie à l'horizontale, en trois étapes jouées par la visionneuse : appuyer, scier, retirer.
//
// Du manuel : course de 13 mm, mise en marche en deux temps (bouton de sécurité puis gâchette), lampe liée à
// l'interrupteur. Mise en scène : le bois, l'avance, le basculement sur le patin, la sciure et la chute. Cadence ralentie.
//
// Millimètres : le patin touche le chant x = 0 ; la pièce va vers −X (sa largeur) et le long de Z ; z = 0 : plan de lame.
import * as THREE from 'three';
import { MM, borne } from '../_scies/coque.js';
import { LAME, PUBLIE } from './scie.js';
import { BOIS } from './bois.js';
import { bois, commander, doux, entre, fil, hasard, sciure } from './decor.js';

const EP = 38, LARGE = 89, CHUTE = 180, RESTE = 580, TRAIT = 1.6; // 2 × 4 raboté, bout scié de 180 mm
const CALE = 140, BAS = CALE, DESSUS = CALE + EP;
const COEUR = [-31, BAS - 16, -2000]; // cœur de l'arbre d'où vient le 2 × 4, sous la pièce
const CADENCE = 7; // courses par seconde à l'écran
const T1 = 1.7, MARCHE = 0.8, COUPE = 6, T2 = T1 + MARCHE + COUPE + 1, T3 = T2 + 2.2;
const DEBUT = T1 + MARCHE, FIN = DEBUT + COUPE;

/** Avance u de la coupe (0 à 1) → place de l'axe au patin et inclinaison de la scie (degrés, poignée relevée > 0). */
const geste = (u) => {
  const y = entre(DESSUS + 32, BAS + 8, u), a = 12.5 * (1 - u) ** 1.15;
  return { y, a, x: 0.4 - (y - DESSUS) * Math.tan((a * Math.PI) / 180) }; // le patin porte sur l'arête du bois
};
/** Hauteur des dents au droit du point x de la pièce. */
const dents = (x, g) => g.y + (x - g.x) * Math.tan((g.a * Math.PI) / 180) + LAME.bas / Math.cos((g.a * Math.PI) / 180);

function etat(T) {
  const u = borne((T - DEBUT) / COUPE), g = geste(u);
  let { x, y, a } = g;
  if (T < T1) { const k = doux(T / T1); x = entre(75, x, k); y += entre(46, 0, doux(k * 1.1)); a = entre(16, a, k); }
  if (T > T2) { const k = doux((T - T2) / (T3 - T2)); x = entre(0.4, 215, k); y += 34 * k; a = 5 * k; }
  const marche = doux((T - T1 - 0.35) / 0.45) * (1 - doux((T - FIN - 0.15) / 0.5));
  return {
    u, x, y, a, marche,
    surete: doux((T - T1) / 0.25) * (1 - doux((T - FIN - 0.4) / 0.4)),
    lampe: doux((T - T1 - 0.3) / 0.1), // elle reste allumée de 10 à 15 s après le relâchement
    phase: 2 * Math.PI * CADENCE * (borne(T - T1 - 0.45, 0, FIN + 0.35 - T1 - 0.45)),
  };
}

/** Tranche de bois encore debout dans le trait : section sous la ligne des dents. */
function tranche(matiere) {
  const N = 12, g = new THREE.BufferGeometry(), nb = (N + 1) * 6, P = new Float32Array(nb * 3), n = new Float32Array(nb * 3), t = [];
  for (let i = 0; i <= N; i++) for (let k = 0; k < 6; k++) n.set([[0, 0, 1], [0, 0, 1], [0, 0, -1], [0, 0, -1], [0, 1, 0], [0, 1, 0]][k], (i * 6 + k) * 3);
  for (let i = 0; i < N; i++) {
    const a = i * 6, b = a + 6;
    t.push(a, a + 1, b, b, a + 1, b + 1, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3, a + 4, a + 5, b + 4, b + 4, a + 5, b + 5);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setIndex(t);
  fil(g, 2, COEUR);
  const m = new THREE.Mesh(g, matiere);
  m.userData.noEdges = true;
  m.frustumCulled = false;
  const maj = (geste_) => {
    let plein = false;
    for (let i = 0; i <= N; i++) {
      const x = -LARGE + 0.6 + ((LARGE - 1.2) * i) / N, h = geste_ ? borne(dents(x, geste_), BAS + 0.4, DESSUS - 0.6) : DESSUS - 0.6, z = TRAIT / 2;
      if (h > BAS + 0.5) plein = true;
      [[x, h, z], [x, BAS + 0.4, z], [x, h, -z], [x, BAS + 0.4, -z], [x, h, z], [x, h, -z]].forEach((p, k) => P.set(p.map((c) => c * MM), (i * 6 + k) * 3));
    }
    g.attributes.position.needsUpdate = true;
    m.visible = plein;
  };
  maj(null);
  return { m, maj };
}

/** Chute du bout scié, t secondes après la fin du trait. */
function tomber(t) {
  if (t <= 0) return { y: DESSUS - EP / 2, z: 0, pique: 0, lacet: 0 };
  const sol = EP / 2, h = DESSUS - EP / 2 - sol, tc = Math.sqrt((2 * h) / 9810);
  if (t < tc) return { y: DESSUS - EP / 2 - 4905 * t * t, z: 10 * (t / tc), pique: 13 * (t / tc) ** 1.4, lacet: 0 };
  const s = borne((t - tc) / 0.42), pique = 13 * (1 - s) ** 1.5 * Math.abs(Math.cos(s * 6));
  return { y: sol + (CHUTE / 2) * Math.sin((pique * Math.PI) / 180) + 16 * Math.abs(Math.sin(s * Math.PI * 2)) * (1 - s) ** 1.4, z: entre(10, 24, doux(s)), pique, lacet: 7 * doux(s) };
}

export const STEPS = [
  { label: 'Départ', title: 'Pièce sur ses cales, scie au-dessus du trait', text: 'Un 2 × 4 est posé à plat sur deux bouts de 6 × 6. Le bout à scier dépasse de la cale et la lame est dans le plan du trait.' },
  { title: 'Appuyer le patin', text: 'Le patin vient porter contre le chant de la pièce, poignée relevée : les dents s\'arrêtent juste au-dessus du bois, au chant éloigné.' },
  { title: 'Scier', text: `Bouton de sécurité, puis gâchette : la lampe s'allume et la lame bat de ${PUBLIE.course} mm. La scie descend en basculant sur son patin, la sciure tombe, puis la chute se détache. Cadence ralentie : environ ${CADENCE} courses par seconde à l'écran, ${PUBLIE.cadence / 60} au plus sur l'outil.` },
  { title: 'Relâcher et retirer la scie', text: 'Gâchette relâchée, la lame est arrêtée. La scie recule ; la lampe s\'éteindra seule, de 10 à 15 secondes après.' },
];

export function P02(api) {
  const S = api.S, vus = new Set();
  const put = (r, o, e) => { api.part(r, o, e, { noLabel: vus.has(r) }); vus.add(r); return o; };
  const scie = put('1', api.sub('P01'), [0.12, 0.12, 0]), cde = commander(scie);
  const pin = BOIS.rabote(), xm = -LARGE / 2, ym = CALE + EP / 2;
  const coupe = tranche(pin);
  put('2', S.group(bois(S, LARGE, EP, RESTE, [xm, ym, -RESTE / 2 - TRAIT / 2], pin, 2, COEUR), coupe.m), [0, 0, -0.1]);
  const chute = put('3', S.group(bois(S, LARGE, EP, CHUTE, [0, 0, 0], pin, 2, COEUR, 1.2, [xm, ym, TRAIT / 2 + CHUTE / 2])), [0, 0, 0.12]);
  for (const [i, z] of [-150, -490].entries()) put('4', bois(S, 300, CALE, CALE, [xm + 6, CALE / 2, z], BOIS.cale(), 0, [3000 + 4100 * i, 84 - 25 * i, z + 12 - 37 * i], 3), [0, -0.09, 0]);
  const vol = sciure(260, 2.8), tas = sciure(1500, 2.6);
  put('5', S.group(vol.objet, tas.objet), [0, -0.05, 0.08]);

  // Tas au sol : chaque grain a sa place, il apparaît à son tour.
  for (let i = 0; i < tas.max; i++) {
    const r = 46 * Math.sqrt(-Math.log(1 - 0.97 * hasard(i, 1))) * 0.62, a = 2 * Math.PI * hasard(i, 2);
    tas.poser(i, xm + Math.cos(a) * r * 1.5, 0.8 + Math.max(0, 6 - r * 0.12) * hasard(i, 3), Math.sin(a) * r * 0.8);
  }
  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), VIE = 0.42;
  const voler = (T) => {
    let k = 0;
    for (let i = 0; i < vol.max; i++) {
      const tour = Math.floor(T / VIE + hasard(i)), ne = (tour - hasard(i)) * VIE, age = T - ne, u = (ne - DEBUT) / COUPE;
      if (u < 0.01 || u > 1) continue;
      const g = geste(u), x = -LARGE * hasard(i, tour, 1), h = dents(x, g);
      if (h > DESSUS) continue;
      const v = (n) => hasard(i, tour, n) - 0.5;
      // Au-dessus tant que le bois n'est pas traversé à cet endroit, dessous ensuite.
      const dessous = h < BAS + 3, y = dessous ? BAS - (120 + 300 * hasard(i, tour, 4)) * age - 4905 * age * age : DESSUS + (260 + 420 * hasard(i, tour, 4)) * age - 4905 * age * age;
      if (!dessous && y < DESSUS + 0.6) continue;
      vol.poser(k++, x + (90 + 260 * v(2)) * age, Math.max(0.8, y), v(3) * 260 * age);
    }
    vol.montrer(k);
  };
  const poser = (T) => {
    const e = etat(T), v = 0.35 * e.marche;
    cde.regler({ phase: e.phase, presse: e.marche, surete: e.surete, lampe: e.lampe });
    q.setFromAxisAngle(Z, (e.a * Math.PI) / 180);
    cde.placer(e.x, e.y + v * Math.sin(T * 140), 0, q);
    coupe.maj(T <= DEBUT ? null : geste(e.u));
    voler(T);
    tas.montrer(Math.round(tas.max * borne((e.u - 0.12) / 0.88)));
    const c = tomber(T - FIN);
    chute.position.set(xm * MM, c.y * MM, (TRAIT / 2 + CHUTE / 2 + c.z) * MM);
    chute.rotation.set((c.pique * Math.PI) / 180, (c.lacet * Math.PI) / 180, 0, 'YXZ');
  };
  poser(0);
  [[0, T1], [T1, T2], [T2, T3]].forEach(([a, b], i) => {
    const o = new THREE.Group();
    // Chaque étape ne prend la main qu'une fois commencée ; la première pose aussi le départ.
    o.userData.stepAnim = { step: i + 1, delay: 250, dur: (b - a) * 1000, update: (k) => { if (k > 0 || i === 0) poser(entre(a, b, k)); } };
    api.add(o);
  });
  const tgt = [0.07, 0.15, 0], cam = { pos: [-0.3, 0.44, 0.68], tgt };
  return { view: { dir: [-0.5, 0.45, 1], steps: STEPS.map((s) => ({ ...s, cam })), stepsAuto: true, stepsPlay: true } };
}
