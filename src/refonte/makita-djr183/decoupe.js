// Découpe libre d'un 3 × 8 (P03), scie à la verticale : l'utilisateur trace le trait sur la planche et la scie le suit.
// L'interface src/ui/features/decoupe.js pilote la scène par view.decoupe : surface, rayon, apercu, couper, exemple,
// neuve, avancer, occupe, message (points [x, z] du dessus de la planche, en mètres).
//
// Attention : un 3 × 8 brut (76 mm) dépasse la capacité publiée de 50 mm dans le bois ; la scène montre le geste.
// Millimètres : X en travers de la planche, Y depuis le sol, Z le long de la planche.
import * as THREE from 'three';
import { MM, borne } from '../_scies/coque.js';
import { LAME } from './scie.js';
import { BOIS } from './bois.js';
import { bois, commander, doux, entre, fil, hasard, sciure } from './decor.js';
import { aire, avance, contient, direction, dist, entailler, longueur, preparer, separer, unite } from './plan.js';

const EP = 76.2, LARGE = 203.2, Z0 = -520, Z1 = 580; // 3 × 8 brut de 1,10 m
const CALE = 140, BAS = CALE, DESSUS = CALE + EP;
const TRAIT = 1.6;
/** La lame dépasse de 40 à 50 mm sous la planche : pas de coupe au-dessus des cales. */
const LIMITE = -30;
/** Rayon mini : une lame de 19 mm dans un trait qui n'a que 0,7 mm de jeu. */
const RAYON = 70;
const VITESSE = 34, CADENCE = 7;
const ELAN = 11, SORTIE = 15; // la lame part avant le bord et le dépasse
const NEUVE = () => [[0, Z0], [LARGE, Z0], [LARGE, Z1], [0, Z1]];
/** Cœur de l'arbre, sous la planche : flammes sur le dessus, fil presque droit sur les chants. */
const COEUR = [84, BAS - 27, 0];
/** Rive ou bout d'origine (et non trait de scie) : arête cassée de 1,8 mm, comme au sortir du moulin. */
const ROND = 1.8;
const origine = (a, b) => [[0, 0], [0, LARGE], [1, Z0], [1, Z1]].some(([k, v]) => Math.abs(a[k] - v) < 0.02 && Math.abs(b[k] - v) < 0.02);
/** Contour rentré de ROND le long des bords d'origine ; un trait de scie, à arête vive, ne bouge pas. */
function rentrer(P) {
  const n = P.length, D = P.map((p, i) => unite([P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]])), R = P.map((p, i) => (origine(p, P[(i + 1) % n]) ? ROND : 0));
  const Q = P.map((p, i) => {
    const k = (i + n - 1) % n, a = D[k], b = D[i], det = a[0] * b[1] - a[1] * b[0];
    let w = [(-b[1] * (R[k] + R[i])) / 2, (b[0] * (R[k] + R[i])) / 2];
    if (Math.abs(det) > 0.05) w = [(R[k] * b[0] - R[i] * a[0]) / det, (R[k] * b[1] - R[i] * a[1]) / det];
    const l = Math.hypot(...w), m = l > 3 * ROND ? (3 * ROND) / l : 1;
    return [p[0] + w[0] * m, p[1] + w[1] * m];
  });
  return [Q, R];
}

/** Prisme du contour entre deux hauteurs, recentré sur c ; fil du bois le long de Z. */
function prisme(P, y0, y1, c = [0, 0]) {
  const v2 = (L) => L.map((p) => new THREE.Vector2(p[0] - c[0], p[1] - c[1])), [Q, R] = rentrer(P), pts = v2(P), top = v2(Q), pos = [], nor = [];
  const sommet = (p, y, n) => { pos.push(p.x * MM, y * MM, p.y * MM); nor.push(...n); };
  for (const T of THREE.ShapeUtils.triangulateShape(top, [])) {
    const [a, b, d] = T.map((i) => top[i]), direct = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0;
    const S = direct ? [a, d, b] : [a, b, d];
    for (const p of S) sommet(p, y1, [0, 1, 0]);
    for (const p of [S[0], S[2], S[1]]) sommet(p, y0, [0, -1, 0]);
  }
  pts.forEach((a, i) => {
    const j = (i + 1) % pts.length, b = pts[j], l = a.distanceTo(b);
    if (l < 1e-6) return;
    const n = [(b.y - a.y) / l, 0, -(b.x - a.x) / l], bas = y0 + ROND, haut = y1 - ROND, casse = R[i] > 0;
    // Du dessous au dessus : arête cassée, flanc, arête cassée ; les normales tournent d'une face à l'autre.
    const rangs = [[top[i], top[j], y0, casse ? [0, -1, 0] : n], [a, b, bas, n], [a, b, haut, n], [top[i], top[j], y1, casse ? [0, 1, 0] : n]];
    for (let k = 0; k < 3; k++) {
      const [p, q, u, m] = rangs[k], [r, s, v, o] = rangs[k + 1];
      sommet(p, u, m); sommet(r, v, o); sommet(s, v, o); sommet(p, u, m); sommet(s, v, o); sommet(q, u, m);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return fil(g, 2, [COEUR[0] - c[0], COEUR[1] - (BAS - y0), COEUR[2] - c[1]]);
}

export function P03(api) {
  const S = api.S, vus = new Set();
  const put = (r, o, e) => { api.part(r, o, e, { noLabel: vus.has(r) }); vus.add(r); return o; };
  const scie = put('1', api.sub('P01'), [0.15, 0.12, 0]), cde = commander(scie);
  const planche = put('2', new THREE.Group(), [0, 0, 0.1]);
  // Cales : deux bouts de 6 × 6 refendus au cœur, chacun pris ailleurs dans son arbre.
  for (const [i, z] of [-430, -130].entries()) put('3', bois(S, 320, CALE, CALE, [LARGE / 2, CALE / 2, z], BOIS.cale(), 0, [3000 + 4100 * i, 84 - 25 * i, z + 12 - 37 * i], 3), [0, -0.08, 0]);
  const vol = sciure(360, 3), depot = sciure(2600, 2.7);
  put('4', S.group(vol.objet, depot.objet), [0, -0.05, 0.1]);

  const tailler = (geo) => { const m = new THREE.Mesh(geo, BOIS.madrier()); m.userData.noEdges = true; planche.add(m); return m; };
  // Trait au crayon sur le dessus de la planche.
  const encre = new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: 1, side: THREE.DoubleSide });
  encre.name = 'crayon-djr183';
  const crayon = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(9, 3)), encre);
  Object.assign(crayon.userData, { noEdges: true });
  Object.assign(crayon, { frustumCulled: false, visible: false, raycast: () => {} });
  planche.add(crayon);
  const tracer = (L) => {
    crayon.visible = L.length > 1;
    if (!crayon.visible) return;
    const pos = [], t = [];
    L.forEach((p, i) => {
      const d = direction(L, i);
      for (const s of [0.9, -0.9]) pos.push((p[0] - d[1] * s) * MM, (DESSUS + 0.5) * MM, (p[1] + d[0] * s) * MM);
      if (i) t.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(t); g.computeVertexNormals();
    crayon.geometry.dispose(); crayon.geometry = g;
  };

  // ---------------------------------------------------------------- pose de la scie
  const base = (X, Y, Z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const HAUT = new THREE.Vector3(0, 1, 0);
  /** Debout, dents au point p du trait, tournées vers t. */
  const debout = (p, t) => ({
    p: [p[0] + LAME.bas * t[0], DESSUS + 0.6, p[1] + LAME.bas * t[1]],
    q: base(HAUT, new THREE.Vector3(-t[0], 0, -t[1]), new THREE.Vector3(-t[1], 0, t[0])),
  });
  // Au repos : couchée sur le flanc au-dessus des cales, en appui sur le carter et l'embase.
  const repos = {
    p: [146, DESSUS + 30.2, -400],
    q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (-1.75 * Math.PI) / 180).multiply(base(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), HAUT)),
  };
  const s = { P: null, m: null, tombes: [], coupe: null, h: 0, phase: 0, presse: 0, regime: 0, pose: repos, nes: [], n: 0, texte: '' };
  const q = new THREE.Quaternion(), dq = new THREE.Quaternion(), Zs = new THREE.Vector3();
  const poser = (pose) => {
    s.pose = pose;
    q.copy(pose.q);
    if (s.regime > 0) { // léger balancement et vibration pendant la coupe
      Zs.set(0, 0, 1).applyQuaternion(pose.q);
      dq.setFromAxisAngle(Zs, ((1.3 * Math.sin(5.2 * s.h) + 0.1 * Math.sin(109 * s.h)) * s.regime * Math.PI) / 180);
      q.premultiply(dq);
    }
    cde.placer(pose.p[0], pose.p[1] + 0.3 * s.regime * Math.sin(141 * s.h), pose.p[2], q);
    cde.regler({ phase: s.phase, presse: s.presse, surete: doux(s.presse * 2), lampe: doux(s.presse * 3) });
  };
  /** De la pose a à la pose b : la lame passe par-dessus la planche. */
  const passer = (a, b, k) => {
    const e = doux(k), t = b === repos ? doux((k - 0.3) / 0.7) : doux(k / 0.65);
    poser({ p: a.p.map((v, i) => entre(v, b.p[i], i === 1 ? k : e) + (i === 1 ? 190 * Math.sin(Math.PI * e) ** 0.55 : 0)), q: new THREE.Quaternion().slerpQuaternions(a.q, b.q, t) });
  };
  /** Point et direction du trait à l'avance d, prolongé tout droit au-delà des bords. */
  const suivre = (c, d) => {
    const L = c.chemin, m = L.length - 1;
    if (d <= 0) return { p: avance(L[0], c.t0, d), t: c.t0 };
    if (d >= c.long) return { p: avance(L[m], c.t1, d - c.long), t: c.t1 };
    const x = (d / c.long) * m, i = Math.min(m - 1, Math.floor(x)), f = x - i, a = direction(L, i), b = direction(L, i + 1);
    return { p: [entre(L[i][0], L[i + 1][0], f), entre(L[i][1], L[i + 1][1], f)], t: unite([entre(a[0], b[0], f), entre(a[1], b[1], f)]) };
  };

  // ---------------------------------------------------------------- planche et morceaux
  const montrer = (P) => { const g = prisme(P, BAS, DESSUS); s.m.geometry.dispose(); s.m.geometry = g; };
  const neuve = () => {
    for (const o of [...s.tombes.map((t) => t.m), s.m]) if (o) { planche.remove(o); o.geometry.dispose(); }
    Object.assign(s, { P: NEUVE(), tombes: [], coupe: null, phase: 0, presse: 0, regime: 0, nes: [], n: 0, texte: '' });
    s.m = tailler(prisme(s.P, BAS, DESSUS));
    vol.montrer(0); depot.montrer(0);
    tracer([]);
    poser(repos);
  };
  const cadre = (P, d) => [Math.min(...P.map((p) => p[0])) + d[0], Math.max(...P.map((p) => p[0])) + d[0], Math.min(...P.map((p) => p[1])) + d[1], Math.max(...P.map((p) => p[1])) + d[1]];
  /** Un morceau détaché tombe, en s'écartant du trait jusqu'à une place libre au sol. */
  const lacher = (P, c) => {
    const [x0, x1, z0, z1] = cadre(P, [0, 0]), o = [(x0 + x1) / 2, (z0 + z1) / 2], fuite = unite([o[0] - c.chemin[c.chemin.length >> 1][0], o[1] - c.chemin[c.chemin.length >> 1][1]]);
    let d, b;
    for (let k = 0; k < 40; k++) {
      d = [fuite[0] * (30 + 35 * k), fuite[1] * (30 + 35 * k)]; b = cadre(P, d);
      if (b[2] > -55 && !s.tombes.some((t) => t.b[0] < b[1] && t.b[1] > b[0] && t.b[2] < b[3] && t.b[3] > b[2])) break;
    }
    const portee = Math.max(...P.map((p) => Math.abs((p[0] - o[0]) * fuite[0] + (p[1] - o[1]) * fuite[1])));
    s.tombes.push({ m: tailler(prisme(P, -EP / 2, EP / 2, o)), o, d, b, fuite, portee, t: 0, lacet: 14 * (hasard(s.tombes.length, 5) - 0.5), fini: false });
  };
  const axe = new THREE.Vector3(), q2 = new THREE.Quaternion();
  const chuter = (t) => {
    const y0 = BAS + EP / 2, sol = EP / 2, tc = Math.sqrt((2 * (y0 - sol)) / 9810), a = 11;
    let y, pique, k = 0;
    if (t.t < tc) { const u = t.t / tc; y = y0 - 4905 * t.t * t.t; pique = a * u ** 1.5; k = 0.2 * u; }
    else {
      const u = borne((t.t - tc) / 0.45);
      pique = a * (1 - u) ** 1.6 * Math.abs(Math.cos(5 * u)); k = entre(0.2, 1, doux(u));
      y = sol; t.fini = u >= 1;
    }
    const r = (pique * Math.PI) / 180;
    // Le coin qui touche reste au-dessus du sol pendant qu'il se couche.
    y = Math.max(y, (EP / 2) * Math.cos(r) + t.portee * Math.sin(r));
    axe.set(t.fuite[1], 0, -t.fuite[0]);
    t.m.quaternion.setFromAxisAngle(HAUT, (t.lacet * k * Math.PI) / 180).premultiply(q2.setFromAxisAngle(axe, -r));
    t.m.position.set((t.o[0] + t.d[0] * k) * MM, y * MM, (t.o[1] + t.d[1] * k) * MM);
  };

  // ---------------------------------------------------------------- sciure
  const VIE = 0.75;
  const souffler = () => {
    s.nes = s.nes.filter((g) => s.h - g.h < VIE);
    s.nes.forEach((g, i) => {
      const a = s.h - g.h, x = g.p[0] + g.v[0] * a, z = g.p[1] + g.v[2] * a;
      let y = g.y + g.v[1] * a - 4905 * a * a;
      y = Math.max(y, g.y > BAS && contient(s.P, [x, z]) ? DESSUS + 0.8 : 0.8);
      vol.poser(i, x, y, z);
    });
    vol.montrer(s.nes.length);
  };
  const cracher = (dt) => {
    const c = s.coupe, { p, t } = suivre(c, c.d);
    for (let k = Math.min(vol.max - s.nes.length, Math.round(260 * dt + hasard(s.n, 9))); k > 0; k--) {
      const r = (n) => hasard(s.n, n), dessus = r(1) < 0.45, v = dessus ? -(40 + 200 * r(2)) : 200 * (r(2) - 0.5), l = 240 * (r(3) - 0.5);
      s.nes.push({ h: s.h, p, y: dessus ? DESSUS + 1 : BAS - 3, v: [t[0] * v - t[1] * l, dessus ? 260 + 420 * r(4) : -300 * r(4), t[1] * v + t[0] * l] });
      const a = 2 * Math.PI * r(5), d = 36 * Math.sqrt(r(6));
      depot.poser(s.n % depot.max, p[0] + Math.cos(a) * d, 0.8 + 2 * r(7), p[1] + Math.sin(a) * d);
      s.n++;
    }
    depot.montrer(s.n);
  };

  // ---------------------------------------------------------------- déroulement
  const couper = (trait) => {
    if (s.coupe) return { ok: false, message: 'Coupe en cours.' };
    const c = preparer(s.P, trait, { rayon: RAYON, limite: LIMITE });
    if (c.erreur) { tracer([]); s.texte = c.erreur; return { ok: false, message: c.erreur }; }
    const m = c.chemin.length - 1;
    s.coupe = { ...c, long: longueur(c.chemin), t0: direction(c.chemin, 0), t1: direction(c.chemin, m), d: -ELAN, etape: 'approche', t: 0, depart: s.pose };
    tracer(c.chemin);
    const mm = Math.round(s.coupe.long);
    s.texte = c.sortie === null ? `Entaille de ${mm} mm : la scie ressortira par son trait.` : `Coupe traversante de ${mm} mm : le morceau détaché tombera.`;
    return { ok: true, message: s.texte };
  };
  const suite = (c, etape) => { c.etape = etape; c.t = 0; c.depart = s.pose; };
  const surTrait = (c) => { const { p, t } = suivre(c, c.d); poser(debout(p, t)); };
  const etapes = {
    approche(c) {
      const { p, t } = suivre(c, -ELAN);
      passer(c.depart, debout(p, t), borne(c.t / 1.15));
      if (c.t >= 1.15) suite(c, 'lancer');
    },
    lancer(c) {
      s.presse = doux(c.t / 0.3); s.regime = doux((c.t - 0.2) / 0.4);
      surTrait(c);
      if (c.t >= 0.6) suite(c, 'scier');
    },
    scier(c, dt) {
      const fin = c.long + (c.sortie === null ? 0 : SORTIE), m = c.chemin.length - 1;
      c.d = Math.min(fin, c.d + VITESSE * dt);
      if (c.d > 0 && !c.separe) {
        if (c.sortie !== null && c.d >= c.long) {
          const [a, b] = separer(s.P, c.chemin, c.entree, c.sortie, TRAIT);
          // Le morceau qui porte sur les cales reste, l'autre tombe.
          const [garde, part] = contient(a, [LARGE / 2, Z0 + 40]) ? [a, b] : [b, a];
          s.P = garde; montrer(garde); c.separe = true; tracer([]);
          if (Math.abs(aire(part)) > 20) lacher(part, c);
        } else {
          const i = Math.min(m, Math.floor((c.d / c.long) * m)), front = suivre(c, c.d).p, fait = c.chemin.slice(0, i + 1);
          if (i < m && dist(front, fait[i]) > 0.3) fait.push(front);
          montrer(entailler(s.P, fait, c.entree, TRAIT));
          tracer(c.chemin.slice(Math.min(m, i + 1)));
          if (c.d < c.long) cracher(dt);
        }
      }
      surTrait(c);
      if (c.d >= fin) { if (c.sortie === null) s.P = entailler(s.P, c.chemin, c.entree, TRAIT); suite(c, 'arreter'); }
    },
    arreter(c) {
      s.presse = 1 - doux(c.t / 0.2); s.regime = 1 - doux(c.t / 0.4);
      surTrait(c);
      if (c.t >= 0.4) { tracer([]); suite(c, c.sortie === null ? 'reculer' : 'retour'); }
    },
    reculer(c, dt) {
      c.d = Math.max(-ELAN, c.d - 110 * dt);
      surTrait(c);
      if (c.d <= -ELAN) suite(c, 'retour');
    },
    retour(c) {
      passer(c.depart, repos, borne(c.t / 1.1));
      if (c.t < 1.1) return;
      s.coupe = null;
      s.texte = `${c.sortie === null ? 'Entaille' : 'Coupe'} terminée. Tracez un autre trait, ou prenez une nouvelle planche.`;
    },
  };
  /** Avance la scène de dt secondes ; vrai tant que quelque chose bouge. */
  const avancer = (dt) => {
    s.h += dt;
    const c = s.coupe;
    if (c) { c.t += dt; s.phase += 2 * Math.PI * CADENCE * s.regime * dt; etapes[c.etape](c, dt); }
    for (const t of s.tombes) if (!t.fini) { t.t += dt; chuter(t); }
    souffler();
    return !!s.coupe || s.nes.length > 0 || s.tombes.some((t) => !t.fini);
  };

  // Coupes montrées en exemple, placées d'après le bout encore entier de la planche.
  const EXEMPLES = [
    (z) => Array.from({ length: 50 }, (_, i) => { const x = -25 + ((LARGE + 50) * i) / 49; return [x, z - 235 + 26 * Math.sin((2 * Math.PI * x) / 255)]; }),
    (z) => Array.from({ length: 40 }, (_, i) => { const a = -0.25 + (2.05 * i) / 39; return [LARGE + 12 - 145 * Math.cos(a), z + 12 - 145 * Math.sin(a)]; }),
    (z) => [[-20, z - 105], [LARGE + 20, z - 200]],
  ];
  let prochain = 0;
  const bout = () => { for (let z = Z1; z > LIMITE; z -= 5) if ([0.1, 0.5, 0.9].every((f) => contient(s.P, [LARGE * f, z - 2]))) return z; return LIMITE; };
  const exemple = () => {
    if (s.coupe) return { ok: false, message: 'Coupe en cours.' };
    if (bout() - LIMITE < 330) neuve();
    return couper(EXEMPLES[prochain++ % EXEMPLES.length](bout()));
  };
  neuve();
  const enMm = (L) => (L || []).map((p) => [p[0] / MM, p[1] / MM]);
  return {
    view: {
      // Ouverture du même côté que la photo P01, lame devant : la scie remplit l'image et le bout à scier reste en vue derrière.
      dir: [-1, 0.8, -0.6],
      cadre: { min: [0.01, 0.17, -0.53], max: [0.2, 0.28, 0.4] },
      decoupe: {
        surface: { y: DESSUS * MM, x0: -0.06, x1: (LARGE + 60) * MM, z0: (LIMITE - 20) * MM, z1: (Z1 + 60) * MM },
        rayon: RAYON, avancer, neuve, exemple,
        occupe: () => !!s.coupe,
        message: () => s.texte,
        apercu: (L) => tracer(enMm(L)),
        couper: (L) => couper(enMm(L)),
      },
    },
  };
}
