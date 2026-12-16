// Personnage (aide-foreur) : mannequin simple en équipement de protection individuelle — casque jaune avec lampe
// frontale et coquilles antibruit, lunettes de sécurité, combinaison bleu marine à bandes réfléchissantes, gants,
// bottes de caoutchouc. Les membres sont des capsules placées entre des articulations recalculées à chaque image :
// bras et jambes à deux segments par cinématique inverse (les mains et les pieds visent des cibles), tronc qui se
// penche et se tourne vers les mains, tête qui regarde un point, pas de marche réglés sur la distance parcourue.
// Aucun fichier : géométries three.js. Positions dans le repère du groupe parent (y vers le haut).
import * as THREE from 'three';

// Mesures d'un adulte d'environ 1,75 m (m).
const M = {
  cheville: 0.085, // sol → cheville
  jambe: 0.43, cuisse: 0.44,
  hanche: 0.095, // demi-écart des hanches
  bassin: 0.05, // centre du bassin → hanches (vers le bas)
  dos: 0.47, // haut du bassin → base du cou
  epaule: 0.185, // demi-largeur des épaules
  bras: 0.29, avantBras: 0.265, main: 0.09,
  cou: 0.09, tete: 0.105,
};
const JAMBE = M.cuisse + M.jambe;
const LONG_PAS = 1.3; // un cycle de marche (deux pas), m

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3();
const HAUT = new THREE.Vector3(0, 1, 0);
const UN = [1, 1];

/** Cinématique inverse à deux segments : racine a, cible c, longueurs l1 et l2, pli du côté de pole. Écrit
 *  l'articulation du milieu (coude, genou) dans m et le bout (la cible, ou le point atteignable le plus proche) dans b. */
function ik2(a, c, l1, l2, pole, m, b) {
  _d.subVectors(c, a);
  let L = _d.length();
  if (L < 1e-6) { _d.set(0, -1, 0); L = 1e-6; } else _d.divideScalar(L);
  L = Math.min(Math.max(L, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  b.copy(a).addScaledVector(_d, L);
  const cosA = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d));
  if (_n.lengthSq() < 1e-8) _n.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _n.normalize();
  m.copy(a).addScaledVector(_d, l1 * cosA).addScaledVector(_n, l1 * sinA);
}

/** Pas de marche : pieds (chevilles) pour un centre au sol p, un cap (rad : 0 = vers +z, π/2 = vers +x), une
 *  distance parcourue d (m) et une vitesse v (m/s) ; sol(x, z) donne la hauteur du sol sous chaque pied ; dir
 *  (facultatif, vecteur unitaire horizontal) : sens du déplacement, pour les pas de côté (plus courts, sans croiser
 *  les pieds) ou en arrière. Écrit aussi le balancement (bob, m) du bassin, la phase et l'ampleur du pas (balancement
 *  des bras libres). */
export function allure(p, cap, d, v, sol, out, dir = null) {
  const fx = Math.sin(cap), fz = Math.cos(cap);
  const a = Math.min(1, Math.abs(v) / 1.0);
  const phase = (d / LONG_PAS) * 2 * Math.PI;
  let mx = fx, mz = fz; // sens des pas
  if (dir) {
    const df = dir.x * fx + dir.z * fz, dg = dir.x * fz - dir.z * fx; // composantes devant et à gauche
    mx = df * fx + 0.5 * dg * fz; mz = df * fz - 0.5 * dg * fx;
  }
  for (let i = 0; i < 2; i++) {
    const s = phase + i * Math.PI;
    const avant = 0.3 * a * Math.sin(s), cote = i === 0 ? 0.1 : -0.1; // gauche : +cote
    const x = p.x + mx * avant + fz * cote, z = p.z + mz * avant - fx * cote;
    out.pieds[i].set(x, sol(x, z) + M.cheville + 0.075 * a * Math.max(0, Math.cos(s)), z);
  }
  out.bob = -0.025 * a * Math.sin(phase) ** 2;
  out.phase = phase;
  out.ampleur = a;
  return out;
}

export function creerPersonnage({ nom = 'personnage', couleurs = {} } = {}) {
  const C = {
    combinaison: 0x24314d, bandes: 0xd7db73, casque: 0xf1c21b, peau: 0xc99876, gants: 0xd2a03a,
    bottes: 0x17191b, semelle: 0x3a3d40, coquilles: 0xc4302b, lunettes: 0x1d2a30, ...couleurs,
  };
  const mat = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const mC = mat(C.combinaison, 0.9), mK = mat(C.casque, 0.38), mP = mat(C.peau, 0.62), mG = mat(C.gants, 0.75);
  const mBo = mat(C.bottes, 0.5), mS = mat(C.semelle, 0.85), mCo = mat(C.coquilles, 0.5);
  const mL = new THREE.MeshStandardMaterial({ color: C.lunettes, roughness: 0.12, metalness: 0.4, side: THREE.DoubleSide });
  // bandes réfléchissantes : un peu d'émission pour qu'elles ressortent dans la pénombre de la galerie
  const mB = new THREE.MeshStandardMaterial({ color: C.bandes, roughness: 0.3, metalness: 0.35, emissive: 0x3c3c1c });
  const mLampe = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff1c0, emissiveIntensity: 2.2 });
  const objet = new THREE.Group();
  objet.name = nom;

  const piece = (geo, m, ombre = true) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = ombre;
    return o;
  };
  const groupe = () => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    objet.add(g);
    return g;
  };
  const bande = (r, y) => {
    const b = piece(new THREE.CylinderGeometry(r, r, 0.035, 16, 1, true), mB, false);
    b.position.y = y;
    return b;
  };
  /** Segment : capsule de rayon r de y = 0 (articulation de départ) à y = L, bandes réfléchissantes aux fractions données. */
  function segment(r, L, m, bandes = []) {
    const g = groupe();
    g.add(piece(new THREE.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 4, 12).translate(0, L / 2, 0), m));
    for (const k of bandes) g.add(bande(r * 1.07, k * L));
    return g;
  }

  // tronc (aplati), bassin, cou, tête
  const torse = groupe();
  const corps = piece(new THREE.CapsuleGeometry(0.14, M.dos - 0.28, 6, 16).translate(0, M.dos / 2, 0), mC);
  corps.scale.set(1.3, 1, 0.78);
  corps.add(bande(0.147, 0.2 * M.dos), bande(0.147, 0.7 * M.dos));
  torse.add(corps);
  const bassin = groupe();
  bassin.add(piece(new THREE.SphereGeometry(0.15, 16, 10).scale(1.18, 0.8, 0.84), mC));
  const cou = segment(0.05, M.cou + 0.02, mP);
  const tete = groupe();
  tete.add(piece(new THREE.SphereGeometry(M.tete, 18, 12).scale(0.95, 1.08, 1), mP));
  // casque de sécurité : calotte, bord plus long à l'avant, nervure, lampe frontale, coquilles antibruit
  const calotte = piece(new THREE.SphereGeometry(0.128, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mK);
  calotte.scale.set(1, 0.95, 1.12);
  calotte.position.y = 0.035;
  const bord = piece(new THREE.CylinderGeometry(0.14, 0.152, 0.014, 24), mK);
  bord.scale.set(1, 1, 1.16);
  bord.position.set(0, 0.035, 0.014);
  const nervure = piece(new THREE.BoxGeometry(0.022, 0.014, 0.25), mK);
  nervure.position.y = 0.152;
  const boitier = piece(new THREE.CylinderGeometry(0.026, 0.03, 0.032, 14).rotateX(Math.PI / 2), mat(0x2a2c2f, 0.5));
  boitier.position.set(0, 0.085, 0.142);
  const verre = piece(new THREE.CircleGeometry(0.021, 14), mLampe, false);
  verre.position.set(0, 0.085, 0.1585);
  tete.add(calotte, bord, nervure, boitier, verre);
  for (const s of [-1, 1]) {
    const coquille = piece(new THREE.CylinderGeometry(0.047, 0.047, 0.036, 16).rotateZ(Math.PI / 2), mCo);
    coquille.position.set(s * 0.118, -0.012, 0);
    const branche = piece(new THREE.BoxGeometry(0.008, 0.075, 0.02), mat(0x2a2c2f, 0.5));
    branche.position.set(s * 0.13, 0.03, 0);
    tete.add(coquille, branche);
  }
  // lunettes de sécurité : arc teinté devant les yeux
  const lunettes = piece(new THREE.CylinderGeometry(0.104, 0.104, 0.04, 16, 1, true, -0.85, 1.7), mL, false);
  lunettes.position.y = -0.002;
  tete.add(lunettes);

  // bras, mains (gants), jambes, pieds (bottes)
  const bras = [0, 1].map(() => segment(0.052, M.bras, mC));
  const avantBras = [0, 1].map(() => segment(0.045, M.avantBras, mC, [0.62]));
  const mains = [0, 1].map(() => {
    const g = groupe();
    g.add(piece(new THREE.CylinderGeometry(0.048, 0.044, 0.05, 12).translate(0, -0.005, 0), mG)); // manchette
    g.add(piece(new THREE.CapsuleGeometry(0.036, M.main - 0.05, 4, 10).scale(1.2, 1, 0.75).translate(0, M.main / 2 + 0.01, 0), mG));
    return g;
  });
  const cuisses = [0, 1].map(() => segment(0.08, M.cuisse, mC));
  const jambes = [0, 1].map(() => {
    const g = segment(0.062, M.jambe, mC, [0.3, 0.45]);
    const tige = piece(new THREE.CylinderGeometry(0.069, 0.066, 0.2, 14), mBo); // tige de la botte
    tige.position.y = M.jambe - 0.1;
    g.add(tige);
    return g;
  });
  const pieds = [0, 1].map(() => {
    const g = groupe();
    const botte = piece(new THREE.CapsuleGeometry(0.05, 0.16, 4, 10).rotateX(Math.PI / 2).scale(1.1, 0.85, 1), mBo);
    botte.position.set(0, -0.04, 0.05);
    const semelle = piece(new THREE.BoxGeometry(0.105, 0.02, 0.29), mS);
    semelle.position.set(0, -0.075, 0.05);
    g.add(botte, semelle);
    return g;
  });

  // articulations (repère du parent)
  const V = () => new THREE.Vector3();
  const J = {
    bassin: V(), base: V(), cou: V(), tete: V(),
    hanche: [V(), V()], genou: [V(), V()], cheville: [V(), V()],
    epaule: [V(), V()], coude: [V(), V()], poignet: [V(), V()], doigts: [V(), V()],
  };
  const f = V(), g = V(), fT = V(), gT = V(), uT = V(), avT = V(), milieu = V(), pole = V(), regard = V();

  /** Place un segment : son axe y de a vers b, son axe z le plus près possible de ref. */
  function placer(s, a, b, ref) {
    _y.subVectors(b, a).normalize();
    _z.copy(ref).addScaledVector(_y, -ref.dot(_y));
    if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).addScaledVector(_y, -_y.z);
    _z.normalize();
    _x.crossVectors(_y, _z);
    s.matrix.makeBasis(_x, _y, _z).setPosition(a);
    s.matrixWorldNeedsUpdate = true;
  }
  /** Place un groupe avec un repère (avant av, haut presque h) à la position p. */
  function orienter(s, p, av, h) {
    _z.copy(av).normalize();
    _y.copy(h).addScaledVector(_z, -h.dot(_z)).normalize();
    _x.crossVectors(_y, _z);
    s.matrix.makeBasis(_x, _y, _z).setPosition(p);
    s.matrixWorldNeedsUpdate = true;
  }

  /**
   * Pose : e = { pieds: [gauche, droit] (chevilles), cap (rad, direction du bassin et des pieds), bob (m),
   *   mains: [gauche|null, droite|null] (poignets visés), poids: [g, d] (0 → 1, facultatif : part de la cible dans la
   *   pose de chaque main, le reste étant le bras au repos ; pour prendre ou lâcher sans saut), regard: Vector3|null,
   *   balance: { phase, ampleur }|null, souffle: temps (s) pour la respiration, penche: rad (facultatif : le tronc
   *   penché de cet angle au lieu de se pencher de lui-même vers les mains) }.
   */
  function poser(e) {
    f.set(Math.sin(e.cap), 0, Math.cos(e.cap));
    g.set(f.z, 0, -f.x); // gauche
    const [pg, pd] = e.pieds;
    // bassin au-dessus du milieu des pieds, genoux presque tendus, sans étirer une jambe au-delà de sa longueur
    const B = J.bassin;
    B.set((pg.x + pd.x) / 2, 0, (pg.z + pd.z) / 2).addScaledVector(f, 0.015);
    let y = Math.min(pg.y, pd.y) + JAMBE * 0.975 + M.bassin;
    for (let i = 0; i < 2; i++) {
      const p = e.pieds[i], s = i === 0 ? 1 : -1;
      const hx = B.x + g.x * s * M.hanche - p.x, hz = B.z + g.z * s * M.hanche - p.z;
      y = Math.min(y, p.y + Math.sqrt(Math.max(0, (JAMBE * 0.99) ** 2 - hx * hx - hz * hz)) + M.bassin);
    }
    B.y = y + (e.bob || 0);
    // tronc : tourné et penché vers les mains quand elles visent quelque chose
    const poids = e.poids || UN;
    let tourne = 0, penche = 0.04, somme = 0;
    milieu.set(0, 0, 0);
    for (let i = 0; i < 2; i++) if (e.mains[i] && poids[i] > 0) { milieu.addScaledVector(e.mains[i], poids[i]); somme += poids[i]; }
    if (somme > 1e-3) {
      milieu.divideScalar(somme);
      const force = Math.min(1, somme); // une main qui arrive ou qui lâche tourne et penche le tronc en proportion
      _t.subVectors(milieu, B).setY(0);
      const dh = _t.length();
      if (dh > 0.05) {
        const a = Math.atan2(_t.x, _t.z) - e.cap;
        tourne = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.6 * force;
      }
      penche += Math.max(0, Math.min(0.55, (dh - 0.32) * 0.9 + Math.max(0, B.y + 0.35 - milieu.y) * 0.7)) * force;
    }
    if (e.penche !== undefined && e.penche !== null) penche = e.penche;
    const sf = e.souffle ? 0.012 * Math.sin(e.souffle * 1.6) : 0; // respiration
    const ct = e.cap + tourne;
    fT.set(Math.sin(ct), 0, Math.cos(ct));
    gT.set(fT.z, 0, -fT.x);
    uT.copy(HAUT).multiplyScalar(Math.cos(penche + sf)).addScaledVector(fT, Math.sin(penche + sf));
    avT.copy(fT).multiplyScalar(Math.cos(penche + sf)).addScaledVector(HAUT, -Math.sin(penche + sf));
    J.base.copy(B).addScaledVector(HAUT, 0.035);
    J.cou.copy(J.base).addScaledVector(uT, M.dos);
    // jambes : genoux vers l'avant
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      J.hanche[i].copy(B).addScaledVector(g, s * M.hanche).addScaledVector(HAUT, -M.bassin);
      pole.copy(f).addScaledVector(g, s * 0.12);
      ik2(J.hanche[i], e.pieds[i], M.cuisse, M.jambe, pole, J.genou[i], J.cheville[i]);
    }
    // bras : coudes vers le bas, l'arrière et l'extérieur
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      const ep = J.epaule[i].copy(J.cou).addScaledVector(uT, -0.06).addScaledVector(gT, s * M.epaule);
      pole.copy(uT).multiplyScalar(-0.7).addScaledVector(avT, -0.3).addScaledVector(gT, s * 0.55);
      let c = e.mains[i];
      const k = c ? Math.max(0, Math.min(1, poids[i])) : 0;
      if (k < 1) { // bras le long du corps, balancés en marchant (ou en chemin vers la cible)
        const b = e.balance ? -0.17 * e.balance.ampleur * Math.sin(e.balance.phase + i * Math.PI) : 0;
        _w.copy(ep).addScaledVector(HAUT, -(M.bras + M.avantBras - 0.03)).addScaledVector(fT, 0.05 + b).addScaledVector(gT, s * 0.06);
        c = k > 0 ? _w.lerp(c, k) : _w;
      }
      ik2(ep, c, M.bras, M.avantBras, pole, J.coude[i], J.poignet[i]);
      _t.subVectors(J.poignet[i], J.coude[i]).normalize();
      J.doigts[i].copy(J.poignet[i]).addScaledVector(_t, M.main);
    }
    // tête : regarde le point demandé (tourne au plus de 70°, lève ou baisse au plus de 40°)
    J.tete.copy(J.cou).addScaledVector(uT, M.cou + 0.1);
    if (e.regard) {
      regard.subVectors(e.regard, J.tete);
      const r = Math.hypot(regard.x, regard.z);
      let a = Math.atan2(regard.x, regard.z) - ct;
      a = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(a), Math.cos(a))));
      const h = Math.max(-0.7, Math.min(0.7, Math.atan2(regard.y, Math.max(1e-3, r))));
      regard.set(Math.sin(ct + a) * Math.cos(h), Math.sin(h), Math.cos(ct + a) * Math.cos(h));
    } else regard.copy(avT).setY(avT.y * 0.3);

    placer(torse, J.base, J.cou, fT);
    orienter(bassin, B, f, HAUT);
    placer(cou, J.cou, _t.copy(J.cou).addScaledVector(uT, M.cou + 0.02), fT);
    orienter(tete, J.tete, regard, uT);
    for (let i = 0; i < 2; i++) {
      placer(cuisses[i], J.hanche[i], J.genou[i], f);
      placer(jambes[i], J.genou[i], J.cheville[i], f);
      orienter(pieds[i], J.cheville[i], f, HAUT);
      placer(bras[i], J.epaule[i], J.coude[i], avT);
      placer(avantBras[i], J.coude[i], J.poignet[i], avT);
      placer(mains[i], J.poignet[i], J.doigts[i], avT);
    }
  }

  return { objet, poser, articulations: J, mesures: M };
}
