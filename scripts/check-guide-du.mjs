// Contrôle de la bulle d'aide et de la démonstration du simulateur DU, sans navigateur : un opérateur virtuel suit à
// la lettre le geste que la bulle demande (guide.js, evaluer(), le même que joue la démonstration), sur la vraie
// console ERIS, le vrai pilote et le vrai train de tiges ; DU311 sur roues, puis DU311-T sur chenilles.
//   - chaque scénario joué ainsi va jusqu'au bout, réussi ;
//   - une fausse manœuvre courante est faite en cours de route (mât poussé trop loin, Drill Lock coupé, arrêt
//     d'urgence, air ou eau coupés, train relevé trop haut) : la bulle ramène l'apprenant, le scénario se termine quand même.
//
// Usage : node scripts/check-guide-du.mjs [-v] [-t] [--part=1/4] [nom du cas]
//   -t : DU311-T seulement ; --part=1/4 : le premier quart des parcours (plusieurs parts lancées ensemble vont plus vite) ;
//   nom du cas : lui seul, tous ceux qui contiennent « texte » avec ~texte, tous ceux d'un scénario avec @scénario
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
// feuilles de style importées par les modules (vite) : vides ici
registerHooks({ load: (url, ctx, suite) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : suite(url, ctx)) });
// bouchons du navigateur : la bulle crée ses éléments, rien n'est affiché
const memoire = new Map();
const el = () => new Proxy({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, hidden: true }, {
  get: (o, k) => (k in o ? o[k] : () => el()), set: (o, k, v) => { o[k] = v; return true; },
});
globalThis.location = { search: '', href: 'http://x/simulateur-du/' };
globalThis.localStorage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: (k) => memoire.delete(k) };
globalThis.document = { documentElement: {}, body: el(), createElement: el, querySelector: () => null };

const THREE = await import('three');
const { buildProcedural } = await import('../src/viewer/assembly.js');
const shapes = await import('../src/viewer/shapes.js');
const builders = (await import('../src/models/du311-std/index.js')).default;
const { Rig } = await import('../src/sim/kinematics.js');
const { BODIES, RULES, groundClearance, TILT_APPUI, EXT_TRANSPORT } = await import('../src/sim/du311-std.js');
const { createPlant } = await import('../src/sim/plant.js');
const { createSim } = await import('../src/ui/features/prise-en-main/eris.js');
const { creerTrain, TIGE, MARTEAU } = await import('../src/simulateur-du/train.js');
const { creerPilote } = await import('../src/simulateur-du/pilote.js');
const { creerGuide } = await import('../src/simulateur-du/guide.js');
const { delaiGeste } = await import('../src/simulateur-du/demonstration.js');
const { construitGalerie } = await import('../src/simulateur-du/decor/galerie.js');
const { SCENARIOS, PANNES, creerPartie, pointsDe, pointsADefaut, tirerDefauts } = await import('../src/simulateur-du/scenarios.js');
const { creerDefauts, detacherEcrous, A_VOIR, SANS_ECROU } = await import('../src/simulateur-du/inspection-defauts.js');
const { creerZone, repondreZone } = await import('../src/simulateur-du/inspection-zone.js');
const { nouvellePanne, intervenir, tenirVerrou } = await import('../src/simulateur-du/intervention.js');
const { nouveauFeu, pasFeu, repondreFeu, gesteActionneur, demandeFeu, TENIR, LIMITES } = await import('../src/simulateur-du/feu.js');

// après les imports : sans fenêtre, qualite.js garde ses réglages par défaut (comme check-train.mjs)
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const VERBEUX = process.argv.includes('-v');
const T_SEULE = process.argv.includes('-t');
const SEUL = process.argv.slice(2).find((a) => !a.startsWith('-'));
const [PART, PARTS] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) || '1/1').split('/').map(Number);
const DEG = Math.PI / 180, DT = 0.05, APPUI = 17; // un pas ; pas entre deux appuis (0,85 s)
// vitesse de pénétration de la page à l'ouverture (main.js) : le banc joue à la même
const VITESSE = Number(/train\.E\.vitesse = (\d+)/.exec(readFileSync(new URL('../src/simulateur-du/main.js', import.meta.url), 'utf8'))?.[1]);
if (!VITESSE) throw new Error('vitesse de la page introuvable (main.js, train.E.vitesse)');
let echecs = 0;

/** Machine et galerie de la DU311 sur roues, construites une fois, au premier parcours qui en a besoin. */
let M311 = null;
function machine311() {
  if (M311) return M311;
  const model = buildProcedural(builders, 'P010');
  const rig = new Rig(model.root, { bodies: BODIES, rules: RULES }, shapes);
  const plant = createPlant(rig);
  const scene = new THREE.Scene();
  scene.add(model.root);
  // galerie de la page (scene.js : profil, toit de 4,0 m sous les élindes), sol plat ; marquage comme main.js
  rig.set('tilt', 0); rig.apply();
  const CIBLE = { x: 9, z: creerPilote({ rig, plant, train: { E: {} }, eris: createSim(), model }).axeForage().point.z + 0.15 };
  const { hauteurToit } = construitGalerie({ pas: 0.1, toitMin: 0,
    PROFIL: { W: 2.8, Ybas: -0.3, Yepaule: 3.35, Yclef: 4.35, x0: -22, x1: 22, e: 2.6 },
    calages: [{ x0: CIBLE.x - 0.68, x1: CIBLE.x + 0.1, z0: CIBLE.z - 0.25, z1: CIBLE.z + 0.95, y: 4.0, fondu: 0.3 },
      { x0: CIBLE.x - 0.9, x1: CIBLE.x - 0.05, z0: CIBLE.z - 1.6, z1: CIBLE.z - 0.75, y: 4.0, fondu: 0.3 }] });
  return (M311 = { model, rig, plant, scene, CIBLE, hauteurToit });
}

/** Télécommande, câble, opérateur et aide aux places de la page (main.js), pour un marquage en (x, z). */
const postes = ({ x, z }) => ({
  telecommande: { x: x + 4.0, z: 1.7, r: 0.5, quoi: 'obstacle' }, cable: { x: x + 4.6, z: 2.2, r: 0.45, quoi: 'obstacle' },
  operateur: { x: x + 4.46, z: 1.89, r: 0.55, quoi: 'personne' }, aide: { x: x + 5.75, z: z - 2.35, r: 0.55, quoi: 'personne' },
});

/** Machine, console et partie neuves pour un scénario ; mêmes départs que la page (main.js, lancer). */
function lancer(id, { cote = null, alarme = 17 } = {}) {
  const { model, rig, plant, scene, CIBLE, hauteurToit } = machine311();
  const def = SCENARIOS.find((x) => x.id === id);
  const eris = createSim(), s = eris.s;
  let pilote = null;
  const train = creerTrain({ rig, root: model.root, scene, S: shapes, plant, hSol: () => 0, emit: (e) => pilote?.emit(e), dire: (m) => pilote?.dire(m), t2: (fr) => fr });
  train.E.vitesse = VITESSE;
  pilote = creerPilote({ rig, plant, train, eris, model });
  pilote.setToit(hauteurToit);
  // axe de forage, mât dressé, sur le marquage
  Object.assign(pilote.etat.pose, { x: 0, z: 0, heading: 0 }); pilote.poser();
  for (const k of ['tilt', 'roll', 'shift', 'front', 'outL', 'outR', 'jackL', 'jackR']) rig.set(k, 0);
  rig.apply();
  const a0 = pilote.axeForage().point.clone();
  const poser = (P) => { for (const [k, v] of Object.entries(P)) rig.set(k, v); rig.apply(); };
  const transport = { tilt: TILT_APPUI, ext: EXT_TRANSPORT, roll: 0, shift: 0, stingUpL: 0, stingUpR: 0, stingDnL: 0, stingDnR: 0, outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18, front: 0 };
  // « Déplacer » part à 13 m du trou, comme la page ; les autres sont au trou. La foreuse roule aussi pour « Replier » :
  // place de l'axe par rapport au marquage mesurée pour les deux
  const loin = id === 'deplacer', roule = loin || id === 'replier';
  Object.assign(pilote.etat.pose, loin ? { x: CIBLE.x - a0.x - 13, z: 0, heading: 0 }
    : { x: CIBLE.x - a0.x, z: CIBLE.z - a0.z - (def.depart === 'sur-cible' ? 0.03 : 0), heading: 0 });
  pilote.oublierContacts(); pilote.poser(); poser(transport); train.depart('transport'); rig.apply();
  if (def.depart === 'sur-cible') def.swingCible = 4 * DEG;
  if (['forage', 'fin-marteau', 'fore', 'forage-en-cours', 'train-range'].includes(def.depart)) {
    poser({ tilt: 0, outL: 0, outR: 0, jackL: 0, jackR: 0 });
    const bissecte = (b, lo, hi, f) => { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; rig.set(b, m); rig.apply(); if (f()) hi = m; else lo = m; } rig.set(b, lo); rig.apply(); };
    bissecte('ext', rig.bodies.get('ext').max, rig.bodies.get('ext').min, () => groundClearance(rig, 'ext') < 0.01);
    for (const c of ['L', 'R']) for (const a of [`stingDn${c}`, `stingUp${c}`]) { bissecte(a, 0, rig.bodies.get(a).max, () => pilote.jeuElinde(a) <= 0); pilote.poserAppui(a); }
    train.depart(def.depart, def.tiges ?? 1);
    if (def.fracture) train.fracturer(Math.min(0.7, VITESSE * 0.055)); // milieu de la plage de la page (main.js)
  }
  eris.preparer(def.console === 'eteint' ? 'eteint' : 'pret');
  if (def.reglages) Object.assign(s, def.reglages); // laissés par le trou précédent (main.js)
  if (def.depart === 'fin-marteau') Object.assign(s, { mode: 'drill', manual: true });
  if (def.depart === 'fore') Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true });
  if (def.depart === 'train-range') s.mode = 'drill';
  s.couche.drill = null; s.message = null;
  // axe de forage au sol et marquage : 15 cm à côté de l'axe, une fois le mât dressé et le Swing fait
  const axe = () => { const { point } = pilote.axeForage(); return point; };
  const cibleZ = { v: null };
  // axe de forage qu'aura le mât une fois dressé, articulation et cap compris (main.js, axeMonde)
  const axeCouche = () => {
    const p = pilote.etat.pose, g = rig.get('front'), z0 = a0.z + rig.get('shift');
    const ax = a0.x * Math.cos(g) + z0 * Math.sin(g), az = -a0.x * Math.sin(g) + z0 * Math.cos(g), c = Math.cos(p.heading), sn = Math.sin(p.heading);
    return { x: p.x + ax * c + az * sn, z: p.z - ax * sn + az * c };
  };
  const ctx = {
    def, s, eris, train, pilote, etat: pilote.etat, e: train.etat(), quand: new Map(), seq: 0, rangees: [],
    vu: (t) => ctx.quand.has(t), apres: (a, b) => ctx.quand.has(b) && (ctx.quand.get(a) ?? -1) > ctx.quand.get(b),
    v: (b) => rig.get(b),
    surCible: (tol) => { if (!roule) return true; const p = axeCouche(); return Math.hypot(p.x - CIBLE.x, p.z - CIBLE.z) <= tol; },
    ecartCible: () => (roule ? axeCouche().x - CIBLE.x : 0),
    ecartLateral: () => { if (cibleZ.v === null) cibleZ.v = axe().z + 0.15; return cibleZ.v - axe().z; },
    sol: () => groundClearance(rig, 'ext'),
    contact: (a) => pilote.etat.contact.get(a) === 1 && (!a.startsWith('sting') || pilote.jeuElinde(a) <= pilote.JEU_APPUI),
    klaxon: false, klaxonDepuisArret: false, eauMine: def.console !== 'eteint', zoneLibre: 0, zone: creerZone(cote), insp: { faits: 0, rendu: false, decisions: {}, defauts: def.inspection ? tirerDefauts(def) : new Set() }, panne: nouvellePanne(), intrusion: {},
    feu: def.feu ? nouveauFeu(5, 4) : null,
  };
  if (def.depart === 'forage-en-cours') Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true, lock: true });
  const partie = creerPartie(def, ctx);
  // panne et intrusion : ce que la page (main.js, surveillerScenario) en fait et que les étapes lisent, sans travailleur
  let tMonde = 6, tAide = 0;
  const monde = (dt) => {
    const P = ctx.panne, I = ctx.intrusion;
    // l'aide qu'on fait écarter met quelques secondes à sortir du trajet
    if (ctx.zone.part && (tAide += dt) > 6) ctx.zone.sorti();
    if (def.panne && !P.declenchee && (tMonde -= dt) <= 0) { P.declenchee = true; P.def = PANNES.find((x) => x.n === alarme); eris.alarme(alarme); s.lock = false; }
    tenirVerrou(ctx);
    if (def.feu) pasFeu(ctx, partie, dt);
    if (def.intrusion) {
      if (!I.declenchee && s.estop) I.tot = true;
      if (!I.declenchee && s.pompe && !s.estop && !s.alarmes.length && (tMonde -= dt) <= 0) I.declenchee = true;
      if (I.declenchee && s.estop && !I.arret) { I.arret = true; I.fin = partie.temps + 6; }
      if (I.arret && partie.temps > I.fin) I.degagee = true;
    }
  };
  pilote.on((e) => {
    if (VERBEUX && e.type === 'verrou') console.log(`      ! refus ${e.cle}`);
    if (e.type === 'klaxon') ctx.klaxon = ctx.klaxonDepuisArret = true;
    ctx.quand.set(e.type, ++ctx.seq);
    if (e.type === 'separe') ctx.quand.set(`separe-${e.joint}`, ctx.seq);
    if (e.type === 'tige-rangee') ctx.rangees.push(e.item);
    partie.evenement(e);
    if (e.type === 'depart') ctx.klaxonDepuisArret = false;
  });
  if (roule) pilote.setObstacles(() => Object.values(postes(CIBLE)));
  const guide = creerGuide({ eris, ctx, partie: () => partie, def: () => def });
  return { def, eris, s, train, pilote, ctx, partie, guide, monde, rig };
}

/** Gestes hors de la console, à la place de la page (main.js) : fiches des listes de contrôle, liste rendue, vanne d'eau. */
function fiche({ def, ctx, partie }, g) {
  const I = ctx.insp, dire = (id) => { I.decisions[id] = I.defauts.has(id) ? 'ko' : 'ok'; I.faits = Object.keys(I.decisions).length; };
  if (g.k === 'insp') dire(pointsDe(def).find((p) => !I.decisions[p.id]).id);
  else if (g.sel === '#m-vanne') ctx.eauMine = true;
  else if (g.sel === '#insp-rendre') {
    for (const p of pointsDe(def)) if (I.defauts.has(p.id) !== (I.decisions[p.id] === 'ko')) partie.evenement({ type: I.defauts.has(p.id) ? 'insp-manque' : 'insp-faux', id: p.id, critique: I.defauts.has(p.id) && !!p.critique });
    I.rendu = true;
  } else return false;
  return true;
}

/**
 * Suit la bulle jusqu'à la fin. incident(B) : appelé à chaque pas ; rend true quand sa fausse manœuvre est faite.
 * reaction : s entre un nouveau geste demandé et le moment où l'opérateur le commence (manettes relâchées) ;
 * 'demo' : le délai de la démonstration (demonstration.js), selon les mots de la bulle.
 * Résultat : 'fini', ou la raison du blocage (aucun geste demandé, ou le même geste sans effet).
 */
function suivre(B, { max = 1500, incident = null, reaction = 0 } = {}) {
  const { eris, s, guide, partie, pilote, ctx, train, rig } = B;
  let cle = '', tG = 0, rien = 0, etape = -1, tE = 0, fait = !incident, encours = false, dernier = null;
  const demo = reaction === 'demo';
  if (demo) reaction = 0;
  const stick = (side, x, y, lent) => {
    if (s[side].x !== x || s[side].y !== y) eris.stick(side, x, y);
    if (s.ampli?.[side]) s.ampli[side] = { x: lent ? 0.3 : 0.9, y: lent ? 0.3 : 0.9 };
  };
  s.ampli = { L: { x: 1, y: 1 }, R: { x: 1, y: 1 } };
  for (let t = 0; t < max && !partie.fini; t += DT) {
    let main = false;
    if (!fait) { const r = incident(B, { stick }); if (r === true) fait = true; else if (r === 'main') main = encours = true; }
    const vu = guide.evaluer(), g = main ? null : vu; // la bulle suit aussi la fausse manœuvre
    if (partie.etape === 0 && vu?.avant && vu.avant === B.def.avis) B.averti = true; // avertissement du manuel, première étape
    if (partie.etape !== etape) { etape = partie.etape; tE = 0; if (VERBEUX) console.log(`    étape ${etape + 1} (${t.toFixed(0)} s) ${B.def.etapes[etape]?.t.fr.slice(0, 80)}`); }
    tE += DT;
    if (tE > 260) return `étape ${etape + 1} : toujours pas faite après 260 s, geste ${JSON.stringify(g && { k: g.k, id: g.id, ids: g.ids, m: g.m, side: g.side })}, ${pilote.etat.msg?.texte || ''}`;
    if (!main) {
      const c = g ? JSON.stringify([g.k, g.side, g.id, g.ids, g.m, g.on, g.x, g.y, g.dir]) : '';
      if (c !== cle) {
        if (VERBEUX) console.log(`      · ${c}`);
        cle = c; tG = 0;
        if (demo && g) {
          // même manette, même fonction : le geste se prolonge sans nouvelle lecture (demonstration.js, prolonge)
          const suite = g.k === 'axe' && dernier?.k === 'axe' && dernier.side === g.side && g.ids.some((i) => dernier.ids.includes(i));
          reaction = suite ? 0 : delaiGeste(g, guide.mots(g));
          dernier = g;
        }
        if (!g || !['axe', 'tp'].includes(g.k)) { stick('L', 0, 0); stick('R', 0, 0); } else stick(g.side === 'L' ? 'R' : 'L', 0, 0);
      } else tG += DT;
      if (g) rien = 0;
      if (rien > 20) return `étape ${etape + 1} : la bulle ne demande plus rien`;
      // pas de 0,05 s comptés en entiers : avec des secondes, l'appui était manqué, donc donné 0,85 s plus tard, quand la
      // réaction tombait juste sur un pas (0,05 × 48 donne 2,3999…)
      const n = Math.round(tG / DT) - Math.ceil(reaction / DT - 1e-6), tenu = n * DT;
      if (g && n < 0) { stick('L', 0, 0); stick('R', 0, 0); }
      if (g && n >= 0) {
        const coup = n % APPUI === 0; // un appui, redonné s'il est resté sans effet
        if (!fiche(B, g)) switch (g.k) {
          case 'power': if (coup) eris.power(); break;
          case 'estop': if (coup && !g.attendre && (!g.on || !(B.def.intrusion || B.def.feu) || ctx.intrusion.declenchee || ctx.feu?.parti)) eris.estop(g.on); break;
          // actionneur du système extincteur : couvercle, puis interrupteur tenu 5 s
          case 'ext': if (!g.tenir) { if (coup) gesteActionneur(ctx, partie, 'couvercle'); } else if (tenu >= TENIR) gesteActionneur(ctx, partie, 'actionner'); break;
          case 'mode': if (coup) { if (!s.modeKey) eris.modeKey(true); eris.stick('L', g.dir, 0); eris.stick('L', 0, 0); } break;
          case 'modeOff': eris.modeKey(false); break;
          case 'btn': if (coup) { if (g.id === 'tram-enable') eris.tramEnable(g.on !== false); else eris.bouton(g.side, g.id); } break;
          case 'relacher': stick(g.side, 0, 0); break;
          case 'axe': { const on = !g.bref || (n % APPUI) * DT < 0.3; stick(g.side, on ? g.x : 0, on ? g.y : 0, g.lent); break; }
          case 'tp': stick('R', g.x, g.y); if (tenu > 0.9 && coup) eris.bouton('R', g.id); break;
          case 'ui': if (g.sel.startsWith('#m-feu-')) { if (coup && (g.sel !== '#m-feu-viser' || ctx.feu.foyer)) repondreFeu(ctx, partie, g.sel.slice(7)); } else if (g.sel.includes('diag')) ctx.panne.trouvee = true; else if (/^#m-(cadenas|purger|corriger|retirer)$/.test(g.sel)) intervenir(ctx, partie, g.sel.slice(3)); else if (g.sel === '#m-signaler') ctx.signale = true; else if (g.sel === '#m-zone') { const Z = ctx.zone, k = Z.suivant(); if (k && !Z.part) repondreZone(ctx, partie, k, Z.occupe(k) ? 'ecarter' : 'libre'); } else return `étape ${etape + 1} : ${g.sel}`; break;
          default: return `étape ${etape + 1} : geste hors console ${g.k}`;
        }
      }
    }
    eris.tick(DT);
    const bouge = pilote.pas(DT);
    rien = bouge ? 0 : rien + DT; // (forage verrouillé : rien à demander, la machine travaille)
    if (train) ctx.e = train.etat();
    B.monde(DT);
    partie.pas(DT);
    if (bouge || rig.dirty) rig.apply();
  }
  if (!partie.fini) return `étape ${partie.etape + 1} : temps dépassé`;
  // (faute critique : elle clôt la partie pendant la fausse manœuvre, manette encore poussée)
  if (!fait && !(encours && partie.arretCritique)) return 'fausse manœuvre jamais faite (le cas ne contrôle rien)';
  return partie.reussi || partie.fautes.some((f) => f.id) ? 'fini' : `fini, note ${partie.note}`;
}

const a = (k) => (B) => B.partie.etape === k - 1; // à l'étape k (numérotée comme à l'écran)
const propres = SCENARIOS.map((x) => x.id);
const cas = [
  ...propres.map((id) => ({ nom: id, id, propre: true })),
];

// ---------------------------------------------------------------- fausses manœuvres
/** Pousse la manette droite (x, y) pendant sec secondes, une fois quand(B) vrai. mode de la console : celui du moment. */
function pousser(quand, axes, sec) {
  let t = -1;
  return (B, { stick }) => {
    if (t < 0) { if (!quand(B)) return false; t = 0; }
    t += DT;
    if (t > sec) { stick('L', 0, 0); stick('R', 0, 0); return true; }
    for (const [side, x, y] of axes(B)) stick(side, x, y);
    return 'main';
  };
}
const faire = (quand, action) => (B) => { if (!quand(B)) return false; action(B); return true; };
/** Arrêt d'urgence enfoncé, gardé une demi-seconde. */
const estop = (quand) => { let n = 0; return (B) => { if (!n && !quand(B)) return false; B.eris.estop(true); return ++n > 0.5 / DT ? true : 'main'; }; };
const sensDe = (B, id) => { // manette et sens d'une fonction à l'écran affiché
  const ax = B.eris.axes();
  for (const side of ['L', 'R']) for (const [k, x, y] of [['up', 0, 1], ['down', 0, -1], ['left', -1, 0], ['right', 1, 0]]) if (ax[side][k] === id) return [side, x, y];
  throw new Error(`${id} : pas à l'écran (${B.s.mode}, ${B.eris.couche()})`);
};
/** Fausse manœuvre f, pendant laquelle la console doit dire re ; ok(B), à la fin. */
const dit = (f, re, ok = () => true) => {
  let vu = '';
  return (B, o) => {
    const r = f(B, o), m = B.pilote.etat.msg?.texte ?? '';
    if (re.test(m)) vu = m;
    if (r === true && !vu) throw new Error(`message attendu ${re}, vu « ${m} »`);
    if (r === true && !ok(B)) throw new Error(`${re} : machine pas dans l'état attendu (profondeur ${B.ctx.e.profondeur.toFixed(3)}, étape ${B.partie.etape + 1})`);
    return r;
  };
};
const tenir = (quand, id, sec) => pousser(quand, (B) => [sensDe(B, id)], sec);
const et = (...f) => (B) => f.every((x) => x(B));
const relevant = (B) => !!B.guide.geste()?.ids?.includes('feed-reverse');
// train relevé, méplats de la pièce id (0 : marteau) arrivés à la plaque coulissante
const auxMeplats = (id) => (B) => { const x = B.ctx.e.axe.find((k) => k.id === id); return relevant(B) && B.ctx.e.plaqueSur === null && !!x && x.y + (id ? TIGE.L : MARTEAU.L) > B.train.geometrie.JOINT; };

cas.push(
  // réglages sous Drill Lock (p. 233, étape 13) à la vitesse de la page : le temps de lire et de faire, geste par geste
  ...[2, 4, 8].map((s) => ({ nom: `forer, ${s} s de réaction par geste`, id: 'forer', propre: true, reaction: s })),
  // au rythme de la démonstration (le temps de lire chaque bulle) : ni faute ni blocage
  ...propres.map((id) => ({ nom: `${id}, au rythme de la démonstration`, id, propre: true, reaction: 'demo' })),
  { nom: 'mât poussé au-delà de 90° après l’avoir atteint', id: 'mise-en-place', incident: tenir(et(a(4), (B) => Math.abs(B.ctx.v('tilt')) < 1 * DEG), 'dump-up', 2.5) },
  { nom: 'arrêt d’urgence en dressant le mât', id: 'mise-en-place', faute: 'estop', incident: estop(et(a(4), (B) => B.ctx.v('tilt') < 0.6)) },
  { nom: 'Drill Lock coupé pendant le forage du marteau', id: 'forer', incident: faire(et(a(15), (B) => B.s.lock && B.ctx.e.profondeur > 0.35), (B) => B.eris.bouton('R', 'drill-lock')) },
  { nom: 'arrêt d’urgence pendant le forage du marteau', id: 'forer', incident: estop(et(a(15), (B) => B.s.lock && B.ctx.e.profondeur > 0.35)) },
  { nom: 'arrêt d’urgence pendant l’amorçage', id: 'forer', incident: estop(et(a(10), (B) => B.ctx.e.percussion)) },
  { nom: 'arrêt d’urgence avant Drill Lock', id: 'forer', incident: estop(a(12)) },
  { nom: 'compresseur arrêté pendant le forage', id: 'forer', incident: faire(et(a(15), (B) => B.s.lock && B.ctx.e.profondeur > 0.35), (B) => B.eris.bouton('R', 'compressor')) },
  { nom: 'Drill Lock coupé en forant la tige', id: 'ajouter', incident: faire(et(a(13), (B) => B.s.lock), (B) => B.eris.bouton('R', 'drill-lock')) },
  { nom: 'arrêt d’urgence en forant la tige', id: 'ajouter', incident: estop(et(a(13), (B) => B.s.lock)) },
  { nom: 'arrêt d’urgence à l’avance jusqu’au contact', id: 'ajouter', incident: estop(et(a(12), (B) => B.s.air && B.s.eau)) },
  { nom: 'train relevé trop haut au-dessus des méplats', id: 'remonter', incident: tenir(et(a(6), auxMeplats(1)), 'feed-reverse', 0.6) },
  { nom: 'train relevé trop haut au-dessus des méplats, tige 1', id: 'remonter', incident: tenir(et(a(14), auxMeplats(0)), 'feed-reverse', 0.6) },
  { nom: 'tête relevée au-delà de STAGE 1', id: 'remonter', incident: tenir((B) => { if (!a(10)(B)) return false; if (B.s.makeup) B.eris.bouton('R', 'makeup-breakout'); return true; }, 'feed-reverse', 0.8) },
  { nom: 'marteau relevé trop haut au-dessus des méplats', id: 'forer', incident: tenir(a(17), 'feed-reverse', 1.5) },
  { nom: 'arrêt d’urgence en fin de course', id: 'forer', incident: estop(a(16)) },
  { nom: 'abaissement à 100 % : trop de poids', id: 'forer', incident: faire(a(15), (B) => { B.s.pulldown = 100; }), faute: 'trop-poids' },
  // amorçage (p. 233, étapes 7 à 9) : sans rotation, le trou n'avance pas et l'étape reste ouverte ; trop vite, un conseil
  { nom: 'amorçage sans rotation', id: 'forer', propre: true, incident: dit(tenir(et(a(10), (B) => B.ctx.e.percussion), 'feed-forward', 10), /sans rotation : tourner lentement/, (B) => B.ctx.e.profondeur < 0.035 && B.partie.etape === 9) },
  { nom: 'amorçage à pleine rotation', id: 'forer', propre: true, incident: dit(pousser(et(a(10), (B) => B.ctx.e.percussion), (B) => [['R', sensDe(B, 'rotation-forward')[1], sensDe(B, 'feed-forward')[2]]], 1.5), /Rotation trop rapide pour amorcer/) },
  { nom: 'roc abordé à pleine vitesse', id: 'forer', propre: true, incident: dit(tenir((B) => B.guide.geste()?.ids?.includes('feed-forward') && a(8)(B), 'feed-forward', 8), /Roc abordé trop vite/) },
  // rinçage du trou (p. 200, étape 2) : l'étape attend que l'air ait soufflé ; coupé trop tôt, la bulle le fait remettre
  { nom: 'air coupé avant que le trou soit rincé', id: 'forer', propre: true, incident: faire(et(a(18), (B) => B.ctx.e.rince > 1), (B) => { B.eris.bouton('R', 'water'); for (const x of ['drill-air', 'collar-air']) if (B.eris.actif(x)) B.eris.bouton('R', x); }) },
  // réglages (p. 233, étapes 7 et 13) : roc abordé avec l'abaissement du trou précédent ; foré sans rien régler sous Drill Lock
  { nom: 'roc abordé avec un fort abaissement', id: 'forer', incident: faire(a(8), (B) => { B.s.pulldown = 30; }), faute: 'approche-forte' },
  { nom: 'arrêt d’urgence pendant le réglage de l’abaissement', id: 'forer', incident: estop(a(13)) },
  { nom: 'arrêt d’urgence pendant le réglage de la rotation', id: 'forer', incident: estop(a(14)) },
  { nom: 'fin de course sans régler le poids ni la rotation', id: 'forer', incident: (B) => (B.ctx.vu('fin-course') ? true : a(13)(B) && B.s.lock ? 'main' : false), faute: 'reglages-oublies' },
  { nom: 'retenue poussée trop loin', id: 'ajouter', incident: faire(a(11), (B) => { B.s.holdback = 12; }) },
  // retenue tenue trop longtemps : elle compense l'abaissement, l'avance ne descend plus (p. 253) ; la bulle en fait rendre
  { nom: 'retenue tenue 1,5 s', id: 'ajouter', propre: true, incident: tenir((B) => { if (!a(11)(B)) return false; B.s.couche.drill = 'pulldown-holdback'; return true; }, 'holdback-increase', 1.5) },
  { nom: 'retenue tenue 1,5 s', id: 'blocage', propre: true, incident: tenir((B) => { if (!a(4)(B)) return false; B.s.couche.drill = 'pulldown-holdback'; return true; }, 'holdback-increase', 1.5) },
  { nom: 'retenue tenue 1,3 s dès le départ', id: 'blocage', propre: true, incident: tenir((B) => { if (!a(1)(B)) return false; B.s.couche.drill = 'pulldown-holdback'; return true; }, 'holdback-increase', 1.3) },
  // console éteinte en route : la bulle fait remettre la machine en marche, puis l'air avant de rincer (étape 18)
  { nom: 'console éteinte avant que personne ne vienne', id: 'urgence', incident: faire((B) => B.partie.temps > 2, (B) => B.eris.power()) },
  // arrêt d'urgence, puis console éteinte : à toute étape la bulle remet la machine en marche, même où il ne reste qu'à attendre
  ...[3, 8, 11, 13, 16, 18].map((k) => ({ nom: `arrêt d’urgence puis console éteinte, étape ${k}`, id: 'forer', incident: (() => {
    let n = 0;
    return (B) => { if (!n && !a(k)(B)) return false; if (!n++) B.eris.estop(true); if (n < 0.5 / DT) return 'main'; B.eris.power(); return true; };
  })() })),
  { nom: 'console éteinte avant de rincer le trou', id: 'forer', incident: faire(a(17), (B) => B.eris.power()) },
  // stabilisateurs posés avant de rouler : la foreuse refuse ; la bulle les fait relever
  { nom: 'stabilisateurs abaissés avant de partir', id: 'deplacer', incident: tenir((B) => { if (!a(5)(B)) return false; Object.assign(B.s, { mode: 'setup', modeKey: false }); B.s.couche.setup = 'outrigger'; return true; }, 'front-outrigger-down', 2) },
  // bouton de forage appuyé par erreur pendant un vissage ou un dévissage : la bulle le fait relâcher
  ...[['ajouter', 6], ['ajouter', 8], ['remonter', 9], ['remonter', 14]].flatMap(([id, k]) => ['accrafeed', 'manual-drilling']
    .map((b) => ({ nom: `${b} par erreur, étape ${k}`, id, incident: faire(a(k), (B) => B.eris.bouton('R', b)) }))),
  // angles relus après la première tige (p. 242, étape 5) : le mât, lui, ne bouge pas avec le train dans le trou (p. 171)
  { nom: 'mât pivoté en relisant les angles', id: 'ajouter', faute: 'mat-train', echec: true, incident: pousser(a(16), (B) => { if (B.s.modeKey) B.eris.modeKey(false); return [sensDe(B, 'swing-clockwise')]; }, 0.5) },
  { nom: 'manual-drilling par erreur, étape 3', id: 'ajouter', incident: faire(a(3), (B) => B.eris.bouton('R', 'manual-drilling')) },
  { nom: 'débit d’eau à 0 % : forage à sec', id: 'forer', incident: faire(a(8), (B) => { B.s.debitEau = 0; }), faute: 'a-sec' },
  { nom: 'Reset Hole Depth avant de toucher le roc : à refaire', id: 'forer', incident: faire(a(5), (B) => { B.s.resetProfondeur = (B.s.resetProfondeur || 0) + 1; }) },
  { nom: 'arrêt d’urgence avant que personne ne vienne', id: 'urgence', incident: estop((B) => B.partie.temps > 2) },
  { nom: 'arrêt d’urgence à la reprise du forage', id: 'alarme', faute: 'estop', incident: estop(et(a(10), (B) => B.s.air && B.s.eau)) },
  // travail sur la foreuse après une alarme (p. 47 à 50) : chaque alarme jusqu'au bout sans faute ; sans cadenas ou sans
  // purge, personne ne commence et le bilan le dit ; cadenassée, la foreuse ne démarre pas
  ...PANNES.filter((p) => p.n !== 17).map((p) => ({ nom: `alarme ${p.n}`, id: 'alarme', alarme: p.n, propre: true })),
  { nom: 'faire corriger sans cadenasser', id: 'alarme', alarme: 16, faute: 'sans-cadenas', echec: true, incident: faire(et(a(5), (B) => B.s.compresseur), (B) => {
    if (intervenir(B.ctx, B.partie, 'cadenas') !== 'marche') throw new Error('verrou posé compresseur en marche');
    if (intervenir(B.ctx, B.partie, 'corriger') !== 'sans-cadenas' || B.ctx.panne.corrigee) throw new Error('travail fait sur une foreuse pas cadenassée');
  }) },
  // console éteinte, compresseur et pompe en marche (p. 171, étape 6) : tout s'arrête, mais le bilan le dit
  { nom: 'console éteinte au lieu des boutons', id: 'alarme', alarme: 23, faute: 'console-avant', incident: faire(et(a(5), (B) => B.s.pompe), (B) => { B.eris.power(); if (B.s.power) throw new Error('console encore allumée'); }) },
  { nom: 'faire corriger sans purger l’huile', id: 'alarme', alarme: 16, faute: 'sans-purge', incident: faire((B) => B.ctx.panne.cadenas, (B) => {
    if (intervenir(B.ctx, B.partie, 'corriger') !== 'sans-purge' || B.ctx.panne.corrigee) throw new Error('travail fait sur un circuit sous pression');
  }) },
  { nom: 'pompe et compresseur demandés sous cadenas', id: 'alarme', alarme: 23, propre: true, incident: (() => {
    let n = 0;
    return (B) => {
      if (!B.ctx.panne.cadenas && !n) return false;
      if (!n++) { for (const x of ['hydraulic-pump', 'compressor']) B.eris.bouton('R', x); if (!B.s.pompe || !B.s.compresseur) throw new Error('rien demandé'); return 'main'; }
      if (B.s.pompe || B.s.compresseur) throw new Error('la foreuse a démarré sous cadenas');
      return true;
    };
  })() },
  // trou qui se bloque (p. 241) : réagir tard, pousser avant d'avoir nettoyé ou reculer sans tourner coûte des points ;
  // l'air de rinçage n'est pas indispensable pour dégager le train ; gardé à fond, la bulle le fait réduire quand même
  { nom: 'percussion gardée jusqu’au train coincé', id: 'blocage', faute: 'coince', echec: true, incident: (B) => (B.ctx.vu('coince') ? true : B.ctx.vu('blocage') ? 'main' : false) },
  { nom: 'avance poussée avant d’avoir nettoyé', id: 'blocage', faute: 'force', incident: pousser(a(2), (B) => [['R', sensDe(B, 'rotation-forward')[1], sensDe(B, 'feed-forward')[2]]], 4) },
  { nom: 'avance reculée sans rotation', id: 'blocage', faute: 'sans-rotation', incident: tenir(a(2), 'feed-reverse', 3) },
  { nom: 'Drill Lock coupé avant le blocage', id: 'blocage', propre: true, incident: faire((B) => B.partie.temps > 2, (B) => { if (B.ctx.vu('blocage')) throw new Error('trou déjà bloqué'); B.eris.bouton('R', 'drill-lock'); }) },
  { nom: 'trou nettoyé sans air', id: 'blocage', propre: true, incident: faire(a(2), (B) => { for (const x of ['water', 'drill-air']) B.eris.bouton('R', x); if (B.s.air || B.s.eau) throw new Error('air ou eau encore ouverts'); }) },
  { nom: 'trou nettoyé à l’air de forage', id: 'blocage', propre: true, incident: (() => {
    let t = 0;
    return (B, { stick }) => {
      if (!t && !a(2)(B)) return false;
      if (B.ctx.vu('trou-propre')) { stick('R', 0, 0); if (!a(2)(B) || !B.s.air) throw new Error('air de forage déjà réduit, ou étape passée sans le réduire'); return true; }
      stick('R', sensDe(B, 'rotation-forward')[1], (t += DT) < 1 ? sensDe(B, 'feed-reverse')[2] : 0);
      return 'main';
    };
  })() },
  { nom: 'air de forage remis avant le collet', id: 'blocage', propre: true, incident: faire(a(5), (B) => { B.eris.bouton('R', 'drill-air'); if (!B.s.air || B.s.collar) throw new Error('air de forage pas remis'); }) },
  // collet sauté : foré à la manette, à l'air de forage, jusqu'au bout de la course ; la partie ne reste pas bloquée
  { nom: 'collet sauté, foré jusqu’au bout de la course', id: 'blocage', propre: true, incident: (() => {
    let parti = false, loin = false;
    return (B, { stick }) => {
      if (!parti && !a(5)(B)) return false;
      if (!parti) { parti = true; B.eris.bouton('R', 'drill-air'); }
      loin ||= B.ctx.e.profondeur > B.ctx.e.propre + 0.19;
      if (a(6)(B) && !loin) throw new Error('collet compté à l’air de forage');
      if (B.ctx.v('feed') <= B.rig.bodies.get('feed').min + 1e-3) { stick('R', 0, 0); return true; }
      stick('R', sensDe(B, 'rotation-forward')[1], sensDe(B, 'feed-forward')[2]);
      return 'main';
    };
  })() },
  { nom: 'arrêt d’urgence dans un trou qui se bloque', id: 'blocage', faute: 'estop', incident: estop((B) => B.ctx.vu('blocage')) },
  // l'aide est resté sur le trajet (p. 161, étape 4) : la bulle le fait écarter ; dit libre trop vite, la zone reste à vérifier
  { nom: 'l’aide devant la foreuse', id: 'deplacer', cote: 'devant', propre: true },
  { nom: 'l’aide derrière la foreuse, voie dite libre', id: 'deplacer', cote: 'derriere', faute: 'zone-manque', incident: (B) => {
    if (!B.ctx.zone.vus.has('devant')) return false;
    if (repondreZone(B.ctx, B.partie, 'derriere', 'libre') !== 'manque' || B.ctx.zoneLibre) throw new Error('zone validée avec l’aide derrière la foreuse');
    return true;
  } },
  // mât dérangé une fois réglé (p. 171, étapes 1 et 3 ; p. 242, étape 4) : la bulle le ramène avant les élindes ; laissé de
  // travers à la fin, la faute donne l'écart
  { nom: 'mât balancé avant de poser le pied', id: 'mise-en-place', propre: true, incident: tenir(a(7), 'swing-clockwise', 1.2) },
  { nom: 'mât glissé avant de poser le pied', id: 'mise-en-place', propre: true, incident: tenir(a(7), 'mast-slide-left', 1.2) },
  { nom: 'Dump Down par erreur en centrant le mât', id: 'mise-en-place', propre: true, incident: tenir(a(6), 'dump-down', 1) },
  { nom: 'Dump Down par erreur en posant le pied', id: 'mise-en-place', propre: true, incident: tenir(a(7), 'dump-down', 1) },
  { nom: 'avance rentrée en dressant le mât', id: 'mise-en-place', incident: tenir(et(a(4), (B) => B.ctx.v('tilt') < 1.2), 'feed-retract', 2.6) },
  // stabilisateur relevé mât dressé (étape 6) : la faute compte (p. 37), et la bulle le fait remettre au sol
  ...[['lower-stinger-out', 'stinger', 3], ['upper-stinger-out', 'stinger', 5], ['front-outrigger-up', 'outrigger', 4], ['rear-outrigger-up', 'outrigger', 6, 'mat-avant-stab']]
    .map(([f, couche, k, faute]) => ({ nom: `${f} par erreur, étape ${k}`, id: 'mise-en-place', propre: !faute, faute, incident: tenir((B) => { if (!a(k)(B)) return false; B.s.couche.setup = couche; return true; }, f, 2),
      fin: (B) => ['outL', 'outR', 'jackL', 'jackR'].every((b) => B.ctx.v(b) < 0.03) })),
  { nom: 'mât glissé pendant la pose des élindes', id: 'mise-en-place', faute: 'axe-cote', incident: tenir((B) => { if (!a(8)(B)) return false; B.eris.bouton('L', 'feed'); return true; }, 'mast-slide-right', 1.2),
    fin: (B) => / : ([6-9]|\d\d) cm/.test(B.partie.fautes.find((f) => f.id === 'axe-cote')?.t.fr) },
  { nom: 'mât balancé, puis pied posé sans relire Swing', id: 'mise-en-place', faute: 'swing-fin', echec: true, incident: (() => {
    let n = 0;
    return (B, { stick }) => {
      if (!n && !a(7)(B)) return false;
      stick('L', 0, 0); stick('R', 0, 0);
      if (a(8)(B)) return true;
      stick(...sensDe(B, (n += DT) < 1.5 ? 'swing-counterclockwise' : 'feed-extend'));
      return 'main';
    };
  })(), fin: (B) => /[1-9],\d° d’écart/.test(B.partie.fautes.find((f) => f.id === 'swing-fin')?.t.fr) },
  // arrêt d'urgence sans danger (p. 44, 46) : même faute partout ; justifié tant que quelqu'un est sur le trajet
  { nom: 'arrêt d’urgence en roulant, voie libre', id: 'deplacer', faute: 'estop', incident: estop(et(a(5), (B) => B.ctx.ecartCible() > -8)) },
  { nom: 'arrêt d’urgence, quelqu’un sur le trajet', id: 'deplacer', cote: 'devant', propre: true, incident: estop((B) => B.ctx.zone.qui && B.partie.temps > 1) },
  // rouler avant d'avoir vérifié la zone (p. 161, étape 4) : la vérification faite après coup ne l'efface pas
  { nom: 'trajet fait avant de vérifier la zone', id: 'deplacer', faute: 'sans-zone', incident: (() => {
    let n = 0;
    return (B, { stick }) => {
      const { s, eris, ctx } = B;
      if (!n++) { eris.bouton('R', 'horn'); return 'main'; }
      if (s.mode !== 'tram') Object.assign(s, { mode: 'tram', modeKey: false });
      eris.tramEnable(true);
      if (ctx.ecartCible() < -9) { stick(...sensDe(B, 'tram-forward')); return 'main'; }
      stick('L', 0, 0); stick('R', 0, 0); eris.tramEnable(false);
      if (B.partie.etape) throw new Error('zone validée sans être vérifiée');
      return true;
    };
  })() },
  // repli : ce qui abîme ou déstabilise la foreuse coûte des points ; mât décentré ou avance trop rentrée, la bulle répare
  { nom: 'arrêt d’urgence au lieu des boutons', id: 'replier', incident: estop(a(13)), faute: 'estop', echec: true },
  { nom: 'console éteinte avant le compresseur et la pompe', id: 'replier', incident: faire(a(13), (B) => B.eris.power()), faute: 'console-avant', echec: true },
  { nom: 'stabilisateurs relevés avant de coucher le mât', id: 'replier', incident: tenir((B) => { if (!a(5)(B)) return false; B.eris.bouton('L', 'outrigger'); return true; }, 'front-outrigger-up', 2), faute: 'stab-avant-mat' },
  { nom: 'mât balancé avant de le coucher', id: 'replier', incident: tenir(a(5), 'swing-clockwise', 0.6) },
  { nom: 'mât glissé avant de le coucher', id: 'replier', incident: tenir(a(5), 'mast-slide-left', 0.8) },
  { nom: 'avance trop rentrée avant de coucher le mât', id: 'replier', incident: tenir(a(5), 'feed-retract', 5) },
  { nom: 'départ sans avertir', id: 'replier', incident: tenir((B) => { if (!a(8)(B)) return false; Object.assign(B.s, { mode: 'tram', modeKey: false }); B.eris.tramEnable(true); return true; }, 'tram-reverse', 1), faute: 'sans-klaxon' },
  // joint cassé dès 15° : l'étape attend 60° (p. 205, étape 5)
  { nom: 'rotation inverse trop courte : joint cassé avant 60°', id: 'remonter', incident: (() => {
    let n = 0;
    return (B, { stick }) => {
      if (!a(4)(B) && !n) return false;
      const { td } = B.ctx.e;
      stick('L', 0, 0);
      if (!td?.casse) { stick('R', ...sensDe(B, 'rotation-reverse').slice(1), true); return 'main'; }
      stick('R', 0, 0);
      if (++n < 0.5 / DT) return 'main';
      if (td.quart < 60 * DEG && B.partie.etape !== 3) throw new Error(`étape 4 validée à ${(td.quart / DEG).toFixed(0)}°`);
      B.dit = `joint cassé à ${(td.quart / DEG).toFixed(0)}°, étape ${B.partie.etape + 1}`;
      return true;
    };
  })() },
  // piston cannelé (p. 203 à 207) appuyé par erreur, ou coupé avec la console : la bulle le remet d'abord dans le bon état ;
  // jamais de rotation vers l'avant avec lui, et la tête revissée si elle s'est détachée
  ...[['ajouter', 3], ['ajouter', 6], ['ajouter', 8], ['remonter', 6], ['remonter', 7], ['remonter', 9], ['remonter', 13]]
    .map(([id, k]) => ({ nom: `Spline Piston par erreur, étape ${k}`, id, propre: true, incident: faire(a(k), (B) => B.eris.bouton('R', 'spline-piston')) })),
  { nom: 'rotation inverse trop longue', id: 'remonter', faute: 'quart-tour', incident: tenir(a(4), 'rotation-reverse', 1.2) },
  { nom: 'console éteinte, bras sur la tige', id: 'remonter', propre: true, incident: faire(et(a(8), (B) => B.ctx.e.bras < 0.01), (B) => B.eris.power()) },
  // carrousel arrêté entre deux alvéoles : il refuserait le bras et la tige, la bulle finit d'abord de le tourner
  ...['ajouter', 'remonter'].map((id) => ({ nom: 'console éteinte, carrousel en rotation', id, propre: true, incident: faire((B) => Math.abs(B.ctx.v('carousel') - B.ctx.train.E.carCible) > 0.05, (B) => B.eris.power()) })),
  // fausses manœuvres trouvées en jouant au hasard : l'avance touchée avant Slip In, les pinces refermées trop longtemps,
  // un stabilisateur relevé ou l'avance rentrée avant de passer en DRILL
  ...[['ajouter', 1, 'feed-forward'], ['remonter', 3, 'feed-reverse']].map(([id, k, f]) => ({ nom: 'avance touchée avant Slip In', id, propre: true, incident: tenir(a(k), f, 1.3) })),
  { nom: 'pinces refermées trop longtemps', id: 'remonter', propre: true, incident: tenir(a(9), 'clamp-close', 1.5) },
  ...[['front-outrigger-up', 'outrigger'], ['rear-outrigger-up', 'outrigger'], ['feed-retract', 'feed']]
    .map(([f, couche]) => ({ nom: `${f} par erreur avant de passer en DRILL`, id: 'forer', propre: true, incident: tenir((B) => { if (!a(2)(B)) return false; Object.assign(B.s, { mode: 'setup', modeKey: false }); B.s.couche.setup = couche; return true; }, f, 2) })),
  { nom: 'autre champ choisi avant la profondeur', id: 'forer', propre: true, incident: tenir(et(a(1), (B) => B.s.champ === 1 && B.eris.couche() === 'hole'), 'scroll-right', 0.4) },
  ...[['forer', 13], ['forer', 17], ['ajouter', 12]].map(([id, k]) => ({ nom: `Reverse Drilling par erreur, étape ${k}`, id, incident: faire(a(k), (B) => { B.eris.bouton('R', 'reverse-drilling'); if (!B.s.reverse) throw new Error('forage inversé pas enclenché'); }) })),
  ...[['ajouter', 11], ['blocage', 1], ['blocage', 4]].map(([id, k]) => ({ nom: `abaissement coupé, étape ${k}`, id, propre: true, incident: tenir((B) => { if (!a(k)(B)) return false; B.s.couche.drill = 'pulldown-holdback'; return true; }, 'pulldown-decrease', 1.5) })),
  { nom: 'arrêt d’urgence en relevant le train', id: 'remonter', incident: estop(et((B) => B.ctx.e.plaque === 'ouverte', relevant)) },
);
// ---------------------------------------------------------------- la foreuse prend feu (p. 51 à 55, 76) : feu.js
/** L'apprenant ne fait plus rien tant que quand(B). */
const tarder = (debut, quand) => { let n = 0; return (B) => { if (!n && !debut(B)) return false; n = 1; return quand(B) ? 'main' : true; }; };
/** Arrêt d'urgence relâché, gardé ainsi une demi-seconde (l'opérateur du banc le remettrait au même pas). */
const relacher = (quand) => { let n = 0; return (B) => { if (!n && !quand(B)) return false; B.eris.estop(false); return ++n > 0.5 / DT ? true : 'main'; }; };
/** Réponse id au panneau, à l'étape k : elle doit donner le message attendu. */
const repond = (k, id, attendu) => faire(a(k), (B) => { const r = repondreFeu(B.ctx, B.partie, id); if (r !== attendu) throw new Error(`« ${id} » : ${r}, ${attendu} attendu`); });
/** Dès le départ du feu, avant que l'opérateur du banc n'enfonce le bouton rouge (il le fait au plus tard 0,85 s après). */
const auFeu = (B) => { if (B.ctx.feu.parti && B.s.estop) throw new Error('arrêt d’urgence déjà enfoncé'); return B.ctx.feu.parti; };
cas.push(
  // l'ordre du manuel, gestes à côté sans conséquence : couvercle ouvert avant le feu, interrupteur lâché trop tôt, système
  // activé sans avoir répondu sur l'extincteur, Drill Lock coupé avant le bouton rouge
  { nom: 'interrupteur du système extincteur essayé avant le feu', id: 'feu', propre: true, incident: faire((B) => B.partie.temps > 1, (B) => {
    for (const [g, m] of [['actionner', null], ['couvercle', 'couvercle'], ['bref', 'bref'], ['actionner', 'sans-feu']]) if (gesteActionneur(B.ctx, B.partie, g) !== m) throw new Error(`${g} : ${m} attendu`);
    if (B.ctx.feu.actif || B.s.alarmes.length) throw new Error('système déclenché sans feu');
  }) },
  { nom: 'système activé sans répondre sur l’extincteur', id: 'feu', propre: true, incident: faire(a(3), (B) => { gesteActionneur(B.ctx, B.partie, 'couvercle'); gesteActionneur(B.ctx, B.partie, 'actionner'); if (!B.ctx.feu.actif || !B.s.alarmes.some((x) => x.n === 2)) throw new Error('alarme 2 attendue (p. 131)'); }) },
  { nom: 'Drill Lock coupé, puis arrêt d’urgence', id: 'feu', propre: true, incident: faire(auFeu, (B) => { B.eris.bouton('R', 'drill-lock'); }) },
  // mauvais ordre, ou trop tard : la faute, sa page, et le scénario se termine quand même
  { nom: 'foreuse en feu laissée en marche', id: 'feu', faute: 'arret-tard', incident: tarder(auFeu, (B) => B.ctx.feu.age < LIMITES.arret + 1) },
  { nom: 'système extincteur activé foreuse en marche', id: 'feu', faute: 'systeme-en-marche', incident: faire(auFeu, (B) => { gesteActionneur(B.ctx, B.partie, 'couvercle'); gesteActionneur(B.ctx, B.partie, 'actionner'); }) },
  { nom: 'extincteur portatif à côté des flammes', id: 'feu', faute: 'risque', echec: true, incident: repond(3, 'prendre', 'risque') },
  { nom: 'eau sur le feu', id: 'feu', faute: 'eau', incident: faire(a(4), (B) => B.partie.evenement({ type: 'feu-eau' })) },
  { nom: 'système extincteur activé trop tard', id: 'feu', faute: 'feu-perdu', echec: true, incident: tarder(a(4), (B) => B.ctx.feu.age < LIMITES.systeme - 2) },
  { nom: 'resté près de la foreuse à la décharge', id: 'feu', faute: 'reste-pres', incident: tarder(a(5), (B) => !B.ctx.feu.decharge) },
  { nom: 'sortie choisie le long de la foreuse', id: 'feu', faute: 'sans-issue', echec: true, incident: repond(5, 'foreuse', 'sans-issue') },
  { nom: 'nouveau foyer laissé brûler', id: 'feu', faute: 'reprise-tard', incident: tarder((B) => B.ctx.feu.foyer, (B) => B.ctx.feu.ageFoyer < LIMITES.reprise + 1) },
  { nom: 'extincteur jamais pris : le feu reprend quand même', id: 'feu', faute: 'reprise-tard', incident: tarder(a(6), (B) => !B.ctx.feu.foyer || B.ctx.feu.ageFoyer < LIMITES.reprise + 1) },
  // arrêt d'urgence relâché après le feu, une demi-seconde : la bulle le fait enfoncer de nouveau, à toutes les étapes
  ...[3, 4, 5, 6, 7, 8].map((k) => ({ nom: `arrêt d’urgence relâché après le feu, étape ${k}`, id: 'feu', faute: 'relache', incident: relacher(a(k)) })),
  // avant le feu : arrêt sans danger, console éteinte, forage arrêté ; le feu part une fois la foreuse remise en marche
  { nom: 'arrêt d’urgence avant le feu', id: 'feu', faute: 'estop', incident: estop((B) => B.partie.temps > 2 && !B.ctx.feu.parti) },
  { nom: 'console éteinte avant le feu', id: 'feu', propre: true, incident: faire((B) => B.partie.temps > 2, (B) => B.eris.power()) },
  { nom: 'Drill Lock coupé avant le feu', id: 'feu', propre: true, incident: faire((B) => B.partie.temps > 2, (B) => { if (B.ctx.feu.parti) throw new Error('feu déjà parti'); B.eris.bouton('R', 'drill-lock'); }) },
  { nom: 'console éteinte au lieu de l’arrêt d’urgence', id: 'feu', propre: true, incident: faire(auFeu, (B) => { B.eris.power(); if (demandeFeu(B.ctx)) throw new Error('le panneau pose une question avant l’arrêt d’urgence'); }) },
  // mauvaises réponses sans faute : extincteur laissé flammes éteintes, jet sans flammes
  { nom: 'extincteur laissé une fois les flammes éteintes', id: 'feu', propre: true, incident: faire((B) => B.ctx.feu.eteint, (B) => { if (repondreFeu(B.ctx, B.partie, 'distance') !== 'a-prendre' || B.ctx.feu.extincteur) throw new Error('réponse acceptée'); }) },
  { nom: 'jet avant que le feu reprenne', id: 'feu', propre: true, incident: faire((B) => B.ctx.feu.extincteur && !B.ctx.feu.foyer, (B) => { if (repondreFeu(B.ctx, B.partie, 'viser') !== 'rien' || B.ctx.feu.jet) throw new Error('jet parti sans flammes'); }) },
);
// ---------------------------------------------------------------- déplacement de la DU311 : mât et élindes (p. 161)
/** Tram Forward tenu 3 s depuis le départ du scénario id et la pose P : distance (m), événements et message. */
function rouler(id, P = {}) {
  const B = lancer(id), { eris, s, pilote, rig } = B, ev = [];
  pilote.on((x) => ev.push(x.cle || x.type));
  for (const [k, v] of Object.entries({ outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18, ...P })) rig.set(k, v);
  rig.apply();
  Object.assign(s, { mode: 'tram', modeKey: false }); s.ampli = { L: { x: 1, y: 1 }, R: { x: 1, y: 1 } };
  const { x, z } = pilote.etat.pose;
  eris.tramEnable(true);
  const [side, sx, sy] = sensDe(B, 'tram-forward');
  for (let t = 0; t < 3; t += DT) { eris.stick(side, sx, sy); eris.tick(DT); pilote.pas(DT); }
  return { d: Math.hypot(pilote.etat.pose.x - x, pilote.etat.pose.z - z), ev, msg: pilote.etat.msg?.texte ?? '' };
}
if (SEUL ? SEUL === 'rouler' : PART === 1 && !T_SEULE) {
  for (const [nom, r, ok] of [
    ['mât couché', rouler('deplacer'), (q) => q.d > 0.5 && !q.ev.includes('mat-dresse') && !q.ev.includes('il-drive')],
    ['mât dressé, élindes rentrées', rouler('mise-en-place', { tilt: 20 * DEG }), (q) => q.ev.filter((x) => x === 'mat-dresse').length === 1 && /p\. 161/.test(q.msg)],
    ['mât dressé, élindes en appui', rouler('forer'), (q) => q.d < 0.001 && q.ev.includes('il-drive') && /rentrer les élindes/.test(q.msg)],
  ]) {
    const bon = ok(r);
    if (!bon) echecs++;
    console.log(`${bon ? '✓' : '✕'} rouler, ${nom} : ${r.d.toFixed(2)} m, ${[...new Set(r.ev)].join(' ') || 'rien'}, « ${r.msg} »`);
  }
}

// ---------------------------------------------------------------- personnes et obstacles sur le chemin (p. 39 ; p. 161, étape 4)
/** Écart (m) entre l'emprise au sol de la foreuse (deux châssis, points de pilote.emprise) et un point ; 0 dessous. */
function ecartEmprise(pilote, o) {
  const p = pilote.emprise();
  let d = Infinity;
  for (const P of [[p[0], p[2], p[3], p[1]], [p[4], p[6], p[8], p[9], p[7], p[5]]]) {
    let dedans = true;
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], ux = bx - ax, uz = bz - az;
      if (ux * (o.z - az) - uz * (o.x - ax) < 0) dedans = false;
      const k = Math.min(1, Math.max(0, ((o.x - ax) * ux + (o.z - az) * uz) / (ux * ux + uz * uz)));
      d = Math.min(d, Math.hypot(o.x - ax - k * ux, o.z - az - k * uz));
    }
    if (dedans) return 0;
  }
  return d;
}
/** Roule vers l'opérateur depuis le trou, machine décalée de dz (m) sur le côté : la fonction id, tenue sec secondes. */
function foncer({ dz = 0, dx = 0, sec = 15, id = 'tram-forward', autres = {} } = {}) {
  const B = lancer('deplacer'), { eris, s, pilote, partie, rig } = B, ev = [];
  const O = { ...postes(machine311().CIBLE), ...autres };
  pilote.setObstacles(() => Object.values(O));
  pilote.on((x) => { if (x.type === 'collision') ev.push(x.quoi); });
  Object.assign(s, { mode: 'tram', modeKey: false }); s.ampli = { L: { x: 1, y: 1 }, R: { x: 1, y: 1 } };
  pilote.etat.pose.x += 13 + dx; pilote.etat.pose.z += dz; pilote.poser(); rig.apply();
  const x0 = pilote.etat.pose.x, touche = new Map();
  const tenirAxe = (f, t) => {
    eris.tramEnable(true);
    const [side, sx, sy] = sensDe(B, f);
    for (let k = 0; k < t; k += DT) {
      eris.stick(side, sx, sy); eris.tick(DT); pilote.pas(DT); partie.pas(DT);
      for (const [nom, o] of Object.entries(O)) if (!touche.has(nom) && ecartEmprise(pilote, o) < o.r - 0.02) touche.set(nom, Math.hypot(pilote.etat.pose.x - x0));
    }
  };
  tenirAxe(id, sec);
  const d = pilote.etat.pose.x - x0, msg = pilote.etat.msg?.texte ?? '', gamma = rig.get('front');
  const recule = () => { const a0 = pilote.etat.pose.x; tenirAxe('tram-reverse', 1.5); return a0 - pilote.etat.pose.x; };
  return { d, ev, msg, gamma, partie, touche: [...touche].map(([n, m]) => `${n} après ${m.toFixed(1)} m`), recule };
}
if (SEUL ? SEUL === 'personne' : PART === 2 && !T_SEULE) {
  const P = postes(machine311().CIBLE);
  const fautes = (q) => q.partie.fautes.map((f) => f.id);
  for (const [nom, o, ok] of [
    ['vers la télécommande (0,9 m de côté)', { dz: 0.9 }, (q) => q.ev.join() === 'obstacle' && /Obstacle devant la foreuse/.test(q.msg) && fautes(q).includes('paroi')],
    ['vers l’aide (1,3 m de l’autre côté)', { dz: -1.3 }, (q) => q.ev.join() === 'personne' && /Une personne est devant la foreuse/.test(q.msg) && fautes(q).includes('personne') && q.partie.fini && !q.partie.reussi],
    ['vers l’opérateur à pied devant la machine', { autres: { operateur: { ...P.operateur, z: 0.2 } } }, (q) => q.ev.join() === 'personne' && fautes(q).includes('personne')],
    ['braquage vers une personne à côté du mât', { sec: 6, id: 'steering-left', autres: { operateur: { ...P.operateur, x: machine311().CIBLE.x + 0.3, z: 1.5 } } }, (q) => q.ev.join() === 'personne' && Math.abs(q.gamma) > 0.02],
  ]) {
    const q = foncer(o), libre = q.recule();
    const bon = ok(q) && !q.touche.length && (o.id || libre > 0.3);
    if (!bon) echecs++;
    console.log(`${bon ? '✓' : '✕'} foncer, ${nom} : ${q.d.toFixed(2)} m, collision ${q.ev.join(' ') || 'aucune'}, contact ${q.touche.join(', ') || 'aucun'}, fautes ${fautes(q).join(' ') || 'aucune'}, recul ${libre.toFixed(2)} m, « ${q.msg} »`);
  }
}

// ---------------------------------------------------------------- défauts de l'inspection (p. 155 à 158)
// Tous les points peuvent être en défaut. De la vue de chaque point dont le défaut se voit (voir), l'endroit à regarder se
// voit : rien de la machine ne le cache. Ce qui montre le défaut touche la machine (ou le sol) : rien ne flotte devant elle.
if (SEUL ? SEUL === 'defauts' : PART === 3 && !T_SEULE) {
  const { model, rig, scene } = machine311();
  lancer('inspection');
  const ecrous = detacherEcrous(model.root);
  const D = creerDefauts({ racine: model.root, ecrous, scene, hSol: () => 0 });
  rig.apply();
  const rayon = new THREE.Raycaster(), pieces = [], siens = new Set(), ecrou = A_VOIR.pneus[SANS_ECROU[0]];
  for (const o of [ecrous, ...D.objets.goujons, D.objets.coupe, D.objets.cadran, D.objets.flaque]) o.traverse((x) => siens.add(x));
  // roue de rechange, câble CAN et télécommande (repères 3, 4 et 5) : la page les pose ailleurs dans la galerie (main.js)
  for (const o of model.root.userData.parts) if (['3', '4', '5'].includes(o.userData.partRef)) o.traverse((x) => siens.add(x));
  model.root.updateMatrixWorld(true);
  model.root.traverse((o) => { if (o.isMesh && o.visible && !siens.has(o)) pieces.push(o); });
  const tous = pointsADefaut(SCENARIOS.find((x) => x.id === 'inspection'));
  if (tous.length !== 11) { echecs++; console.log(`✕ inspection : ${tous.length} points peuvent être en défaut, 11 attendus`); }
  for (const p of tous.filter((x) => x.voir)) {
    const cam = model.root.localToWorld(new THREE.Vector3(...p.vue)), caches = [];
    for (const v of A_VOIR[p.id]) {
      const d = model.root.localToWorld(v.clone()).sub(cam), L = d.length();
      rayon.set(cam, d.normalize()); rayon.near = 0.05; rayon.far = L - 0.003;
      const h = rayon.intersectObjects(pieces, false)[0];
      if (h) caches.push(`${h.object.material?.name || 'pièce'} à ${h.distance.toFixed(2)} m sur ${L.toFixed(2)}`);
    }
    // les deux états diffèrent à l'écran
    const vu = () => ({ huile: D.objets.flaque.visible, pneus: ecrous.visible, cable: D.objets.coupe.visible, extincteur: D.objets.aiguille.rotation.z.toFixed(1) })[p.id];
    D.poser(new Set()); const sain = vu();
    D.poser(new Set([p.id])); const abime = vu();
    D.poser(new Set());
    // jeu entre l'objet et la pièce qui le porte (m) : rayon tiré du dehors, qui touche l'objet puis la pièce. Écrou sur le
    // voile (haut de 1,1 po), gaine ouverte à fleur du câble, cadran sur la tête de l'extincteur ; flaque : posée au sol
    const [objet, v, u, epais] = {
      huile: [], pneus: [ecrous, ecrou.clone().setX(ecrou.x + 0.012), new THREE.Vector3(0, 0, -1), 1.1 * 0.0254],
      cable: [D.objets.coupe, A_VOIR.cable[0], D.objets.coupe.position.clone().sub(A_VOIR.cable[0]).normalize(), 0], extincteur: [D.objets.cadran, A_VOIR.extincteur[0], new THREE.Vector3(0, 0, 1), 0],
    }[p.id];
    let jeu = 0;
    if (objet) {
      objet.visible = true; model.root.updateMatrixWorld(true);
      rayon.set(model.root.localToWorld(v.clone().addScaledVector(u, -0.05)), u.clone().transformDirection(model.root.matrixWorld)); rayon.near = 0; rayon.far = 0.5;
      const [a, b] = [rayon.intersectObject(objet, true)[0], rayon.intersectObjects(pieces, false)[0]];
      jeu = a && b ? Math.abs(b.distance - a.distance - epais) : Infinity;
      D.poser(new Set());
    }
    const bon = !caches.length && sain !== abime && jeu < 0.004;
    if (!bon) echecs++;
    console.log(`${bon ? '✓' : '✕'} défaut visible, ${p.id} : ${A_VOIR[p.id].length} endroit(s) à voir, ${caches.length ? `caché par ${caches.join(' ; ')}` : 'rien devant'} ; sans défaut ${sain}, en défaut ${abime} ; jeu avec la pièce ${(jeu * 1000).toFixed(1)} mm`);
  }
  for (const o of [...D.objets.goujons, D.objets.coupe, D.objets.cadran, D.objets.flaque]) o.removeFromParent();
}

if (T_SEULE) cas.length = 0;
// ---------------------------------------------------------------- DU311-T
const { preparerT, casT, placeDuMat, messageAuSol } = await import('./check-guide-du-t.mjs');
const outils = { a, et, tenir, faire, estop, pousser, sensDe, DEG };
cas.push(...casT(outils));
let lancerT = null;

let joues = 0;
for (const [i, c] of cas.entries()) {
  if (i % PARTS !== PART - 1) continue;
  if (SEUL && c.nom !== SEUL && !(SEUL.startsWith('~') && c.nom.includes(SEUL.slice(1))) && SEUL !== `@${c.id}`) continue;
  if (c.t && !lancerT) {
    lancerT = await preparerT();
    const msg = messageAuSol(lancerT), utile = /rentrer un peu l’avance/.test(msg);
    if (!utile) echecs++;
    console.log(`${utile ? '✓' : '✕'} DU311-T, pied du mât au sol, Dump Up tenu : « ${msg} »`);
    for (const m of await placeDuMat(lancerT)) {
      if (!m.ok) echecs++;
      console.log(`${m.ok ? '✓' : '✕'} DU311-T, place du mât au poste de forage : ${m.nom}, avance ${(m.avance * 100).toFixed(1)} cm, ${(m.toit * 100).toFixed(1)} cm sous le toit, ${(m.sol * 100).toFixed(1)} cm au-dessus du sol`);
    }
  }
  joues++;
  const B = c.t ? lancerT(c.id, c) : lancer(c.id, c);
  const r = suivre(B, { incident: c.incident, reaction: c.reaction });
  // faute : celle que la fausse manœuvre doit faire compter ; echec : elle ne doit pas laisser réussir
  // bulle suivie à la lettre : elle fait aussi reprendre les réglages de forage après un arrêt
  const oubli = c.faute !== 'reglages-oublies' && B.partie.fautes.some((f) => f.id === 'reglages-oublies');
  const bon = r === 'fini' && !oubli && (!B.def.avis || B.averti) && (!c.fin || c.fin(B)) && (!c.propre || (B.partie.reussi && !B.partie.fautes.length)) && (!c.faute || B.partie.fautes.some((f) => f.id === c.faute)) && !(c.echec && B.partie.reussi);
  if (!bon) echecs++;
  console.log(`${bon ? '✓' : '✕'} ${c.id} — ${c.nom} : ${r}, note ${B.partie.note ?? '-'}, ${B.partie.temps.toFixed(0)} s${B.partie.fautes.length ? `, fautes ${B.partie.fautes.map((f) => f.id).join(' ')}` : ''}`);
}
console.log(echecs ? `✕ ${echecs} cas en échec` : `✓ bulle d’aide : ${joues} parcours menés au bout`);
process.exit(echecs ? 1 : 0);
