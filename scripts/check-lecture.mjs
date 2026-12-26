// Contrôle du temps de lecture des lignes « En ce moment » de la page Simulation (src/simulation/lecture.js), sans
// navigateur : une machine d'essai enchaîne des lignes, comme l'écran la fait avancer (ecran.js, boucle).
//
//  - chaque ligne reste à l'écran le temps de la lire (15 caractères ou 3 mots par seconde, 2,5 s au moins), dans
//    l'ordre, sans en sauter, même celles d'une demi-seconde ;
//  - les gestes gardent leur durée : la scène n'attend qu'entre deux lignes, ou à la fin de l'étape ;
//  - quelque chose tourne ou tire : la scène ne s'arrête pas ; la ligne est gardée, puis on passe à la plus récente ;
//  - ligne cachée sous un panneau : son temps ne compte pas ; étape choisie ou ligne passée d'un clic : tout de suite ;
//  - voix en marche : la ligne reste jusqu'à la fin de la phrase, sans silence avant la suivante ; la scène l'attend ;
//  - consigne de sécurité : la nouvelle tout de suite, la règle remplacée trop tôt dessous le temps de finir de la lire (aussi
//    après « Suivant ») ; un état dépassé (« voyant vert », « porte ouverte ») jamais ;
//  - aucune ligne ne commence par un « ; » ou un « : » tout seul : espace insécable devant la ponctuation (outils.js, ponctuer),
//    partout où l'écran, le défi, les étiquettes et la coupe écrivent un texte de la machine.
//
// Usage : node scripts/check-lecture.mjs
import fs from 'node:fs';
import { creerLecture, creerRappel, tempsLecture } from '../src/simulation/lecture.js';
import { ponctuer } from '../src/simulation/outils.js';

let failed = false;
const verifie = (ok, msg, detail = '') => { console.log(`${ok ? '✓' : '✕'} ${msg}${ok || !detail ? '' : ` : ${detail}`}`); if (!ok) failed = true; };

/** Joue une étape : [[durée du geste (s), ligne, tourne ?], …]. Rend les lignes montrées, le temps total, celui des gestes et les arrêts pendant une rotation. */
function jouer(gestes, { dt = 1 / 30, yeux = () => true, apres = 0 } = {}) {
  const L = creerLecture(), fin = gestes.reduce((s, [d]) => s + d, 0), vues = [];
  let t = 0, reel = 0, mauvais = 0;
  const geste = () => { let s = 0; for (const g of gestes) { s += g[0]; if (t < s) return g; } return [0, null, false]; };
  while (t < fin + apres && reel < 600) {
    if (!L.arret) t += dt;
    reel += dt;
    const [, ligne, tourne] = geste();
    const arret = L.maj(dt, ligne, { p: Math.min(1, t / fin), yeux: yeux(reel), libre: !tourne });
    if (arret && tourne) mauvais++;
    if (vues.at(-1)?.txt !== L.ligne) vues.push({ txt: L.ligne, d: 0 });
    vues.at(-1).d += dt;
  }
  return { vues: vues.filter((v) => v.txt), reel, fin, mauvais };
}
const courtes = (r) => r.vues.filter((v) => v.d < tempsLecture(v.txt) - 0.8).map((v) => `${v.txt.slice(0, 30)}… ${v.d.toFixed(1)} s`); // (0,7 s peuvent déborder sur la suite)
const G = [
  [3, 'L\'aide-foreur sort de l\'enceinte par la porte de la clôture.'],
  [0.5, 'Treuil arrêté : l\'overshot est sur le diabolo (roller), le tube plein encore dans les tiges.'],
  [0.9, 'Il met les mains sur la tête du tube intérieur et sur l\'overshot.'],
  [9, 'Il entre.'],
  [1.4, 'Genoux pliés, dos droit, il le prend à la hanche et se relève : jamais au-dessus de la tête.'],
];

for (const dt of [1 / 60, 1 / 30, 0.1]) {
  const r = jouer(G, { dt });
  verifie(r.vues.map((v) => v.txt).join('|') === G.map((g) => g[1]).join('|') && !courtes(r).length, `${Math.round(1 / dt)} images/s : chaque ligne est montrée dans l'ordre, le temps de la lire`, courtes(r).join(', ') || r.vues.map((v) => v.txt).join(' | '));
}
{
  const long = jouer([[12, 'Il entre dans l\'enceinte.'], [10, 'Il dévisse la swivel.']]);
  verifie(Math.abs(long.reel - long.fin) < 0.2, 'gestes plus longs que la lecture : la scène n\'attend jamais', `${long.reel.toFixed(1)} s pour ${long.fin} s`);
}
{
  const r = jouer([[0.5, G[1][1], true], [0.5, G[2][1], true], [20, 'Le treuil remonte le tube plein.', true]]);
  verifie(!r.mauvais && Math.abs(r.reel - r.fin) < 0.2, 'treuil ou rotation en marche : la scène ne s\'arrête pas');
  verifie(r.vues.length === 2 && r.vues[1].txt.startsWith('Le treuil') && !courtes(r).length, 'treuil ou rotation en marche : la ligne est gardée, puis la plus récente', r.vues.map((v) => v.txt.slice(0, 20)).join(' | '));
}
{
  const r = jouer([[1, G[4][1]]]);
  verifie(!courtes(r).length, 'dernière ligne : lue avant que l\'étape finisse', courtes(r).join());
  const cache = jouer([[1, G[4][1]]], { yeux: (s) => s > 10 });
  verifie(cache.reel > 10 + tempsLecture(G[4][1]) - 0.8, 'ligne cachée sous un panneau : son temps ne compte pas', `${cache.reel.toFixed(1)} s`);
}
{
  // voix en marche : elle dit chaque ligne après 4 s d'autre chose (consigne), à sa vitesse à elle
  for (const [nom, vite] of [['lente', 9], ['rapide', 20]]) {
    const L = creerLecture(), fin = G.reduce((s, [d]) => s + d, 0), vues = [], dites = [];
    let t = 0, reel = 0, muet = 0, dite = null, reste = 0;
    while (t < fin && reel < 300) {
      if (!L.arret) t += 1 / 30;
      reel += 1 / 30;
      let s = 0;
      const ligne = G.find(([d]) => t < (s += d))?.[1] ?? G.at(-1)[1], etat = reste <= 0 ? 0 : reste > dite.length / vite ? 1 : 2;
      L.maj(1 / 30, ligne, { p: Math.min(1, t / fin), voix: etat, yeux: false });
      if (L.arret && !etat) muet += 1 / 30;
      if (L.ligne !== vues.at(-1)) { if (vues.length && reste > 0) dites.push(`coupée : ${dite}`); vues.push(L.ligne); dite = L.ligne; reste = 4 + dite.length / vite; } else reste -= 1 / 30;
    }
    verifie(vues.join('|') === G.map((g) => g[1]).join('|') && !dites.length && muet < 0.5, `voix ${nom} : chaque ligne reste jusqu'à la fin de sa phrase, la scène n'attend jamais en silence`, `${dites.join(', ')} ; ${muet.toFixed(1)} s de silence`);
  }
  // voix en ligne, sans réseau : elle refuse à la première image, la ligne garde son temps de lecture
  const R = creerLecture(), long = 'Le treuil remonte le tube plein ; l\'aide-foreur attend dehors, porte fermée et verrouillée.';
  let duree = 0;
  R.maj(1 / 30, long); R.maj(1 / 30, long, { voix: 1 }); R.maj(1 / 30, long, { voix: 2 });
  while (R.ligne !== 'Suite.' && duree < 60) { R.maj(1 / 30, R.ligne && duree > 1 ? 'Suite.' : long, { voix: null }); duree += 1 / 30; }
  verifie(Math.abs(duree - tempsLecture(long)) < 0.5, 'voix refusée (hors ligne) : la ligne garde son temps de lecture', `${duree.toFixed(1)} s, il en faut ${tempsLecture(long).toFixed(1)}`);
  const L = creerLecture();
  L.maj(1 / 30, 'Première ligne.');
  for (let k = 0; k < 900; k++) L.maj(1 / 30, k < 300 ? 'Deuxième ligne.' : 'Troisième ligne.', { voix: 2, libre: false });
  verifie(!L.arret && L.ligne === 'Première ligne.', 'voix, treuil en marche : la scène ne s\'arrête pas');
}
{
  const L = creerLecture();
  L.maj(1 / 30, 'Première ligne, encore à lire.');
  L.maj(1 / 30, 'Deuxième ligne.');
  verifie(L.arret && L.ligne.startsWith('Première'), 'ligne pas encore lue : la scène attend');
  L.sauter();
  verifie(!L.arret && L.ligne === 'Deuxième ligne.', 'clic sur la ligne : on continue tout de suite');
  L.sauter('Autre étape.');
  verifie(L.ligne === 'Autre étape.', 'étape choisie : sa ligne tout de suite');
}
{
  const REGLE = 'Personne dans l\'enceinte quand une fonction hydraulique marche, sauf le travailleur qui actionne le dead man.';
  const ROUGE = 'Porte ouverte, voyant rouge : aucune fonction hydraulique ne marche.', VERT = 'Voyant vert : porte fermée et verrouillée, tout le monde est dehors.';
  /** Joue [[durée (s), consigne, options], …] ; rend, pour chaque texte, le temps à sa place (haut) et en rappel (bas). */
  const suite = (l) => { const R = creerRappel(), t = {}; for (const [d, c, o] of l) for (let k = 0; k < d * 30; k++) { const v = R.maj(1 / 30, c, { ...o, saute: o?.saute && k === 0 }); for (const [ou, x] of [['haut', v.haut], ['bas', v.bas]]) if (x) ((t[x] ||= { haut: 0, bas: 0 })[ou] += 1 / 30); if (c && v.haut !== c) t.retard = true; } return t; };
  const a = suite([[3, REGLE], [16, ROUGE], [8, VERT], [30, null]]);
  verifie(!a.retard && Math.abs(a[REGLE].haut + a[REGLE].bas - tempsLecture(REGLE)) < 0.1 && a[REGLE].bas > 3, 'consigne remplacée trop tôt : elle reste dessous, juste le temps de finir de la lire', JSON.stringify(a));
  verifie(!a.retard && !a[ROUGE].bas && !a[VERT].bas, 'la consigne du moment est toujours en premier ; un état dépassé ne reste jamais', JSON.stringify(a));
  const b = suite([[2, REGLE], [30, null, { saute: true }]]);
  verifie(Math.abs(b[REGLE].haut - tempsLecture(REGLE)) < 0.1, '« Suivant » après 2 s : la règle se lit jusqu\'au bout', JSON.stringify(b));
  const c = suite([[2, VERT], [30, null, { saute: true }]]), d = suite([[2, VERT], [30, null]]);
  verifie(Math.abs(c[VERT].haut - 2) < 0.1 && Math.abs(d[VERT].haut - tempsLecture(VERT)) < 0.1, 'voyant vert : retiré dès qu\'on change d\'étape, lu jusqu\'au bout sinon', JSON.stringify([c, d]));
  const e = suite([[2, REGLE], [2, ROUGE, { montree: false }], [30, ROUGE]]);
  verifie(!e[REGLE].bas, 'carte cachée : aucun rappel qui traîne', JSON.stringify(e));
}
{
  const N = '\u00a0', dit = ponctuer('Fin de passe : eau coupée ; il regarde « Suivant ». Prêt ? Oui ! <b title="Vue : tête">12 : 30</b>');
  verifie(dit === `Fin de passe${N}: eau coupée${N}; il regarde «${N}Suivant${N}». Prêt${N}? Oui${N}! <b title="Vue${N}: tête">12${N}: 30</b>` && ponctuer(null) === '' && ponctuer(dit) === dit, 'ponctuation : espace insécable devant ; : ! ? » et après «', dit);
  const lire = (f) => fs.readFileSync(new URL(`../src/simulation/${f}.js`, import.meta.url), 'utf8');
  const nus = Object.entries({
    ecran: ['app.innerHTML = ', '$(\'#etTitre\').textContent = ', '$(\'#etTexte\').textContent = ', 'elPhase.textContent = ', '$(\'#etConsigneTxt\').textContent = ', '$(\'#etConsigneAvantTxt\').textContent = ', '$(\'#paroleTxt\').textContent = ', '$(\'#quizQ\').textContent = ', 'p.innerHTML = ', '$(\'#finTexte\').textContent = '],
    defi: ['couche.innerHTML = ', 'zone.insertAdjacentHTML(\'beforeend\', '], etiquettes: ['fiche.querySelector(\'.et-texte\').textContent = '], coupe: ['texte.textContent = '], accueil: ['app.innerHTML = '], jeu: ['bilan.innerHTML = ', 'mesBadges.innerHTML = '],
  }).flatMap(([f, l]) => { const s = lire(f); return l.filter((x) => { const n = s.split(x).slice(1); return !n.length || n.some((y) => !y.startsWith('ponctuer(')); }).map((x) => `${f}.js : ${x}`); });
  verifie(!nus.length, 'textes de la machine : tous écrits avec leurs espaces insécables', nus.join(' | '));
}
console.log(failed ? '\nÉCHEC' : '\nTout est bon.');
process.exit(failed ? 1 : 0);
