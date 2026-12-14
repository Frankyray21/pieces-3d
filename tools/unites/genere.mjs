// Fiche d'une UNITÉ RÉELLE du registre (machine modélisée d'après les photos de la machine elle-même).
//
// Une unité reprend les listes de pièces et les pages du manuel de son modèle de base (ex. stm-1500), sans les
// recopier à la main : ce script lit public/equipment/<base>/data.json, y applique la fiche de l'unité
// (tools/unites/<id>.json) et écrit public/equipment/<id>/data.json. À relancer quand le manuel de base ou la fiche
// de l'unité change. Les pages du manuel restent celles du modèle de base (pagePattern « ../<base>/pages/… »).
//
// Usage : node tools/unites/genere.mjs <id> [<id> ...]      (sans argument : toutes les fiches de tools/unites/)
//
// Fiche tools/unites/<id>.json :
//   { "id": "stm1500-2877", "base": "stm-1500", "numero": "2877",
//     "name": "STM-1500 — unité MRI 2877", "serial": "Unité MRI 2877",
//     "usure": "service",                 // rendu de la vue d'ensemble : « service » (machine en service sous terre),
//                                         // « neuve » (neuve et un peu sale) ou null (aucune usure) ; src/main.js
//     "solY": 0,                          // facultatif : hauteur du sol pour l'usure (boue en bas)
//     "poussiere": 0.75,                  // facultatif : voile de poussière de roc en plus, 0 à 1 (src/viewer/usure.js)
//     "photos": 5,                        // nombre de photos de la machine qui ont servi
//     "specs": [["Unité", "MRI 2877"]],   // facultatif : lignes ajoutées en tête de la fiche technique
//     "racine": {                         // facultatif : retouches de l'assemblage racine (vue d'ensemble)
//       "title": "...", "titleFr": "...", "note": "...",   // « pn » : numéro affiché (par défaut « MRI <numero> »)
//       "lignes": [["4", "", 2, "LEG (jambe)", { "note": "…" }]],    // lignes ajoutées à la liste de la racine
//       "retouches": { "3": { "titre": "…", "note": "…", "no3d": true } } },  // lignes existantes retouchées
//     "assemblages": { "P010": { "note": "…" } } }   // facultatif : retouches d'autres assemblages (fusion à plat)
//
//     "status": "…"                       // facultatif : texte d'état de l'entrée de l'index (une phrase)
//
// Le champ « unite » écrit dans data.json ({ numero, base, type, usure, solY, photos }) est lu par le site
// (src/main.js : usure de la vue d'ensemble). Le script inscrit aussi l'unité dans public/equipment/index.json
// (entrée placée après celle du modèle de base, champ « unite » : { numero, base, type, photos }, type court
// « STM-1500 » ; champ « extras » : les fichiers des outils du modèle de base, par leur chemin « stm-1500/bulles ») : c'est cette entrée qui la fait paraître au registre (src/ui/features/registre.js, recherche, hors
// ligne et applis : vite.config.js) ; l'image est public/equipment/<id>/vitrine.webp.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const RACINE = resolve(import.meta.dirname, '../..');
// Type de la machine tel que François le dit (« STM-1500 », « DR1500-U ») : le nom du modèle de base sans le fabricant
// qui le précède (« Usinage Marcotte STM-1500 » → « STM-1500 »). Sert au registre (src/ui/features/registre.js).
const typeCourt = (base) => {
  const nom = String(base.name || '').trim();
  const fab = String(base.manufacturer || '').trim();
  return fab && nom.toLowerCase().startsWith(`${fab.toLowerCase()} `) ? nom.slice(fab.length).trim() : nom;
};
const lire = (p) => JSON.parse(readFileSync(resolve(RACINE, p), 'utf8'));
let ids = process.argv.slice(2);
if (!ids.length) ids = readdirSync(resolve(RACINE, 'tools/unites')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

for (const id of ids) {
  const fiche = lire(`tools/unites/${id}.json`);
  if (fiche.id !== id) throw new Error(`${id} : le champ « id » de la fiche vaut « ${fiche.id} »`);
  for (const k of ['base', 'numero', 'name']) if (!fiche[k]) throw new Error(`${id} : champ « ${k} » manquant`);
  const base = lire(`public/equipment/${fiche.base}/data.json`);
  if (base.unite) throw new Error(`${id} : la base « ${fiche.base} » est elle-même une unité`);
  const data = structuredClone(base);
  data.id = id;
  data.name = fiche.name;
  data.serial = fiche.serial || `Unité MRI ${fiche.numero}`;
  data.unite = { numero: String(fiche.numero), base: fiche.base, type: base.name, usure: fiche.usure ?? 'service', photos: fiche.photos ?? 0 };
  if (fiche.solY != null) data.unite.solY = fiche.solY;
  if (fiche.poussiere) data.unite.poussiere = fiche.poussiere;
  // Pages du manuel : celles du modèle de base, sans copie.
  data.document = { ...data.document, pagePattern: `../${fiche.base}/${base.document.pagePattern}` };
  if (fiche.specs) data.specs = [...fiche.specs, ...(data.specs || [])];
  const racine = data.assemblies[data.root];
  if (fiche.racine) {
    const { lignes, retouches, ...reste } = fiche.racine;
    Object.assign(racine, reste);
    // Retouches de lignes existantes de la racine : { "<repère>": { "titre": "…", "note": "…", "no3d": true } }.
    for (const [ref, r] of Object.entries(retouches || {})) {
      const l = racine.parts.find((x) => String(x[0]) === ref);
      if (!l) throw new Error(`${id} : repère ${ref} absent de ${data.root}`);
      const { titre, ...opts } = r;
      if (titre) l[3] = titre;
      if (Object.keys(opts).length) l[4] = { ...(l[4] || {}), ...opts };
    }
    if (lignes) {
      const pris = new Set(racine.parts.map((r) => String(r[0])));
      for (const l of lignes) {
        if (pris.has(String(l[0]))) throw new Error(`${id} : repère ${l[0]} déjà pris dans ${data.root}`);
        // Ligne ajoutée d'après les photos, sans numéro de pièce : la liste affiche « Hors manuel » au lieu de la
        // signaler comme un numéro manquant du manuel.
        const sansNumero = !l[1] && !(l[4] && (l[4].pnText || l[4].pseudo || l[4].supplier || l[4].nss));
        racine.parts.push(sansNumero ? [l[0], l[1], l[2], l[3], { pnText: 'Hors manuel', ...(l[4] || {}) }] : l);
      }
    }
  }
  // Numéro affiché avec la vue d'ensemble (« N° … », cartouche) : celui de l'unité. Celui du modèle de base est le
  // numéro de la machine du manuel (« STM-1500-128 »), qui n'est pas cette unité.
  if (!fiche.racine?.pn) { racine.pn = `MRI ${fiche.numero}`; delete racine.rev; }
  for (const [asm, retouche] of Object.entries(fiche.assemblages || {})) {
    if (!data.assemblies[asm]) throw new Error(`${id} : assemblage ${asm} absent de ${fiche.base}`);
    Object.assign(data.assemblies[asm], retouche);
  }
  mkdirSync(resolve(RACINE, `public/equipment/${id}`), { recursive: true });
  writeFileSync(resolve(RACINE, `public/equipment/${id}/data.json`), `${JSON.stringify(data, null, 1)}\n`);
  console.log(`${id} : public/equipment/${id}/data.json écrit (base ${fiche.base}, ${Object.keys(data.assemblies).length} assemblages, racine ${data.root})`);

  // Entrée de l'index : texte inséré ou remplacé sur place, sans réécrire le reste du fichier.
  const chemin = resolve(RACINE, 'public/equipment/index.json');
  let index = readFileSync(chemin, 'utf8');
  // Outils du modèle de base (Données, Entretien, Systèmes, Procédures, Bulles…) : ses fichiers, déclarés par leur
  // chemin dans le dossier du modèle (« stm-1500/bulles »), lus de là par src/data/extras.js, sans copie.
  const extrasBase = (JSON.parse(index).equipment.find((e) => e.id === fiche.base)?.extras || []).filter((n) => !n.includes('/'));
  const entree = {
    id, name: fiche.name, manufacturer: base.manufacturer, category: `${base.category} — unité réelle`,
    thumbnail: `equipment/${id}/vitrine.webp`,
    ...(extrasBase.length ? { extras: extrasBase.map((n) => `${fiche.base}/${n}`) } : {}),
    unite: { numero: String(fiche.numero), base: fiche.base, type: typeCourt(base), photos: fiche.photos ?? 0 },
    status: fiche.status || `Unité réelle MRI ${fiche.numero} : machine modélisée d'après ${fiche.photos || 'les'} photos de la machine elle-même ; listes de pièces et pages du manuel du modèle ${base.name}`,
  };
  const bloc = JSON.stringify(entree, null, 2)
    .replace(/"unite": \{\s+"numero": ("[^"]*"),\s+"base": ("[^"]*"),\s+"type": ("[^"]*"),\s+"photos": (\d+)\s+\}/, '"unite": { "numero": $1, "base": $2, "type": $3, "photos": $4 }')
    .replace(/"extras": \[\s+([^\]]*?)\s+\]/, (_, l) => `"extras": [${l.split(/,\s+/).join(', ')}]`)
    .split('\n').map((l) => `    ${l}`).join('\n');
  const debutDe = (x) => index.indexOf(`    {\n      "id": "${x}"`);
  const finDe = (i) => { const m = /^ {4}\}(,?)$/m.exec(index.slice(i)); return { debut: i + m.index, fin: i + m.index + m[0].length, virgule: m[1] === ',' }; };
  let i = debutDe(id);
  if (i >= 0) {
    const f = finDe(i);
    index = index.slice(0, i) + bloc + (f.virgule ? ',' : '') + index.slice(f.fin);
  } else {
    i = debutDe(fiche.base);
    if (i < 0) throw new Error(`${id} : « ${fiche.base} » absent de public/equipment/index.json`);
    const f = finDe(i);
    index = f.virgule
      ? `${index.slice(0, f.fin)}\n${bloc},${index.slice(f.fin)}`
      : `${index.slice(0, f.debut)}    },\n${bloc}${index.slice(f.fin)}`;
  }
  JSON.parse(index); // garde-fou : l'index reste un JSON valide
  writeFileSync(chemin, index);
  console.log(`${id} : entrée de public/equipment/index.json à jour`);
}
