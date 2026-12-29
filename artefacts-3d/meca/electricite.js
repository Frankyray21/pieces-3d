// Alimentation 600 V d'une foreuse électrique : câble à cinq conducteurs, coffret (sectionneur, tore, démarreur, transformateur, relais de
// défaut à la terre) et moteur à champ tournant. Principe d'après le schéma du panneau de la STM-1500 (page P095) ; les couleurs des phases
// sont celles du dessin, pas celles des vrais fils (le rouge et le bleu restent à l'huile), et la disposition dans le coffret est schématique.
// Repère du coffret : X vers la droite, Y vers le haut, Z vers la porte ; 0,62 × 0,82 × 0,26 m. Sur une foreuse, options.lieu donne la place
// du vrai coffret et du vrai moteur (placeElectrique).
import * as THREE from 'three';
import { M, TAU, RAD, groupe, maille, en, boite, barre, tuyau, flux, courbe, teinter, part, borne } from './outils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, emissive, k = 0.45) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, roughness: 0.4 });
export const COULEURS = { phases: ['#ffd23a', '#ff8a1f', '#b98aff'], terre: '#46c56b', controle: '#e8edf2' };
const PH = COULEURS.phases.map((c) => std(c, c)), GRAIN = COULEURS.phases.map((c) => std(c, c, 0.9)), MORT = std(0x4a525b, 0), TERRE = std(COULEURS.terre, COULEURS.terre, 0.3), CONTROLE = std(COULEURS.controle, 0x55606a, 0.3);
const VOYANT = { eteint: std(0x3b434b, 0), vert: std(0x37d067, 0x37d067, 1.1), rouge: std(0xff3a30, 0xff3a30, 1.2) }, ETINCELLE = new THREE.MeshBasicMaterial({ color: 0xff2d1f });
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };

/** Instants de la démonstration (s) : fermer le sectionneur, démarrer, défaut à la terre, coupure, ouvrir et cadenasser. */
const FERME = 5, DEPART = 8.8, PASSE = 13.8, DEFAUT = 20.2, COUPE = 21.5, OUVRE = 26.4, FIN = 31;
const DUREE = { progressif: 4.6, etoile: 4.2, contacteur: 1.2 };

/** Place dans la vue isolée. */
const SEUL = { coffret: { c: V(-0.45, 0.62, 0), X: V(1), Z: V(0, 0, 1), k: 1 }, moteur: { c: V(0.72, 0.36, 0), axe: V(1), R: 0.2, L: 0.42 }, sol: 0.05, fuite: V(-0.5, 0, 0.9) };
/** Cadrages d'une étape (coffret, moteur ou tout) : { cadres, regards }. */
export function visees(lieu = SEUL) {
  const { c, X, Z, k } = lieu.coffret, m = lieu.moteur, coin = (s, y) => c.clone().addScaledVector(X, 0.3 * k * s).setY(c.y + y * k);
  const coffret = new THREE.Box3().setFromPoints([coin(-1, -0.44), coin(1, 0.4)]), moteur = new THREE.Box3().setFromCenterAndSize(m.c, V(...[0, 1, 2].map((i) => (Math.abs(m.axe.getComponent(i)) > 0.5 ? m.L * 1.1 : m.R * 2))));
  const cote = m.axe.y > 0.5 ? Z.clone() : V(-m.axe.z, 0, m.axe.x); if (cote.dot(Z) < 0) cote.negate();
  const face = Z.clone().addScaledVector(X, 0.3).add(V(0, 0.25));
  return { cadres: { coffret, moteur, tout: coffret.clone().union(moteur) }, regards: { coffret: face, moteur: cote.addScaledVector(m.axe, 0.75).add(V(0, 0.45)), tout: face.clone().add(V(0, 0.3)) } };
}

/** Alimentation 600 V. demarreur : 'progressif', 'etoile' (étoile-triangle) ou 'contacteur' ; marche : toujours en route (vue d'ensemble). */
export function alimentation({ P, T }, { demarreur = 'progressif', lieu = null, marche = false, tore: avecTore = lieu?.tore !== false, detail = null }) {
  // detail : { xe, xs } ; le coffret détaillé de coffrets.js prend la place de celui-ci, qui ne garde que le câble et le moteur
  const L = lieu || SEUL;
  const { c, X, Z, k } = L.coffret, base = new THREE.Matrix4().makeBasis(X, V(0, 1), Z).scale(V(k, k, k)).setPosition(c);
  const monde = (x, y, z) => V(x, y, z).applyMatrix4(base), pt = (v) => v.toArray();
  const dans = (...o) => { const g = net(groupe(...o)); g.applyMatrix4(base); return g; }; // pièces du coffret
  const fil = (pts, r, m) => { const t = tuyau(pts, r, m); t.userData.net = true; return t; };
  const grains = (pts, m, r) => { const n = Math.max(4, Math.round(courbe(pts).getLength() / (r * 5))), f = flux(pts, m, { n, r }); f.L = courbe(pts).getLength(); f.userData.net = true; return f; };
  const xe = detail?.xe || [-0.255, -0.21, -0.165], xs = detail?.xs || [0.09, 0.035, -0.02], zf = 0.02, PC = detail ? () => {} : P; // colonne d'arrivée et colonne de départ : l'arceau du haut croise les phases sans les toucher

  // ---- câble d'alimentation : trois phases, terre, contrôle de terre, dans une seule gaine
  const E0 = monde(xe[1], -0.41, zf), dehors = [E0, E0.clone().add(V(0, -0.1 * k, 0))], sol = V(E0.x, L.sol, E0.z), f = L.fuite;
  dehors.push(sol.clone().addScaledVector(f, 0.22).setY(Math.max(L.sol, L.sol + (dehors[1].y - L.sol) * 0.25)), sol.clone().addScaledVector(f, 0.6), sol.clone().addScaledVector(f, 1.35));
  const travers = V(0, 1).cross(f).normalize(), rang = [[-1, 0.4], [0, -0.9], [1, 0.4], [-0.55, -0.45], [0.55, -0.45]], e = 0.0135 * k;
  const brin = (i) => dehors.map((p, j) => pt(j < 2 ? p.clone().addScaledVector(X, rang[i][0] * e).addScaledVector(Z, rang[i][1] * e) : p.clone().addScaledVector(travers, rang[i][0] * e).add(V(0, rang[i][1] * e, 0)))).reverse();
  const A = [], B = [], C = [], fA = [], fB = [], fC = [];
  P("Câble d'alimentation", net(tuyau(dehors.map(pt), 0.034 * k, M.verre)));
  // ---- moteur : ses trois paires de bobines et son rotor
  const suitMoteur = [];
  const { c: mc, axe, R, L: Lm } = L.moteur, mk = R / 0.2, U = V(0, 1).addScaledVector(axe, -axe.y); if (U.lengthSq() < 0.1) U.set(0, 0, 1); U.normalize();
  const mb = new THREE.Matrix4().makeBasis(axe, U, axe.clone().cross(U)).setPosition(mc), auMoteur = (...o) => { const g = net(groupe(...o)); g.applyMatrix4(mb); suitMoteur.push(g); return g; };
  const borne3 = mc.clone().addScaledVector(U, R * 1.12), S0 = monde(xs[1], -0.41, zf), S1 = S0.clone().add(V(0, -0.08 * k, 0));
  for (let i = 0; i < 3; i++) {
    const a = detail ? [...brin(i), pt(monde(xe[i], -0.4, zf - 0.07))] : [...brin(i), pt(monde(xe[i], -0.33, zf)), pt(monde(xe[i], 0.2, zf)), pt(monde(xe[i] + 0.01, 0.345 - i * 0.022, zf)), pt(monde(xs[i] - 0.01, 0.345 - i * 0.022, zf)), pt(monde(xs[i], 0.29, zf))];
    const b = [monde(xs[i], 0.185, zf), monde(xs[i], 0.1, zf), monde(xs[i], 0.02, zf)].map(pt);
    const d = [...(detail ? [monde(xs[i], -0.4, zf - 0.07)] : [monde(xs[i], -0.17, zf), monde(xs[i], -0.32, zf)]), S0.clone().addScaledVector(X, (1 - i) * e), S1.clone().addScaledVector(X, (1 - i) * e), S1.clone().lerp(borne3, 0.5).addScaledVector(axe, (i - 1) * e), borne3.clone().addScaledVector(axe, (i - 1) * 0.02 * mk).addScaledVector(U, 0.05 * mk), borne3.clone().addScaledVector(axe, (i - 1) * 0.02 * mk).addScaledVector(U, -0.02 * mk)].map(pt);
    A.push(fil(a, 0.0078 * k, PH[i])); B.push(fil(b, 0.0078 * k, PH[i])); C.push(fil(d, 0.0078 * k, PH[i]));
    fA.push(grains(a, GRAIN[i], 0.0125 * k)); fB.push(grains(b, GRAIN[i], 0.0125 * k)); fC.push(grains(d, GRAIN[i], 0.0125 * k));
  }
  P('Trois phases : arrivée', ...A, ...fA); PC('Trois phases : coffret', ...B, ...fB); P('Câble du moteur', ...C, ...fC, net(tuyau([S0, S1, S1.clone().lerp(borne3, 0.5), borne3.clone().addScaledVector(U, 0.05 * mk)].map(pt), 0.03 * k, M.verre)));
  const barreTerre = monde(-0.09, -0.365, 0), masse = mc.clone().addScaledVector(U, -R * 0.75).addScaledVector(axe, Lm * 0.42), chemin = [masse, masse.clone().lerp(S1, 0.5).addScaledVector(axe, 0.06 * k), S1.clone().addScaledVector(X, -0.035 * k), monde(-0.03, -0.37, 0), barreTerre], terreIn = [...brin(3), pt(monde(-0.21, -0.35, -0.01)), pt(barreTerre)];
  const gT = grains([...chemin.map(pt), ...[...terreIn].reverse().slice(1)], TERRE, 0.014 * k);
  P('Conducteur de terre', fil(terreIn, 0.0062 * k, TERRE), fil(chemin.map(pt), 0.0062 * k, TERRE), dans(en(boite(0.15, 0.016, 0.02, M.cuivre), -0.09, -0.365, 0)), gT);
  P('Contrôle de terre', fil([...brin(4), pt(monde(-0.15, -0.34, -0.03)), pt(monde(0.2, -0.33, -0.03)), pt(monde(0.215, -0.05, -0.01)), pt(monde(0.215, 0.03, 0))], 0.0038 * k, CONTROLE));

  // ---- coffret
  PC('Coffret', dans(en(boite(0.62, 0.82, 0.006, M.verre), 0, 0, -0.09), ...[[0, 0.41, 0.62, 0.008], [0, -0.41, 0.62, 0.008], [-0.31, 0, 0.008, 0.82], [0.31, 0, 0.008, 0.82]].map(([x, y, w, h]) => en(boite(w, h, 0.012, M.gris), x, y, 0.13)), ...[-1, 1].flatMap((s) => [-1, 1].map((t) => en(boite(0.01, 0.01, 0.22, M.gris), s * 0.305, t * 0.405, 0.02)))));
  const lames = xs.map((x) => { const g = groupe(en(boite(0.014, 0.115, 0.007, M.cuivre), 0, 0.055, 0)); g.position.set(x, 0.182, zf); return g; });
  PC('Sectionneur', dans(...lames, ...xs.flatMap((x) => [en(boite(0.028, 0.026, 0.036, M.noir), x, 0.182, zf - 0.02), en(boite(0.028, 0.03, 0.036, M.noir), x, 0.297, zf - 0.02), en(boite(0.02, 0.016, 0.02, M.cuivre), x, 0.293, zf)]), en(boite(0.15, 0.008, 0.012, M.noir), 0.035, 0.235, zf + 0.022)));
  const poignee = groupe(en(boite(0.026, 0.1, 0.022, M.rouge), 0, 0.03, 0.02), en(maille(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 28).rotateX(Math.PI / 2), M.noir), 0, 0, 0.004)); poignee.position.set(0.215, 0.3, 0.14);
  const cadenas = groupe(en(boite(0.036, 0.03, 0.014, M.jaune), 0, -0.03, 0), maille(new THREE.TorusGeometry(0.013, 0.0034, 10, 24, Math.PI), M.acier)); cadenas.children[1].position.y = -0.014; cadenas.position.set(0.215, 0.235, 0.165);
  PC('Poignée du sectionneur', dans(poignee, en(maille(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 12).rotateX(Math.PI / 2), M.acier), 0.215, 0.3, 0.085))); PC('Cadenas', dans(cadenas));
  const tore = maille(new THREE.TorusGeometry(0.086, 0.013, 14, 48), M.sombre); tore.rotation.x = Math.PI / 2; tore.scale.y = 0.55; tore.position.set(0.035, 0.1, zf);
  const led = maille(new THREE.SphereGeometry(0.011, 14, 10), VOYANT.vert); led.position.set(0.232, 0.085, 0.062);
  if (avecTore) PC('Tore de détection', dans(tore), fil([monde(0.12, 0.1, 0), monde(0.16, 0.095, 0.01), monde(0.19, 0.07, 0.01)].map(pt), 0.0032 * k, CONTROLE)); if (avecTore) PC('Relais de défaut à la terre', dans(en(boite(0.08, 0.1, 0.06, M.noir), 0.232, 0.065, 0.02), led));
  // démarreur : selon la foreuse
  const socle = en(boite(0.2, 0.2, 0.02, M.sombre), 0.035, -0.075, -0.045), contacts = [], puces = [], pont = [], petits = [];
  const dem = [socle, ...[[0.035, 0.027, 0.2, 0.006], [0.035, -0.177, 0.2, 0.006], [-0.065, -0.075, 0.006, 0.21], [0.135, -0.075, 0.006, 0.21]].map(([x, y, w, h]) => en(boite(w, h, 0.09, M.verre), x, y, 0.01))];
  if (demarreur === 'progressif') {
    xs.forEach((x, i) => { for (const s of [-1, 1]) { const p = maille(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 22), PH[i].clone()); p.position.set(x + s * 0.0115, -0.045, zf + s * 0.006); puces.push([p, i, s]); dem.push(p); } dem.push(en(boite(0.036, 0.006, 0.028, M.cuivre), x, -0.028, zf), en(boite(0.036, 0.006, 0.028, M.cuivre), x, -0.062, zf), en(boite(0.007, 0.05, 0.007, M.cuivre), x, -0.003, zf), en(boite(0.007, 0.11, 0.007, M.cuivre), x, -0.118, zf)); const b = en(boite(0.012, 0.075, 0.008, M.cuivre), x, -0.045, zf + 0.06); pont.push(b); });
    PC('Contact de dérivation', dans(...pont, en(boite(0.15, 0.014, 0.018, M.noir), 0.035, -0.045, zf + 0.075)));
  } else {
    xs.forEach((x) => { const b = en(boite(0.02, 0.05, 0.008, M.cuivre), x, -0.055, zf + 0.03); contacts.push(b); dem.push(b, en(boite(0.009, 0.06, 0.009, M.cuivre), x, -0.004, zf), en(boite(0.009, 0.08, 0.009, M.cuivre), x, -0.132, zf)); });
    if (demarreur === 'etoile') for (const y of [-0.235, -0.285]) { const g = groupe(en(boite(0.13, 0.036, 0.03, M.noir), 0, 0, -0.012), ...[-0.04, 0, 0.04].map((x) => en(boite(0.02, 0.02, 0.008, M.cuivre), x, 0, 0.03))); g.position.set(-0.12, y, 0.01); petits.push(g); }
    if (petits.length) { PC('Contacteur étoile', dans(petits[0])); PC('Contacteur triangle', dans(petits[1])); }
  }
  PC('Démarreur', dans(...dem));
  const chauffe = en(boite(0.05, 0.02, 0.006, VOYANT.eteint), 0.035, -0.222, 0.048); if (!avecTore) PC('Relais de surcharge', dans(en(boite(0.15, 0.06, 0.07, M.noir), 0.035, -0.222, 0.01), chauffe));
  PC('Transformateur', dans(en(boite(0.1, 0.018, 0.03, M.sombre), 0.232, -0.135, 0), en(boite(0.1, 0.018, 0.03, M.sombre), 0.232, -0.235, 0), ...[-1, 1].flatMap((s) => [en(boite(0.02, 0.09, 0.03, M.sombre), 0.232 + s * 0.04, -0.185, 0), en(barre(-0.032, 0.032, s < 0 ? 0.025 : 0.018, M.cuivre), 0.232 + s * 0.04, -0.185, 0)].map((o, i) => { if (i) o.rotation.z = Math.PI / 2; return o; }))),
    ...[0, 2].map((i, j) => fil([monde(xs[i], 0.155, zf), monde(0.155 + j * 0.012, 0.15 - j * 0.02, -0.03), monde(0.165 + j * 0.012, -0.1, -0.03), monde(0.192, -0.14 - j * 0.09, 0)].map(pt), 0.003 * k, PH[i])));
  const vert = en(maille(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 24).rotateX(Math.PI / 2), VOYANT.eteint), 0.185, 0.19, 0.14), rouge = en(maille(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 24).rotateX(Math.PI / 2), VOYANT.eteint), 0.255, 0.19, 0.14), marcheB = en(maille(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 24).rotateX(Math.PI / 2), M.ressort), 0.185, 0.145, 0.142), arret = en(maille(new THREE.CylinderGeometry(0.019, 0.013, 0.022, 24).rotateX(Math.PI / 2), M.rouge), 0.255, 0.145, 0.144);
  PC('Boutons et voyants', dans(vert, rouge, marcheB, arret));

  // ---- moteur
  const bob = [], rotor = groupe(), fleche = groupe();
  const paires = Array.from({ length: 6 }, (_, i) => { // une bobine tous les 60° : deux par phase, face à face
    const m = std(COULEURS.phases[i % 3], COULEURS.phases[i % 3], 0), b = groupe(...[-1, 1].map((s) => en(boite(Lm * 0.62, 0.03 * mk, 0.026 * mk, m), 0, 0, s * R * 0.3)), ...[-1, 1].map((s) => en(boite(0.034 * mk, 0.034 * mk, R * 0.72, m), s * Lm * 0.32, 0, 0)), en(boite(Lm * 0.5, 0.012 * mk, R * 0.4, M.sombre), 0, -0.004 * mk, 0)), g = groupe(b);
    b.position.y = R * 0.8; g.rotation.x = i * 60 * RAD; bob.push([m, i % 3, i % 2 ? -1 : 1]);
    return g;
  });
  if (!marche) {
    P('Bobines du moteur', auMoteur(...paires));
    rotor.add(barre(-Lm * 0.36, Lm * 0.36, R * 0.52, M.sombre), barre(-Lm * 0.62, Lm * 0.62, R * 0.12, M.acier)); for (let i = 0; i < 16; i++) { const g = groupe(en(boite(Lm * 0.72, 0.012 * mk, 0.018 * mk, i % 8 ? M.acier : M.jaune), 0, R * 0.53, 0)); g.rotation.x = (i / 16) * TAU; rotor.add(g); }
    P('Rotor', auMoteur(rotor)); P('Carcasse du moteur', auMoteur(...[-1, 1].map((s) => en(maille(new THREE.TorusGeometry(R, 0.012 * mk, 10, 48).rotateY(Math.PI / 2), M.gris), s * Lm * 0.42, 0, 0)), maille(new THREE.CylinderGeometry(R, R, Lm * 0.84, 48, 1, true).rotateZ(Math.PI / 2), M.verre)));
    fleche.add(en(maille(new THREE.ConeGeometry(0.05 * mk, 0.09 * mk, 20), GRAIN[0]), Lm * 0.52, R * 0.72, 0), en(maille(new THREE.CylinderGeometry(0.016 * mk, 0.016 * mk, R * 0.8, 12), GRAIN[0]), Lm * 0.52, R * 0.34, 0)); P('Champ tournant', auMoteur(fleche));
  }
  const duMoteur = marche || !lieu ? [] : [...suitMoteur]; // sur la foreuse, le moteur est derrière le coffret : il ne se montre qu'à son tour
  const eclat = maille(new THREE.OctahedronGeometry(0.06 * mk, 0), ETINCELLE); eclat.position.copy(mc).addScaledVector(U, R * 1.02).addScaledVector(axe, -Lm * 0.45); eclat.userData.net = true; if (!marche) P('Défaut à la terre', groupe(eclat));

  // ---- mouvement
  const dur = DUREE[demarreur], elan = (t) => (t < DEPART ? 0 : t < COUPE ? borne(1 - (1 - borne((t - DEPART) / dur)) ** (demarreur === 'progressif' ? 1.6 : 2.4)) : Math.exp(-(t - COUPE) / 1.3));
  const PAS = 0.05, table = [0]; for (let t = 0; t < FIN; t += PAS) table.push(table.at(-1) + elan(t) * PAS);
  const angle = (t) => { const i = Math.min(table.length - 2, Math.floor(t / PAS)); return table[i] + (table[i + 1] - table[i]) * (t / PAS - i); };
  T((t0) => {
    const t = marche ? 16 : t0 % FIN, onde = t0 * TAU * 0.75, sect = part(t, FERME - 0.6, FERME) - part(t, OUVRE - 0.6, OUVRE), lie = sect > 0.97, tourne = lie && t > DEPART && t < COUPE, w = elan(t);
    lames.forEach((g) => { g.rotation.x = (1 - sect) * 62 * RAD; }); poignee.rotation.z = (sect - 1) * 90 * RAD;
    cadenas.visible = t > OUVRE + 0.7 || t < 0.2;
    B.forEach((o, i) => teinter(o, lie ? PH[i] : MORT)); C.forEach((o, i) => teinter(o, tourne ? PH[i] : MORT));
    const I = !tourne ? 0 : demarreur === 'progressif' ? 0.45 + 0.55 * w : 1.5 - 0.7 * w; // le démarrage direct appelle bien plus de courant
    [fA, fB, fC].forEach((l) => l.forEach((q, i) => { q.visible = tourne; if (tourne) q.avancer(((0.05 * k * I) / q.L) * Math.sin(onde - (i * TAU) / 3)); }));
    const derive = t > PASSE && t < COUPE; pont.forEach((b) => { b.position.z = zf + (derive && lie ? 0.018 : 0.06); });
    puces.forEach(([p, i, s]) => { const s0 = Math.sin(onde - (i * TAU) / 3) * s; p.material.emissiveIntensity = tourne && !derive ? borne(s0 * 1.6) * (0.4 + 0.8 * w) : 0.03; });
    contacts.forEach((b) => { b.position.z = zf + (tourne ? 0.004 : 0.03); });
    petits.forEach((g, j) => { const clos = tourne && (j ? t > PASSE - 0.6 : t < PASSE - 0.8); g.children.slice(1).forEach((b) => { b.position.z = clos ? 0.008 : 0.03; }); });
    const faute = t > DEFAUT && t < COUPE, vue = t > COUPE && t < OUVRE; gT.visible = faute && avecTore; if (faute) gT.avancer(((t - DEFAUT) * 1.4 * k) / gT.L);
    teinter(chauffe, faute || vue ? VOYANT.rouge : VOYANT.eteint); eclat.visible = avecTore && (faute || vue); eclat.scale.setScalar(faute ? 0.8 + 0.5 * Math.abs(Math.sin(t0 * 23)) : 0.7); if (faute) eclat.rotation.x = t0 * 9; // le fil reste abîmé après la coupure
    teinter(led, vue ? VOYANT.rouge : lie ? VOYANT.vert : VOYANT.eteint); teinter(vert, lie ? VOYANT.vert : VOYANT.eteint); teinter(rouge, vue ? VOYANT.rouge : VOYANT.eteint);
    marcheB.position.z = 0.142 - 0.007 * (part(t, DEPART - 0.35, DEPART - 0.1) - part(t, DEPART + 0.2, DEPART + 0.5));
    if (marche) return;
    for (const o of duMoteur) o.visible = t > 14.9 && t < 25.3;
    bob.forEach(([m, i, s]) => { m.emissiveIntensity = tourne ? 0.08 + borne(Math.sin(onde - (i * TAU) / 3) * s) * 1.1 : 0; });
    fleche.visible = tourne; fleche.rotation.x = Math.PI / 2 - onde; rotor.rotation.x = -angle(t) * TAU * 0.72; // le rotor suit le champ, un peu moins vite
  });
}
alimentation.vue = [0.35, 0.3, 1];

/** module : ensemble posé de biais sur le chantier ; face et axe sont alors les siens.
 *  Coffret 600 V et moteur électrique de chaque foreuse : repères sur la vue d'ensemble, sens de la porte, axe et part du moteur (le reste : pompes). */
export const ELECTRIQUES = {
  'stm-1500': { module: '2', coffret: '2>30', face: [0, 0, -1], moteur: '2>29>17', axe: [1, 0, 0], demarreur: 'progressif' },
  'dr1500-u': { module: '2', coffret: '2>3', face: [0, 0, -1], moteur: '2>10', axe: [1, 0, 0], demarreur: 'contacteur' },
  'dr600-mu': { coffret: 'A>8', face: [-1, 0, 0], moteur: 'A>3', axe: [1, 0, 0], demarreur: 'progressif' },
  'lp12-4845': { coffret: '9', face: [0, 0, -1], moteur: '6', axe: [0, 0, 1], tranche: [0, 0.52], demarreur: 'progressif' },
  'cubex-mri-5200': { coffret: '3>18', face: [-1, 0, 0], moteur: '4>F10>5', axe: [0, 0, 1], demarreur: 'contacteur', tore: false },
  'cubex-mri-6200': { coffret: '6', face: [-1, 0, 0], moteur: 'F10', axe: [0, 0, 1], tranche: [0, 0.58], demarreur: 'contacteur' },
  'epiroc-diamec-u6': { coffret: '3>A', face: [1, 0, 0], moteur: '3>B', axe: [1, 0, 0], k: 0.7, demarreur: 'contacteur' },
  du311: { coffret: '4>18>5', face: [-1, 0, 0], moteur: '4>9>4', axe: [0, 1, 0], demarreur: 'etoile', tore: false },
  'du311-std': { boite: [[-4.1, 1.02, -0.36], [-3.8, 1.92, 0.36]], face: [-1, 0, 0], moteur: '11>9>4', axe: [1, 0, 0], demarreur: 'etoile', tore: false },
};
/** Place de l'alimentation sur le modèle de la foreuse ; trouver : celui de placer.js. */
export function placeElectrique(root, id, trouver) {
  const q = ELECTRIQUES[id]; if (!q) return null;
  const module = q.module && trouver(root, q.module)[0], tour = module ? module.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(), droit = new THREE.Matrix4().makeRotationFromQuaternion(tour.clone().invert()), v = V(), m4 = new THREE.Matrix4();
  const boiteDe = (l) => { // dans les axes du module
    const b = new THREE.Box3(); if (!module) { for (const o of l) b.expandByObject(o, true); return b; }
    for (const o of l) o.traverse((e) => { if (!e.isMesh || e.userData.isEdges || e.isInstancedMesh) return; m4.multiplyMatrices(droit, e.matrixWorld); const p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m4)); });
    return b;
  };
  const bc = q.boite ? new THREE.Box3(V(...q.boite[0]), V(...q.boite[1])) : boiteDe(trouver(root, q.coffret)), bm = boiteDe(trouver(root, q.moteur).slice(0, 1));
  if (bc.isEmpty() || bm.isEmpty()) throw new Error(`Alimentation 600 V : pièce introuvable sur ${id}`);
  const Z = V(...q.face), X = V(0, 1).cross(Z), t = bc.getSize(V()), c = bc.getCenter(V()), large = Math.abs(t.dot(X)), k = q.k || Math.min(large / 0.62, t.y / 0.82) * 0.94;
  c.addScaledVector(Z, Math.abs(t.dot(Z)) / 2 - 0.13 * k);
  const axe = V(...q.axe), tm = bm.getSize(V()), i = q.axe.indexOf(1), [a, b] = q.tranche || [0, 1], cm = bm.getCenter(V()), Lm = tm.getComponent(i) * (b - a); cm.setComponent(i, bm.min.getComponent(i) + tm.getComponent(i) * ((a + b) / 2));
  const R = Math.min(...[0, 1, 2].filter((j) => j !== i).map((j) => tm.getComponent(j))) * 0.42;
  const fuite = V(...(q.fuite || q.face)); for (const o of [c, X, Z, cm, axe, fuite]) o.applyQuaternion(tour);
  return { coffret: { c, X, Z, k }, moteur: { c: cm, axe, R, L: Lm * 0.7 }, sol: 0.05, fuite, demarreur: q.demarreur, tore: q.tore };
}
