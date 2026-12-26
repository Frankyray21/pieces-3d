// Zone à vérifier avant de rouler (p. 161, étape 4 ; p. 39) : regarder devant, puis derrière la foreuse. Dans certaines
// parties l'aide est resté sur le trajet : le voir, le faire écarter, attendre qu'il soit sorti, puis regarder de nouveau.
// Logique seule : la page (main.js) tourne la caméra et fait marcher l'aide, check-guide-du.mjs la joue sans navigateur.
const e = (fr, en) => ({ fr, en });

export const COTES = ['devant', 'derriere'];

// Fiche de chaque côté : elle dit quoi regarder, jamais ce qu'on y voit. Pente permise : angles de la p. 36 du manuel de la
// DU311 ; mêmes fiches sur la DU311-T, d'où le nom du manuel.
export const FICHES_ZONE = {
  devant: { t: e('Devant la foreuse', 'In front of the rig'), bouton: e('Regarder devant la foreuse', 'Look in front of the rig'),
    obs: e('Regarder au sol et le long des parois, jusqu’à la télécommande. Pente permise : 15° vers l’avant, 5° de côté (manuel DU311, p. 36). Quelqu’un, ou un obstacle, est-il dans le passage ?', 'Look on the floor and along the walls, up to the remote. Slope allowed: 15° forward, 5° sideways (DU311 manual, p. 36). Is anyone, or an obstacle, in the way?') },
  derriere: { t: e('Derrière la foreuse', 'Behind the rig'), bouton: e('Regarder derrière la foreuse', 'Look behind the rig'),
    obs: e('Regarder au sol et le long des parois, derrière la foreuse. Quelqu’un, ou un obstacle, est-il près d’elle ou dans le passage ?', 'Look on the floor and along the walls, behind the rig. Is anyone, or an obstacle, close to it or in the way?') },
};
export const REPONSES_ZONE = { libre: e('Voie libre', 'Way clear'), ecarter: e('Pas libre : faire écarter', 'Not clear: have it moved') };

// Où l'aide se tient au départ quand il est sur le trajet, et par où il s'écarte (m, autour du marquage du trou) : devant,
// il rejoint sa place près de l'opérateur ; derrière, il s'éloigne plus loin que la foreuse ne recule.
export const PLACES_ZONE = {
  deplacer: { devant: { ou: [-5.5, 0.3], chemin: [[-4, -1.4], [2.2, -1.9], [5.75, -2.35]] }, derriere: { ou: [-24.4, 0.2], chemin: [[-26, -1], [-28.6, -1.9]] } },
  replier: { devant: { ou: [3.1, -0.6], chemin: [[4.4, -1.7], [5.75, -2.35]] }, derriere: { ou: [-12.6, 0.2], chemin: [[-14.2, -1.1], [-18, -2]] } },
};
/** Côté où l'aide se tient, tiré pour chaque partie : devant, derrière, ou personne (une fois sur trois). */
export const tirerCote = (hasard = Math.random()) => [...COTES, null][Math.min(2, Math.floor(hasard * 3))];

/**
 * Vérification d'une partie. qui : côté où l'aide est sur le trajet ('devant', 'derriere' ou null).
 *   suivant()          côté à regarder, null quand les deux sont libres ;
 *   occupe(cote)       l'aide y est encore ;
 *   repondre(cote, r)  réponse de l'apprenant ('libre' ou 'ecarter') : 'vu' (côté libre), 'manque' (l'aide y est),
 *                      'part' (l'aide s'écarte), 'marche' (il n'est pas encore sorti) ou 'rien' (personne à écarter) ;
 *   sorti()            l'aide a fini de s'écarter.
 */
export function creerZone(qui = null) {
  const Z = {
    qui, vus: new Set(), part: false,
    suivant: () => COTES.find((c) => !Z.vus.has(c)) || null,
    occupe: (cote) => Z.qui === cote,
    repondre(cote, r) {
      if (!Z.occupe(cote)) { if (r === 'libre') { Z.vus.add(cote); return 'vu'; } return 'rien'; }
      if (Z.part) return 'marche';
      if (r === 'libre') return 'manque';
      Z.part = true;
      return 'part';
    },
    sorti() { Z.part = false; Z.qui = null; },
  };
  return Z;
}

/** Réponse donnée dans la partie : fautes au bilan (événements), zone libre quand les deux côtés le sont. Rend repondre(). */
export function repondreZone(ctx, partie, cote, r) {
  const res = ctx.zone.repondre(cote, r);
  if (res === 'manque') partie.evenement({ type: 'zone-manque' });
  if (res === 'rien') partie.evenement({ type: 'zone-faux' });
  if (!ctx.zone.suivant()) ctx.zoneLibre = ++ctx.seq;
  return res;
}

/** Ce que la page répond à l'apprenant (texte, ton du message). */
export const MESSAGES_ZONE = {
  manque: [e('Regarder encore : quelqu’un est sur le trajet (p. 161, étape 4).', 'Look again: someone is in the way (p. 161, step 4).'), 'danger'],
  part: [e('L’aide s’écarte. Attendre, puis regarder de nouveau de ce côté.', 'The helper is moving out of the way. Wait, then look again on this side.'), 'info'],
  marche: [e('L’aide marche encore : attendre qu’il soit sorti du trajet.', 'The helper is still walking: wait until the way is clear.'), 'info'],
  rien: [e('Personne ni obstacle de ce côté : regarder de nouveau.', 'No person or obstacle on this side: look again.'), 'info'],
  sorti: [e('L’aide est sorti du trajet : regarder de nouveau de ce côté.', 'The helper is out of the way: look again on this side.'), 'ok'],
};
