// Contrôle du temps de lecture des lignes « En ce moment » de la page Simulation (src/simulation/lecture.js), sans
// navigateur : une machine d'essai enchaîne des lignes, comme l'écran la fait avancer (ecran.js, boucle).
//
//  - chaque ligne reste à l'écran le temps de la lire (15 caractères ou 3 mots par seconde, 2,5 s au moins), dans
//    l'ordre, sans en sauter, même celles d'une demi-seconde ;
//  - les gestes gardent leur durée : la scène n'attend qu'entre deux lignes, ou à la fin de l'étape ;
//  - quelque chose tourne ou tire : la scène ne s'arrête pas ; la ligne est gardée, puis on passe à la plus récente ;
//  - ligne cachée sous un panneau : son temps ne compte pas ; étape choisie ou ligne passée d'un clic : tout de suite.
//
// Usage : node scripts/check-lecture.mjs
import { creerLecture, tempsLecture } from '../src/simulation/lecture.js';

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
  const L = creerLecture();
  L.maj(1 / 30, 'Première ligne, encore à lire.');
  L.maj(1 / 30, 'Deuxième ligne.');
  verifie(L.arret && L.ligne.startsWith('Première'), 'ligne pas encore lue : la scène attend');
  L.sauter();
  verifie(!L.arret && L.ligne === 'Deuxième ligne.', 'clic sur la ligne : on continue tout de suite');
  L.sauter('Autre étape.');
  verifie(L.ligne === 'Autre étape.', 'étape choisie : sa ligne tout de suite');
}
console.log(failed ? '\nÉCHEC' : '\nTout est bon.');
process.exit(failed ? 1 : 0);
