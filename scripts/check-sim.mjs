// Contrôle de la simulation mécanique du DU311 (sans navigateur) : construit la
// machine complète (P010), la rend articulée et vérifie
//   - que chaque corps de la description a au moins une pièce (ou un vérin, un flexible) ;
//   - que chaque vérin loge sa course entre ses axes sur tous les débattements
//     (longueur fermée ≥ course + longueurs mortes) ;
//   - qu'aucune position extrême ne donne de coordonnées invalides ;
//   - que le mât couché repose sur son support (berceau P228) sans y entrer, centré ou décalé, à toute extension ;
//   - la géométrie du carrousel (bras de serrage, alvéole de transfert) ;
//   - le circuit hydraulique : vitesse de chaque fonction à pleine ouverture, pressions
//     sur tous les débattements (aucun actionneur ne cale sous son propre poids),
//     partage du débit d'une pompe ;
//   - le cycle de forage (marteau, ajout et retrait des tiges), vertical puis incliné :
//     profondeur, tiges sur l'axe, vissages bout à bout, retour de chaque tige dans
//     son alvéole, pressions de poussée, de retenue et de rotation.
//
// Usage : node scripts/check-sim.mjs
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import * as shapes from '../src/viewer/shapes.js';
import builders from '../src/models/du311-std/index.js';
import { Rig } from '../src/sim/kinematics.js';
import {
  BODIES, RULES, CONTROLS, CLAMP_STROKE, HAMMER_STOW, carouselAngle, groundClearance, TILT_APPUI, EXT_TRANSPORT, tiltAppui, decalageAppui,
  POINTS_APPUI,
} from '../src/sim/du311-std.js';
import { LPM } from '../src/sim/hydraulics.js';
import { createDrilling, PIPE, HAMMER } from '../src/sim/drilling.js';
import { createPlant } from '../src/sim/plant.js';
import { FEED } from '../src/models/du311-std/feed.js';
import { feedToMachine as fm } from '../src/models/du311-std/machine.js';

let failed = false;
const fail = (msg) => { console.log(`✕ ${msg}`); failed = true; };
const mm = (x) => `${Math.round(x * 1000)} mm`;
const deg = (x) => `${((x * 180) / Math.PI).toFixed(1)}°`;
const DEGR = Math.PI / 180;

const model = buildProcedural(builders, 'P010');
const rig = new Rig(model.root, { bodies: BODIES, rules: RULES }, shapes);
const plant = createPlant(rig); // au repos : centres des masses

// 1 — corps sans pièce
const used = new Set();
rig.objects.forEach((o) => rig.bodyNames(o.body).forEach((n) => used.add(n)));
rig.rams.forEach((r) => { used.add(r.a); used.add(r.b); });
rig.flexes.forEach((f) => f.bodies.forEach((s) => rig.bodyNames(s).forEach((n) => used.add(n))));
for (const b of BODIES) if (!used.has(b.name)) fail(`corps « ${b.name} » sans pièce`);
const ctlBodies = new Set(CONTROLS.flatMap((g) => g.items.flatMap((it) => it.bodies || [it.id])));
for (const n of ctlBodies) if (!rig.bodies.has(n)) fail(`commande sur un corps inconnu : ${n}`);
console.log(`${rig.objects.length} objets étiquetés, ${rig.rams.length} vérins, ${rig.flexes.length} flexibles, ${BODIES.length} corps mobiles`);
// 1 bis — élindes gauche et droite indépendantes (p. 176) : les pièces de chaque corps sont de son côté de l'axe de
// forage (droite de la machine : +Z), et chaque patin inférieur est un point de contact au sol de son corps
{
  model.root.updateMatrixWorld(true);
  const zAxe = fm([0, 0, FEED.AX])[2], cotes = [];
  for (const n of ['stingUpL', 'stingDnL', 'stingUpR', 'stingDnR']) {
    const b = new THREE.Box3();
    rig.objects.forEach((o) => { if (rig.bodyNames(o.body).includes(n)) b.expandByObject(o.obj); });
    const z = b.isEmpty() ? NaN : (b.min.z + b.max.z) / 2 - zAxe;
    if (!(n.endsWith('L') ? z < -0.1 : z > 0.1)) fail(`élinde ${n} : pièces à ${mm(z)} de l'axe de forage (gauche attendue en −Z, droite en +Z)`);
    cotes.push(`${n} ${mm(z)}`);
  }
  for (const n of ['stingDnL', 'stingDnR']) if (!Number.isFinite(groundClearance(rig, n))) fail(`élinde ${n} : aucun point de contact au sol`);
  console.log(`✓ élindes gauche et droite : pièces à ${cotes.join(', ')} de l'axe de forage (en Z) ; patins inférieurs au sol par côté`);
}

// 2 — vérins : courses
rig.sweepRams();
for (const r of rig.rams) {
  if (r.detailed) {
    // vérin détaillé : la course balayée doit tenir dans sa course réelle
    // (et, longueur fermée connue, rester entre fermé et sorti à fond)
    const ok = (!r.stroke || r.Lmax - r.Lmin <= r.stroke + 0.002) &&
      (!r.closed || (r.Lmin >= r.closed - 0.002 && (!r.stroke || r.Lmax <= r.closed + r.stroke + 0.002)));
    if (!ok) failed = true;
    console.log(`${ok ? '✓' : '✕'} vérin ${r.id.padEnd(7)} (${r.a} → ${r.b}, détaillé) : entre axes ${mm(r.Lmin)} à ${mm(r.Lmax)} (repos ${mm(r.L0)}), ` +
      `course balayée ${mm(r.Lmax - r.Lmin)}${r.stroke ? ` sur ${mm(r.stroke)}` : ''}${r.closed ? `, fermé ${mm(r.closed)}` : ''} — liaisons ${r.joints.join(', ')}`);
    continue;
  }
  const g = Rig.ramGeometry(r);
  const ok = g.slack >= 0 && r.L0 >= r.Lmin - 1e-6 && r.L0 <= r.Lmax + 1e-6;
  if (!ok) failed = true;
  console.log(`${ok ? '✓' : '✕'} vérin ${r.id.padEnd(7)} (${r.a} → ${r.b}) : entre axes ${mm(r.Lmin)} à ${mm(r.Lmax)} (repos ${mm(r.L0)}), ` +
    `course ${mm(r.Lmax - r.Lmin)}, fût ${mm(g.barrel)}, jeu ${mm(g.slack)} — liaisons ${r.joints.join(', ')}`);
}

// 3 — positions extrêmes de chaque liaison : coordonnées finies
rig.buildRams();
const finite = () => {
  let bad = 0;
  model.root.updateMatrixWorld(true);
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    const e = o.matrixWorld.elements;
    if (e.some((x) => !Number.isFinite(x))) bad++;
    const p = o.geometry.attributes.position;
    if (p && !Number.isFinite(p.array[0])) bad++;
  });
  return bad;
};
const limited = [...rig.bodies.values()].filter((b) => b.min !== undefined);
for (const b of limited) {
  for (const x of [b.min, b.max]) {
    rig.set(b.name, x);
    rig.apply();
    const bad = finite();
    if (bad) fail(`${b.name} = ${x.toFixed(3)} : ${bad} maillages invalides`);
  }
  rig.set(b.name, 0 >= b.min && 0 <= b.max ? 0 : b.min);
}
// pose combinée : translation (mât couché), puis forage incliné et décalé
const poses = {
  translation: { tilt: TILT_APPUI, jackL: 0.18, jackR: 0.18, outL: 0.24, outR: 0.24, ext: EXT_TRANSPORT, front: 0.5 },
  'forage incliné': { tilt: -0.2, shift: 0.25, roll: 1.2, ext: -0.15, feed: -1.75, clamp: CLAMP_STROKE, slip: 0.1, carousel: carouselAngle(5) },
  calage: { stingUpL: 0.35, stingUpR: 0.35, toGround: true }, // élindes inférieures gauche et droite sorties jusqu'au sol
};
// Sortie des deux élindes inférieures ensemble jusqu'au contact au sol (recherche par dichotomie).
function toGround() {
  const dn = ['stingDnL', 'stingDnR'];
  let lo = 0, hi = rig.bodies.get(dn[0]).max;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    dn.forEach((b) => rig.set(b, m));
    if (groundClearance(rig) >= 0) lo = m; else hi = m;
  }
  dn.forEach((b) => rig.set(b, lo));
  return lo;
}
for (const [name, p] of Object.entries(poses)) {
  for (const b of rig.bodies.values()) if (b.min !== undefined) rig.set(b.name, 0 >= b.min && 0 <= b.max ? 0 : b.min);
  Object.entries(p).forEach(([k, x]) => { if (k !== 'toGround') rig.set(k, x); });
  const dn = p.toGround ? toGround() : rig.get('stingDnL');
  rig.apply();
  const bad = finite();
  if (bad) fail(`pose ${name} : ${bad} maillages invalides`);
  const clear = groundClearance(rig);
  if (clear < -0.002) fail(`pose ${name} : point de contact à ${mm(clear)} sous le sol`);
  const box = new THREE.Box3().setFromObject(model.root);
  console.log(`✓ pose ${name} : encombrement ${box.getSize(new THREE.Vector3()).toArray().map((x) => x.toFixed(2)).join(' × ')} m, ` +
    `stinger bas ${mm(dn)}, point de contact le plus bas à ${mm(clear)} du sol`);
}

// 3 bis — mât couché sur son support (berceau en V du support de mât, P228 repère 6 ; p. 159 et 161) : le basculement
// s'arrête à l'angle de contact mesuré (APPUI, du311-std.js), ou à la butée de l'horizontale (90°, p. 173) quand le
// contact est au-delà. Le dessous du mât (pièces portées par le basculement) et le dessus du berceau sont tramés sur
// une grille de 2,5 mm du plan horizontal ; jeu = plus petit écart vertical.
{
  const PAS = 0.0025;
  const TILT_MAX = rig.bodies.get('tilt').max;
  const piece = (nom) => { let o = null; model.root.traverse((x) => { if (x.name === nom && !o) o = x; }); return o; };
  const maillages = (o) => { const a = []; o.traverse((m) => { if (m.isMesh && m.visible !== false) a.push(m); }); return a; };
  const reperes = (nom, refs) => piece(nom).userData.parts.filter((q) => refs.includes(q.userData.partRef)).flatMap(maillages);
  const berceau = reperes('P228', ['6']);
  const bb = new THREE.Box3(); berceau.forEach((m) => bb.expandByObject(m));
  const nx = Math.ceil((bb.max.x - bb.min.x) / PAS), nz = Math.ceil((bb.max.z - bb.min.z) / PAS);
  const mobiles = new Set([...rig.bodies.values()].filter((b) => rig.chain(b.name).some((c) => c.name === 'tilt')).map((b) => b.name));
  const portes = (spec) => rig.bodyNames(spec).some((n) => mobiles.has(n));
  const mat = new Set();
  rig.objects.forEach((o) => { if (portes(o.body)) maillages(o.obj).forEach((m) => mat.add(m)); });
  rig.rams.forEach((r) => { if ((mobiles.has(r.a) || mobiles.has(r.b)) && r.obj) maillages(r.obj).forEach((m) => mat.add(m)); });
  rig.flexes.forEach((f) => { if (f.mesh && f.bodies.some(portes)) mat.add(f.mesh); });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
  // f(cellule, y) pour chaque centre de cellule couvert par un triangle du maillage (grille g : origine, pas, taille)
  const tramer = (m, f, g = { x0: bb.min.x, z0: bb.min.z, nx, nz }) => {
    const pos = m.geometry.attributes.position, idx = m.geometry.index; if (!pos) return;
    const n = idx ? idx.count : pos.count;
    for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
      if (m.isInstancedMesh) { m.getMatrixAt(k, I); M.multiplyMatrices(m.matrixWorld, I); } else M.copy(m.matrixWorld);
      for (let i = 0; i < n; i += 3) {
        A.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(M);
        B.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(M);
        C.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(M);
        const x0 = Math.max(0, Math.ceil((Math.min(A.x, B.x, C.x) - g.x0) / PAS - 0.5)), x1 = Math.min(g.nx - 1, Math.floor((Math.max(A.x, B.x, C.x) - g.x0) / PAS - 0.5));
        const z0 = Math.max(0, Math.ceil((Math.min(A.z, B.z, C.z) - g.z0) / PAS - 0.5)), z1 = Math.min(g.nz - 1, Math.floor((Math.max(A.z, B.z, C.z) - g.z0) / PAS - 0.5));
        const d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
        if (x0 > x1 || z0 > z1 || Math.abs(d) < 1e-14) continue;
        for (let ix = x0; ix <= x1; ix++) {
          const x = g.x0 + (ix + 0.5) * PAS;
          for (let iz = z0; iz <= z1; iz++) {
            const z = g.z0 + (iz + 0.5) * PAS;
            const l1 = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / d, l2 = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / d;
            if (l1 < -1e-9 || l2 < -1e-9 || l1 + l2 > 1 + 1e-9) continue;
            f(ix * g.nz + iz, l1 * A.y + l2 * B.y + (1 - l1 - l2) * C.y);
          }
        }
      }
    }
  };
  model.root.updateMatrixWorld(true);
  const haut = new Float64Array(nx * nz).fill(-Infinity);
  berceau.forEach((m) => tramer(m, (c, y) => { if (y > haut[c]) haut[c] = y; }));
  const colonne = new THREE.Box3(bb.min.clone().add(new THREE.Vector3(-0.01, -10, -0.01)), bb.max.clone().add(new THREE.Vector3(0.01, 0.25, 0.01)));
  const bas = new Float64Array(nx * nz), qui = new Array(nx * nz), bx = new THREE.Box3();
  const poser = (pose) => {
    for (const b of rig.bodies.values()) if (b.min !== undefined) rig.set(b.name, 0 >= b.min && 0 <= b.max ? 0 : b.min);
    Object.entries(pose).forEach(([k, x]) => rig.set(k, x));
    rig.apply(); model.root.updateMatrixWorld(true);
  };
  /** Jeu (m) entre le dessous du mât et le berceau pour une pose ; pièce du mât en cause. */
  const jeu = (pose) => {
    poser(pose);
    bas.fill(Infinity);
    for (const m of mat) { bx.setFromObject(m); if (bx.intersectsBox(colonne)) tramer(m, (c, y) => { if (y < bas[c]) { bas[c] = y; qui[c] = m; } }); }
    let g = Infinity, k = -1;
    for (let c = 0; c < bas.length; c++) if (Number.isFinite(haut[c]) && bas[c] - haut[c] < g) { g = bas[c] - haut[c]; k = c; }
    let n = ''; for (let o = qui[k]; o && o !== model.root && !n; o = o.parent) if (/^P\d/.test(o.name)) n = o.name;
    return { g, n };
  };
  // basculement où le pilote arrête le mât (appuiSupport, decalageAppui) : contact mesuré moins le décalage, ou butée
  const arret = (p) => {
    const v = (b) => p[b] ?? 0;
    return Math.min(TILT_MAX, tiltAppui(v('ext')) - decalageAppui(v));
  };
  if (Math.abs(TILT_MAX - 90 * DEGR) > 1e-9) fail(`butée du basculement à ${deg(TILT_MAX)} (attendu : 90°, de l'horizontale à 15° au-delà de la verticale, p. 173)`);
  // pose de translation : mât posé, jeu de 0 à 1 mm
  const t = jeu({ tilt: TILT_APPUI, ext: EXT_TRANSPORT });
  if (!(t.g >= -0.0005 && t.g <= 0.001)) fail(`pose de translation : jeu de ${(t.g * 1000).toFixed(1)} mm entre le mât et son support (attendu : 0 à 1 mm ; refaire la table APPUI)`);
  // chaque point de la table APPUI : pas d'enfoncement à l'arrêt, contact à moins de 0,1° au-delà (sinon le mât
  // s'arrêterait au-dessus du berceau) ; contact au-delà de l'horizontale : jeu à la butée
  let pire = { g: Infinity }, nPose = 0, nButee = 0, jeuButee = Infinity;
  for (const [e] of POINTS_APPUI) {
    const a = tiltAppui(e);
    if (a >= TILT_MAX) {
      const j = jeu({ tilt: TILT_MAX, ext: e });
      if (j.g < 0) fail(`extension ${mm(e)} : mât à l'horizontale enfoncé de ${(-j.g * 1000).toFixed(1)} mm dans son support (${j.n})`);
      nButee++; jeuButee = Math.min(jeuButee, j.g);
      continue;
    }
    const j0 = jeu({ tilt: a, ext: e }), j1 = jeu({ tilt: a + 0.1 * DEGR, ext: e });
    if (j0.g < pire.g) pire = { ...j0, e };
    if (j1.g > 0) fail(`extension ${mm(e)} : mât arrêté à ${deg(a)}, ${(j1.g * 1000).toFixed(1)} mm au-dessus de son support à 0,1° de plus (${j1.n}) : refaire la table APPUI`);
    nPose++;
  }
  // toute la course de l'extension, mât centré
  const ext = rig.bodies.get('ext');
  for (let e = ext.min; e <= ext.max + 1e-9; e += (ext.max - ext.min) / 80) {
    const j = jeu({ tilt: arret({ ext: e }), ext: e });
    if (j.g < pire.g) pire = { ...j, e };
  }
  // mât décalé (Swing, Mast Slide) : petits décalages à l'extension de translation, pires cas mesurés ailleurs (avance
  // tournée vers le berceau, avance sortie : bras de serrage P108 en dessous)
  const decales = [
    ...[{ roll: DEGR }, { roll: -DEGR }, { roll: 2 * DEGR }, { roll: -7 * DEGR }, { roll: 10 * DEGR }, { roll: 20 * DEGR },
      { shift: 0.02 }, { shift: -0.02 }, { shift: 0.05 }, { shift: 0.495 }, { shift: -0.267 }].map((p) => ({ ...p, ext: EXT_TRANSPORT })),
    { ext: 0.14, shift: 0.495 }, { ext: 0.14, shift: -0.267 }, { ext: 0.14, roll: DEGR },
    { ext: -0.251, roll: 142.5 * DEGR, shift: 0.05 }, { ext: -0.251, roll: 145 * DEGR }, { ext: -0.251, roll: 147.5 * DEGR, shift: -0.1 },
    { ext: -0.225, roll: 172.5 * DEGR }, { ext: -0.2, roll: 172.5 * DEGR }, { ext: -0.2, roll: 170 * DEGR, shift: 0.05 },
    { ext: -0.185, roll: 160 * DEGR, shift: 0.3 }, { ext: -0.175, roll: 170 * DEGR }, { ext: -0.175, roll: 160 * DEGR, shift: 0.3 },
    { ext: 0, roll: 150 * DEGR }, { ext: 0.1, roll: 175 * DEGR },
  ];
  for (const p of decales) {
    const j = jeu({ ...p, tilt: arret(p) });
    if (j.g < pire.g) pire = { ...j, p };
  }
  if (pire.g < -0.0005) {
    const ou = pire.p ? JSON.stringify(pire.p, (k, x) => (k === 'roll' ? +(x / DEGR).toFixed(1) : x)) : `extension ${mm(pire.e)}`;
    fail(`mât enfoncé de ${(-pire.g * 1000).toFixed(1)} mm dans son support (${pire.n}, ${ou}) : refaire la table APPUI ou DECALE_APPUI`);
  }
  console.log(`✓ mât couché sur son support : basculement ${deg(TILT_APPUI)} (Dump ${(90 - TILT_APPUI / DEGR).toFixed(1)}° à l'écran), ` +
    `jeu ${(t.g * 1000).toFixed(1)} mm (${t.n}) ; ${nPose} points de la table posés, ${nButee} à la butée de l'horizontale ` +
    `(jeu au moins ${(jeuButee * 1000).toFixed(1)} mm) ; centré ou décalé (${decales.length} cas), jeu au moins ${(pire.g * 1000).toFixed(1)} mm`);
  // Limite connue (géométrie, non corrigée) : mât couché, la pièce 17 de la glissière P170 entre dans les garde-boue
  // P292 (repères 51 et 52) du porteur. Recouvrement vertical des deux maillages, cellule par cellule (grille de 2,5 mm) ;
  // il ne doit pas augmenter (il passe de 120 à 166 mm si le mât est posé plus près de l'horizontale).
  {
    const p17 = reperes('P170', ['17']), gb = reperes('P292', ['51', '52']);
    poser({ tilt: TILT_APPUI, ext: EXT_TRANSPORT });
    const bA = new THREE.Box3(); p17.forEach((m) => bA.expandByObject(m));
    const bB = new THREE.Box3(); gb.forEach((m) => bB.expandByObject(m));
    const zone = bA.clone().intersect(bB);
    let rec = 0;
    if (!zone.isEmpty()) {
      const g = { x0: zone.min.x, z0: zone.min.z, nx: Math.max(1, Math.ceil((zone.max.x - zone.min.x) / PAS)), nz: Math.max(1, Math.ceil((zone.max.z - zone.min.z) / PAS)) };
      const plage = (ms) => { const lo = new Float64Array(g.nx * g.nz).fill(Infinity), hi = new Float64Array(g.nx * g.nz).fill(-Infinity); ms.forEach((m) => tramer(m, (c, y) => { lo[c] = Math.min(lo[c], y); hi[c] = Math.max(hi[c], y); }, g)); return [lo, hi]; };
      const [loA, hiA] = plage(p17), [loB, hiB] = plage(gb);
      for (let c = 0; c < loA.length; c++) if (Number.isFinite(loA[c]) && Number.isFinite(loB[c])) rec = Math.max(rec, Math.min(hiA[c], hiB[c]) - Math.max(loA[c], loB[c]));
    }
    if (rec > 0.125) fail(`pose de translation : pièce 17 de la glissière P170 dans les garde-boue P292 sur ${mm(rec)} (limite connue : 120 mm ; ne doit pas augmenter)`);
    console.log(`  limite connue : pièce 17 de la glissière P170 dans les garde-boue P292 (repères 51 et 52) sur ${mm(rec)} à la pose de translation`);
  }
}

// 4 — carrousel
console.log(`✓ bras de serrage : ${deg(Math.abs(CLAMP_STROKE))} de l'axe de forage à l'alvéole de transfert ; alvéole 1 à ${deg(carouselAngle(0))} de rotation du carrousel`);

// 5 — circuit hydraulique
const rest = () => { for (const b of rig.bodies.values()) rig.set(b.name, b.min !== undefined && !(0 >= b.min && 0 <= b.max) ? b.min : 0); };
rest();
const hyd = plant.hyd;
const ANG = new Set(['tilt', 'roll', 'front', 'clamp', 'carousel', 'spin']);
const speed = (f, q) => (ANG.has(f.body) ? `${deg(Math.abs(q))}/s` : `${mm(Math.abs(q))}/s`);
for (const f of hyd.functions.values()) {
  const out = [1, -1].map((dir) => {
    const r = plant.solve([{ fn: f.id, s: dir }]).get(f.id);
    if (r.stall || !r.qdot) fail(`${f.id} : ne bouge pas au repos (${r.why || 'débit nul'})`);
    return `${dir > 0 ? '+' : '−'} ${speed(f, r.qdot)} à ${r.p.toFixed(0)} bar`;
  });
  console.log(`✓ ${f.label.padEnd(30)} ${String(f.spool).padStart(3)} L/min : ${out.join(' ; ')}`);
}
// pressions sur les débattements : fonctions chargées par le poids, mât basculé et tourné
const worst = new Map();
// basculement : de -15° (15° au-delà de la verticale) à l'horizontale (90°, butée ; p. 173), par pas de 5°
const tilts = [];
for (let t = -15; t <= 90 + 1e-9; t += 5) tilts.push(t);
for (const t of tilts) {
  for (let r = -180; r <= 180; r += 15) {
    rest();
    rig.set('tilt', t * DEGR); rig.set('roll', r * DEGR); rig.set('ext', 0.3);
    for (const fn of ['tilt', 'roll', 'ext', 'feed', 'stingUpL', 'stingUpR', 'stingDnL', 'stingDnR']) {
      for (const dir of [1, -1]) {
        const res = plant.solve([{ fn, s: dir }]).get(fn);
        const w = worst.get(fn) || { p: 0, hold: 0, at: '' };
        if (res.stall) fail(`${fn} cale (sens ${dir > 0 ? '+' : '−'}) : basculement ${t}°, rotation ${r}°`);
        if (res.p > w.p) Object.assign(w, { p: res.p, at: `basculement ${t}°, rotation ${r}°` });
        w.hold = Math.max(w.hold, res.hold);
        worst.set(fn, w);
      }
    }
  }
}
const pMax = hyd.pumps.get('P2').pMax;
for (const [fn, w] of worst) console.log(`✓ ${hyd.functions.get(fn).label} : au plus ${w.p.toFixed(0)} bar (${w.at}), retenue au plus ${w.hold.toFixed(0)} bar — pompe limitée à ${pMax} bar`);
// partage de débit : rotation et avance à pleine ouverture sur la pompe 100 cm³
rest();
{
  const res = plant.solve([{ fn: 'spin', s: 1 }, { fn: 'feed', s: -1 }]);
  const P1 = hyd.pumps.get('P1');
  const cap = (P1.cc * hyd.drivers.get('elec').rpm) / 1000;
  const sum = res.get('spin').Q + res.get('feed').Q;
  if (Math.abs(sum - cap) > 0.5) fail(`partage de débit : ${sum.toFixed(1)} L/min pour une pompe de ${cap.toFixed(1)} L/min`);
  console.log(`✓ partage de débit : rotation ${res.get('spin').Q.toFixed(0)} + avance ${res.get('feed').Q.toFixed(0)} L/min = ${sum.toFixed(0)} L/min (pompe 100 cm³ : ${cap.toFixed(0)} L/min ; demandé ${(130 + 100)} L/min)`);
  if (Math.abs(P1.Q / LPM - sum) > 0.5) fail('débit de la pompe différent de la somme des sections');
}

// 6 — cycle de forage
rest();
let air = false;
const drill = createDrilling({ rig, root: model.root, scene: new THREE.Scene(), S: shapes, setAir: (on) => { air = on; }, plant });
const peak = { pd: 0, hb: 0, rot: 0 };
const run = (maxT = 4000) => {
  let t = 0;
  while (drill.state.running && t < maxT) {
    drill.update(0.5);
    t += 0.5;
    const f = hyd.state.get('feed'), r = hyd.state.get('spin');
    if (f?.dir) { peak.pd = Math.max(peak.pd, f.dir < 0 ? f.p : f.hold); peak.hb = Math.max(peak.hb, f.dir > 0 ? f.p : f.hold); }
    if (r?.dir) peak.rot = Math.max(peak.rot, r.p);
    for (const [fn, x] of hyd.state) if (x.stall) fail(`cycle : ${fn} cale à l'étape « ${drill.current()} »`);
  }
  rig.apply();
  drill.place();
  if (drill.state.running) fail(`cycle bloqué à l'étape « ${drill.current()} »`);
  return t;
};
// position d'une tige dans le repère de l'avance (x vers le carrousel, y le long du mât, z vers la face)
const O = fm([0, 0, 0]);
const toFeed = (p) => {
  rig.computeJ();
  const t = new THREE.Vector3().setFromMatrixPosition(rig.bodyMatrix('ext', new THREE.Matrix4()).invert().multiply(p.mesh.matrix));
  return [O[2] - t.z, t.y - O[1], t.x - O[0]];
};
const STEP = (2 * Math.PI) / 17;
function geometry(label) {
  const beta = rig.get('carousel');
  let pocket = 0, axis = 0, stack = 0;
  drill.pockets.forEach((p, k) => {
    if (!p) return;
    const a = FEED.pocketA0 + k * STEP + beta;
    const [x, y, z] = toFeed(p);
    pocket = Math.max(pocket, Math.hypot(x - (FEED.car.x + FEED.car.rp * Math.cos(a)), z - (FEED.car.z - FEED.car.rp * Math.sin(a))), Math.abs(y - drill.geometry.SHOULDER));
  });
  const s = drill.state.string;
  s.forEach((p, i) => {
    const [x, y, z] = toFeed(p);
    axis = Math.max(axis, Math.hypot(x, z - FEED.AX));
    if (i) stack = Math.max(stack, Math.abs(y - toFeed(s[i - 1])[1] - (s[i - 1].kind === 'hammer' ? HAMMER.L : PIPE.L)));
  });
  const worst = Math.max(pocket, axis, stack);
  if (worst > 0.001) fail(`${label} : tiges décalées (alvéoles ${mm(pocket)}, axe ${mm(axis)}, vissages ${mm(stack)})`);
}
function cycle(label, n) {
  const t0 = drill.groundOnAxis();
  const err = drill.start('collar');
  if (err) { fail(`${label} : ${err}`); return; }
  let t = run();
  const collar = t0 - (drill.geometry.JOINT - HAMMER.L);
  if (Math.abs(drill.state.depth - collar) > 0.002) fail(`${label} : marteau enfoncé de ${mm(drill.state.depth)} (attendu ${mm(collar)})`);
  geometry(`${label}, marteau enfoncé`);
  drill.start('add', n);
  t += run();
  const depth = collar + n * PIPE.L;
  if (drill.inHole() !== n || Math.abs(drill.state.depth - depth) > 0.002) fail(`${label} : ${drill.inHole()} tiges, ${mm(drill.state.depth)} (attendu ${n} tiges, ${mm(depth)})`);
  geometry(`${label}, ${n} tiges`);
  const deep = drill.state.depth;
  drill.start('pull');
  t += run();
  geometry(`${label}, train remonté`);
  const [hx, hy, hz] = toFeed(drill.hammer);
  const parked = Math.max(Math.hypot(hx, hz - FEED.AX), Math.abs(hy - HAMMER_STOW));
  if (drill.inCarousel() !== 17 || drill.state.string.length || drill.state.started || air) fail(`${label} : ${drill.inCarousel()} tiges au carrousel, train de ${drill.state.string.length}, air ${air ? 'en marche' : 'coupé'} après la remontée`);
  if (parked > 0.001) fail(`${label} : marteau rangé à ${mm(parked)} de sa place dans le centreur`);
  for (const b of ['feed', 'clamp', 'slip']) if (Math.abs(rig.get(b)) > 1e-6) fail(`${label} : ${b} = ${rig.get(b).toFixed(3)} en fin de cycle`);
  if (!failed) console.log(`✓ ${label} : marteau + ${n} tiges, trou de ${deep.toFixed(3)} m en ${Math.floor(t / 60)} min ${Math.round(t % 60)} s simulées ; tiges sur l'axe, vissées bout à bout et rangées dans leur alvéole`);
}
cycle('forage vertical', 3);
// forage incliné : cadre basculé de 10°, avance descendue jusqu'à 0,15 m du sol (dichotomie sur l'extension)
drill.reset();
rest();
rig.set('tilt', -10 * Math.PI / 180);
let lo = rig.bodies.get('ext').min, hi = rig.bodies.get('ext').max;
for (let i = 0; i < 40; i++) {
  const m = (lo + hi) / 2;
  rig.set('ext', m);
  if (drill.groundOnAxis() > HAMMER_STOW - 0.15) lo = m; else hi = m;
}
rig.apply();
if (groundClearance(rig) < -0.002) fail(`forage incliné : point de contact à ${mm(groundClearance(rig))} sous le sol`);
cycle(`forage incliné à 10° (extension ${mm(rig.get('ext'))})`, 2);
// tout le carrousel : poids du train de 17 tiges sur la tête (retenue)
drill.reset();
rest();
cycle('carrousel complet', 17);
console.log(`✓ pressions du cycle : poussée au plus ${peak.pd.toFixed(0)} bar, retenue au plus ${peak.hb.toFixed(0)} bar, rotation au plus ${peak.rot.toFixed(0)} bar`);

// 7 — garde au toit du pilote (pilote.js) sous le toit plat calé de la galerie (GALERIE.toit, sans décor) : mât
// dressé, élindes rentrées, Feed Retract tenu → arrêt avec la faute « toit » (le haut du mât, élinde rentrée comprise,
// ne s'appuie pas au roc) ; élindes supérieures calées par leur vérin (p. 171, étape 5 ; p. 176) → arrêt sans faute ;
// tête de rotation montée sous le toit (Feed Reverse) et translation, mât dressé, vers un toit plus bas → faute.
{
  globalThis.location ??= { search: '' };
  globalThis.matchMedia ??= () => ({ matches: false });
  const { creerTrain } = await import('../src/simulateur-du/train.js');
  const { creerPilote } = await import('../src/simulateur-du/pilote.js');
  const { createSim } = await import('../src/ui/features/prise-en-main/eris.js');
  const { GALERIE } = await import('../src/simulateur-du/scene.js');
  const train = creerTrain({ rig, root: model.root, scene: new THREE.Scene(), S: shapes, plant });
  const eris = createSim();
  const pilote = creerPilote({ rig, plant, train, eris, model });
  const evts = [];
  pilote.on((e) => evts.push(e));
  const poser = (P) => {
    rest();
    for (const [k, x] of Object.entries(P)) rig.set(k, x);
    pilote.oublierContacts();
    Object.assign(pilote.etat.pose, { x: 0, z: 0, heading: 0 });
    pilote.poser(); rig.apply(); train.depart('transport'); rig.apply(); train.placer();
  };
  const pret = (mode) => { eris.preparer('pret'); eris.s.mode = mode; eris.s.couche.setup = 'feed'; };
  // manette tenue sec secondes (ou jusqu'à l'arrêt du corps) ; rend les événements de toit et la valeur finale
  const tenir = (side, x, y, sec, corps) => {
    const n0 = evts.length;
    eris.s[side] = { x, y };
    let prec = NaN, immobile = 0;
    for (let k = 0; k < sec * 30 && immobile < 15; k++) {
      pilote.pas(1 / 30); rig.apply(); train.placer();
      const v = corps === 'pose' ? pilote.etat.pose.x : rig.get(corps);
      immobile = Math.abs(v - prec) < 1e-7 ? immobile + 1 : 0;
      prec = v;
    }
    eris.s[side] = { x: 0, y: 0 };
    pilote.pas(1 / 30);
    const ev = evts.slice(n0);
    return { fautes: ev.filter((e) => e.type === 'collision' && e.quoi === 'toit').length, appuis: ev.filter((e) => e.type === 'toit').length, g: pilote.gardeToit(), fin: prec };
  };
  const bas = { tilt: 0, outL: 0, outR: 0, jackL: 0, jackR: 0 };
  // a) élindes rentrées
  poser({ ...bas, ext: 0.3 });
  pret('setup');
  const a = tenir('R', 0, -1, 20, 'ext');
  if (a.fautes !== 1 || a.g.garde < 0 || a.fin > 0.6) fail(`toit, élindes rentrées : ${a.fautes} faute(s) « toit » (1 attendue), avance à ${mm(a.fin)}, garde ${mm(a.g.garde)}`);
  else console.log(`✓ toit, mât dressé et élindes rentrées : Feed Retract arrêté à ${mm(a.fin)} d'extension, garde ${mm(a.g.garde)} (${a.g.corps}), faute « toit »`);
  // b) élindes supérieures sorties jusqu'au toit (contact posé comme par le pilote), puis Feed Retract
  poser({ ...bas, ext: 0.3 });
  for (const c of ['L', 'R']) {
    const up = `stingUp${c}`;
    let lo = 0, hi = rig.bodies.get(up).max;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; rig.set(up, m); if (pilote.jeuElinde(up) <= 0) hi = m; else lo = m; }
    rig.set(up, lo); rig.apply();
    pilote.poserAppui(up);
  }
  pret('setup');
  const b = tenir('R', 0, -1, 3, 'ext');
  if (b.fautes || !b.appuis || b.g.gardeCalee < -0.003) fail(`toit, élindes calées : ${b.fautes} faute(s) « toit » (0 attendue), ${b.appuis} appui(s), garde des élindes ${mm(b.g.gardeCalee)}`);
  else console.log(`✓ toit, élindes supérieures calées : Feed Retract arrêté sans faute (${b.g.cale} en appui, garde ${mm(b.g.gardeCalee)} ; reste du mât à ${mm(b.g.garde)})`);
  // c) tête dévissée (rien ne la retient sous les racleurs), mât dressé à l'avance de transport : Feed Reverse
  poser({ ...bas, ext: 0.3 });
  train.E.td = null;
  pret('drill');
  const c = tenir('R', 0, -1, 20, 'feed');
  if (c.fautes !== 1 || c.g.garde < 0 || c.fin > -0.1) fail(`toit, tête de rotation : ${c.fautes} faute(s) « toit » (1 attendue), tête à ${mm(c.fin)}, garde ${mm(c.g.garde)}`);
  else console.log(`✓ toit, tête de rotation montée mât dressé (avance à 300 mm) : arrêtée à ${mm(c.fin)} de course, garde ${mm(c.g.garde)}, faute « toit »`);
  // d) translation mât dressé (avance à 0,45 m), toit abaissé de 4,4 à 4,0 m au-delà de x = 5,5 m
  poser({ tilt: 0, ext: 0.45, outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18 });
  pilote.setToit((x) => (x < 5.5 ? 4.4 : GALERIE.toit));
  pret('tram'); eris.s.tramEnable = true;
  const d = tenir('R', 0, -1, 20, 'pose');
  if (d.fautes !== 1 || d.g.garde < 0) fail(`toit, translation mât dressé : ${d.fautes} faute(s) « toit » (1 attendue), garde ${mm(d.g.garde)}`);
  else console.log(`✓ toit, translation mât dressé : arrêtée à x = ${d.fin.toFixed(2)} m, garde ${mm(d.g.garde)}, faute « toit »`);
  pilote.setToit(() => GALERIE.toit);

  // 8 — mise en place (p. 171, étapes 4 et 5) : Feed Extend arrêté par le pied du mât (bord de l'entonnoir P034), les
  // patins des élindes inférieures rentrées au-dessus ; chaque manette mène l'élinde ou le stabilisateur avant de son
  // côté pour l'opérateur face à l'unité (p. 138 : la manette gauche, le côté droit de la machine) ; chaque patin
  // s'arrête au contact du sol ou du toit, et son appui est levé quand le mât l'en écarte.
  const couche = (c) => { eris.s.couche.setup = c; };
  const appui = (a) => pilote.etat.contact.get(a) === 1;
  poser({ tilt: 0, ext: 0.3, outL: 0.24, outR: 0.24, jackL: 0, jackR: 0 });
  pret('setup'); couche('outrigger');
  tenir('L', 0, 1, 0.5, 'outR');
  const cote = rig.get('outR') < 0.23 && rig.get('outL') === 0.24;
  tenir('L', 0, 1, 10, 'outR'); tenir('R', 0, 1, 10, 'outL');
  couche('feed');
  tenir('R', 0, 1, 20, 'ext');
  const pied = groundClearance(rig, 'ext'), patins = Math.min(groundClearance(rig, 'stingDnL'), groundClearance(rig, 'stingDnR'));
  couche('stinger');
  tenir('L', 1, 0, 5, 'stingDnR');
  const dnR = appui('stingDnR') && !appui('stingDnL') && rig.get('stingDnL') === 0 ? groundClearance(rig, 'stingDnR') : NaN;
  tenir('R', 1, 0, 5, 'stingDnL');
  tenir('L', 0, 1, 15, 'stingUpR');
  const upR = appui('stingUpR') && rig.get('stingUpL') === 0 ? pilote.jeuElinde('stingUpR') : NaN;
  tenir('L', 0, -1, 15, 'stingUpR');
  couche('feed');
  tenir('R', 0, -1, 1, 'ext');
  const leves = !appui('stingDnL') && !appui('stingDnR') && groundClearance(rig, 'stingDnL') > 0.02;
  if (!cote || Math.abs(pied) > 0.002 || patins < 0.04 || !(Math.abs(dnR) < 5e-4) || !(Math.abs(upR) < 5e-4) || !leves) {
    fail(`mise en place : manette gauche sur le stabilisateur avant droit ${cote}, pied du mât à ${mm(pied)} du sol (patins rentrés à ${mm(patins)}), patin inférieur droit à ${mm(dnR)}, patin supérieur droit à ${mm(upR)} du toit, appuis levés par Feed Retract ${leves}`);
  } else console.log(`✓ mise en place : manette gauche sur le côté droit de la machine (p. 138) ; Feed Extend arrêté par le pied du mât (${mm(pied)} du sol, patins inférieurs rentrés à ${mm(patins)}) ; patins au contact du sol et du toit ; appuis levés quand Feed Retract les écarte`);

  // 9 — événements du pilote pour la notation des scénarios
  const avancer = (sec, dt = 1 / 30) => { for (let k = 0; k < sec / dt; k++) pilote.pas(dt); };
  const depuis = (n0, type) => evts.slice(n0).filter((e) => e.type === type).length;
  // a) eau avant l'air (p. 217) ; air coupé par l'arrêt du compresseur, eau ouverte (p. 204)
  poser({ ...bas, ext: 0.3 });
  pret('drill');
  Object.assign(eris.s, { air: false, collar: false, eau: false });
  avancer(0.1);
  let n0 = evts.length;
  eris.s.eau = true; avancer(0.1);
  const eauSeule = depuis(n0, 'eau-avant-air');
  eris.s.eau = false; avancer(0.1);
  n0 = evts.length;
  eris.s.collar = true; avancer(0.1); eris.s.eau = true; avancer(0.1);
  const airPuisEau = depuis(n0, 'eau-avant-air');
  n0 = evts.length;
  eris.s.mode = 'system'; eris.s.couche.system = 'start';
  eris.bouton('R', 'compressor'); avancer(0.1);
  const compEau = depuis(n0, 'eau-air');
  if (eauSeule !== 1 || airPuisEau !== 0 || compEau !== 1) fail(`eau et air : eau seule ${eauSeule} faute (1 attendue), air puis eau ${airPuisEau} (0 attendue), compresseur arrêté eau ouverte ${compEau} « eau-air » (1 attendue)`);
  else console.log('✓ eau et air : eau ouverte sans air → « eau-avant-air » (p. 217) ; air puis eau, sans faute ; compresseur arrêté eau ouverte → « eau-air » (p. 204)');
  // b) alarme 3 : le surpresseur à piston s'arrête après 30 s (p. 132) ; Reset avant le délai : il continue
  pret('drill'); Object.assign(eris.s, { air: true, eau: true });
  eris.alarme(3); avancer(29);
  const a29 = eris.s.compresseur;
  avancer(2);
  const a31 = eris.s.compresseur, air31 = eris.s.air;
  pret('drill'); Object.assign(eris.s, { air: true, eau: true });
  avancer(0.1);
  eris.alarme(3); avancer(20);
  eris.s.mode = 'system'; eris.bouton('R', 'reset'); avancer(20);
  const apresReset = eris.s.compresseur;
  // page Prise en main : même délai dans eris.tick
  const e2 = createSim(); e2.preparer('pret'); e2.alarme(3);
  for (let k = 0; k < 290; k++) e2.tick(0.1);
  const pem29 = e2.s.compresseur; for (let k = 0; k < 20; k++) e2.tick(0.1);
  if (!a29 || a31 || air31 || !apresReset || !pem29 || e2.s.compresseur) fail(`alarme 3 : compresseur à 29 s ${a29} (vrai attendu), à 31 s ${a31} (faux), air ${air31} ; Reset à 20 s : compresseur ${apresReset} (vrai) ; Prise en main 29 s ${pem29}, 31 s ${e2.s.compresseur}`);
  else console.log('✓ alarme 3 : compresseur arrêté 30 s après l’alarme (p. 132), gardé si l’alarme est réinitialisée avant ; même délai dans la page Prise en main');
  // c) mât au-delà de la verticale : forage refusé (p. 173 : 15° au-delà permis, on fore à 90°)
  poser({ ...bas, tilt: -5 * DEGR });
  const refusMat = pilote.pretAForer();
  poser({ ...bas, tilt: 0 });
  if (!/au-delà de 90°/.test(refusMat)) fail(`mât à 95° : forage permis (« ${refusMat} »)`);
  else console.log(`✓ mât à 95° : forage refusé (« ${refusMat} »)`);
  // d) départ du porteur : premier mouvement, puis reprise après 3 s d'arrêt (p. 161, étapes 7-8)
  poser({ tilt: 0, ext: 0.45, outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18 });
  pret('tram'); eris.s.tramEnable = true;
  n0 = evts.length;
  eris.s.R = { x: 0, y: -1 }; avancer(1); eris.s.R = { x: 0, y: 0 }; avancer(1);
  eris.s.R = { x: 0, y: -1 }; avancer(0.5); eris.s.R = { x: 0, y: 0 };
  const departs1 = depuis(n0, 'depart');
  avancer(4); eris.s.R = { x: 0, y: -1 }; avancer(0.5); eris.s.R = { x: 0, y: 0 }; avancer(0.2);
  const departs2 = depuis(n0, 'depart');
  if (departs1 !== 1 || departs2 !== 2) fail(`départs : ${departs1} après un arrêt de 1 s (1 attendu), ${departs2} après un arrêt de 4 s (2 attendus)`);
  else console.log('✓ départ du porteur : un événement au premier mouvement et après 3 s d’arrêt, aucun après un arrêt bref');
}

// 10 — notation des scénarios (scenarios.js, creerPartie), sans navigateur
{
  const { SCENARIOS, POINTS_INSPECTION, creerPartie } = await import('../src/simulateur-du/scenarios.js');
  const { createSim } = await import('../src/ui/features/prise-en-main/eris.js');
  const def = (id) => SCENARIOS.find((x) => x.id === id);
  const ctxDe = (eris, extra = {}) => ({ s: eris.s, eris, v: () => 0, vu: () => false, apres: () => false, e: {}, def: null, ...extra });
  // a) Démarrer : test de l'arrêt d'urgence avant le compresseur (p. 45, 156) ; arrêt d'urgence compresseur en marche,
  // test déjà fait (p. 171)
  {
    const eris = createSim(); eris.preparer('eteint');
    const ctx = ctxDe(eris, { eauMine: false });
    const p = creerPartie(def('demarrer'), ctx);
    eris.power(); eris.bouton('R', 'control'); p.pas(0.1);
    eris.estop(true); p.evenement({ type: 'estop', compresseur: false }); eris.estop(false);
    eris.s.couche.system = 'error'; eris.bouton('R', 'reset'); p.pas(0.1);
    const etapeTest = p.etape, fautesTest = p.fautes.length;
    eris.s.couche.system = 'start'; eris.bouton('R', 'hydraulic-pump'); ctx.eauMine = true; eris.bouton('R', 'compressor'); eris.bouton('R', 'drill-light'); p.pas(0.1);
    const fini = p.fini && p.reussi && p.note === 100;
    const q = creerPartie(def('demarrer'), ctxDe(createSim()));
    q.evenement({ type: 'estop', compresseur: true });
    const testApresComp = q.fautes.length;
    const r = creerPartie(def('demarrer'), ctx);
    r.evenement({ type: 'estop', compresseur: true }); r.evenement({ type: 'comp-sans-eau' });
    const ids = r.fautes.map((f) => f.id).join(',');
    if (etapeTest !== 3 || fautesTest || !fini || testApresComp || ids !== 'estop,comp-sans-eau') fail(`Démarrer : étape après le test ${etapeTest} (3 attendue), ${fautesTest} faute ; fini à 100 ${fini} ; test compresseur en marche avant tout Reset : ${testApresComp} faute (0) ; après le test : ${ids}`);
    else console.log('✓ Démarrer : test de l’arrêt d’urgence validé sans faute (p. 45, 156) ; arrêt d’urgence compresseur en marche après le test → faute (p. 171) ; compresseur sans eau → faute (AVIS p. 152)');
  }
  // b) Inspection : défauts {arrets, pneus}. Arrêts d'urgence non signalés → faute critique, point nommé ; pneus
  // seulement non signalés → 75, réussi
  {
    const jouer = (dits) => {
      const eris = createSim();
      const ctx = ctxDe(eris, { insp: { faits: POINTS_INSPECTION.length, rendu: false } });
      const p = creerPartie(def('inspection'), ctx);
      p.pas(0.1);
      for (const x of POINTS_INSPECTION) if (['arrets', 'pneus'].includes(x.id) && !dits.includes(x.id)) p.evenement({ type: 'insp-manque', id: x.id, critique: !!x.critique });
      ctx.insp.rendu = true; p.pas(0.1);
      return p;
    };
    const a = jouer(['pneus']), b = jouer(['arrets']);
    const fa = a.fautes[0];
    if (a.reussi || fa?.id !== 'insp-manque-securite' || fa?.detail !== 'arrets' || a.arretCritique !== 'insp-manque-securite' || !b.reussi || b.note !== 75) fail(`Inspection : arrêts d'urgence manqués → réussi ${a.reussi}, faute ${fa?.id} (${fa?.detail}) ; pneus manqués → ${b.note}, réussi ${b.reussi}`);
    else console.log('✓ Inspection : dispositif de sécurité défectueux non signalé → faute critique nommant le point (p. 39) ; autre défaut → 75, réussi');
  }
  // c) Alarme : un mauvais choix → 15 points ; le second → cause devinée, faute critique
  {
    const p = creerPartie(def('alarme'), ctxDe(createSim(), { panne: {} }));
    p.evenement({ type: 'mauvaise-cause', n: 1 });
    const un = p.fautes.map((f) => f.id).join(',');
    p.evenement({ type: 'mauvaise-cause', n: 2 });
    p.pas(0.1);
    if (un !== 'mauvaise-cause' || !p.fini || p.reussi || p.arretCritique !== 'cause-devinee') fail(`Alarme : un mauvais choix → ${un} ; deux → fini ${p.fini}, réussi ${p.reussi}, arrêt ${p.arretCritique}`);
    else console.log('✓ Alarme : un mauvais choix coûte 15 points ; le second (cause devinée) arrête la partie, non réussie');
    // arrêt d'urgence sans danger (p. 44, 46) : 10 points dans tous les scénarios où l'étape ne le demande pas
    const muets = ['demarrer', 'deplacer', 'mise-en-place', 'forer', 'ajouter', 'remonter', 'blocage', 'alarme'].filter((id) => {
      const s = createSim(); s.s.visite.add('reset-estop');   // « Démarrer » : test déjà fait
      const q = creerPartie(def(id), ctxDe(s, { panne: {}, zone: { qui: null }, ecartCible: () => -5 }));
      q.evenement({ type: 'estop', compresseur: false });
      return !(q.fautes.length === 1 && q.fautes[0].pts === 10 && /p\. 44, 46/.test(q.fautes[0].t.fr));
    });
    if (muets.length) fail(`Arrêt d'urgence sans danger sans faute : ${muets.join(', ')}`);
    else console.log('✓ Arrêt d’urgence sans danger : même faute (p. 44, 46) dans huit scénarios');
  }
  // d) Arrêt d'urgence : enfoncé avant que personne n'approche → faute « estop » ; pendant l'intrusion → aucune
  {
    const intrusion = { declenchee: false, arret: false };
    const p = creerPartie(def('urgence'), ctxDe(createSim(), { intrusion }));
    p.evenement({ type: 'estop' });
    const avant = p.fautes.map((f) => f.id).join(',');
    const q = creerPartie(def('urgence'), ctxDe(createSim(), { intrusion: { declenchee: true } }));
    q.evenement({ type: 'estop' });
    if (avant !== 'estop' || q.fautes.length) fail(`Arrêt d'urgence : sans danger → ${avant || 'aucune faute'} ; pendant l'intrusion → ${q.fautes.length} faute`);
    else console.log('✓ Arrêt d’urgence : enfoncé sans danger → faute (p. 44, 46) ; pendant l’intrusion, sans faute');
  }
  // f) étapes de validation ajoutées : Swing sur l'angle tiré (p. 139), Mast Slide sur l'écart latéral seul (p. 171),
  // Preset Depth à la profondeur demandée (p. 137), méplats alignés après un ajustement de l'avance (p. 233)
  {
    const etape = (id, mot) => def(id).etapes.find((x) => (x.t?.fr ?? String(x.t)).includes(mot));
    const swing = etape('mise-en-place', 'Swing'), glisse = etape('mise-en-place', 'Mast Slide');
    const preset = etape('forer', 'Preset Depth'), meplats = etape('forer', 'Ajuster l’avance');
    const d = { swingCible: 4 * DEGR, presetCible: 36 };
    const ok = [
      swing.ok({ def: d, v: () => 4.5 * DEGR }) && !swing.ok({ def: d, v: () => 0 }),
      glisse.ok({ ecartLateral: () => 0.04 }) && !glisse.ok({ ecartLateral: () => -0.08 }),
      preset.ok({ def: d, s: { preset: 36 } }) && !preset.ok({ def: d, s: { preset: 40 } }),
      meplats.ok({ e: { aligne: true, ajuste: true } }) && !meplats.ok({ e: { aligne: true, ajuste: false } }),
    ];
    if (ok.includes(false)) fail(`étapes de validation (Swing, Mast Slide, Preset Depth, méplats) : ${ok.join(', ')}`);
    else console.log('✓ étapes : Swing sur l’angle tiré, Mast Slide sur l’écart latéral (5 cm), Preset Depth 36 pi, méplats après ajustement');
  }
  // g) Déplacer : zone vérifiée exempte de personnes et d'obstacles (p. 161, étape 4), puis avertisseur (étape 7) ;
  // un klaxon donné avant la vérification ne compte pas pour l'avertissement
  {
    const eris = createSim(); eris.preparer('pret');
    const quand = new Map();
    const ctx = ctxDe(eris, { klaxon: false, zoneLibre: 0, quand, seq: 0 });
    const p = creerPartie(def('deplacer'), ctx);
    const klaxon = () => { ctx.klaxon = true; quand.set('klaxon', ++ctx.seq); };
    p.pas(0.1); const sansZone = p.etape;
    klaxon(); p.pas(0.1); const klaxonAvant = p.etape;
    ctx.zoneLibre = ++ctx.seq; p.pas(0.1); const zone = p.etape;
    klaxon(); p.pas(0.1); const apres = p.etape;
    const premiere = def('deplacer').etapes[0].t.fr, en = def('deplacer').etapes[0].t.en;
    if (sansZone !== 0 || klaxonAvant !== 0 || zone !== 1 || apres !== 2 || !/exempte de personnes/.test(premiere) || !/clear of people/.test(en)) fail(`Déplacer : étape sans zone ${sansZone} (0), klaxon avant la zone ${klaxonAvant} (0), zone vérifiée ${zone} (1), klaxon ensuite ${apres} (2) ; texte FR/EN « ${premiere} » / « ${en} »`);
    else console.log('✓ Déplacer : zone exempte de personnes vérifiée d’abord (p. 161, étape 4), avertisseur compté seulement après (étape 7)');
  }
  // e) progression : un ancien abandon noté 100 non réussi compte pour 0, stockage réécrit une fois
  {
    const progres = await import('../src/simulateur-du/progres.js');
    const mem = { [progres.CLE]: JSON.stringify({ forer: { score: 100, reussi: false, essais: 2 }, demarrer: { score: 100, reussi: true, essais: 1 } }) };
    let ecritures = 0;
    const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { ecritures++; mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
    const m = progres.lire(['demarrer', 'forer'], st);
    const m2 = progres.lire(['demarrer', 'forer'], st);
    if (m.forer.score !== 0 || m.demarrer.score !== 100 || ecritures !== 1 || m2.forer.score !== 0) fail(`progression : ancien abandon ${m.forer.score} (0 attendu), réussi ${m.demarrer.score}, ${ecritures} écriture(s)`);
    else console.log('✓ progression : ancien abandon noté 100 ramené à 0 (stockage réécrit une fois), réussite gardée');
  }
}

process.exit(failed ? 1 : 0);
