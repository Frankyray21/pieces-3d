// Usage sans réseau (sous terre) : dire ce qui est déjà sur l'appareil, et y garder un manuel avant de descendre.
//
// - Accueil (renderCatalogue, src/main.js, événement « accueil ») : bloc sous le titre. Catalogue en préparation
//   (avancement), prêt, ou téléchargement arrêté avec « Réessayer » ; il reste affiché aux visites suivantes, avec ou
//   sans réseau (src/hors-ligne/enregistrer.js). Dessous, le nombre de manuels gardés.
// - Page « #sans-reseau » (« #<équipement>.sans-reseau » garde la machine ouverte) : les machines qui ont un manuel,
//   le poids de chacun, un bouton pour le garder, l'avancement (src/hors-ligne/manuels.js). Dessous, les pages des outils,
//   du matériel et des formulaires : gardées ensemble d'un toucher, ou une à une.
// - Page d'une machine (« #<équipement>.apercu ») : la ligne de son manuel (celui du modèle de base, pour une unité du
//   registre).
import './sans-reseau.css';
import { SECTEURS } from '../../data/vitrine.js';
import { suivre, reessayer } from '../../hors-ligne/enregistrer.js';
import { machines, etatManuel, garderManuel, arreterManuel, retirerManuel, suivreManuels } from '../../hors-ligne/manuels.js';

const PAGE = 'sans-reseau';
const nombre = (n, dec = 0) => n.toLocaleString('fr-CA', { maximumFractionDigits: dec });
const mo = (octets) => `${nombre(octets / 1e6, octets < 1e7 ? 1 : 0)} Mo`;
const s = (n) => (n > 1 ? 's' : '');

/** Textes du catalogue lui-même, par phase (enregistrer.js) ; « dev » : rien n'est gardé, rien n'est affiché. */
const PHASES = {
  preparation: 'Le catalogue se prépare pour l’usage sans réseau. Gardez le réseau jusqu’à la fin.',
  pret: 'Prêt sans réseau : tous les équipements en 3D et leurs listes de pièces s’ouvrent sous terre.',
  echec: 'Pas encore prêt sans réseau : le téléchargement s’est arrêté.',
  impossible: 'Cet appareil ne peut pas garder le catalogue pour l’usage sans réseau.',
  appli: 'Dans l’application, tous les équipements en 3D et leurs listes de pièces s’ouvrent sans réseau.',
};

export default {
  id: PAGE,
  order: 75, // après le manuel d'opération (utilisation.js, 70) : sa ligne se place dessous sur la page de la machine

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;
    /** Identifiant sous lequel le manuel d'une machine est rangé : le modèle de base, pour une unité du registre. */
    const manuelDe = (id) => ctx.index.find((e) => e.id === id)?.unite?.base || id;

    // ---------------------------------------------------------------- ligne d'un manuel (page et carte)
    // Les boutons restent en place pendant le téléchargement (seuls textes et états changent) : le focus ne se perd pas.
    const lignes = new Set(); // { id, el, majLigne }
    suivreManuels((id) => {
      for (const l of [...lignes]) {
        if (!l.el.isConnected && l.vue) { lignes.delete(l); continue; }
        if (l.id === id || l.ids?.includes(id)) l.maj(id);
      }
      majAccueil();
    });

    function ligne(id, nom) {
      const el = document.createElement('div');
      el.className = 'sr-ligne';
      el.innerHTML = `<div class="sr-texte"><strong>${esc(nom)}</strong><span class="sr-etat" role="status"></span></div>
        <progress max="1" value="0" hidden aria-label="Avancement : ${esc(nom)}"></progress>
        <div class="sr-boutons"><button type="button" class="btn sr-agir"></button><button type="button" class="btn sr-retirer" hidden></button></div>`;
      const $ = (sel) => el.querySelector(sel);
      const agir = $('.sr-agir'), retirer = $('.sr-retirer'), barre = $('progress');
      let e = null, confirme = 0;
      const l = { id, el, vue: false, maj };
      async function maj() {
        e = await etatManuel(id).catch(() => null);
        el.hidden = !e;
        if (!e) return;
        l.vue ||= el.isConnected;
        const poids = `${nombre(e.pages)} page${s(e.pages)}${e.modele ? ' et modèle 3D' : ''} · ${mo(e.octets)}`;
        const compte = `${nombre(e.faits)} sur ${nombre(e.total)}`;
        $('.sr-etat').textContent = e.actif ? `Téléchargement : ${compte}`
          : e.garde ? `✓ Gardé sur cet appareil · ${poids}`
            : e.erreur === 'plein' ? `Plus de place sur l’appareil : arrêté à ${compte}.`
              : e.erreur === 'reseau' ? `Réseau coupé : arrêté à ${compte}. Ce qui est reçu reste gardé.`
                : e.vieux ? `Gardé, mais ${nombre(e.total - e.faits)} page${s(e.total - e.faits)} corrigée${s(e.total - e.faits)} depuis sur le site.`
                  : e.faits ? `Commencé : ${compte} · ${poids}` : poids;
        el.classList.toggle('garde', e.garde && !e.actif);
        barre.hidden = !e.actif;
        barre.max = e.total;
        barre.value = e.faits;
        agir.hidden = e.garde && !e.actif;
        agir.textContent = e.actif ? 'Arrêter' : e.vieux ? 'Mettre à jour' : e.faits ? 'Reprendre' : 'Garder';
        agir.classList.toggle('primary', !e.actif);
        agir.setAttribute('aria-label', `${agir.textContent} : manuel ${nom}`);
        retirer.hidden = e.actif || !e.faits;
        if (!confirme) { retirer.textContent = 'Retirer'; retirer.setAttribute('aria-label', `Retirer de l’appareil : manuel ${nom}`); }
      }
      agir.addEventListener('click', () => {
        if (e?.actif) { arreterManuel(id); return; }
        if (navigator.onLine === false) { ctx.toast('Pas de réseau. Le manuel se garde avec du réseau, avant de descendre.', 5000); return; }
        garderManuel(id);
      });
      // Deux touchers pour effacer : sous terre, un manuel retiré par erreur ne se retrouve pas sans réseau.
      retirer.addEventListener('click', () => {
        clearTimeout(confirme);
        if (confirme) { confirme = 0; retirerManuel(id).then(() => { if (!el.hidden) agir.focus({ preventScroll: true }); }); return; }
        retirer.textContent = 'Confirmer le retrait';
        confirme = setTimeout(() => { confirme = 0; maj(); }, 5000);
      });
      lignes.add(l);
      maj();
      return el;
    }

    /** Plusieurs petits manuels d'un seul toucher (outils, matériel, formulaires : une quarantaine de lignes sinon). */
    function ligneGroupe(ids, nom) {
      const el = document.createElement('div');
      el.className = 'sr-ligne';
      el.innerHTML = `<div class="sr-texte"><strong>${esc(nom)}</strong><span class="sr-etat" role="status"></span></div>
        <progress max="1" value="0" hidden aria-label="Avancement : ${esc(nom)}"></progress>
        <div class="sr-boutons"><button type="button" class="btn primary sr-agir"></button></div>`;
      const $ = (sel) => el.querySelector(sel);
      const agir = $('.sr-agir'), barre = $('progress');
      const etats = new Map();
      let actif = false, erreur = null;
      const l = { ids, el, vue: false, maj };
      async function maj(id = null) {
        for (const x of id ? [id] : ids) etats.set(x, await etatManuel(x).catch(() => null));
        l.vue ||= el.isConnected;
        const es = [...etats.values()].filter(Boolean);
        const somme = (c) => es.reduce((n, e) => n + e[c], 0);
        const gardes = es.filter((e) => e.garde).length, tout = gardes === es.length;
        const poids = `${nombre(es.length)} fiches · ${nombre(somme('pages'))} pages · ${mo(somme('octets'))}`;
        el.hidden = !es.length;
        $('.sr-etat').textContent = actif ? `Téléchargement : ${nombre(somme('faits'))} pages sur ${nombre(somme('total'))}`
          : tout ? `✓ Gardées sur cet appareil · ${poids}`
            : erreur === 'plein' ? `Plus de place sur l’appareil : ${nombre(gardes)} fiches gardées sur ${nombre(es.length)}.`
              : erreur === 'reseau' ? `Réseau coupé : ${nombre(gardes)} fiches gardées sur ${nombre(es.length)}. Ce qui est reçu reste gardé.`
                : gardes ? `${nombre(gardes)} gardées sur ${poids}` : poids;
        el.classList.toggle('garde', tout && !actif);
        barre.hidden = !actif;
        barre.max = somme('total');
        barre.value = somme('faits');
        agir.hidden = tout && !actif;
        agir.textContent = actif ? 'Arrêter' : somme('faits') ? 'Reprendre' : 'Tout garder';
        agir.classList.toggle('primary', !actif);
        agir.setAttribute('aria-label', `${agir.textContent} : ${nom}`);
      }
      agir.addEventListener('click', async () => {
        if (actif) { actif = false; ids.forEach(arreterManuel); maj(); return; }
        if (navigator.onLine === false) { ctx.toast('Pas de réseau. Les pages se gardent avec du réseau, avant de descendre.', 5000); return; }
        actif = true;
        erreur = null;
        for (const id of ids) {
          if (!actif || erreur) break;
          await garderManuel(id);
          erreur = (await etatManuel(id).catch(() => null))?.erreur || null;
        }
        actif = false;
        maj();
      });
      lignes.add(l);
      maj();
      return el;
    }

    // ---------------------------------------------------------------- accueil
    let bloc = null;
    let etat = { phase: 'dev', faits: 0, total: 0 };
    let aPart = []; // machines dont le modèle 3D n'est pas gardé d'office (Cubex CAO), tant qu'il ne l'est pas sur demande
    const MACHINES = new Set(SECTEURS.flatMap((x) => x.ids));
    /** Nombre de manuels de machines gardés, sous l'état du catalogue. */
    async function majAccueil() {
      const el = bloc;
      if (!el?.isConnected) return;
      const ids = Object.keys(await machines().catch(() => null) || {}).filter((id) => MACHINES.has(id));
      const lus = await Promise.all(ids.map((id) => etatManuel(id).catch(() => null)));
      const etats = lus.filter(Boolean);
      if (el !== bloc) return;
      aPart = ids.filter((id, i) => lus[i]?.modele && !lus[i].garde && !lus[i].vieux).map((id) => ctx.index.find((e) => e.id === id)?.name || id);
      majCatalogue();
      const gardes = etats.filter((e) => e.garde || e.vieux).length;
      const actifs = etats.some((e) => e.actif);
      el.querySelector('.sr-manuels').hidden = !etats.length;
      el.querySelector('.sr-manuels span').textContent = actifs ? 'Un manuel se télécharge.'
        : gardes ? `Manuels gardés sur cet appareil : ${gardes} sur ${etats.length}.`
          : 'Aucun manuel n’est gardé sur cet appareil. Gardez celui de votre machine avant de descendre.';
    }
    function majCatalogue() {
      const el = bloc;
      if (!el?.isConnected) return;
      const { phase, faits, total } = etat;
      el.hidden = !PHASES[phase];
      if (el.hidden) return;
      if (el.dataset.phase !== phase) {
        el.dataset.phase = phase;
        el.querySelector('.sr-phase').textContent = PHASES[phase];
        el.querySelector('.sr-reessayer').hidden = phase !== 'echec';
      }
      const enCours = phase === 'preparation';
      const barre = el.querySelector('progress');
      barre.hidden = !enCours;
      if (total) { barre.max = total; barre.value = faits; } else barre.removeAttribute('value');
      const compte = el.querySelector('.sr-compte');
      compte.textContent = enCours && total ? `${nombre(faits)} fichiers sur ${nombre(total)}`
        : phase === 'pret' && aPart.length ? `Modèle 3D à garder à part : ${aPart.join(', ')}.` : '';
      compte.hidden = !compte.textContent;
    }
    suivre((e) => { etat = { ...e }; majCatalogue(); });
    ctx.on('accueil', ({ element }) => {
      bloc = document.createElement('section');
      bloc.className = 'sr-accueil';
      bloc.setAttribute('aria-label', 'Usage sans réseau');
      bloc.innerHTML = `<div class="sr-catalogue"><p class="sr-phase" role="status"></p><progress aria-label="Avancement"></progress><span class="sr-compte"></span>
          <button type="button" class="btn primary sr-reessayer" hidden>Réessayer</button></div>
        <div class="sr-manuels" hidden><span></span> <a class="btn" href="${esc(ctx.hashFor(PAGE))}">Manuels à garder</a></div>`;
      bloc.querySelector('.sr-reessayer').addEventListener('click', reessayer);
      element.append(bloc);
      majCatalogue();
      majAccueil();
    });

    // ---------------------------------------------------------------- page d'une machine
    const carte = document.createElement('section');
    carte.className = 'card-box sr-carte';
    carte.setAttribute('aria-label', 'Manuel sans réseau');
    carte.hidden = true;
    ctx.ui.equipmentHomeTop.appendChild(carte);
    ctx.on('equipment', async ({ id }) => {
      carte.hidden = true;
      const base = manuelDe(id);
      const m = (await machines().catch(() => null))?.[base];
      if (!m || ctx.equipment?.id !== id) return;
      for (const l of [...lignes]) if (carte.contains(l.el)) lignes.delete(l);
      carte.replaceChildren(ligne(base, 'Manuel sans réseau'));
      carte.hidden = false;
    });

    // ---------------------------------------------------------------- page
    ctx.registerRoute(PAGE, async () => {
      const page = document.createElement('div');
      page.className = 'sr-page';
      document.title = 'Manuels sans réseau · Catalogue équipement 3D';
      ctx.ui.showPage('Manuels à garder', page, { icon: 'page' });
      const liste = await machines().catch(() => null);
      const ids = Object.keys(liste || {});
      if (!ids.length) {
        page.innerHTML = `<p>${navigator.onLine === false ? 'Pas de réseau : la liste des manuels ne s’affiche qu’avec du réseau, la première fois.' : 'Cet appareil ne peut pas garder les manuels. Ils s’ouvrent avec du réseau.'}</p>`;
        return;
      }
      page.innerHTML = '<p>Un manuel gardé s’ouvre sans réseau : pages des pièces et guide de l’utilisateur. Gardez-le avec du réseau, avant de descendre.</p>';
      const nomDe = (id) => ctx.index.find((e) => e.id === id)?.name || id;
      const boite = (...contenu) => { const b = document.createElement('div'); b.className = 'card-box sr-liste'; b.append(...contenu); return b; };
      // L'équipement ouvert d'abord (« #<équipement>.sans-reseau »), puis les machines dans l'ordre de l'accueil.
      const ici = location.hash.includes('.') ? manuelDe(ctx.equipment?.id) : null;
      const ordre = [...new Set([ici, ...MACHINES])].filter((id) => ids.includes(id));
      page.append(boite(...ordre.map((id) => ligne(id, nomDe(id)))));
      const autres = ids.filter((id) => !MACHINES.has(id));
      if (!autres.length) return;
      const detail = document.createElement('details');
      detail.className = 'sr-detail';
      detail.innerHTML = '<summary>Garder une fiche à la fois</summary>';
      detail.addEventListener('toggle', () => { if (detail.children.length === 1) detail.append(...autres.filter((id) => id !== ici).map((id) => ligne(id, nomDe(id)))); });
      page.append(boite(ligneGroupe(autres, 'Outils, matériel et formulaires'), detail));
    });
  },
};
