// Circuit de commande d'une foreuse électrique, d'après son vrai schéma (schemas.js) : chaque composant du coffret, sa porte levée au-dessus,
// les fils colorés par circuit et les appareils posés sur la foreuse. Un fil ne s'éclaire que quand le schéma le met sous tension.
// Repère du coffret : celui d'electricite.js (X à droite, Y en haut, Z vers la porte), en centimètres depuis le centre ; la platine est à Z = -8,5.
// Les formes sont celles des séries nommées aux manuels, sans marque ; le tracé des fils dans les goulottes et les cotes du coffret sont supposés.
import * as THREE from 'three';
import { borne, groupe, part } from './outils.js';
import { APPAREILS, COULEURS, FIL, MOBILES, TEINTES as T, allumer, barreTerre, cable, cableur, caisson, goulottes, lot, peintures, plaquePoignee, planche, porte, pulser, rail, reserve } from './electricite.js';
import { SCHEMAS, piece } from './schemas.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ZP = -8.5, PORTE = 8.5; // platine ; face de la porte levée, devant la platine
/** Couleur de chaque circuit : loin du rouge et du bleu, gardés pour l'huile. */
export const CIRCUITS = { terre: ['#e8edf2', 'Contrôle de terre'], 600: ['#ffd23a', '600 V'], 120: ['#ff7ab8', '120 V'], depart: ['#ff9d3c', 'Chaîne de démarrage'], 24: ['#2fd3c0', '24 V ou 12 V continu'], sortie: ['#b6f03c', 'Sorties vers les appareils'], can: ['#c9a6ff', 'Réseau CAN'], mesure: ['#9fb4c8', 'Mesures'] };
const teinte = (c) => [new THREE.Color(c).getHex(), 0], ENCRE = Object.fromEntries(Object.entries(CIRCUITS).map(([k, [c]]) => [k, teinte(c)])); ENCRE.phases = teinte(COULEURS.phases[1]); ENCRE.force = ENCRE.phases; ENCRE.vert = teinte(COULEURS.terre);
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };

// ---------------------------------------------------------------- horloge du circuit
/** Instants (s). Avant reprise, la foreuse tourne ; puis on repart de zéro. Avec un bouton de contrôle de terre : fermer le disjoncteur, tenir le bouton,
 *  la mine donne la tension, le relais tient, lâcher. Sans bouton : la boucle est déjà fermée, la mine donne la tension, puis on ferme. */
export const TEMPS = { reprise: 4, ferme: 4.8, appuie: 6, mine: 7.1, tient: 8, lache: 8.8, boucle: 4.4, mineSeule: 6.4, fermeSeul: 9.8, depart: 15, compresseur: 16.8, sorties: 22, defaut: 27.8, coupe: 28.9, rearme: 32, repart: 32.7, urgence: 35, fin: 40 };
const SEUILS = [4, 9.4, 14, 21.2, 27.3, 33.85], etape = (t) => { const i = SEUILS.findIndex((s) => t < s); return i < 0 ? 6 : i; };
/** État du circuit à l'instant t : ce qui est sous tension, collé ou allumé. À l'arrêt d'urgence, le contact s'ouvre d'abord ; la mine coupe un instant après. */
export function etat(t0, s) {
  const Q = TEMPS, t = t0 < Q.reprise ? 21.1 : t0, urgence = t > Q.urgence, b = s.bouton, ferme = b ? Q.ferme : Q.fermeSeul, mine = b ? Q.mine : Q.mineSeule, disj = t > ferme;
  const gc = t > (b ? Q.appuie + 0.15 : Q.boucle) && t < Q.urgence + (s.corde ? 0.5 : 0), v0 = t > mine && t < Q.urgence + (s.corde ? 1.3 : 0.45), v600 = v0 && disj, la = Math.max(mine, ferme) + 0.5, v120 = v600 && t > la, dc = v120 && t > la + 0.5, sur = dc && !urgence, fauteR = v120 && t > Q.coupe && t < Q.rearme;
  const depuis = !sur || fauteR ? -1 : t > Q.repart ? t - Q.repart : t > Q.depart && t < Q.coupe ? t - Q.depart : -1, run = depuis > 0.15, dC = s.deux && sur && t > Q.compresseur ? t - Q.compresseur : -1, runC = dC > 0.15;
  return { toujours: true, jamais: false, v0, disj, gc, v600, v120, dc, dc2: dc, sur, autor: sur, pretA: sur && !fauteR, pret: v120 && !fauteR, fauteR, au: urgence && !s.corde, chute: dc && urgence, tire: urgence && !!s.corde, run, runC, repos: dc && !run, tient: b && v120 && t > Q.tient && !urgence,
    gcb: b && t > Q.appuie && t < Q.lache, dep: (t > Q.depart - 0.15 && t < Q.depart + 0.6) || (t > Q.repart - 0.15 && t < Q.repart + 0.6), depC: s.deux && t > Q.compresseur - 0.15 && t < Q.compresseur + 0.6, reset: t > Q.rearme - 0.1 && t < Q.rearme + 0.45,
    etoile: run && depuis < 2.1, triangle: run && depuis > 2.4, etoileC: runC && dC < 2.1, triangleC: runC && dC > 2.4, six: run && (depuis < 2.1 || depuis > 2.4), sixC: runC && (dC < 2.1 || dC > 2.4),
    faute: t > Q.defaut && t < Q.coupe, ordre: sur && !fauteR && ((t > Q.sorties && t < Q.sorties + 2.1) || (t > Q.sorties + 2.9 && t < Q.sorties + 4.9)) };
}

// ---------------------------------------------------------------- appareils : deux formes quand une pièce bouge (repos, travail), une seule maille à la fois
const BOUGE = {
  rel: (L, on) => L.pose(0, 0.6, 4.5, on ? 0 : 16, 0, 0, () => MOBILES.armature(L)), cont: (L, on) => L.pose(0, 0, on ? 7.35 : 8.1, 0, 0, 0, () => MOBILES.nez(L)),
  pb: (L, on, o) => L.pose(0, 0, on ? 0.1 : 0.6, 0, 0, 0, () => MOBILES.poussoir(L, o)), au: (L, on) => L.pose(0, 0, on ? -1.3 : 0, 0, 0, 0, () => MOBILES.champignon(L)), auc: (L, on) => L.pose(0, 0, on ? 4.1 : 5.4, 0, 0, 0, () => MOBILES.champignon(L)),
  corde: (L, on) => L.fil(on ? [[5, 1.9, 2.2], [9, -1.4, 2.6], [13, 1.9, 2.2]] : [[5, 1.9, 2.2], [13, 1.9, 2.2]], 0.24, T.rouge, { n: 8, pli: 0.5 }), // une corde tirée plie
  valve: (L, on) => L.pose(on ? 1.3 : 0, 0, 0, 0, 0, 0, () => MOBILES.tiroir(L)),
};
const reglages = (o = {}) => ({ ...o, ...(typeof o.t === 'string' ? { t: T[o.t] } : {}) });
/** Trace un appareil et son étiquette ; rend { o : la maille, formes : [repos, travail] ou null, tiede : couleurs froide et chaude d'un moteur, q : ce que rend l'appareil }. */
function tracer(type, rep, opt, c, mat) {
  const o = reglages(opt), faire = (on) => { const L = lot(), q = APPAREILS[type](L, type === 'moteur' ? { chaud: on } : o); BOUGE[type]?.(L, on, o); L.etiquette(c.case(rep), ...q.et); return [L.fini(mat), q]; }, [m, q] = faire(false);
  if (type === 'moteur') { const c0 = m.geometry.attributes.color; return { o: m, q, formes: null, tiede: [c0, c0.array.slice(), faire(true)[0].geometry.attributes.color.array] }; }
  return { o: m, q, formes: BOUGE[type] ? [m.geometry, faire(true)[0].geometry] : null };
}
const tailles = new Map(), taille = (type, opt) => { const k = type + JSON.stringify(opt || {}); if (!tailles.has(k)) tailles.set(k, APPAREILS[type](lot(), reglages(opt))); return tailles.get(k); };

// ---------------------------------------------------------------- places
const SEUL = (s) => { const [l, h] = s.taille, k = Math.min((l > 100 ? 92 : 62) / l, 82 / h); return { coffret: { c: V(-0.15 - l * k * 0.005, 0.15 + h * k * 0.005, 0), X: V(1), Z: V(0, 0, 1), k } }; }; // posé à gauche, le bas à 15 cm du sol
const seulChamp = (champ) => { // appareils rangés à droite du coffret, les moteurs en bas
  const mot = champ.filter((c) => c[1] === 'moteur'), autres = champ.filter((c) => c[1] !== 'moteur'), p = new Map();
  autres.forEach((c, i) => p.set(c[0], V(0.16 + (i % 3) * 0.235, 1.1 - Math.floor(i / 3) * 0.2, 0))); mot.forEach((c, i) => p.set(c[0], V(0.29 + i * 0.42, 0.14, 0))); return p;
};
/** Appareils du schéma sur le modèle de la foreuse : { repère: point }, au centre de la vraie pièce. */
export function placeChamp(root, id, trouver) {
  const p = new Map(), b = new THREE.Box3();
  for (const [rep, , ref] of SCHEMAS[id]?.champ || []) { const o = ref && trouver(root, ref)[0]; if (o && !b.setFromObject(o).isEmpty()) p.set(rep, b.getCenter(V())); }
  return p;
}
/** Cadrages : e1 à e7, une par étape (ce dont elle parle) ; coffret, porte, bas, tout, champ. */
export function viseesCommande(lieu, id) {
  const s = SCHEMAS[id], seul = !lieu, L = (lieu || SEUL(s)).coffret, { X, Z } = L, c = L.cd || L.c, k = (L.cd ? L.kd : L.k) * 0.01, [l, h] = s.taille, haut = s.porteH[0] + s.porteH[1];
  const en = (x, y, z) => c.clone().addScaledVector(X, x * k).addScaledVector(Z, z * k).setY(c.y + y * k), de = (x0, y0, x1, y1, z0 = ZP, z1 = 3) => new THREE.Box3().setFromPoints([en(x0, y0, z0), en(x1, y1, z1)]);
  const champ = seul ? seulChamp(s.champ) : lieu.champ, ou = new Map([...s.comp, ...s.porte].map((q) => [q[0], q])), coffret = de(-l / 2, -h / 2, l / 2, haut), tout = coffret.clone(), pres = (p) => seul || p.distanceTo(c) < 7;
  for (const p of champ.values()) if (pres(p)) tout.expandByPoint(p); const serrer = (b) => { if (seul) return b; const m = b.getCenter(V()), t = b.getSize(V()); return b.setFromCenterAndSize(m, t.multiplyScalar(t.length() > 5.5 ? 0.88 : 0.7)); }; if (seul) tout.expandByVector(tout.getSize(V()).multiplyScalar(-0.05)); else serrer(tout).union(coffret);
  const face = Z.clone().addScaledVector(X, 0.16).add(V(0, 0.12)), large = seul ? face.clone() : face.clone().addScaledVector(X, 0.4).add(V(0, 0.4)), cadres = { coffret, porte: de(-l / 2, s.porteH[0], l / 2, haut), bas: de(-l / 2, -h / 2, l / 2, 0), tout, champ: seul ? new THREE.Box3(V(0.04, 0.02, -0.02), V(0.75, 1.2, 0.08)) : tout }, regards = { coffret: face, porte: face, bas: face, tout: large, champ: large };
  for (let i = 0; i < 7; i++) { // le milieu des composants nommés, avec leur taille
    const v = s.vues[i], noms = v && (v.cadre || v.c), b = new THREE.Box3(); let loin = false;
    for (const n of noms || []) { const q = ou.get(n); if (q) { const t = taille(q[1], q[7]), x = t.w / 2 + 1, y = t.h / 2 + 1; b.union(de(q[2] - x, q[3] - y, q[2] + x, q[3] + y)); } else if (champ.has(n) && pres(champ.get(n))) { loin = true; const p = champ.get(n); b.expandByPoint(p.clone().subScalar(seul ? 0.1 : 0.15)).expandByPoint(p.clone().addScalar(seul ? 0.1 : 0.15)); } else if (!champ.has(n) && !s.champ.some((a) => a[0] === n)) throw new Error(`${id} : ${n} n'est pas au schéma`); }
    cadres[`e${i + 1}`] = b.isEmpty() ? (seul ? tout : coffret) : loin && !seul ? serrer(b) : b; regards[`e${i + 1}`] = loin ? large : i % 2 ? face.clone().addScaledVector(X, -0.34) : face;
  }
  return { cadres, regards };
}

// ---------------------------------------------------------------- le circuit
/** id : foreuse ; lieu : place du vrai coffret, avec lieu.champ ; marche : toujours en route, pour la vue d'ensemble (câble et moteur : alimentation()). */
export function commande({ P, T: bouger }, { id = 'stm-1500', lieu = null, marche = false }) {
  const s = SCHEMAS[id], L0 = (lieu || SEUL(s)).coffret, { X, Z } = L0, centre = L0.cd || L0.c, k = L0.cd ? L0.kd : L0.k, [l, h] = s.taille, [by, bh] = s.porteH, yp = by + bh / 2;
  const base = new THREE.Matrix4().makeBasis(X, V(0, 1), Z).scale(V(k, k, k)).setPosition(centre), dans = (...o) => { const g = groupe(...o); g.applyMatrix4(base); return net(g); }, monde = (x, y, z) => V(x * 0.01, y * 0.01, (ZP + z) * 0.01).applyMatrix4(base);
  const poser = (o, x, y, z = 0) => { o.position.set(x * 0.01, y * 0.01, (ZP + z) * 0.01); return o; }, champ = lieu ? lieu.champ : seulChamp(s.champ);
  const c = planche([...s.porte, ...s.comp, ...s.champ].map((q) => q[0])), peint = peintures(c.map), pieces = [], lignes = new Map(), poses = new Map(Object.entries(s.poses || {}));
  // circuit|condition → lot, dans le repère du coffret (cm) ou dans celui de la foreuse (m)
  const ligne = (ou, cir, cond) => { const n = `${ou}|${cir}|${cond}`; if (!lignes.has(n)) lignes.set(n, { L: lot(ou === 'c' ? 0.01 : 1), ou, cir, cond }); return lignes.get(n).L; };

  // ---- tôle, porte, goulottes, rails, barre de terre
  const gros = [s.entree, s.sortie, s.sortieC].filter((x) => x != null).map((x) => [x, s.rg || 2.1]), exits = [...new Set(s.champ.map((q) => q[7]?.de).filter((x) => x != null))], glandes = [...gros, ...exits.map((x) => [x, s.presse[1]]), s.presse]; // presse-étoupes du bas
  P('Coffret', dans(...caisson(l, h, { murs: { g: 14, d: 3, h: 0.1, b: 14 }, glandes, plein: 14 }).map((o) => poser(o, 0, 0))));
  P('Porte du coffret', dans(...porte(l, bh, { battants: s.battants || 1, fond: -PORTE, dessus: (L) => { if (s.poignee) L.pose(s.poignee[0], s.poignee[1] - yp, 0, 0, 0, 0, () => plaquePoignee(L)); for (const [type, x, y, o] of s.decorPorte || []) L.pose(x, y - yp, 0, 0, 0, 0, () => APPAREILS[type](L, reglages(o))); } }).map((o) => { const z = o.position.z; poser(o, 0, yp, PORTE); o.position.z += z; return o; })));
  const G = lot(); goulottes(G, s.goulottes); for (const [x0, x1, y] of s.rails || []) rail(G, x0, x1, y); for (const [type, x, y, o] of s.decor || []) G.pose(x, y, 0, 0, 0, 0, () => APPAREILS[type](G, reglages(o))); P('Goulottes et rails', dans(poser(G.fini(peint()), 0, 0)));
  const B = lot(); for (const q of s.terre) barreTerre(B, ...q); P('Barre de terre', dans(poser(B.fini(peint()), 0, 0)));

  // ---- composants
  const ajouter = (rep, type, nom, cond, opt, mettre) => { const a = tracer(type, rep, opt, c, peint()); P(piece(rep, nom), mettre(a.o)); pieces.push({ ...a, rep, type, cond: type === 'moteur' ? 'force' : cond, lampe: type === 'led' || type === 'ol' }); return a; };
  for (const [rep, type, x, y, nom, , cond, opt] of s.comp) { const a = ajouter(rep, type, nom, cond, opt, (o) => dans(poser(o, x, y))); if (!poses.has(rep)) poses.set(rep, { x, y, z0: 0, q: a.q }); }
  for (const [rep, type, x, y, nom, , cond, opt] of s.porte) { const z0 = opt?.dedans ? 0 : PORTE, a = ajouter(rep, type, nom, cond, opt, (o) => dans(poser(o, x, y, z0))); if (!poses.has(rep)) poses.set(rep, { x, y, z0, q: a.q }); }
  const disj = s.comp.find((q) => q[1] === 'disj'), tige = poser(MOBILES.tige(lot()).fini(peint()), disj[2], disj[3]), main = s.poignee && poser(MOBILES.poignee(lot()).fini(peint()), ...s.poignee, PORTE); P('Tige de la poignée', dans(tige)); if (main) P('Poignée du disjoncteur', dans(main));

  // ---- fils de commande, dans les goulottes ; une impulsion file d'un bout à l'autre du chemin
  const relier = cableur(s.voies, poses, { haut: h / 2 }), LAM = 9;
  for (const [cir, cond, ...chemins] of s.fils) for (const f of chemins) { let s0 = 0; const n = f.split('>').map((q) => q.split('.')); for (let i = 1; i < n.length; i++) { const [[a, sa], [b, sb]] = [n[i - 1], n[i]], cote = (q) => (q === 'h' ? 1 : q === 'b' ? -1 : 0); s0 = ligne('c', cir, cond).fil(relier(a, b, cote(sa), cote(sb)), cir === 'terre' ? 0.24 : cir === '600' ? 0.19 : 0.17, ENCRE[cir], { n: 5, plis: 2, pli: 0.6, lam: LAM, s0 }); } }
  // ---- trois phases et conducteurs de terre
  const rf = s.fil || 0.6; for (const [cond, ...pts] of s.force) for (const i of [-1, 0, 1]) ligne('c', 'phases', cond).fil(pts.map(([x, y, z, ex = 0, ey = 0, ez = 0]) => [x + i * ex, y + i * ey, z + i * ez]), rf, ENCRE.phases, { n: 7, pli: 1.3, lam: LAM, ph: (i + 1) / 3 });
  for (const pts of s.terres || []) ligne('c', 'vert', 'terre').fil(pts, 0.42, ENCRE.vert, { n: 6, pli: 1.2, lam: LAM });

  // ---- appareils de la foreuse, avec leur câble
  const sol = lieu ? s.yc : centre.y - (h / 2) * k * 0.01 - 0.05, [px, pr, pn = 1] = s.presse, gaines = lot(1); let rang = 0;
  for (const [rep, type, , nom, , cir, cond, opt] of s.champ) {
    const p = champ.get(rep); if (!p) continue;
    const mot = type === 'moteur', a = !lieu && ajouter(rep, type, nom, cond, opt, (o) => { o.position.copy(p); return net(groupe(o)); }), q = a?.q;
    for (const [cir2, cond2, u] of mot ? (marche && cond === 'run' ? [] : [[cir, cond, 0]]) : [[cir, cond, 0], ...(opt?.retour ? [[...opt.retour, 1]] : [])]) {
      const n = mot ? 0 : rang++, x0 = mot ? (cond === 'runC' ? s.sortieC : s.sortie) : opt?.de != null ? opt.de + (u - 0.5) * 0.5 : px + ((n % pn) - (pn - 1) / 2) * pr * 3.1, d = (lieu ? 0.012 : 0.0075) * n, A = monde(x0, -h / 2 - 3.6, 4.2); let Q;
      if (lieu) { const y = Math.min(s.yc + d, A.y - 0.03); Q = [A, A.clone().setY(y), V(A.x, y, p.z + d), V(p.x + d, y, p.z + d), p.clone()]; }
      else if (mot) { const xb = p.x + q.x * 0.01, yb = p.y + q.y * 0.01, zb = p.z + q.z * 0.01, y = p.y - (cond === 'runC' ? 0.125 : 0.145), xm = p.x - 0.19; Q = [A, A.clone().setY(y), V(xm, y, A.z), V(xm, yb, zb), V(xb - 0.035, yb, zb)]; }
      else { const xb = p.x + ((q.x ?? 0) + u * 2) * 0.01, yb = p.y + (q.y ?? -q.h / 2 + 1) * 0.01, zb = p.z + Math.min(q.z, 4) * 0.01, xm = 0.02 + d, ym = p.y - 0.088 - 0.005 * (n % 4), zr = A.z - 0.024; Q = [A, V(A.x, sol - d, zr), V(xm, sol - d, zr), V(xm, ym, zr), V(xb, ym, zb), V(xb, yb, zb)]; } // derrière les gaines des moteurs
      const pts = Q.filter((v, i) => !i || v.distanceTo(Q[i - 1]) > 0.004);
      if (mot) { // gaine noire ouverte au milieu ; six fils quand le départ est en étoile-triangle
        const g = lieu ? 0.021 * k : 0.014, six = s.deux, R = [0, 1, 2].map((i) => [Math.cos(0.5 + i * 2.1) * g * 0.45, Math.sin(0.5 + i * 2.1) * g * 0.45]), o = six ? [...R, ...R.map(([x, y]) => [-x, -y])] : R, w = cable(pts, g, o, { ouverte: [0.3, 0.72], pli: 0.06, vers: Z.toArray() });
        gaines.geo(w.L.fini(null).geometry, T.noir); w.traces.forEach((v, i) => ligne('m', 'phases', i < 3 ? cond : cond === 'run' ? 'six' : 'sixC').fil(v, g * (six ? 0.24 : 0.36), ENCRE.phases, { n: 6, pli: 0, lam: 0.09, ph: (i % 3) / 3 }));
      } else ligne('m', cir2, cond2).fil(pts, lieu ? 0.005 : 0.0024, ENCRE[cir2], { n: 6, pli: 0.03, lam: lieu ? 0.16 : 0.09 });
    }
    if (lieu && !(mot && marche)) { // sur la foreuse, la vraie pièce est déjà là : une bague la montre
      const B = lot(1); B.geo(new THREE.SphereGeometry(0.022, 14, 10), ENCRE[cir]).geo(new THREE.TorusGeometry(0.055, 0.007, 8, 32), ENCRE[cir]); const o = B.fini(FIL[0][0]); o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 0, 1), Z); P(piece(rep, nom), net(groupe(o))); pieces.push({ o, rep, cond, bague: cir === 'force' ? 'phases' : cir });
    }
  }
  if (!lieu) { // bout du câble de la mine, coupé : trois phases, deux terres et le fil de contrôle
    const E = monde(s.entree, -h / 2 - 3.6, 4.2), B = V(E.x, sol - 0.05, E.z), g = 0.015, q = g * 0.44, w = cable([B.clone().add(V(s.entree > 9 ? 0.02 : -0.1, 0, 0.25)), B, E], g, [[-0.95, 0.55], [0.95, 0.55], [0, -1.1], [-1.12, -0.75], [1.12, -0.75], [0, 1.45]].map(([x, y]) => [x * q, y * q]), { nu: 0.05, pli: 0.05 });
    gaines.geo(w.L.fini(null).geometry, T.noir); w.traces.forEach((v, i) => { const [cir, cond, r] = i < 3 ? ['phases', 'v0', 0.31] : i < 5 ? ['vert', 'terre', 0.19] : ['terre', 'gc', 0.16]; ligne('m', cir, cond).fil(v, g * r, ENCRE[cir], { n: 7, pli: 0, bouts: 1, tc: T.cuivre, lam: 0.09, ph: (i % 3) / 3 }); });
  }
  if (!gaines.vide()) P('Gaines des câbles de puissance', net(gaines.fini(peint())));
  const NOMS = { v0: 'Trois phases : arrivée', v600: 'Trois phases : coffret' }, fils = [], arbres = [];
  for (const { L, ou, cir, cond } of lignes.values()) { const o = L.fini(FIL[0][0]); P(cir === 'phases' ? NOMS[cond] || 'Trois phases : vers le moteur' : cir === 'vert' ? 'Conducteurs de terre' : `Circuit : ${CIRCUITS[cir][1]}`, ou === 'c' ? dans(poser(o, 0, 0)) : net(groupe(o))); fils.push({ o, cir, cond, loin: !!lieu && ou === 'm' && cir !== 'phases' }); }
  if (!lieu) for (const [rep, type, , nom, , , cond] of s.champ) if (type === 'moteur' || type === 'ventil') { const axe = type === 'moteur', O = lot(); if (axe) O.pose(0, 0, -8, 0, 0, 0, () => MOBILES.arbre(O)); else MOBILES.helice(O); const o = O.fini(peint()); o.position.copy(champ.get(rep)); if (axe) o.position.z += 0.08; P(piece(rep, nom), net(groupe(o))); arbres.push([o, cond, axe]); }
  // ---- défaut à la terre : un arc entre une phase et la tôle, à la sortie du câble
  const arc = s.tore && !marche && lot(1); if (arc) { for (let j = 0; j < 3; j++) { const Q = []; for (let i = 0; i <= 5; i++) { const q = Math.sin((j * 3 + i + 1) * 12.9898) * 437.585, d = i % 5 ? q - Math.floor(q) - 0.5 : 0; Q.push(monde(s.sortie + 1.5 + i * 0.75 + d, -h / 2 + 3.6 - i * 0.62 + d * 1.6, 5 + (j - 1) * 0.8)); } arc.fil(Q, 0.0016 * k, T.blanc, { n: 5, pli: 0 }); } }
  const eclair = arc && arc.fini(new THREE.MeshBasicMaterial({ color: 0xeaf7ff })); if (arc) P('Fuite à la terre', net(groupe(eclair)));
  P('Goulottes et rails', reserve(...FIL.flat(), ...peint.toutes())); // matières prêtes à passer devant la foreuse

  const entre = new Map(s.vues.map((v, i) => [i, v && { c: new Set(v.c), f: new Set(v.f) }])); let angle = 0, tv = null;
  bouger((t0) => {
    const t = marche ? TEMPS.sorties + (Math.sin(t0 * 0.9) > 0 ? 1 : 2.5) : t0 % TEMPS.fin, e = etat(t, s), v = marche ? null : entre.get(etape(t)), chaleur = Math.round(24 * part(t, TEMPS.defaut, TEMPS.coupe) * (1 - part(t, TEMPS.coupe + 0.6, TEMPS.rearme + 0.5))) / 24; pulser(t0);
    for (const q of pieces) {
      const on = q.cond === 'force' ? e.faute && !s.tore && q.rep !== 'M-COMP' : !!e[q.cond], pale = !!v && !v.c.has(q.rep); if (q.bague) { q.o.visible = !v || v.c.has(q.rep) || v.f.has(q.bague); allumer(q.o, on ? 2 : 0, pale); continue; }
      const m = peint(pale, q.type === 'bender' ? e.v120 : q.type === 'ol' ? false : on, q.lampe ? on : q.type === 'bender' ? e.fauteR : false); if (q.o.material !== m) q.o.material = m;
      if (q.tiede) { const h = s.tore || q.rep === 'M-COMP' ? 0 : chaleur; if (h !== q.h) { q.h = h; const [A, a, b] = q.tiede; for (let i = 0; i < a.length; i++) A.array[i] = a[i] + (b[i] - a[i]) * h; A.needsUpdate = true; } } // le moteur surchargé rougit, puis refroidit
      if (q.formes) { const g = q.formes[(q.type === 'corde' ? e.tire : on) ? 1 : 0]; if (q.o.geometry !== g) q.o.geometry = g; }
    }
    for (const { o, cir, cond, loin } of fils) { const pale = !!v && !v.f.has(cir === 'vert' ? 'vert' : cir); if (loin) o.visible = !pale; // sur la foreuse, seuls les câbles dont l'étape parle
      if (cir === 'vert') { allumer(o, e.faute && s.tore ? 2 : 3, pale && !e.faute); continue; } const on = !!e[cond]; allumer(o, !on ? 0 : cir === 'phases' && (cond === 'v0' || cond === 'v600') && !e.run && !e.runC ? 1 : 2, pale); }
    const ferme = s.bouton ? TEMPS.ferme : TEMPS.fermeSeul, tourne = marche || t < TEMPS.reprise ? 1 : part(t, ferme - 0.4, ferme); tige.rotation.z = (1 - tourne) * Math.PI / 2; if (main) main.rotation.z = (1 - tourne) * Math.PI / 2;
    if (tv != null) angle += borne(t0 - tv, 0, 0.1); tv = t0; for (const [o, cond, axe] of arbres) if (e[cond]) { if (axe) o.rotation.x = angle * 7; else o.rotation.z = -angle * 9; }
    if (eclair) eclair.visible = e.faute && Math.floor(t0 * 16) % 3 !== 0;
  });
}
commande.vue = [0.12, 0.12, 1];
