// Contrôle des modules du simulateur d'opérateur DU sans navigateur ni scène 3D :
//   - scénarios (scenarios.js) : chaque scénario a ses textes FR et EN, une partie dont toutes les étapes sont faites
//     vaut 100 et réussit, une partie arrêtée par l'apprenant est un abandon, une faute critique la fait échouer ;
//     inspection : la fiche d'un point dit quoi regarder sans nommer le défaut ;
//   - progression (progres.js) avec un stockage simulé : meilleure note, essais, historique (30 au plus, le plus
//     récent en tête), reprise depuis l'historique, effacement ;
//   - incendie (feu.js) : durées et consignes retrouvées dans le texte du manuel, page par page ; questions, boutons et
//     messages FR et EN ; le panneau n'annonce ni le feu ni sa reprise ;
//   - bilan (bilan.js), le même pour la DU311 et la DU311-T : raisons d'un échec, étapes à refaire et leur page, geste
//     juste et page de chaque faute, message d'un refus, bouton principal, français et anglais ;
//   - console ERIS éteinte puis rallumée : aucune fonction ne revient d'elle-même ;
//   - textes (i18n.js) : chaque clé a son français et son anglais ; l'accord de « essai(s) » ;
//   - messages de la console ERIS en anglais (messageEris) : chaque fonction des manettes avec chacun des compléments
//     de dire() (eris.js), le bouton Deck Slide après une autre fonction, les verrouillages (INTERLOCKS, msgEn) ;
//   - page (simulateur-du/index.html) : aucun aria-label en dur sans sa clé de traduction (data-t-aria).
//
// Usage : node scripts/check-simulateur-du.mjs
import fs from 'node:fs';

// bouchons du navigateur : i18n.js lit la langue dans location et localStorage
const memoire = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};
globalThis.location = { search: '', href: 'http://x/simulateur-du/' };
globalThis.localStorage = memoire();
globalThis.document = { documentElement: {} };

const R = new URL('../', import.meta.url);
const { SCENARIOS, IDS, creerPartie, POINTS_INSPECTION, POINTS_PREPARATION, TOUS_POINTS, pointsADefaut, tirerDefauts, PANNES } = await import(new URL('src/simulateur-du/scenarios.js', R));
const { A_VOIR } = await import(new URL('src/simulateur-du/inspection-defauts.js', R));
const Travail = await import(new URL('src/simulateur-du/intervention.js', R));
const Feu = await import(new URL('src/simulateur-du/feu.js', R));
const progres = await import(new URL('src/simulateur-du/progres.js', R));
const I = await import(new URL('src/simulateur-du/i18n.js', R));
const { T, createSim } = await import(new URL('src/ui/features/prise-en-main/eris.js', R));
const { SCENARIOS_T, IDS_T } = await import(new URL('src/simulateur-du/t/scenarios-t.js', R));
const Bilan = await import(new URL('src/simulateur-du/bilan.js', R));
const Aide = await import(new URL('src/simulateur-du/aide.js', R));
const { FICHES_ZONE } = await import(new URL('src/simulateur-du/inspection-zone.js', R));
const { INTERLOCKS } = await import(new URL('src/sim/du311-std.js', R));

let echecs = 0;
const verifier = (cond, msg) => { if (!cond) { echecs++; console.log(`✕ ${msg}`); } return cond; };
/** Texte du manuel de l'utilisateur de la DU311, page par page. */
const manuel = () => {
  const pages = JSON.parse(fs.readFileSync(new URL('public/equipment/du311-std/utilisation-texte.json', R), 'utf8'));
  return (p) => String((pages.pages ?? pages)[p - 1]?.texte ?? (pages.pages ?? pages)[p - 1]).replace(/[’]/g, "'").replace(/\s+/g, ' ');
};
const bilingue = (x) => !!x && typeof x === 'object' && typeof x.fr === 'string' && typeof x.en === 'string' && x.fr && x.en;

// ---------------------------------------------------------------- scénarios
{
  const e0 = echecs;
  for (const def of SCENARIOS) {
    verifier(bilingue(def.titre) && bilingue(def.desc), `${def.id} : titre et description en FR et en EN`);
    def.etapes.forEach((x, i) => verifier(bilingue(x.t) && Number.isFinite(x.page), `${def.id}, étape ${i + 1} : texte FR/EN et page`));
    for (const f of def.fautes || []) verifier(bilingue(f.t) && f.pts > 0, `${def.id}, faute ${f.id} : texte FR/EN et points`);
    // toutes les étapes faites, sans faute : 100, réussi
    const tout = { ...def, etapes: def.etapes.map((x) => ({ ...x, ok: () => true })), fautes: [] };
    const a = creerPartie(tout, {});
    a.pas(0.1);
    verifier(a.fini && a.reussi && a.note === 100 && !a.abandon, `${def.id} : toutes les étapes faites → 100 et réussi (note ${a.note}, réussi ${a.reussi})`);
    // arrêtée par l'apprenant : abandon, pas réussi
    const b = creerPartie({ ...def, etapes: def.etapes.map((x) => ({ ...x, ok: () => false })), fautes: [] }, {});
    b.pas(0.1); b.abandonner();
    verifier(b.fini && b.abandon && !b.reussi && b.note === 0, `${def.id} : arrêté → abandon, note ${b.note}`);
    // faute critique : la partie s'arrête, échouée (la faute commune « opérateur dans la zone de danger »)
    const c = creerPartie({ ...tout, etapes: def.etapes.map((x) => ({ ...x, ok: () => false })) }, {});
    c.evenement({ type: 'operateur-zone' }); c.pas(0.1);
    verifier(c.fini && !c.reussi && c.fautes.some((f) => f.critique), `${def.id} : faute critique → échoué`);
  }
  verifier(new Set(TOUS_POINTS.map((p) => p.id)).size === TOUS_POINTS.length, 'points des listes de contrôle : un nom par point (bilan.js les cherche par nom)');
  for (const p of TOUS_POINTS) verifier(bilingue(p.t) && bilingue(p.ok) && bilingue(p.ko) && (p.ou || p.part || p.asm) && p.vue && Number.isFinite(p.page), `point de contrôle ${p.id} : textes FR/EN, position, vue et page`);
  // inspection avant démarrage : tous les points peuvent être en défaut. Un défaut visible sur la machine (voir) : la fiche
  // dit quoi regarder, sans le nommer ; les autres rapportent un essai, sans le juger et sans dire absent ce qu'on voit
  const insp = SCENARIOS.find((x) => x.id === 'inspection'), aDefaut = pointsADefaut(insp), vus = aDefaut.filter((p) => p.voir), essais = aDefaut.filter((p) => !p.voir);
  verifier(aDefaut.length === POINTS_INSPECTION.length && aDefaut.length === 11 && vus.length >= 3 && vus.some((p) => p.critique), `inspection : les onze points peuvent être en défaut, dont au moins trois visibles sur la machine (${aDefaut.length} ; visibles : ${vus.map((p) => p.id).join(', ')})`);
  for (const p of essais) verifier(!A_VOIR[p.id] && ['fr', 'en'].every((l) => p.ok[l] !== p.ko[l] && !/défaut|défectu|conforme|dangereu|manqu|absent|fuite d|flaque|trace|defect|danger|missing|absent|puddle|trace|faulty|unsafe/i.test(p.ko[l])), `point ${p.id} : résultat d'un essai, pas jugé, que la machine à l'écran ne contredit pas (« ${p.ko.fr} »)`);
  // tirage : de 2 à 3 défauts (1 à 2 au poste), un visible au moins, et chaque point finit par sortir
  for (const [id, n0, n1] of [['inspection', 2, 3], ['preparer', 1, 2]]) {
    const def = SCENARIOS.find((x) => x.id === id), sortis = new Set(), n = new Set();
    let sansVoir = 0;
    for (let k = 0; k < 3000; k++) { const D = tirerDefauts(def); n.add(D.size); D.forEach((x) => sortis.add(x)); if (id === 'inspection' && !vus.some((p) => D.has(p.id))) sansVoir++; }
    verifier([...n].sort().join() === `${n0},${n1}` && !sansVoir && sortis.size === pointsADefaut(def).length, `${id} : tirage des défauts (nombre ${[...n].join(' ou ')}, ${sortis.size} points sortis sur ${pointsADefaut(def).length}, ${sansVoir} sans défaut visible)`);
  }
  for (const p of vus) {
    verifier(bilingue(p.voir) && ['fr', 'en'].every((l) => p.voir[l] !== p.ok[l] && p.voir[l] !== p.ko[l]) && !/défaut|fuite|flaque|manqu|ouvert|cuivre|rouge|vert\b/i.test(p.voir.fr) && !/defect|leak|puddle|missing|open|copper|\bred\b|green/i.test(p.voir.en), `point ${p.id} : la fiche dit quoi regarder, sans nommer ce qu'on y voit`);
    verifier(A_VOIR[p.id]?.length, `point ${p.id} : endroit à voir (inspection-defauts.js)`);
  }
  // freins, direction, alarme de recul (p. 156, 164, 165) : essais rapportés, dispositif critique, règle de la p. 165 ;
  // frein de stationnement nommé à « Replier », avant les stabilisateurs (p. 177, étapes 3 et 4)
  const freins = POINTS_INSPECTION.find((p) => p.id === 'freins');
  verifier(freins?.critique && freins.page === 165 && bilingue(freins.regle ?? {}) && /ne pas rouler.*maintenance/.test(freins.regle.fr) && /do not tram.*maintenance/.test(freins.regle.en), 'inspection : freins, direction et alarme de recul, avec la règle de la p. 165');
  const replier = SCENARIOS.find((x) => x.id === 'replier'), stationner = replier.etapes.find((x) => /^Stationner/.test(x.t.fr));
  for (const x of [replier.desc, stationner?.t ?? {}]) verifier(/frein de stationnement[^.]*p\. 177, étape 3/.test(x.fr) && /parking brake[^.]*p\. 177, step 3/.test(x.en), `replier : frein de stationnement nommé avec sa page (« ${x.fr} »)`);
  verifier(stationner?.t.fr.indexOf('frein') < stationner?.t.fr.indexOf('stabilisateurs'), 'replier : le frein vient avant les stabilisateurs (p. 177, étapes 3 et 4)');
  verifier(pointsADefaut(SCENARIOS.find((x) => x.id === 'preparer')).length === 6, 'préparer le poste : les six points peuvent être à corriger');
  // l'arrêt de sécurité de l'avance s'essaie avant chaque opération de forage (p. 41) : fiche critique, nommée à l'étape
  const cable = POINTS_PREPARATION.find((p) => p.id === 'essai-cable');
  verifier(cable?.critique && cable.page === 41 && /câble de sécurité.*p\. 41/.test(SCENARIOS.find((x) => x.id === 'preparer').etapes[0].t.fr) && /safety cable.*p\. 41/.test(SCENARIOS.find((x) => x.id === 'preparer').etapes[0].t.en), 'préparer le poste : essai du câble de sécurité (p. 41), FR et EN');
  // sol et toit vérifiés avant de caler et de dresser le mât (p. 168, 35) : au menu comme au catalogue (simulation.js)
  const poste = SCENARIOS.find((x) => x.id === 'preparer'), cat = fs.readFileSync(new URL('src/ui/features/simulation.js', R), 'utf8').match(/const SCENARIOS_DU = \[[^;]*\];/)[0];
  verifier(IDS.indexOf('deplacer') < IDS.indexOf('preparer') && IDS.indexOf('preparer') < IDS.indexOf('mise-en-place') && poste.depart === 'au-trou' && /mât couché, stabilisateurs relevés/.test(poste.desc.fr) && /mast down, outriggers up/.test(poste.desc.en), 'préparer le poste : entre « Déplacer » et « Mettre le mât en place », foreuse au trou, mât couché');
  verifier(cat.indexOf('Déplacer') < cat.indexOf('préparer le poste') && cat.indexOf('préparer le poste') < cat.indexOf('Mettre le mât en place') && cat.indexOf('Mettre le mât en place') < cat.indexOf('Amorcer'), 'catalogue : les scénarios du simulateur DU dans l’ordre du menu');
  // avertissements en tête des procédures (p. 155, 167, 200, 232) : dits au début, FR/EN, page citée, une phrase ou deux
  for (const [id, p] of [['mise-en-place', 155], ['forer', 232], ['ajouter', 200], ['remonter', 200], ['replier', 155]]) {
    const { avis } = SCENARIOS.find((x) => x.id === id);
    verifier(bilingue(avis ?? {}) && ['fr', 'en'].every((l) => new RegExp(`\\b${p}\\)`).test(avis[l]) && avis[l].length < 150), `${id} : avertissement FR/EN avec la page ${p}`);
  }
  // pente et aération (p. 36, 37, 154, 177) : chiffres du manuel, au panneau de « Déplacer » (`regle`, à la suite de la
  // description ; pas au menu, où la carte reste courte) et sur la fiche de la zone ; la DU311-T n'a pas de manuel de l'utilisateur ici : le texte dit que les angles viennent de celui de la DU311
  {
    const roule = SCENARIOS.find((x) => x.id === 'deplacer'), chenilles = SCENARIOS_T.find((x) => x.id === 't-deplacer'), M = manuel();
    verifier(/maximale avant lors du stationnement et du déplacement est de 15°/.test(M(36)) && /maximale latéral lors du stationnement et du déplacement est de 5°/.test(M(36)) && /étiquette de l'unité/.test(M(36)) && /latéral pendant le forage doit être de 0°/.test(M(37)) && /ne bénéficiant pas d'une aération adéquate/.test(M(154)) && /contre un mur lorsqu'il est stationné en pente/.test(M(177)), 'pente et aération : pas retrouvées dans le manuel (p. 36, 37, 154, 177)');
    for (const { id, desc, regle = { fr: '', en: '' } } of [roule, chenilles]) {
      verifier(/15° au plus vers l’avant, 5° de côté ; au-delà, ne pas rouler, stationner ni forer/.test(regle.fr) && /p\. 36/.test(regle.fr) && /étiquette « Gradeability » de l’unité/.test(regle.fr) && /diesel en marche : endroit bien aéré \(p\. 154\)/.test(regle.fr), `${id} : pente, étiquette de l'unité et aération avec leur page, en français`);
      verifier(/15° forward at most, 5° sideways; beyond that, do not tram, park or drill/.test(regle.en) && /p\. 36/.test(regle.en) && /“Gradeability” label on the unit/.test(regle.en) && /Diesel engine running: well-ventilated place \(p\. 154\)/.test(regle.en), `${id} : pente, étiquette de l'unité et aération avec leur page, en anglais`);
      verifier(!/Pente|Slope/.test(desc.fr + desc.en), `${id} : règle de pente dans la description, donc aussi sur la carte du menu`);
    }
    for (const f of ['main.js', 't/main-t.js']) verifier(fs.readFileSync(new URL(`src/simulateur-du/${f}`, R), 'utf8').includes("${t(def.desc)}${def.regle ? ` ${t(def.regle)}` : ''}`;"), `${f} : la règle du scénario (pente, aération) n'est pas affichée au panneau`);
    verifier(/manuel de la DU311, p\. 36/.test(chenilles.regle?.fr) && /DU311 manual, p\. 36/.test(chenilles.regle?.en), 't-deplacer : le texte dit que les angles viennent du manuel de la DU311');
    verifier(/Pente permise : 15° vers l’avant, 5° de côté \(manuel DU311, p\. 36\)/.test(FICHES_ZONE.devant.obs.fr) && /Slope allowed: 15° forward, 5° sideways \(DU311 manual, p\. 36\)/.test(FICHES_ZONE.devant.obs.en), 'zone à vérifier : pente permise sur la fiche, FR et EN');
    const fin = SCENARIOS.find((x) => x.id === 'replier').desc;
    verifier(/En pente : contre la paroi \(p\. 177, étape 2\), jamais à plus de 15°.*5° de côté \(p\. 36\)/.test(fin.fr) && /On a slope: against the wall \(p\. 177, step 2\), never more than 15°.*5° sideways \(p\. 36\)/.test(fin.en), 'replier : stationner en pente (p. 36 et 177), FR et EN');
  }
  // chiffres que le manuel ne donne pas (30, 10 et 5 cm, 1,5° et 1°, 4 s, 3 s) : étapes, fautes, gestes et bulles disent que ce
  // sont des limites du simulateur ; l'aide « ? » des deux pages les liste. La page citée reste celle de la règle.
  {
    const SANS_PAGE = { fr: /(?:^|[^\d,])(?:(?:30|10|5|1) cm (?:près|du marquage)|au moins 10 cm|(?:± |de )1°|1,5°|plus de [34] s\b)/, en: /(?:within|more than|at least) (?:30|10|5|1) cm|(?:± |more than )1°|1\.5°|more than [34] s\b/ };
    const DIT = { fr: /limites? du simulateur/, en: /simulator limits?/ }, vus = { fr: 0, en: 0 };
    const chiffre = (ou, x) => { for (const l of ['fr', 'en']) if (SANS_PAGE[l].test(x[l])) { vus[l]++; verifier(DIT[l].test(x[l]), `${ou} (${l}) : chiffre sans page, pas dit « limite du simulateur » : ${x[l]}`); } };
    for (const d of [...SCENARIOS, ...SCENARIOS_T]) {
      d.etapes.forEach((x, i) => chiffre(`${d.id}, étape ${i + 1}`, x.t));
      for (const f of d.fautes || []) { chiffre(`${d.id}, faute ${f.id}`, f.t); if (f.geste) chiffre(`${d.id}, faute ${f.id}, geste`, f.geste); }
    }
    // bulles : textes e('…', '…') de guide.js et de t/guides-t.js
    for (const f of ['guide.js', 't/guides-t.js']) for (const m of fs.readFileSync(new URL(`src/simulateur-du/${f}`, R), 'utf8').matchAll(/\be\('((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\)/g)) chiffre(f, { fr: m[1], en: m[2] });
    verifier(vus.fr === vus.en && vus.fr >= 20, `chiffres sans page retrouvés dans les textes : ${vus.fr} en français, ${vus.en} en anglais`);
    for (const [l, titre, mots] of [['fr', 'Limites du simulateur', ['4 s', '3 s', '30 cm', '1,5°', '1°']], ['en', 'Simulator limits', ['4 s', '3 s', '30 cm', '1.5°', '1°']]]) for (const t of [false, true]) {
      I.changerLangue(l);
      const x = Aide.lignesCommunes(t).find(([a]) => a === titre)?.[1] ?? '';
      verifier([...mots, t ? '10 cm' : '5 cm'].every((m) => x.includes(m)) && /p\. 39, 44/.test(x) && /p\. 161/.test(x) && /p\. 171/.test(x), `aide « ? »${t ? ' de la DU311-T' : ''} (${l}) : ligne « ${titre} » : ${x}`);
    }
    I.changerLangue('fr');
    // DU311-T, ligne « Mât » de l'aide : l'avance à sortir avant de dresser, même limite qu'à l'étape de « Mise en place »
    const aideT = fs.readFileSync(new URL('src/simulateur-du/t/main-t.js', R), 'utf8');
    for (const x of ['l’avance d’environ 10 cm (limite du simulateur)', 'the feed about 10 cm (simulator limit)']) verifier(aideT.includes(x), `t/main-t.js, aide « ? » : « ${x} » absent`);
  }
  for (const p of PANNES) verifier(bilingue(p.cause) && bilingue(p.correctif) && p.faux.every(bilingue), `alarme ${p.n} : cause, fausses causes et correctif FR/EN`);
  // lavage (p. 27) : l'autocollant « Ne pas nettoyer au jet sous pression » est dit en prenant la buse et dans l'aide, FR/EN
  const lavage = fs.readFileSync(new URL('src/simulateur-du/lavage/textes.js', R), 'utf8');
  for (const k of ['pourquoi', 'aideTexte']) verifier(new RegExp(`^  ${k}: \\['[^']*Ne pas nettoyer au jet sous pression[^']*p\\. 27[^']*',\\s*'[^']*pressurized jet[^']*p\\. 27`, 'm').test(lavage), `lavage, ${k} : endroits à ne pas nettoyer au jet (p. 27), FR/EN`);
  // travail après une alarme (p. 47 à 50) : circuit connu, boutons et messages FR/EN ; l'air et l'huile se purgent (p. 48)
  for (const p of PANNES) verifier(['eau', 'air', 'huile', 'electrique'].includes(p.circuit), `alarme ${p.n} : circuit « ${p.circuit} »`);
  verifier(PANNES.filter(Travail.aPurger).map((p) => p.n).join() === '4,15,16,23', `alarmes à purger : ${PANNES.filter(Travail.aPurger).map((p) => p.n).join(', ')}`);
  // purge (p. 48) : l'air, alimentation débranchée d'abord ; l'huile, ensembles abaissés ou tenus
  for (const p of PANNES.filter(Travail.aPurger)) {
    const [x] = Travail.MESSAGES[Travail.intervenir({ panne: { cadenas: true, def: p }, s: {} }, null, 'purger')];
    verifier(p.circuit === 'air' ? /alimentation en air.*débranchée.*p\. 48/i.test(x.fr) && /air supply.*disconnected.*p\. 48/i.test(x.en) && !/ensembles/.test(x.fr)
      : /ensembles.*abaissés.*p\. 48/.test(x.fr) && /assemblies lowered.*p\. 48/.test(x.en), `alarme ${p.n} : le message de la purge dit quoi faire pour ce circuit`);
  }
  verifier(Object.values(Travail.BOUTONS).every(bilingue) && Object.values(Travail.MESSAGES).every(([x, ton]) => bilingue(x) && ton), 'travail après une alarme : boutons et messages FR/EN');
  if (echecs === e0) console.log(`✓ scénarios : ${SCENARIOS.length} scénarios FR/EN, 100 et réussi étapes faites, abandon et faute critique ; ${TOUS_POINTS.length} points de contrôle, ${PANNES.length} alarmes`);
}

// ---------------------------------------------------------------- incendie (feu.js)
{
  const e0 = echecs, dit = manuel();
  // ce que le scénario affirme, là où il le dit
  const CHIFFRES = { 5: 'cinq', 10: '10' };
  for (const [p, x] of [[51, "Enfoncer le bouton d'arrêt d'urgence le plus proche"], [51, "Utilisez si possible un extincteur d'incendie portatif"], [51, "Préparez-vous à lutter contre les nouveaux foyers d'incendie"],
    [51, 'risque excessif pour soi-même'], [53, 'à sa base, à une distance de 4 m'], [53, "S'assurer que l'équipement est bien à l'arrêt avant d'activer manuellement le système"],
    [54, `Maintenir enfoncé l'interrupteur ainsi exposé pendant ${CHIFFRES[Feu.TENIR]} secondes`], [54, `est retardée de ${CHIFFRES[Feu.RETARD]} secondes pour laisser le temps à l'opérateur de quitter la zone`],
    [55, 'intensification de l\'incendie'], [76, 'Signaler tous les incendies au superviseur'], [76, "tant que la cause de l'incendie n'a pas été déterminée"], [121, 'Actionneur du système extincteur automatique']]) verifier(dit(p).includes(x), `incendie : « ${x} » introuvable p. ${p} du manuel`);
  // extincteur portatif : les gestes du manuel, dans son ordre (p. 53, étapes 2 à 5), dits quand on l'a en main et à l'étape
  for (const x of ['2. Tirer la goupille de verrouillage', "3. Retirer le pistolet extincteur du support et appuyer sur le levier de déclenchement", "4. Éteindre la source d'incendie à sa base", '5. Appuyer sur le pistolet extincteur']) verifier(dit(53).includes(x), `extincteur portatif : « ${x} » introuvable p. 53 du manuel`);
  const { pris } = Feu.MESSAGES, prendre = SCENARIOS.find((x) => x.id === 'feu').etapes.find((x) => /prendre l’extincteur/.test(x.t.fr))?.t;
  // court : à 360 px, quatre lignes couvraient l'étape ; « appuyer sur le pistolet » est dit à l'étape suivante
  verifier(/goupille.*pistolet.*levier.*base des flammes à 4 m \(p\. 53\)/.test(pris[0].fr) && /pin.*nozzle.*lever.*base of the flames from 4 m \(p\. 53\)/.test(pris[0].en) && pris[0].fr.length <= 105 && pris[0].en.length <= 105, `extincteur portatif : gestes de la p. 53 au message « ${pris[0].fr} »`);
  verifier(/viser leur base, à 4 m, et appuyer sur le pistolet \(p\. 53\)/.test(fs.readFileSync(new URL('src/simulateur-du/feu.js', R), 'utf8')), 'extincteur portatif : « appuyer sur le pistolet » absent de l’étape de surveillance');
  verifier(prendre?.fr.length <= 50 && prendre?.en.length <= 50, `extincteur portatif : étape trop longue pour le panneau replié d'un petit téléphone (deux lignes) : « ${prendre?.fr} »`);
  // aide « ? » des deux pages : l'actionneur sous le nom de son bouton (feu-actionneur.js), ce qu'il faut faire et quand
  const nomBouton = /TEXTE = \{ ferme: e\('([^']+)', '([^']+)'\)/.exec(fs.readFileSync(new URL('src/simulateur-du/feu-actionneur.js', R), 'utf8'))?.slice(1);
  for (const [i, l] of ['fr', 'en'].entries()) {
    I.changerLangue(l);
    const [titre, texte] = Aide.lignesCommunes()[0];
    verifier(titre === nomBouton?.[i] && texte.includes(titre) && new RegExp(`\\b${Feu.TENIR} s\\b.*\\b${Feu.RETARD} s\\b.*\\(p\\. 54\\)`).test(texte) && /p\. 121/.test(texte), `aide « ? » (${l}) : actionneur « ${nomBouton?.[i]} » : ${titre} : ${texte}`);
  }
  I.changerLangue('fr');
  for (const [f, chenilles] of [['main.js', ''], ['t/main-t.js', 'true']]) verifier(fs.readFileSync(new URL(`src/simulateur-du/${f}`, R), 'utf8').includes(`...lignesCommunes(${chenilles}))`), `${f} : l'aide « ? » n'a pas les lignes communes (aide.js)`);
  // aide « ? » des deux pages : à la souris, un clic verrouille enfoncés Tram Enable et la touche Mode (console.js) ; « à tenir »
  // tout court, on cherche à tenir le bouton et à pousser la manette avec la même souris
  for (const f of ['main.js', 't/main-t.js']) {
    const src = fs.readFileSync(new URL(`src/simulateur-du/${f}`, R), 'utf8');
    for (const x of [
      'un clic sur Tram Enable le verrouille enfoncé 🔒, un second clic le relâche ; un appui bref sur 5 fait de même',
      'one click on Tram Enable locks it down 🔒, a second click releases it; a quick tap on key 5 does the same',
      'un clic sur la touche Mode la verrouille enfoncée 🔒, un second clic la relâche ; un appui bref sur Q fait de même',
      'one click on the Mode key locks it down 🔒, a second click releases it; a quick tap on Q does the same',
    ]) verifier(src.includes(x), `${f}, aide « ? » : « ${x} » absent`);
    verifier(!/sauf Tram Enable, qui se tient|except Tram Enable, which must be held/.test(src), `${f}, aide « ? » : Tram Enable « se tient », sans dire comment à la souris`);
  }
  for (const [k, M] of Object.entries(Feu.MESSAGES)) verifier(M === null || (bilingue(M[0]) && M[1]), `incendie : message « ${k} » en FR et en EN`);
  // panneau : rien avant l'arrêt d'urgence, même en feu ; ensuite une question ou un bouton par décision, dans les deux langues
  const c = { feu: Feu.nouveauFeu(), s: { estop: false, alarmes: [] }, signale: false }, vus = [];
  const vu = (etat, attendu) => {
    Object.assign(c.feu, etat);
    const [fr, en] = ['fr', 'en'].map((l) => Feu.panneauFeu(c, (x) => x[l], (x) => x)), id = Feu.demandeFeu(c);
    vus.push(id);
    verifier(id === attendu && (attendu ? fr && en && fr !== en : !fr && !en), `incendie : panneau « ${id} », « ${attendu} » attendu (${JSON.stringify(etat)})`);
  };
  vu({}, null); vu({ parti: true, force: 0.5 }, null); vu({ arret: true }, null); vu({ bouton: true }, 'extincteur'); vu({ choix: 'distance' }, null);
  vu({ actif: true }, 'issue'); vu({ issue: true }, null); vu({ eteint: true, force: 0 }, 'extincteur'); vu({ extincteur: true }, 'viser'); vu({ foyer: true, force: 0.2 }, 'viser'); vu({ foyer: false, maitrise: true }, 'signaler');
  if (echecs === e0) console.log(`✓ incendie : consignes et durées retrouvées dans le manuel (p. 51 à 55, 76, 121), ${Object.keys(Feu.MESSAGES).length} messages et ${new Set(vus.filter(Boolean)).size} questions FR/EN, feu jamais annoncé`);
}

// ---------------------------------------------------------------- progression et historique
{
  const e0 = echecs;
  const s = memoire();
  verifier(Object.keys(progres.lire(IDS, s)).length === 0 && progres.historique(IDS, s).length === 0, 'stockage vide : aucune progression');
  progres.garder(IDS[0], 60, false, IDS, s); progres.ajouterHistorique(IDS[0], 60, false, 125, s, new Date('2026-12-01T10:00:00Z'));
  progres.garder(IDS[0], 90, true, IDS, s); progres.ajouterHistorique(IDS[0], 90, true, 98, s, new Date('2026-12-01T10:05:00Z'));
  progres.garder(IDS[1], 40, false, IDS, s); progres.ajouterHistorique(IDS[1], 40, false, 300, s, new Date('2026-12-01T10:10:00Z'));
  const m = progres.lire(IDS, s);
  verifier(m[IDS[0]].score === 90 && m[IDS[0]].reussi && m[IDS[0]].essais === 2, `meilleure note gardée : ${JSON.stringify(m[IDS[0]])}`);
  const h = progres.historique(IDS, s);
  verifier(h.length === 3 && h[0].id === IDS[1] && h[0].temps === 300 && h[2].score === 60, `historique, le plus récent en tête : ${h.map((x) => `${x.id} ${x.score}`).join(', ')}`);
  for (let k = 0; k < 40; k++) progres.ajouterHistorique(IDS[2], k, false, 10, s);
  verifier(progres.historique(IDS, s).length === progres.HISTO_MAX, `historique limité à ${progres.HISTO_MAX} essais`);
  // raté mieux noté (75, faute critique) puis réussi à 70, puis raté à 90 : le menu garde ✔ 70
  const s4 = memoire();
  for (const [n, r] of [[75, false], [70, true], [90, false]]) progres.garder(IDS[0], n, r, IDS, s4);
  verifier(progres.lire(IDS, s4)[IDS[0]].score === 70 && progres.lire(IDS, s4)[IDS[0]].reussi, `✔ avec la note d'un essai raté : ${JSON.stringify(progres.lire(IDS, s4)[IDS[0]])}`);
  // avec ou sans la bulle d'aide ; essai d'une version précédente : rien n'est dit
  progres.ajouterHistorique(IDS[0], 100, true, 60, s4); progres.ajouterHistorique(IDS[0], 100, true, 60, s4, undefined, true); progres.ajouterHistorique(IDS[0], 100, true, 60, s4, undefined, false);
  const aides = progres.historique(IDS, s4).map((x) => x.aide);
  verifier(JSON.stringify(aides) === '[false,true,null]', `aide de chaque essai : ${JSON.stringify(aides)}`);
  // reprise : progression absente, historique présent (version précédente) → refaite depuis l'historique
  const s2 = memoire();
  s2.setItem(progres.HISTO, JSON.stringify([{ id: IDS[3], score: 80, reussi: true }, { id: IDS[3], score: 50, reussi: false }]));
  const m2 = progres.lire(IDS, s2);
  verifier(m2[IDS[3]]?.score === 80 && m2[IDS[3]].essais === 2, `reprise depuis l'historique : ${JSON.stringify(m2[IDS[3]])}`);
  // garder puis historique : la reprise ne compte pas l'essai deux fois
  progres.garder(IDS[3], 70, true, IDS, s2); progres.ajouterHistorique(IDS[3], 70, true, 50, s2);
  verifier(progres.lire(IDS, s2)[IDS[3]].essais === 3, `essai compté une fois : ${progres.lire(IDS, s2)[IDS[3]].essais} essais`);
  progres.effacer(s);
  verifier(!s.getItem(progres.CLE) && !s.getItem(progres.HISTO), 'effacer : progression et historique supprimés');
  // valeur abîmée : rien ne bloque
  const s3 = memoire(); s3.setItem(progres.CLE, '{abîmé'); s3.setItem(progres.HISTO, '"x"');
  verifier(Object.keys(progres.lire(IDS, s3)).length === 0 && progres.historique(IDS, s3).length === 0, 'stockage abîmé : progression vide');
  if (echecs === e0) console.log(`✓ progression : meilleure note, essais, historique (${progres.HISTO_MAX} au plus), reprise, effacement`);
}

// ---------------------------------------------------------------- bilan
{
  const e0 = echecs;
  const texte = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const prim = (h) => /class="btn prim" data-r="([a-z]+)"/.exec(h)?.[1];
  let nf = 0;
  for (const def of [...SCENARIOS, ...SCENARIOS_T]) {
    const ids = IDS_T.includes(def.id) ? IDS_T : IDS, suivant = ids.indexOf(def.id) < ids.length - 1;
    const jamais = { ...def, etapes: def.etapes.map((x) => ({ ...x, ok: () => false })), fautes: [] };
    // rien de fait : la raison, chaque étape avec sa page, « Recommencer » en premier
    const p = creerPartie(jamais, {}); p.pas(1); p.terminer();
    const h = Bilan.htmlBilan(p, def, { suivant });
    verifier(texte(h).includes(I.t('raison_etapes')) && texte(h).includes(I.t('raison_note')) && texte(h).includes(I.t('regle_reussite')), `${def.id} : bilan d'un échec sans ses raisons ou sans la règle de réussite`);
    verifier((h.match(/<li>/g) || []).length >= def.etapes.length && def.etapes.every((x) => texte(h).includes(`p. ${x.page}`)), `${def.id} : étapes à refaire avec leur page`);
    verifier(prim(h) === 're', `${def.id} : bouton principal d'un échec « ${prim(h)} » (Recommencer attendu)`);
    // tout réussi : le scénario suivant en premier (le menu après le dernier)
    const q = creerPartie({ ...def, etapes: def.etapes.map((x) => ({ ...x, ok: () => true })), fautes: [] }, {}); q.pas(1);
    verifier(prim(Bilan.htmlBilan(q, def, { suivant })) === (suivant ? 'suiv' : 'menu'), `${def.id} : bouton principal d'une réussite`);
    // réussi avec la bulle d'aide : le bilan le dit et invite à refaire sans elle
    const avec = texte(Bilan.htmlBilan(Object.assign(q, { aide: true }), def, { suivant })), sans = texte(Bilan.htmlBilan(Object.assign(q, { aide: false }), def, { suivant }));
    verifier(avec.includes(I.t('avec_aide')) && avec.includes(I.t('refaire_seul')) && sans.includes(I.t('sans_aide')) && !sans.includes(I.t('refaire_seul')), `${def.id} : bilan avec ou sans la bulle d'aide`);
    // aide « Pour commencer » : numéro du menu et étapes du scénario de démarrage
    if (/demarrer$/.test(def.id)) {
      const liste = IDS_T.includes(def.id) ? SCENARIOS_T : SCENARIOS, aide = Bilan.texteDebut(liste, def.id);
      verifier(aide.includes(`scénario ${liste.indexOf(def) + 1},`) && def.etapes.every((x) => aide.includes(x.t.fr)), `${def.id} : aide « Pour commencer » différente du scénario : ${aide}`);
    }
    for (const f of def.fautes || []) {
      nf++;
      if (f.geste) verifier(bilingue(f.geste), `${def.id}, faute ${f.id} : geste juste FR/EN`);
      // un refus porte le message affiché ; sinon, la page (sauf l'ordre propre à la DU311-T, sans manuel)
      verifier(f.evt === 'verrou' || Number.isFinite(f.page) || f.id === 'stab-avant-mat', `${def.id}, faute ${f.id} : page du manuel`);
      // le geste juste : dans son champ, dans le texte de la faute (« : … »), ou dans la fiche du point d'inspection
      verifier(f.evt === 'verrou' || f.geste || /: /.test(f.t.fr) || f.id === 'insp-faux', `${def.id}, faute ${f.id} : rien ne dit quoi faire`);
    }
  }
  // refus : le message du pilote (avec sa page) est au bilan, dans les deux langues ; même refus deux fois : une ligne
  const forer = SCENARIOS.find((x) => x.id === 'ajouter');
  const p = creerPartie({ ...forer, etapes: forer.etapes.map((x) => ({ ...x, ok: () => false })) }, {});
  const refus = { fr: 'Remonter la tête jusqu’à STAGE 2 avant d’amener la tige sur l’axe (p. 201, étape 6).', en: 'Raise the top drive to STAGE 2 before bringing the rod to the axis (p. 201, step 6).' };
  p.pas(65); p.evenement({ type: 'verrou', cle: 'stage2', refus }); p.pas(10); p.evenement({ type: 'verrou', cle: 'stage2', refus });
  p.evenement({ type: 'verrou', cle: 'fourche', refus: { fr: 'Ouvrir les pinces.', en: 'Open the clamp.' } });
  let h = texte(Bilan.htmlBilan(p, forer));
  verifier(h.includes(refus.fr) && h.includes('étape 1 · 1:05, 1:15') && h.includes('−6 Manœuvre refusée') && h.split('Manœuvre refusée').length === 3, `bilan d'une manœuvre refusée : « ${h.slice(h.indexOf('Fautes'), h.indexOf('Fautes') + 420)} »`);
  I.changerLangue('en');
  h = texte(Bilan.htmlBilan(p, forer));
  verifier(h.includes(refus.en) && !h.includes(refus.fr), 'bilan en anglais après un refus en français');
  I.changerLangue('fr');
  // inspection : point conforme signalé en défaut → ce qu'on y voyait (conforme), pas un défaut qui n'y était pas
  const insp = SCENARIOS.find((x) => x.inspection), pneus = POINTS_INSPECTION.find((x) => x.id === 'pneus');
  const r = creerPartie(insp, { insp: { faits: 0 } });
  r.evenement({ type: 'insp-faux', id: 'pneus' });
  h = texte(Bilan.htmlBilan(r, insp));
  verifier(h.includes(pneus.ok.fr) && !h.includes(pneus.ko.fr), `point conforme signalé en défaut : le bilan décrit un défaut (« ${h.slice(h.indexOf('Fautes'), h.indexOf('Fautes') + 260)} »)`);
  if (echecs === e0) console.log(`✓ bilan : ${SCENARIOS.length + SCENARIOS_T.length} scénarios des deux modèles (raisons, étapes à refaire et pages, bouton principal), ${nf} fautes avec leur geste juste et leur page, refus expliqué en français et en anglais`);
}

// ---------------------------------------------------------------- console éteinte puis rallumée
{
  const e0 = echecs;
  const eris = createSim(), s = eris.s, neuf = createSim().s;
  eris.preparer('pret');
  // toutes les fonctions à bascule actives, puis marche/arrêt deux fois
  for (const id of ['drill-light', 'laser', 'makeup-breakout', 'collar-air', 'spline-piston', 'horn', 'reverse-drilling', 'water']) eris.bouton('R', id);
  verifier(s.collar && s.spline, 'essai : air de collier et piston cannelé actifs avant d’éteindre');
  eris.power();
  const reste = Object.keys(neuf).filter((k) => typeof neuf[k] === 'boolean' && s[k] === true && neuf[k] === false);
  verifier(!reste.length && !s.klaxon, `console éteinte : encore actif ${reste.join(', ')}${s.klaxon ? ' klaxon' : ''}`);
  eris.power();
  verifier(!s.collar && !s.spline && !s.compresseur && !s.pompe, 'console rallumée : une fonction est revenue d’elle-même');
  if (echecs === e0) console.log('✓ console ERIS : éteinte puis rallumée, aucune fonction ne revient d’elle-même');
}

// ---------------------------------------------------------------- textes FR/EN
{
  const e0 = echecs;
  const src = fs.readFileSync(new URL('src/simulateur-du/i18n.js', R), 'utf8');
  const bloc = src.slice(src.indexOf('const TEXTES = {'), src.indexOf('\n};', src.indexOf('const TEXTES = {')));
  const cles = [...bloc.matchAll(/^\s+([a-z_0-9]+): \[/gm)].map((x) => x[1]);
  for (const k of cles) {
    I.changerLangue('fr'); const fr = I.t(k, 2, 3);
    I.changerLangue('en'); const en = I.t(k, 2, 3);
    verifier(typeof fr === 'string' && typeof en === 'string' && fr.trim() && en.trim(), `clé ${k} : FR « ${fr} », EN « ${en} »`);
  }
  I.changerLangue('fr');
  verifier(I.t('essais', 1) === '1 essai' && I.t('essais', 2) === '2 essais', `accord FR : ${I.t('essais', 1)}, ${I.t('essais', 2)}`);
  I.changerLangue('en');
  verifier(I.t('essais', 1) === '1 try' && I.t('essais', 3) === '3 tries', `accord EN : ${I.t('essais', 1)}, ${I.t('essais', 3)}`);
  if (echecs === e0) console.log(`✓ textes : ${cles.length} clés en français et en anglais, « essai(s) » accordé`);
}

// ---------------------------------------------------------------- console ERIS en anglais
{
  const e0 = echecs;
  I.changerLangue('en');
  // mots français courants : un message anglais n'en contient aucun
  const FR = /\b(le|la|les|des|du|une|et|est|pour|avec|sur|dans|manette|droite|gauche|avance|rotation vers|activé|désactivé|arrêt|remise|zéro|bloquée?s?|bras|tête|relever|écarter)\b|[éèêàùç]/i;
  const COMPLEMENTS = ['', ' (manette gauche, gauche/droite)', ' (manette droite, haut/bas). Le mot de passe s’obtient auprès d’un concessionnaire local.',
    ' — amener le foret au contact de la surface, puis Reset Hole Depth.', ' — angle affiché en temps réel.',
    ' — le débit s’affiche au-dessus du graphique de la manette gauche.', ' (Hole Number)', ' : Preset Depth', '.'];
  let n = 0;
  for (const [id, [lab, fr]] of Object.entries(T)) {
    for (const c of COMPLEMENTS) {
      const texte = `${lab} : ${fr}${c}`;
      // action périmée : une autre fonction, pour vérifier que le message ne prend pas son libellé
      const out = I.messageEris(texte, T, id === 'dump-up' ? 'feed-extend' : 'dump-up');
      n++;
      verifier(out.startsWith(lab) && !FR.test(out.replace(lab, '')), `${id}${c ? ` + « ${c.trim()} »` : ''} : « ${out} »`);
    }
  }
  const deck = I.messageEris(`${T['deck-slide'][0]} : fonction affichée à l’écran, non décrite dans les pages 121 à 147 du manuel.`, T, 'dump-up');
  verifier(deck.startsWith('Deck Slide:') && !FR.test(deck.replace('Deck Slide', '')), `Deck Slide après Dump Up : « ${deck} »`);
  for (const r of INTERLOCKS) {
    verifier(typeof r.msgEn === 'string' && r.msgEn && !FR.test(r.msgEn), `verrou ${r.cmd} : msgEn « ${r.msgEn} »`);
    verifier(typeof r.msg === 'string' && /[éèàù]|bloqu/.test(r.msg), `verrou ${r.cmd} : msg français gardé pour sim.html`);
  }
  I.changerLangue('fr');
  verifier(I.messageEris('Alarme réinitialisée.', T, 'dump-up') === 'Alarme réinitialisée.', 'en français, le message reste celui de la console');
  if (echecs === e0) console.log(`✓ console ERIS en anglais : ${n} messages de fonction, Deck Slide, ${INTERLOCKS.length} verrouillages`);
}

// ---------------------------------------------------------------- page
{
  const e0 = echecs;
  const html = fs.readFileSync(new URL('simulateur-du/index.html', R), 'utf8');
  for (const m of html.matchAll(/<[^>]*\saria-label="[^"]*"[^>]*>/g)) {
    const tag = m[0];
    // aria-label traduit ailleurs : data-t-aria (main.js), le tiroir (mise-en-page.js), la vitesse (main.js, majTextes)
    verifier(/data-t-aria=|id="btn-tiroir"|id="seg-vitesse"/.test(tag), `aria-label en dur sans traduction : ${tag.slice(0, 90)}`);
  }
  for (const m of html.matchAll(/data-t(?:-aria|-title)?="([a-z_0-9]+)"/g)) {
    I.changerLangue('en'); const en = I.t(m[1]); I.changerLangue('fr'); const fr = I.t(m[1]);
    verifier(en !== m[1] && fr !== m[1], `clé ${m[1]} de index.html sans texte`);
  }
  if (echecs === e0) console.log('✓ page : noms accessibles et textes de index.html traduits');
}

console.log(echecs ? `✕ ${echecs} écart(s)` : '✓ simulateur DU : scénarios, progression, textes FR/EN et messages ERIS conformes');
process.exit(echecs ? 1 : 0);
