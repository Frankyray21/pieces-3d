// Banc de la DU311-T pour check-guide-du.mjs : la machine du manuel de pièces 10680, son pilote, sa console et ses
// scénarios, sans page ni travailleurs dessinés ; mêmes départs, même galerie et mêmes obstacles que t/main-t.js.
// L'aide qui traverse devant la foreuse (t-urgence) est un point qui marche.
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import * as shapes from '../src/viewer/shapes.js';
import builders from '../src/models/du311/index.js';
import { Rig } from '../src/sim/kinematics.js';
import { createPlant } from '../src/sim/plant.js';
import * as DT311 from '../src/sim/du311-t.js';
import { enveloppes } from '../src/sim/enveloppe.js';
import { createSim } from '../src/ui/features/prise-en-main/eris.js';
import { creerGuide } from '../src/simulateur-du/guide.js';
import { construitGalerie } from '../src/simulateur-du/decor/galerie.js';
import { creerPartie } from '../src/simulateur-du/scenarios.js';

const DEG = Math.PI / 180;
const V3 = THREE.Vector3;

/** Construit la machine une fois ; rend lancer(id, cas) : console, pilote et partie neufs pour un scénario. */
export async function preparerT() {
  const { creerChenilles } = await import('../src/simulateur-du/t/chenilles.js');
  const { creerPiloteT } = await import('../src/simulateur-du/t/pilote-t.js');
  const { SCENARIOS_T } = await import('../src/simulateur-du/t/scenarios-t.js');
  const { galerieDuPoste } = await import('../src/simulateur-du/t/poste-t.js');
  const { PROFIL, profilReleve } = await import('../src/simulateur-du/scene.js');
  const { GUIDES_T } = await import('../src/simulateur-du/t/guides-t.js');
  // machine : comme construireMachine (t/main-t.js), sans tranches ni qualité
  const model = buildProcedural(builders, 'P010');
  const parRepere = (asm, ref) => (asm.userData.parts || []).filter((p) => p.userData.partRef === ref);
  const retirer = (asm, piece) => { piece.removeFromParent(); asm.userData.parts = asm.userData.parts.filter((p) => p !== piece); };
  const [chassis] = parRepere(model.root, '4');
  for (const simple of parRepere(chassis, '30')) retirer(chassis, simple);
  model.root.add(buildProcedural(builders, 'P328').root);
  const [options] = parRepere(model.root, '5');
  for (const p of [...(options?.userData.parts || [])]) if (p.userData.partRef !== '9') retirer(options, p);
  const chenilles = creerChenilles(model.root, shapes);
  const rep = DT311.etiqueterDU311T(model.root);
  const rig = new Rig(model.root, { bodies: DT311.BODIES, rules: [] }, shapes);
  rig.sweepRams(); rig.buildRams(); rig.apply();
  const env = enveloppes(rig, model.root, { extra: { chassis: chenilles.coins } });
  const plant = createPlant(rig, DT311);
  new THREE.Scene().add(model.root);

  const AXE_X = rep.axe.a[0], CIBLE = new V3(9, 0, 0);
  const poste = galerieDuPoste({ rig, env, axeX: AXE_X, cible: CIBLE, elindes: rep.toit.map((p) => p.p), PROFIL });
  const { hauteurToit } = construitGalerie({ pas: 0.1, toitMin: 0, PROFIL: profilReleve(poste.releve), calages: poste.calages });
  // télécommande, câble et foreur (t/main-t.js : setObstacles, OU_TELECOMMANDE, OU_CABLE, POSTE)
  const FIXES = [{ x: CIBLE.x + 4.0, z: 1.7, r: 0.5, quoi: 'obstacle' }, { x: CIBLE.x + 4.6, z: 2.2, r: 0.45, quoi: 'obstacle' }, { x: CIBLE.x + 4.45, z: 1.9, r: 0.55, quoi: 'personne' }];

  /** cote : −1 ou 1, côté du décalage de départ ; decale : son ampleur (0 à 1). Au hasard dans la page. */
  return function lancerT(id, { cote = 1, decale = 0.5 } = {}) {
    const def = SCENARIOS_T.find((x) => x.id === id);
    const eris = createSim(), s = eris.s;
    const pilote = creerPiloteT({ rig, plant, eris, model, env, chenilles, axe: rep.axe });
    pilote.setPlafond((x, z) => hauteurToit(x, z));
    // l'aide : contre la paroi, d'où il traverse (t-urgence), sinon près d'un trou foré
    const aide = def.intrusion ? { x: CIBLE.x - 3.4, z: -2.2, va: 0 } : { x: CIBLE.x + 5.75, z: -2.35, va: 0 };
    pilote.setObstacles(() => [...FIXES, { x: aide.x, z: aide.z, r: 0.55, quoi: 'personne' }]);
    const poseTransport = (x, z) => {
      for (const [k, v] of Object.entries({ tilt: 90 * DEG, ext: 0, roll: 0, shift: 0, stingUp: 0, stingDn: 0, outF: 0, outR: 0 })) rig.set(k, v);
      Object.assign(pilote.etat.pose, { x, z, heading: 0 }); pilote.poser(); rig.apply();
    };
    const bissecte = (corps, lo, hi, trop) => { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; rig.set(corps, m); if (trop()) hi = m; else lo = m; } rig.set(corps, lo); };
    if (def.depart === 'transport') poseTransport(CIBLE.x - AXE_X - 12, CIBLE.z + cote * (0.35 + 0.2 * decale));
    if (def.depart === 'sur-cible') poseTransport(CIBLE.x - AXE_X + (decale - 0.5) * 0.1, CIBLE.z + cote * (0.15 + 0.06 * decale));
    if (def.depart === 'en-place') {
      const glis = cote * 0.1;
      poseTransport(CIBLE.x - AXE_X, CIBLE.z - glis);
      for (const [k, v] of Object.entries({ tilt: 0, shift: glis, outF: -DT311.GARDE_STAB, outR: -DT311.GARDE_STAB })) rig.set(k, v);
      bissecte('ext', 0, -DT311.COURSES.extension, () => pilote.sol() < 0.004);
      bissecte('stingDn', 0, DT311.COURSES.elinde, () => pilote.boite(['stingDn']).bas < 0.002);
      bissecte('stingUp', 0, DT311.COURSES.elinde, () => pilote.sousPlafond(['stingUp']).marge < 0.012);
      pilote.etat.contact.set('stingDn', 1); pilote.etat.contact.set('stingUp', 1);
      rig.apply();
    }
    eris.preparer(def.console === 'eteint' ? 'eteint' : 'pret');
    s.message = null;

    // axe et marquage : mêmes calculs que t/main-t.js (axeMonde, axeEvalue, ecartMachine, conseil)
    const axeMonde = () => { const p = pilote.etat.pose, c = Math.cos(p.heading), sn = Math.sin(p.heading), az = rig.get('shift'); return new V3(p.x + AXE_X * c + az * sn, 0, p.z - AXE_X * sn + az * c); };
    const axeEvalue = () => { if (Math.abs(rig.get('tilt')) > 20 * DEG) return axeMonde(); const { point } = pilote.axeForage(); return new V3(point.x, 0, point.z); };
    const ctx = {
      def, s, eris, pilote, etat: pilote.etat, quand: new Map(), seq: 0, parcouru: 0, klaxon: false,
      vu: (t) => ctx.quand.has(t), apres: (a, b) => ctx.quand.has(b) && (ctx.quand.get(a) ?? -1) > ctx.quand.get(b),
      v: (b) => rig.get(b), sol: () => pilote.sol(), contact: (a) => pilote.etat.contact.get(a) === 1,
      surCible: (tol) => axeEvalue().distanceTo(CIBLE) <= tol,
      ecartMachine: () => {
        const a = axeEvalue(), p = pilote.etat.pose, c = Math.cos(p.heading), sn = Math.sin(p.heading), dx = CIBLE.x - a.x, dz = CIBLE.z - a.z;
        return { av: dx * c - dz * sn, cote: dx * sn + dz * c };
      },
      conseil: () => {
        const a = axeMonde(), d = CIBLE.x - a.x, e = a.z - CIBLE.z, cap = pilote.etat.pose.heading;
        const vise = Math.max(-12 * DEG, Math.min(12 * DEG, Math.atan2(e, Math.max(1.2, d * 0.5))));
        return cap < vise - 1 * DEG ? 1 : cap > vise + 1 * DEG ? -1 : 0;
      },
      intrusion: { declenchee: false, presente: false, arret: false, degagee: false, t0: 0, fin: 0 },
    };
    const partie = creerPartie(def, ctx);
    pilote.on((e) => {
      if (e.type === 'klaxon') ctx.klaxon = true;
      if (e.type === 'deplace') ctx.parcouru += Math.abs(e.ds);
      ctx.quand.set(e.type, ++ctx.seq);
      partie.evenement(e);
    });
    // l'aide : surveillerScenario (t/main-t.js), sa marche en ligne droite entre la paroi et le milieu de la galerie
    const monde = (dt) => {
      const I = ctx.intrusion;
      if (!def.intrusion || partie.fini) return;
      const p = pilote.etat.pose, dx = aide.x - p.x, dz = aide.z - p.z;
      const ax = dx * Math.cos(p.heading) - dz * Math.sin(p.heading), az = dx * Math.sin(p.heading) + dz * Math.cos(p.heading);
      if (!I.declenchee && ctx.parcouru > 2 && pilote.etat.mouvement > 0.02) { I.declenchee = true; aide.va = 1; }
      if (I.declenchee && !I.presente && !I.arret && Math.abs(az) < 1.5 && ax > 0) { I.presente = true; I.t0 = partie.temps; }
      if (I.declenchee && s.estop && !I.arret) { I.arret = true; I.fin = partie.temps + 4; aide.va = 0; }
      if (I.presente && !I.arret && partie.temps - I.t0 > 4 && !I.lent) { I.lent = true; partie.evenement({ type: 'intrusion-lente' }); }
      if (I.arret && !I.degagee) {
        if (!s.estop && !I.relache) { I.relache = true; partie.evenement({ type: 'relache-tot' }); }
        if (partie.temps >= I.fin) { aide.va = -1; if (aide.z <= -2.2) { I.degagee = true; I.presente = false; aide.va = 0; } }
      }
      aide.z = Math.max(-2.2, Math.min(0.15, aide.z + aide.va * 1.12 * dt));
    };
    const guide = creerGuide({ eris, ctx, partie: () => partie, def: () => def, guides: GUIDES_T });
    return { def, eris, s, train: null, pilote, ctx, partie, guide, monde, rig, CIBLE };
  };
}

/** Place du mât au poste de forage : avec l'avance que demande l'étape 4, il se dresse d'une traite sans toucher le toit
 *  ni le sol ; mis en place, il se couche sans toucher le toit. La voûte suit le haut du mât (t/poste-t.js), pas son
 *  pied : si le modèle change en bas (déflecteur P036), c'est AVANCE (t/scenarios-t.js) qui est à refaire. */
export async function placeDuMat(lancerT) {
  const { AVANCE } = await import('../src/simulateur-du/t/scenarios-t.js');
  const essai = (id, cote, decale, ext, fin) => {
    const { rig, pilote } = lancerT(id, { cote, decale });
    if (ext !== null) rig.set('ext', -ext);
    rig.set('stingUp', 0); rig.set('stingDn', 0);
    const avance = -rig.get('ext');
    let toit = Infinity, sol = Infinity;
    for (let d = 90; d >= fin; d -= 0.5) { rig.set('tilt', d * DEG); toit = Math.min(toit, pilote.margeToit()); sol = Math.min(sol, pilote.sol()); }
    return { avance, toit, sol };
  };
  const r = [];
  for (const cote of [-1, 1]) for (const decale of [0, 1]) {
    r.push({ nom: 'dresser', ...essai('t-mise-en-place', cote, decale, AVANCE, 1) });
    r.push({ nom: 'coucher', ...essai('t-replier', cote, decale, null, 0) });
  }
  return r.map((x) => ({ ...x, ok: x.toit >= 0.02 && x.sol >= -0.002 }));
}

/** Avance trop sortie, Dump Up tenu jusqu'à l'arrêt, puis encore 1 s : message affiché à la fin. */
export function messageAuSol(lancerT) {
  const { eris, s, pilote, rig } = lancerT('t-mise-en-place');
  for (const [k, v] of Object.entries({ tilt: 15 * DEG, ext: -0.35, outF: -DT311.GARDE_STAB, outR: -DT311.GARDE_STAB })) rig.set(k, v);
  s.mode = 'setup'; s.couche.setup = 'feed'; s.ampli = { L: { x: 1, y: 1 }, R: { x: 1, y: 1 } };
  const ax = eris.axes().L;
  eris.stick('L', ax.left === 'dump-up' ? -1 : ax.right === 'dump-up' ? 1 : 0, ax.up === 'dump-up' ? 1 : ax.down === 'dump-up' ? -1 : 0);
  for (let t = 0, depuis = 0; t < 30 && depuis < 1; t += 0.05) { pilote.pas(0.05); if (pilote.etat.contact.has('tilt')) depuis += 0.05; }
  return pilote.etat.msg?.texte ?? '';
}

/** Parcours : chaque scénario suivi à la lettre (des deux côtés), puis les fausses manœuvres. */
export function casT({ a, et, tenir, faire, estop, pousser, sensDe }) {
  const v = (B, k) => B.ctx.v(k);
  /** Pousse la fonction id (mode et couche du moment) jusqu'à ce que fini(B) soit vrai, sec secondes au plus. */
  const jusqua = (quand, mode, couche, id, fini, sec = 40) => {
    let t = -1;
    return (B, { stick }) => {
      if (t < 0) { if (!quand(B)) return false; t = 0; Object.assign(B.s, { mode, modeKey: false }); if (couche) B.s.couche[mode] = couche; }
      t += 0.05;
      if (fini(B) || t > sec) { stick('L', 0, 0); stick('R', 0, 0); B.s.tramEnable = false; return true; }
      if (mode === 'tram') B.eris.tramEnable(true);
      const [side, x, y] = sensDe(B, id);
      stick(side, x, y); stick(side === 'L' ? 'R' : 'L', 0, 0);
      return 'main';
    };
  };
  const propres = ['t-demarrer', 't-deplacer', 't-mise-en-place', 't-replier', 't-urgence'];
  /** La fausse manœuvre f, puis g. */
  const puis = (f, g) => { let suite = false; return (B, o) => { if (suite) return g(B, o); const r = f(B, o); suite = r === true; return suite ? 'main' : r; }; };
  /** Une seule faute, celle attendue, avec la valeur mesurée dans son texte. */
  const faute = (B, id, re) => B.partie.fautes.length === 1 && B.partie.fautes[0].id === id && re.test(B.partie.fautes[0].t.fr);
  const T = (id, nom, incident, o = {}) => ({ t: true, id, nom, incident, ...o });
  return [
    ...propres.map((id) => ({ t: true, nom: id, id, propre: true })),
    ...propres.slice(1, 4).map((id) => ({ t: true, nom: `${id}, décalée de l’autre côté`, id, cote: -1, decale: 1, propre: true })),
    // mise en place
    T('t-mise-en-place', 'mât poussé au-delà de 90°', tenir(et(a(6), (B) => Math.abs(v(B, 'tilt')) < 0.03), 'dump-up', 2.5)),
    T('t-mise-en-place', 'avance sortie à fond avant de dresser le mât', jusqua(a(4), 'setup', 'feed', 'feed-extend', (B) => v(B, 'ext') < -0.6)),
    T('t-mise-en-place', 'avance rentrée pendant que le mât se dresse', jusqua(et(a(5), (B) => v(B, 'tilt') < 0.9), 'setup', 'feed', 'feed-retract', (B) => v(B, 'ext') > -0.03, 8)),
    T('t-mise-en-place', 'mât dressé avant de sortir l’avance', jusqua(a(4), 'setup', 'feed', 'dump-up', (B) => v(B, 'tilt') < 0.3, 25)),
    T('t-mise-en-place', 'élindes inférieures au sol avant de centrer le mât', jusqua(a(6), 'setup', 'stinger', 'lower-stinger-out', (B) => B.ctx.contact('stingDn'))),
    T('t-mise-en-place', 'élindes supérieures au toit avant de poser le pied du mât', jusqua(a(7), 'setup', 'stinger', 'upper-stinger-out', (B) => B.ctx.contact('stingUp'))),
    T('t-mise-en-place', 'stabilisateurs avant relevés, mât dressé', jusqua(a(6), 'setup', 'outrigger', 'front-outrigger-up', (B) => v(B, 'outF') > -0.005)),
    T('t-mise-en-place', 'stabilisateurs arrière relevés avant de dresser le mât', jusqua(a(5), 'setup', 'outrigger', 'rear-outrigger-up', (B) => v(B, 'outR') > -0.005)),
    T('t-mise-en-place', 'mât balancé en le dressant', jusqua(et(a(5), (B) => v(B, 'tilt') < 0.5), 'setup', 'feed', 'swing-counterclockwise', (B) => Math.abs(v(B, 'roll')) > 0.1, 4)),
    T('t-mise-en-place', 'mât balancé avant de le centrer', jusqua(a(6), 'setup', 'feed', 'swing-clockwise', (B) => Math.abs(v(B, 'roll')) > 0.12, 4)),
    T('t-mise-en-place', 'Dump Down par erreur en centrant le mât', tenir((() => { let t = 0; return (B) => a(6)(B) && (t += 0.05) > 1; })(), 'dump-down', 1), { propre: true }),
    T('t-mise-en-place', 'Dump Down par erreur en posant le pied', tenir(a(7), 'dump-down', 1), { propre: true }),
    // mât dérangé pied posé : la faute dit l'angle mesuré, pas l'écart au marquage (p. 139 ; p. 171, étape 3)
    T('t-mise-en-place', 'mât sorti de l’aplomb, pied posé', jusqua(a(8), 'setup', 'feed', 'dump-down', (B) => v(B, 'tilt') > 0.06, 4), { faute: 'hors-verticale', fin: (B) => faute(B, 'hors-verticale', /Dump à 8\d,\d°/) }),
    T('t-mise-en-place', 'mât balancé, pied posé sans le redresser', puis(jusqua(a(7), 'setup', 'feed', 'swing-clockwise', (B) => Math.abs(v(B, 'roll')) > 0.04), jusqua(() => true, 'setup', 'feed', 'feed-extend', (B) => B.partie.etape > 6)),
      { faute: 'swing-fin', fin: (B) => faute(B, 'swing-fin', /[2-9],\d° d’écart/) }),
    T('t-mise-en-place', 'mât glissé du mauvais côté', jusqua(a(6), 'setup', 'feed', 'mast-slide-right', (B) => v(B, 'shift') < -0.2)),
    T('t-mise-en-place', 'arrêt d’urgence en dressant le mât', estop(et(a(5), (B) => v(B, 'tilt') < 0.8))),
    T('t-mise-en-place', 'console éteinte en dressant le mât', faire(et(a(5), (B) => v(B, 'tilt') < 0.8), (B) => B.eris.power())),
    // repli
    T('t-replier', 'glissière déréglée après avoir centré', jusqua(a(5), 'setup', 'feed', 'mast-slide-left', (B) => Math.abs(v(B, 'shift')) > 0.06)),
    T('t-replier', 'balancement déréglé après avoir centré', jusqua(a(5), 'setup', 'feed', 'swing-clockwise', (B) => Math.abs(v(B, 'roll')) > 0.08)),
    T('t-replier', 'élinde supérieure ressortie avant de coucher le mât', jusqua(a(5), 'setup', 'stinger', 'upper-stinger-out', (B) => v(B, 'stingUp') > 0.08)),
    T('t-replier', 'élinde inférieure ressortie au sol avant de coucher le mât', jusqua(a(5), 'setup', 'stinger', 'lower-stinger-out', (B) => B.ctx.contact('stingDn'))),
    T('t-replier', 'avance rentrée avant de coucher le mât', jusqua(a(5), 'setup', 'feed', 'feed-retract', (B) => v(B, 'ext') > -0.03, 12)),
    T('t-replier', 'avance sortie à fond en couchant le mât', jusqua(et(a(5), (B) => v(B, 'tilt') > 0.3), 'setup', 'feed', 'feed-extend', (B) => v(B, 'ext') < -0.6, 12)),
    T('t-replier', 'mât redressé en rentrant l’avance', jusqua(a(6), 'setup', 'feed', 'dump-up', (B) => v(B, 'tilt') < 1.3, 12)),
    T('t-replier', 'stabilisateurs arrière relevés avant de coucher le mât', jusqua(a(5), 'setup', 'outrigger', 'rear-outrigger-up', (B) => v(B, 'outR') > -0.005)),
    T('t-replier', 'arrêt d’urgence en couchant le mât', estop(et(a(5), (B) => v(B, 'tilt') > 0.6))),
    // déplacement
    T('t-deplacer', 'stabilisateurs abaissés avant de partir', jusqua(a(4), 'setup', 'outrigger', 'front-outrigger-down', (B) => v(B, 'outF') < -0.05)),
    T('t-deplacer', 'avance sortie avant de partir', jusqua(a(4), 'setup', 'feed', 'feed-extend', (B) => v(B, 'ext') < -0.4)),
    T('t-deplacer', 'mât redressé avant de partir', jusqua(a(4), 'setup', 'feed', 'dump-up', (B) => v(B, 'tilt') < 1.2, 12)),
    T('t-deplacer', 'marquage quitté avant de relâcher Tram Enable', jusqua(a(5), 'tram', null, 'tram-forward', (B) => B.ctx.ecartMachine().av < -0.6)),
    T('t-deplacer', 'marquage dépassé', jusqua(et(a(4), (B) => B.ctx.ecartMachine().av < 0.6), 'tram', null, 'tram-forward', (B) => B.ctx.ecartMachine().av < -0.8)),
    T('t-deplacer', 'foreuse pivotée de travers', jusqua(et(a(4), (B) => B.ctx.ecartMachine().av < 6), 'tram', null, 'steering-left', (B) => Math.abs(B.pilote.etat.pose.heading) > 0.35)),
    T('t-deplacer', 'arrêt d’urgence en route', estop(et(a(4), (B) => B.ctx.ecartMachine().av < 8))),
    T('t-deplacer', 'Control coupé en route', faire(et(a(4), (B) => B.ctx.ecartMachine().av < 8), (B) => { Object.assign(B.s, { mode: 'system' }); B.s.couche.system = 'start'; B.eris.bouton('R', 'control'); })),
    // arrêt d'urgence
    T('t-urgence', 'arrêt d’urgence avant que personne ne vienne', estop((B) => B.ctx.parcouru > 0.5)),
    T('t-urgence', 'stabilisateurs abaissés avant de partir', jusqua((B) => B.ctx.klaxon, 'setup', 'outrigger', 'rear-outrigger-down', (B) => v(B, 'outR') < -0.05)),
    T('t-urgence', 'console éteinte pendant l’arrêt', faire(a(3), (B) => B.eris.power())),
  ];
}
