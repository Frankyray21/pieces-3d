// Contrôle du rendu du simulateur DU (sans navigateur) :
//   - niveau de qualité choisi en automatique selon l'appareil (qualite.js) : un ordinateur garde toujours le rendu
//     complet (niveau haut), même avec un processeur graphique intégré Intel ou 4 Go de mémoire ; seuls son rapport
//     de pixels baisse ; les niveaux moyen et bas vont aux tablettes, aux téléphones et au rendu logiciel ;
//   - construction de la foreuse par tranches (chargement.js) : même modèle que buildProcedural d'un seul tenant
//     (mêmes nœuds, mêmes repères, mêmes sommets), à la qualité de la fiche pièce comme à la qualité allégée, et
//     aucune tranche démesurée.
//
// Usage : node scripts/check-rendu-du.mjs
import { buildProcedural } from '../src/viewer/assembly.js';
import builders from '../src/models/du311-std/index.js';
import { niveauAppareil, reglagesDe, QUALITE } from '../src/simulateur-du/qualite.js';
import { construireParTranches, LOURDS_DU311 } from '../src/simulateur-du/chargement.js';

let echecs = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✕'} ${m}`); if (!c) echecs++; };

// ---------------------------------------------------------------- niveaux de qualité
const PC = { coeurs: 8, memoire: 8, touches: 0, mobile: false, telephone: false, dpr: 1, gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)', logiciel: false, automatise: false };
const CAS = [
  ['ordinateur', PC, 'haute', null],
  ['portable Windows, Intel UHD Graphics 620', { ...PC, gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' }, 'haute', 1.25],
  ['ordinateur à 4 Go', { ...PC, memoire: 4 }, 'haute', 1.25],
  ['ordinateur à 2 cœurs et 2 Go', { ...PC, coeurs: 2, memoire: 2 }, 'haute', 1.25],
  ['ordinateur sans processeur graphique (SwiftShader)', { ...PC, gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))', logiciel: true }, 'basse', null],
  ['tablette', { ...PC, touches: 5, mobile: true, gpu: 'Adreno (TM) 660' }, 'moyenne', null],
  ['tablette d’entrée de gamme', { ...PC, touches: 5, mobile: true, gpu: 'Mali-G52 MC2' }, 'basse', null],
  ['téléphone', { ...PC, touches: 5, mobile: true, telephone: true, gpu: 'Apple GPU' }, 'basse', null],
  ['navigateur piloté (essais)', { ...PC, automatise: true, gpu: 'SwiftShader', logiciel: true }, 'haute', null],
];
for (const [nom, a, niveau, dpr] of CAS) {
  const d = niveauAppareil(a), R = reglagesDe(d.niveau, d);
  ok(d.niveau === niveau && (dpr === null ? R.dpr === reglagesDe(niveau).dpr : R.dpr === dpr) && (niveau !== 'haute' || (R.machine === 1 && !R.mobile)),
    `qualité ${nom} : ${d.niveau} (${d.raison}), rapport de pixels ≤ ${R.dpr}, facettes ${R.machine}${R.mobile ? ', décor allégé' : ''}`);
}
ok(QUALITE.niveau === 'haute', `hors navigateur : niveau ${QUALITE.niveau}`);

// ---------------------------------------------------------------- construction par tranches
const empreinte = (m) => {
  m.root.updateMatrixWorld(true);
  const l = [];
  m.root.traverse((o) => {
    const g = o.geometry, a = g?.attributes.position?.array;
    let s = 0;
    if (a) for (let i = 0; i < a.length; i++) s += a[i] * ((i % 7) + 1);
    l.push([o.type, o.name, o.userData.partRef ?? '', o.userData.assemblyId ?? '', JSON.stringify(o.userData.body ?? null),
      o.userData.explode ? o.userData.explode.toArray().map((v) => v.toFixed(4)).join(',') : '',
      o.matrixWorld.elements.map((v) => v.toFixed(4)).join(','), a ? `${a.length}:${s.toFixed(3)}` : '',
      [].concat(o.material || []).map((x) => x.name).join('+')].join('|'));
  });
  return l;
};
for (const q of [1, 0.5]) {
  const a = empreinte(buildProcedural(builders, 'P010', q < 1 ? { quality: q } : {}));
  let t = performance.now(), plusLong = 0, n = 0;
  const pause = async () => { const m = performance.now(); plusLong = Math.max(plusLong, m - t); n++; t = m; };
  const b = empreinte(await construireParTranches(builders, 'P010', { quality: q, pause, decouper: LOURDS_DU311 }));
  plusLong = Math.max(plusLong, performance.now() - t);
  let ecarts = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) ecarts++;
  ok(ecarts === 0 && a.length === b.length, `construction par tranches, qualité ${q} : ${b.length} nœuds, ${ecarts} écart avec la construction d'un seul tenant`);
  // sur ce poste, environ 0,3 s ; 1,5 s laisse de la marge à une machine chargée
  ok(plusLong < 1500, `construction par tranches, qualité ${q} : ${n} tranches, la plus longue de ${Math.round(plusLong)} ms`);
}

if (echecs) { console.log(`\n${echecs} échec(s)`); process.exit(1); }
console.log('\nRendu du simulateur conforme.');
