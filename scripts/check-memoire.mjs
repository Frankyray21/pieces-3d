// Contrôle de la mémoire rendue par une machine quittée, sans navigateur : sa vue d'ensemble est construite puis libérée
// trois fois de suite, comme lorsqu'on revient à l'ensemble depuis une planche. Une tablette modeste ferme la page quand
// chaque retour laisse 55 Mo de plus (LP12, décembre 2026) ou quand la machine quittée reste entière en mémoire (STM-1500).
// Vérifié après chaque ouverture, ramasse-miettes forcé :
//   - le modèle quitté n'est plus tenu par rien (un cache qui garde une pièce garde toute la machine, par ses parents) ;
//   - les tableaux de géométrie gardés ne montent plus de la deuxième à la troisième ouverture.
//
// Usage : node scripts/check-memoire.mjs [id …]     (lp12-4845 et stm-1500 par défaut)
//         node scripts/check-memoire.mjs --tout     (tout le catalogue, un processus par équipement : 10 minutes)
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';

const RACINE = resolve(import.meta.dirname, '..');
const MARGE = 5; // Mo d'écart admis d'une ouverture à l'autre
const lire = (f) => JSON.parse(readFileSync(resolve(RACINE, 'public/equipment', f), 'utf8'));
const demandes = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ids = process.argv.includes('--tout') ? lire('index.json').equipment.map((e) => e.id) : demandes.length ? demandes : ['lp12-4845', 'stm-1500'];

if (ids.length > 1) {
  let manque = 0;
  for (const id of ids) if (spawnSync(process.execPath, [import.meta.filename, id], { stdio: 'inherit' }).status) manque++;
  console.log(manque ? `✕ ${manque} équipement(s) sur ${ids.length} gardent de la mémoire` : `✓ ${ids.length} équipements : mémoire rendue`);
  process.exit(manque ? 1 : 0);
}

v8.setFlagsFromString('--expose-gc');
const ramasser = vm.runInNewContext('gc');
const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const recouvrir = (n) => (n ? recouvrir(n - 1) + 1 : 0); // pile vidée : aucune trace du dernier appel

const [id] = ids;
const { buildProcedural, disposeObject } = await import('../src/viewer/assembly.js');
const { default: builders } = await import(`../src/${existsSync(resolve(RACINE, 'src/refonte', id, 'index.js')) ? 'refonte' : 'models'}/${id}/index.js`);
const vue = lire(`${id}/data.json`).root;
const quittes = [], tableaux = [], vivants = [];
function ouvrirPuisQuitter() {
  const m = buildProcedural(builders, vue);
  quittes.push(new WeakRef(m.root));
  disposeObject(m.root);
}
for (let i = 0; i < 3; i++) {
  await builders.preload?.();
  ouvrirPuisQuitter();
  builders.liberer?.();
  await pause(50);
  recouvrir(500);
  for (let k = 0; k < 4; k++) { ramasser(); await pause(10); }
  tableaux.push(Math.round(process.memoryUsage().arrayBuffers / 1e6));
  vivants.push(quittes.filter((r) => r.deref()).length);
}
const libre = vivants[2] === 0, stable = tableaux[2] - tableaux[1] <= MARGE;
console.log(`${libre && stable ? '✓' : '✕'} ${id} ${vue} : ${tableaux.join(', ')} Mo gardés après 1, 2 et 3 ouvertures${libre ? '' : ` ; ${vivants[2]} modèle(s) quitté(s) encore en mémoire`}${stable ? '' : ' ; la mémoire monte à chaque ouverture'}`);
process.exit(libre && stable ? 0 : 1);
