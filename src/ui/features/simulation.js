// Simulation interactive : fiche « Simulation interactive » des équipements simulés (adresse « #<équipement>.simulation »),
// avec un lien vers le jeu ou le simulateur qui les simule, et, pour le compresseur R-55 et le surcompresseur R-55 Booster,
// le panneau de commande du jeu Chantier Cubex ITH sur le modèle 3D (outil « Simuler » du dock, panneau latéral).
//
// Panneau : cadrans et voyants vivants, vérifications avant démarrage, cadenas personnel, sectionneur, démarrage
// étoile-triangle, arrêt, arrêt d'urgence, réarmement, vannes ; ligne d'air couplée (le R-55 alimente le surcompresseur,
// qui alimente la foreuse) ; scénarios notés (fautes graves −25, fautes −10, gestes hors de l'ordre −3) ; « ▶ Démonstration »
// (le site prend les commandes et montre chaque geste du doigt avec une bulle d'explication ; toucher une commande rend
// la main). La pièce de la machine qui porte la commande de l'étape s'allume sur le modèle 3D ; le bouton, lui, ne
// s'entoure qu'après une erreur à cette étape ou sur demande (« Montrer le bouton »), comme dans le jeu.
// Logique des machines : simulation/machines.js, copie de js/equipements/machines.js du jeu (à garder identique).
// La simulation est continue : les machines gardent leur état quand on ferme le panneau ou change d'équipement.
// Vue « équipement seul » (vitrine.js, adresse « #<équipement>.equipement ») : le panneau de commande s'y ouvre d'office.
import './simulation.css';
import { MACHINES, etapeCourante, majEnv } from './simulation/machines.js';

const ID = 'simulation';
const JEU_CUBEX = 'https://frankyray21.github.io/Chantier-Cubex-ITH/';
const SITE = 'https://frankyray21.github.io/pieces-3d/';
const SIM_DU = `${SITE}simulateur-du/`;
const CLE_SCORES = 'pieces3d.scoresEquipements.v1';
const SEUL = 'equipement'; // adresse de la vue « équipement seul » (vitrine.js)

// Repères de la liste de pièces (P01) qui portent chaque commande ; « attente » : là où on lit les cadrans.
const PIECES_R55 = { v_huile: ['9'], v_courroie: ['11'], v_boyaux: ['13'], cadenas: ['14'], sect: ['14'], demarrer: ['14'], arret: ['14'],
  urgence: ['14'], rearmer: ['14'], sortie: ['13'], purge: ['12'], attente: ['7'] };
const PIECES_BOOSTER = { v_huile: ['8'], v_boyaux: ['11'], cadenas: ['5'], sect: ['5'], demarrer: ['5'], arret: ['5'], urgence: ['5'], rearmer: ['5'],
  entree: ['12'], sortie: ['11'], purge: ['10'], attente: ['5'] };

const ACCES_CUBEX = 'Dans le jeu : bouton « Simuler les équipements » de l\'accueil, bouton « Simuler » de la visite libre, ou toucher un compresseur dans la scène.';

const INCENDIE = 'Réagir quand la foreuse prend feu';   // DU311 sur roues seulement
/** Ce que jouent les scénarios du simulateur DU, dans son ordre (titres : src/simulateur-du/scenarios.js). */
const SCENARIOS_DU = [
  'Inspection avant démarrage et démarrage de la console ERIS',
  'Déplacer la foreuse jusqu\'au trou, préparer le poste de forage : protections, terrain, trous ratés',
  'Mettre le mât en place sur le trou',
  'Amorcer le trou et forer, ajouter une tige, remonter le train de tiges',
  'Replier et finir le quart : coucher le mât, dégager le trou, stationner, éteindre la console',
  'Dégager un trou qui se bloque',
  'Réagir à une alarme, arrêt d\'urgence',
  INCENDIE,
];
// Ceux de la DU311-T (src/simulateur-du/t/scenarios-t.js) : le forage n'y est pas simulé.
const SCENARIOS_DU_T = [
  'Démarrer la console ERIS : essai de l\'arrêt d\'urgence, eau de la mine ouverte avant le compresseur',
  'Déplacer la foreuse sur ses chenilles jusqu\'au trou : zone vérifiée, avertisseur à chaque départ',
  'Mettre le mât en place sur le trou, puis le replier pour le transport',
  'Arrêt d\'urgence pendant le déplacement, quasi-accident signalé',
];

// Fiches « Simulation interactive » : une par équipement simulé.
export const FICHES = {
  'compresseur-r55': {
    machine: 'r55', equipementDe: { surcompresseur: 'surcompresseur-r55' },
    jeu: JEU_CUBEX, nomJeu: 'Chantier Cubex ITH', pieces: PIECES_R55,
    resume: 'Le compresseur R-55 de la place de travail ITH, simulé avec son panneau de commande : il alimente le surcompresseur R-55 Booster, qui alimente la foreuse Cubex.',
    points: [
      'Cadrans vivants : pression du réservoir et température de refoulement ; voyants Tension, Marche, Défaut',
      'Vérifications avant démarrage : huile, courroie et garde, boyaux et câbles anti-fouet',
      'Cadenas personnel, sectionneur, démarrage étoile-triangle, arrêt, arrêt d\'urgence, réarmement',
      'Vanne de sortie (ouverture lente) et purge du réservoir',
      'Régulation 100 à 125 psi, soupape à 150 psi, arrêt automatique à 105 °C (valeurs à confirmer : pas dans les plans)',
    ],
    acces: ACCES_CUBEX,
  },
  'surcompresseur-r55': {
    machine: 'surcompresseur', equipementDe: { r55: 'compresseur-r55' },
    jeu: JEU_CUBEX, nomJeu: 'Chantier Cubex ITH', pieces: PIECES_BOOSTER,
    resume: 'Le surcompresseur R-55 Booster, simulé avec son panneau de commande : il reçoit l\'air du R-55 (environ 90 psi) et le monte à 350 psi pour le marteau ITH de la Cubex.',
    points: [
      'Cadrans vivants : entrée basse pression, sortie haute pression, température ; voyants Tension, Marche, Défaut',
      'Vérifications avant démarrage : huile, boyaux haute pression et câbles anti-fouet',
      'Cadenas personnel, sectionneur 1000 V, démarrage, arrêt, arrêt d\'urgence, réarmement',
      'Vanne d\'entrée BP, sortie HP vers la foreuse (ouverture lente), purge HP',
      'Ligne d\'air couplée au R-55 : sans air à l\'entrée, il s\'arrête (moins de 45 psi)',
      'Régulation 300 à 350 psi, soupape à 380 psi (valeurs à confirmer : pas dans le manuel F03 à F05)',
    ],
    acces: ACCES_CUBEX,
  },
  'cubex-mri-5200': {
    jeu: JEU_CUBEX, nomJeu: 'Chantier Cubex ITH',
    resume: 'Jeu de formation SST : forage long-trou ITH avec la Cubex MRI 5200 (procédure PRO-OP-ITH-004), sur une place de travail sous terre.',
    points: [
      'Aménager la place de travail : foreuse, compresseur R-55, surcompresseur, boyaux d\'air et d\'eau, électricité',
      'Piloter la Cubex par ses commandes : console, avance, rotation, air et eau',
      'Ajouter et remonter les tiges',
      'Dangers de la procédure, arrosage des cuttings, lavage de la foreuse',
      'Compresseur R-55 et surcompresseur simulés, couplés à l\'air de la console',
    ],
    acces: 'Le jeu s\'ouvre dans le navigateur, sur ordinateur, tablette ou téléphone ; il fonctionne aussi hors ligne.',
  },
  'du311-std': {
    jeu: SIM_DU, nomJeu: 'Simulateur opérateur des foreuses Sandvik DU', version: 'DU311 sur roues',
    resume: 'Simulateur d\'opérateur de la Sandvik DU311 sur roues : console ERIS, déplacement, mise en place du mât et forage, avec scénarios guidés et démonstration.',
    points: [
      ...SCENARIOS_DU,
      'Lavage de la foreuse au pistolet, machine neuve et un peu sale',
    ],
    acces: 'Le simulateur s\'ouvre dans le navigateur (ordinateur, tablette, téléphone) et fonctionne aussi hors ligne.',
  },
  du311: {
    jeu: `${SIM_DU}?modele=du311t`, nomJeu: 'Simulateur opérateur des foreuses Sandvik DU', version: 'DU311-T sur chenilles',
    resume: 'Simulateur d\'opérateur de la Sandvik DU311-T sur chenilles : console ERIS, déplacement, mise en place et repli du mât, avec scénarios guidés et démonstration. Le forage n\'est pas simulé sur ce modèle.',
    points: SCENARIOS_DU_T,
    acces: 'Le simulateur s\'ouvre dans le navigateur (ordinateur, tablette, téléphone) et fonctionne aussi hors ligne.',
  },
};

const fr = (t) => String(t).replace(/ ([:»])/g, ' $1').replace(/ ([;!?])/g, ' $1').replace(/« /g, '« ');
const val = (x, s) => (typeof x === 'function' ? x(s) : x);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = fr(txt); return e; };
// Dans les applis (APK Android, ordinateur), le simulateur DU est embarqué (scripts/apk-www.mjs) : il s'ouvre sans
// réseau. Son fichier est nommé en entier : dans l'APK, une adresse de dossier rend l'accueil du catalogue.
const EMBARQUE = !!window.Capacitor || !!window.catalogueDesktop;
const lienJeu = (f) => {
  if (!f.jeu.startsWith(SITE)) return f.jeu;
  const chemin = f.jeu.slice(SITE.length);
  if (EMBARQUE) return chemin.replace('simulateur-du/', 'simulateur-du/index.html');
  return location.href.startsWith(SITE) ? chemin : f.jeu;
};
const interne = (f) => EMBARQUE && f.jeu.startsWith(SITE);
/** Ouverture du lien : nouvel onglet ; dans l'APK Android, le simulateur embarqué prend l'écran (Retour revient au catalogue). */
const cible = (f) => (interne(f) && window.Capacitor ? '' : ' target="_blank" rel="noopener"');

export default {
  id: ID,
  order: 75,

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;
    const parId = Object.fromEntries(MACHINES.map((M) => [M.id, M]));
    const etats = Object.fromEntries(MACHINES.map((M) => [M.id, M.etat0()]));
    const scores = (() => { try { return JSON.parse(localStorage.getItem(CLE_SCORES)) || {}; } catch { return {}; } })();
    const env = { alarme: (M, t) => ctx.toast(`⚠ ${M.nom} : ${fr(t)}`, 4600) };
    let demandeHP = 0; // air ouvert à la console de la foreuse : 0 fermé, 6 soufflage, 10 forage
    let courant = MACHINES[0];
    let scen = null; let demo = null; let accel = 1;
    let ouvrirApres = false;
    const fiche = () => (ctx.equipment ? FICHES[ctx.equipment.id] : null);

    // ---------------------------------------------------------------- carte en tête de la page de l'équipement
    const card = document.createElement('section');
    card.className = 'card-box simulation-card';
    card.hidden = true;
    ctx.ui.equipmentHomeTop.appendChild(card);
    ctx.on('equipment', ({ id }) => {
      const f = FICHES[id];
      card.hidden = !f;
      if (!f) return;
      card.innerHTML = `
        <div class="simulation-card-head">
          <div>
            <span class="simulation-kicker">Simulation interactive</span>
            <h3>${icon('panneau', { size: 18 })}${esc(f.nomJeu)}${f.version ? ` · ${esc(f.version)}` : ''}</h3>
          </div>
          <div class="simulation-card-btns">
            <button type="button" class="btn primary" data-go="${SEUL}">Voir l'équipement ${icon('droite', { size: 16 })}</button>
            ${f.machine ? `<button type="button" class="btn" data-simulation-ouvrir>Simuler sur le modèle 3D</button>` : ''}
            <button type="button" class="btn" data-go="${ID}">Fiche de la simulation</button>
            <a class="btn" href="${esc(lienJeu(f))}"${cible(f)}>${f.machine ? 'Ouvrir le jeu' : 'Ouvrir la simulation'} ↗</a>
          </div>
        </div>
        <p class="simulation-card-sub">${esc(fr(f.resume))}</p>`;
    });

    // ---------------------------------------------------------------- fiche « Simulation interactive » (page)
    ctx.registerRoute(ID, () => {
      const eq = ctx.equipment;
      const f = eq && FICHES[eq.id];
      if (!f) return;
      const M = f.machine ? parId[f.machine] : null;
      const page = el('div', 'simulation-fiche');
      page.innerHTML = `
        <p class="simulation-kicker">Simulation interactive</p>
        <h2>${esc(eq.name)}</h2>
        <p class="simulation-resume">${esc(fr(f.resume))}</p>
        <div class="simulation-actions">
          <button type="button" class="btn primary" data-go="${SEUL}">Voir l'équipement ${icon('droite', { size: 16 })}</button>
          ${M ? `<button type="button" class="btn" data-simulation-ouvrir>Simuler sur le modèle 3D</button>` : ''}
          <a class="btn" href="${esc(lienJeu(f))}"${cible(f)}>Ouvrir ${esc(f.nomJeu)}${f.version ? ` (${esc(f.version)})` : ''} ↗</a>
        </div>
        <h3>Ce qui est simulé</h3>
        <ul>${f.points.map((p) => `<li>${esc(fr(p))}</li>`).join('')}</ul>
        ${M ? `<h3>Scénarios notés</h3>
        <ul class="simulation-fiche-scen">${M.scenarios.map((S) => `<li><b>${esc(fr(S.titre))}</b> : ${esc(fr(S.but))}${scores[S.id] !== undefined ? ` <span class="chip">Meilleur score : ${scores[S.id]} / 100</span>` : ''}</li>`).join('')}</ul>
        <p class="simulation-note">Fautes graves −25, fautes −10, gestes hors de l'ordre −3. « ▶ Démonstration » : le site prend les commandes et montre chaque geste du doigt ; toucher une commande rend la main.</p>` : ''}
        <h3>Où la trouver</h3>
        <p>${esc(fr(interne(f) ? 'Le simulateur est dans cette application : il s\'ouvre sans réseau.' : f.acces))} <a href="${esc(lienJeu(f))}"${cible(f)}>${interne(f) ? 'Ouvrir le simulateur' : esc(f.jeu)}</a></p>`;
      ctx.ui.showPage('Simulation interactive', page, { icon: 'panneau', repli: 'apercu' });
    });

    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-simulation-ouvrir]');
      if (!b || !fiche()?.machine) return;
      e.preventDefault();
      ouvrirApres = true;
      const root = ctx.equipment.root;
      if (ctx.view?.type === 'assembly' && ctx.view.id === root && ctx.viewer.is3d && !document.querySelector('.wp-body')) { ouvrirApres = false; ouvre(); return; }
      ctx.go(ctx.hashFor(root));
    });

    // Vue « équipement seul » (vitrine.js) : le panneau de commande s'ouvre avec la machine.
    ctx.on('vitrine:seul', ({ on }) => { if (on && fiche()?.machine) setTimeout(ouvre, 0); });

    // ---------------------------------------------------------------- outil du dock et panneau latéral
    const tool = ctx.ui.addTool({
      id: 'simulation-tool', rank: 12, label: 'Simuler', icon: 'panneau', pressed: false,
      title: 'Panneau de commande simulé (jeu Chantier Cubex) : scénarios et démonstration',
      onClick: () => (ctx.ui.sidePanel.owner === ID ? ferme() : ouvre()),
    });
    tool.hidden = true;
    ctx.on('sidepanel', ({ open, owner }) => {
      if (owner !== ID) return;
      tool.setAttribute('aria-pressed', String(open));
      if (!open) { arreteDemo(); ctx.viewer.clear(); }
    });
    ctx.on('view', () => {
      const f = fiche();
      tool.hidden = !f?.machine || !ctx.viewer.is3d;
      if (tool.hidden && ctx.ui.sidePanel.has(ID)) ctx.ui.sidePanel.release(ID);
    });
    ctx.on('assembly', ({ is3d }) => {
      if (!ouvrirApres) return;
      ouvrirApres = false;
      if (is3d && fiche()?.machine) setTimeout(ouvre, 0);
    });

    const racine = el('div', 'simulation-panneau');
    racine.innerHTML = `
      <div class="simulation-machines" role="tablist" aria-label="Machine"></div>
      <p class="simulation-sous"></p>
      <div class="simulation-ligne" aria-label="Ligne d'air"></div>
      <div class="simulation-scen"></div>
      <div class="simulation-cadrans"></div>
      <div class="simulation-voyants" aria-live="polite"></div>
      <div class="simulation-groupes"></div>
      <p class="simulation-pied"></p>`;
    const $ = (s) => racine.querySelector(s);
    const doigt = el('div', 'simulation-doigt'); doigt.hidden = true;
    doigt.innerHTML = '<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M11 3a3 3 0 0 1 6 0v13l7.4 1.6a4 4 0 0 1 3.1 4.6L25.6 34a4 4 0 0 1-3.9 3.3H13a4 4 0 0 1-3.3-1.8L3.6 26a2.6 2.6 0 0 1 4-3.2L11 26z" fill="#fff" stroke="#111" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    const bulle = el('div', 'simulation-bulle'); bulle.hidden = true;
    document.body.append(doigt, bulle);
    const boutons = new Map();
    let cadransUI = [];

    function ouvre() {
      const f = fiche();
      if (!f?.machine) return;
      courant = parId[f.machine];
      construit();
      ctx.ui.sidePanel.open({ owner: ID, title: 'Simulation interactive', icon: 'panneau', content: racine, className: 'simulation-side' });
      demarreBoucle();
    }
    function ferme() { arreteDemo(); ctx.ui.sidePanel.release(ID); }

    function construit() {
      const M = courant;
      const tabs = $('.simulation-machines'); tabs.replaceChildren();
      for (const N of MACHINES) {
        const b = el('button', 'chip' + (N === M ? ' choisi' : ''), N.nom.replace('Surcompresseur R-55 Booster', 'Surcompresseur'));
        b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(N === M));
        b.onclick = () => choisit(N);
        tabs.appendChild(b);
      }
      const f = fiche();
      const ici = f?.machine === M.id;
      $('.simulation-sous').textContent = fr(M.sousTitre) + (ici ? '' : ' (machine voisine sur la ligne d\'air ; son modèle 3D est sur sa propre fiche)');
      const pied = $('.simulation-pied');
      pied.innerHTML = f ? `Même simulation que le jeu <a href="${esc(lienJeu(f))}" target="_blank" rel="noopener">${esc(f.nomJeu)}${f.version ? ` ${esc(f.version)}` : ''} ↗</a>. Seuils et temps à confirmer (pas dans les documents) ; temps accéléré environ ×4. <button type="button" class="lnk" data-go="${ID}">Fiche de la simulation</button>` : '';
      // cadrans
      const zc = $('.simulation-cadrans'); zc.replaceChildren(); cadransUI = [];
      const arc = (a0, a1) => {
        const P = (a) => [50 + 40 * Math.cos(Math.PI * (1.25 - 1.5 * a)), 50 - 40 * Math.sin(Math.PI * (1.25 - 1.5 * a))];
        const [x0, y0] = P(a0), [x1, y1] = P(a1);
        return `M${x0.toFixed(1)} ${y0.toFixed(1)}A40 40 0 ${a1 - a0 > 2 / 3 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      };
      for (const c of M.cadrans) {
        const d = el('div', 'simulation-cadran');
        d.innerHTML = `<svg viewBox="0 0 100 70" aria-hidden="true"><path d="M12 62a40 40 0 1 1 76 0" fill="none" class="fond" stroke-width="7" stroke-linecap="round"/>
          <path class="rouge" fill="none" stroke="#c23a26" stroke-width="7"/><path class="val" fill="none" stroke="#f2c230" stroke-width="7" stroke-linecap="round"/>
          <line class="aig" x1="50" y1="50" x2="50" y2="16" stroke-width="3" stroke-linecap="round"/><circle class="axe" cx="50" cy="50" r="4.5"/></svg><b></b><span></span>`;
        d.querySelector('span').textContent = c.libelle;
        d.querySelector('.rouge').setAttribute('d', arc(c.rouge / c.max, 1));
        zc.appendChild(d);
        cadransUI.push({ c, d, arc, prec: null });
      }
      // commandes
      const zg = $('.simulation-groupes'); zg.replaceChildren(); boutons.clear();
      for (const g of M.groupes) {
        const fs = el('fieldset', 'simulation-groupe'); fs.appendChild(el('legend', '', g.titre));
        for (const c of g.commandes) {
          const b = el('button', `simulation-cmd ${c.type}${c.couleur ? ` ${c.couleur}` : ''}`);
          b.type = 'button'; b.dataset.cmd = c.id;
          b.onclick = () => action(c.id, false);
          b.onpointerenter = () => montrePiece(c.id);
          b.onfocus = () => montrePiece(c.id);
          fs.appendChild(b);
          boutons.set(c.id, { b, c });
        }
        zg.appendChild(fs);
      }
      majScen(); majUI(true);
    }

    function choisit(M) {
      if (courant === M) return;
      courant = M;
      construit();
    }

    // Pièce du modèle 3D qui porte une commande (machine du modèle affiché seulement).
    let pieceMontree = null;
    function montrePiece(cmd) {
      const f = fiche();
      if (!f?.machine || f.machine !== courant.id || !ctx.viewer.is3d) return;
      const refs = f.pieces?.[cmd] || null;
      const k = refs ? refs.join(',') : '';
      if (k === pieceMontree) return;
      pieceMontree = k;
      if (refs) ctx.viewer.highlight(refs); else ctx.viewer.clear();
    }

    // ---------------------------------------------------------------- affichage
    function majLigne() {
      const a = etats.r55, b = etats.surcompresseur;
      const z = $('.simulation-ligne');
      const cle = [Math.round(a.p), Math.round(a.sortie * 10), Math.round(b.pe), Math.round(b.p), Math.round(b.sortie * 10), demandeHP].join('|');
      if (z.dataset.cle === cle) return;
      const neuf = !z.firstChild;
      z.dataset.cle = cle;
      if (neuf) {
        z.innerHTML = `<div class="simulation-flux"><span data-l="r55"></span><i data-f="bp"></i><span data-l="bo"></span><i data-f="hp"></i><span data-l="cx"></span></div>
          <div class="simulation-hp" role="group" aria-label="Air à la console de la foreuse"><span>Air à la foreuse :</span>
          <button type="button" class="chip" data-hp="0">Fermé</button><button type="button" class="chip" data-hp="6">Soufflage</button><button type="button" class="chip" data-hp="10">Forage</button></div>`;
        z.querySelectorAll('[data-hp]').forEach((bt) => { bt.onclick = () => { demandeHP = Number(bt.dataset.hp); z.dataset.cle = ''; majLigne(); }; });
      }
      z.querySelector('[data-l="r55"]').innerHTML = `<b>R-55</b> ${Math.round(a.p)} psi`;
      z.querySelector('[data-l="bo"]').innerHTML = `<b>Surcompresseur</b> ${Math.round(b.pe)} → ${Math.round(b.p)} psi`;
      z.querySelector('[data-l="cx"]').innerHTML = `<b>Foreuse</b> ${demandeHP ? (demandeHP > 6 ? 'forage' : 'soufflage') : 'air fermé'}`;
      z.querySelector('[data-f="bp"]').classList.toggle('on', a.sortie > 0.5 && a.p > 5);
      z.querySelector('[data-f="hp"]').classList.toggle('on', b.sortie > 0.5 && b.p > 5);
      z.querySelectorAll('[data-hp]').forEach((bt) => bt.classList.toggle('choisi', Number(bt.dataset.hp) === demandeHP));
    }

    function majUI(force) {
      const M = courant, s = etats[M.id];
      for (const u of cadransUI) {
        const v = u.c.val(s), k = Math.round(v * 2);
        if (!force && k === u.prec) continue;
        u.prec = k;
        const a = Math.max(0, Math.min(1, v / u.c.max)), ang = Math.PI * (1.25 - 1.5 * a);
        const aig = u.d.querySelector('.aig');
        aig.setAttribute('x2', (50 + 34 * Math.cos(ang)).toFixed(1));
        aig.setAttribute('y2', (50 - 34 * Math.sin(ang)).toFixed(1));
        u.d.querySelector('.val').setAttribute('d', a > 0.003 ? u.arc(0, a) : '');
        u.d.querySelector('b').textContent = `${Math.round(v)} ${u.c.unite}`;
        u.d.classList.toggle('alerte', v >= u.c.rouge);
      }
      const zv = $('.simulation-voyants');
      const vs = M.voyants(s), cle = vs.map((v) => v.libelle + v.on + v.clignote).join('|');
      if (force || zv.dataset.cle !== cle) {
        zv.dataset.cle = cle; zv.replaceChildren();
        for (const v of vs) {
          const d = el('span', `simulation-voyant ${v.couleur}${v.on ? ' on' : ''}${v.clignote ? ' clignote' : ''}`);
          d.append(el('i'), el('span', '', v.libelle));
          zv.appendChild(d);
        }
      }
      const etape = scen && !scen.fini ? scen.def.etapes[scen.i] : null;
      for (const [id, { b, c }] of boutons) {
        const t = fr(val(c.libelle, s));
        if (b.textContent !== t) b.textContent = t;
        const on = c.on ? !!c.on(s) : c.fait ? !!c.fait(s) : false;
        b.classList.toggle('on', on);
        b.classList.toggle('cible', !!etape && aToucher() === id && scen.M === M && !demo && scen.montre === scen.i);
        b.setAttribute('aria-pressed', String(on));
      }
      majLigne();
    }

    // ---------------------------------------------------------------- scénarios
    // Bouton à entourer : celui que le dernier refus demande (« posez votre cadenas avant de… »), sinon celui de l'étape. Le
    // bouton de l'étape restait entouré pendant que la machine le refusait.
    const aToucher = () => scen.suite[0] || scen.def.etapes[scen.i]?.cmd;
    function majScen() {
      const z = $('.simulation-scen'); z.replaceChildren();
      const M = courant;
      if (scen && scen.fini) {
        const r = scen.resultat, d = el('div', 'simulation-bilan');
        d.appendChild(el('b', '', `${scen.def.titre} : ${r.score} / 100`));
        d.appendChild(el('p', '', r.fautes.length ? 'À retenir :' : `Aucune faute : séquence complète${scen.reste ? '' : ' et sécuritaire'}.`));
        if (r.fautes.length) { const ul = el('ul'); for (const f of r.fautes) ul.appendChild(el('li', `g${f.g || 0}`, f.texte)); d.appendChild(ul); }
        if (scen.reste) d.appendChild(el('p', '', scen.reste)); // boyau encore plein : dit, sans changer la note
        if (r.demo) d.appendChild(el('p', 'simulation-aide', 'Démonstration : la partie ne compte pas.'));
        const pied = el('div', 'simulation-btns'); const ok = el('button', 'btn', 'Continuer'); ok.type = 'button';
        ok.onclick = () => { scen = null; majScen(); majUI(true); }; pied.appendChild(ok);
        d.appendChild(pied); z.appendChild(d); return;
      }
      if (scen) {
        const e = scen.def.etapes[scen.i];
        const d = el('div', 'simulation-encours');
        d.appendChild(el('div', 'simulation-etape', `${scen.def.titre} · étape ${scen.i + 1} / ${scen.def.etapes.length}`));
        const pr = el('div', 'simulation-progres'); const i = el('i'); i.style.width = `${(100 * scen.i) / scen.def.etapes.length}%`; pr.appendChild(i);
        d.appendChild(pr);
        const q = el('div', 'simulation-quefaire');
        q.appendChild(el('b', '', e ? e.titre : ''));
        if (e?.pourquoi) q.appendChild(el('span', '', e.pourquoi));
        if (e?.attente) q.appendChild(el('em', '', 'Attente : la machine travaille.'));
        if (scen.M !== M) q.appendChild(el('em', '', `Ce scénario se joue sur : ${scen.M.nom}.`));
        d.appendChild(q);
        const bs = el('div', 'simulation-btns');
        const bd = el('button', demo ? 'btn' : 'btn primary', demo ? '⏸ Reprendre les commandes' : '▶ Démonstration'); bd.type = 'button';
        bd.onclick = () => (demo ? arreteDemo('Vous avez les commandes.') : demarreDemo()); bs.appendChild(bd);
        if (aToucher() && scen.M === M && !demo && scen.montre !== scen.i) {
          const bb = el('button', 'btn', 'Montrer le bouton'); bb.type = 'button';
          bb.onclick = () => { scen.montre = scen.i; majScen(); majUI(true); boutons.get(aToucher())?.b.scrollIntoView?.({ block: 'nearest' }); };
          bs.appendChild(bb);
        }
        if (scen.M !== M) { const bm = el('button', 'btn', 'Aller à la machine'); bm.type = 'button'; bm.onclick = () => choisit(scen.M); bs.appendChild(bm); }
        const ba = el('button', 'btn', 'Abandonner'); ba.type = 'button';
        ba.onclick = () => { arreteDemo(); scen.def.fin?.(etats[scen.M.id]); scen = null; majScen(); majUI(true); }; bs.appendChild(ba);
        d.appendChild(bs); z.appendChild(d);
        if (!demo) montrePiece(e?.attente ? 'attente' : e?.cmd);
        return;
      }
      const d = el('div', 'simulation-liste'); d.appendChild(el('span', 'simulation-lib', 'Scénarios notés'));
      for (const S of M.scenarios) {
        const b = el('div', 'simulation-scenario'); const best = scores[S.id];
        b.appendChild(el('b', '', S.titre));
        b.appendChild(el('small', '', S.but + (best !== undefined ? ` Meilleur score : ${best} / 100.` : '')));
        const go = el('span', 'simulation-btns');
        const jouer = el('button', 'btn primary', 'Jouer'), voir = el('button', 'btn', '▶ Démonstration');
        jouer.type = voir.type = 'button';
        jouer.onclick = () => lance(M, S, false); voir.onclick = () => lance(M, S, true);
        go.append(jouer, voir); b.appendChild(go);
        d.appendChild(b);
      }
      z.appendChild(d);
    }

    function lance(M, S, enDemo) {
      const s = etats[M.id];
      if (!S.depart(s, env)) { ctx.toast(fr(val(S.departTxt, env)), 4200); return; }
      if (S.id.endsWith('-demarrer')) s.verifs = {}; // une vérification se refait à chaque démarrage
      s.tour = false; s.signale = false; s.essai = false;
      S.prepare?.(s);
      scen = { M, def: S, i: 0, fautes: [], demandes: new Set(), suite: [], fini: false, demo: !!enDemo };
      if (enDemo) demarreDemo(); else majScen();
      majUI(true);
    }
    function faute(f) {
      if (!scen || scen.fini || scen.fautes.some((x) => x.texte === f.texte)) return;
      scen.fautes.push(f);
    }
    function avanceScen() {
      if (!scen || scen.fini) return;
      const s = etats[scen.M.id], i = etapeCourante(scen.def, scen.i, s, env), bouge = i !== scen.i;
      scen.i = i;
      if (scen.i >= scen.def.etapes.length) {
        const g2 = scen.fautes.filter((f) => f.g === 2).length, g1 = scen.fautes.filter((f) => f.g === 1).length, g0 = scen.fautes.filter((f) => !f.g).length;
        const score = Math.max(0, 100 - 25 * g2 - 10 * g1 - 3 * g0);
        scen.fini = true; scen.reste = scen.def.reste?.(s, env); scen.resultat = { score, fautes: scen.fautes, demo: scen.demo };
        if (!scen.demo) { scores[scen.def.id] = Math.max(score, scores[scen.def.id] ?? 0); try { localStorage.setItem(CLE_SCORES, JSON.stringify(scores)); } catch { /* stockage refusé */ } }
        scen.def.fin?.(s); arreteDemo(); cacheDoigt();
        ctx.toast(`Scénario terminé : ${score} / 100`, 3000);
        majScen(); return;
      }
      if (bouge) { scen.suite = []; majScen(); }
    }

    // ---------------------------------------------------------------- actions
    function action(id, parDemo) {
      const M = courant, s = etats[M.id];
      if (!parDemo && demo) arreteDemo('Vous reprenez les commandes.');
      const etape = scen && !scen.fini && scen.M === M ? scen.def.etapes[scen.i] : null;
      // nom du geste avant de le faire : après, « Poser mon cadenas » est devenu « Retirer mon cadenas »
      const bc = boutons.get(id)?.c, geste = fr(val(bc?.geste || bc?.libelle, s) || id);
      const juge = scen && !scen.fini && scen.M === M;
      const interdit = juge && scen.def.interdit?.find((x) => x.cmd === id && x.si(s)); // vu avant le geste
      const r = M.agir(s, id, env) || {};
      if (interdit) ctx.toast(`⚠ ${fr(interdit.texte)}`, 5200); // à la place du refus de la machine : « laissez refroidir » apprenait à attendre
      else if (r.refus) ctx.toast(fr(r.refus), 3600);
      else if (r.msg) ctx.toast(fr(r.msg), 2600);
      if (juge) {
        // un seul geste, une seule faute : le geste interdit passe avant ce que la machine lui reproche
        if (interdit) faute({ g: interdit.g, texte: interdit.texte }); else if (r.faute) faute(r.faute);
        // un geste qui change la machine hors de l'ordre de la procédure : remarque (sans danger direct) ; pendant une attente
        // aussi, sauf ce que l'étape permet (arrêter un compresseur qui chauffe) et l'arrêt d'urgence, jamais compté. Ni un
        // geste sans effet (« Déjà arrêté »), ni celui qu'un message vient de demander (« Arrêt d'urgence enfoncé : tirez-le »)
        const demande = scen.demandes.delete(id);
        const horsOrdre = !r.refus && !r.rien && !demande && !interdit && etape && etape.cmd !== id && !id.startsWith('v_') && id !== 'signaler' && !r.faute
          && !(etape.attente && (id === 'urgence' || etape.permis?.includes(id)));
        if (!interdit) for (const c of r.demande || []) scen.demandes.add(c);
        scen.suite = r.refus ? (interdit ? [] : [...(r.demande || [])]) : scen.suite.filter((c) => c !== id);
        if (horsOrdre) faute({ g: 0, texte: `Hors de l'ordre : « ${geste} » ${etape.attente ? 'pendant' : 'avant'} « ${etape.titre} ».` });
        if (r.refus || r.faute || interdit || horsOrdre) scen.montre = scen.i; // après une erreur, le bon bouton s'entoure
      }
      if (r.faute && !parDemo && !interdit) ctx.toast(`⚠ ${fr(r.faute.texte)}`, 4600);
      majUI(true); avanceScen();
    }

    // ---------------------------------------------------------------- démonstration (le site prend les commandes)
    function demarreDemo() { if (!scen) return; demo = { t: 0, etape: -1 }; scen.demo = true; majScen(); }
    function arreteDemo(msg) {
      if (!demo) return;
      demo = null; accel = 1; cacheDoigt();
      if (msg) ctx.toast(msg, 2200);
      if (scen && !scen.fini) majScen();
    }
    function cacheDoigt() { doigt.hidden = true; bulle.hidden = true; }
    function montre(cible, titre, texte) {
      const r = cible.getBoundingClientRect();
      if (!r.width) { cacheDoigt(); return; }
      cible.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      const x = r.left + r.width * 0.5, y = r.top + r.height * 0.6;
      doigt.hidden = false; doigt.style.transform = `translate(${x - 6}px, ${y}px)`;
      bulle.hidden = false; bulle.replaceChildren(el('b', '', titre)); if (texte) bulle.appendChild(el('span', '', texte));
      const bw = Math.min(300, innerWidth - 20), bh = bulle.offsetHeight || 60;
      const bx = Math.max(10, Math.min(innerWidth - bw - 10, x - bw / 2));
      let by = r.top - bh - 12;
      if (by < 10) by = r.bottom + 46;
      bulle.style.width = `${bw}px`; bulle.style.transform = `translate(${bx}px, ${by}px)`;
    }
    function pasDemo(dt) {
      if (!demo || !scen || scen.fini) return;
      if (!ctx.ui.sidePanel.isOpen || ctx.ui.sidePanel.owner !== ID) { cacheDoigt(); return; }
      let M = scen.M, e = scen.def.etapes[scen.i];
      // étape qui attend une autre machine (le R-55 pour le surcompresseur) : la démonstration la prépare d'abord
      if (e?.equipement && !e.fait(etats[M.id], env)) {
        const N = parId[e.equipement], sN = etats[N.id];
        const S = N.scenarios.find((x) => x.id.endsWith('-demarrer'));
        // déjà en marche : on ne refait pas les vérifications (elles se font cadenassé, la démonstration y restait bloquée) ;
        // il reste la purge à refermer, la pression à attendre et la sortie à ouvrir
        const enMarche = sN.moteur !== 'arret', iDem = S.etapes.findIndex((x) => x.cmd === 'demarrer');
        const purge = enMarche && sN.purge > 0.5 ? S.etapes.find((x) => x.titre === 'Refermer la purge') : null;
        const sous = purge || S.etapes.find((x, i) => (!enMarche || i >= iDem) && !x.fait(sN, env));
        if (sous) {
          M = N; e = sous;
          if (!demo.sous) {
            demo.sous = true; if (!enMarche) sN.verifs = {};
            ctx.toast(`Démonstration : on ${enMarche ? 'prépare' : 'démarre'} d'abord le ${N.nom}.`, 3000);
          }
        }
      } else if (demo.sous) { demo.sous = false; }
      if (!e) return;
      if (courant !== M) choisit(M);
      const k = `${M.id}:${scen.i}:${e.titre}`;
      if (demo.etape !== k) { demo.etape = k; demo.t = 0; montrePiece(e.attente ? 'attente' : e.cmd); }
      demo.t += dt;
      if (e.attente) {
        accel = 4; // l'attente passe plus vite pendant la démonstration
        montre(racine.querySelector('.simulation-cadran') || racine, fr(e.titre), fr(e.pourquoi || 'La machine travaille : on surveille les cadrans.'));
        return;
      }
      accel = 1;
      const u = boutons.get(e.cmd); if (!u) return;
      montre(u.b, fr(e.titre), fr(e.pourquoi || ''));
      if (demo.t > 2.4) {
        demo.t = -1.2;
        u.b.classList.add('appui'); setTimeout(() => u.b.classList.remove('appui'), 300);
        action(e.cmd, true);
      }
    }

    // ---------------------------------------------------------------- boucle (simulation continue)
    let boucle = false, tPrec = 0, tUI = 0;
    function demarreBoucle() {
      if (boucle) return;
      boucle = true; tPrec = performance.now();
      const tour = (t) => {
        const dt = Math.min(0.1, (t - tPrec) / 1000); tPrec = t;
        majEnv(env, etats, { r55: true, booster: true, demandeHP });
        const n = accel > 1 ? 4 : 1, h = (dt * accel) / n;
        for (let i = 0; i < n; i++) for (const M of MACHINES) M.pas(etats[M.id], h, env);
        if (ctx.ui.sidePanel.owner === ID) {
          pasDemo(dt);
          if ((tUI += dt) > 0.1) { tUI = 0; majUI(false); avanceScen(); }
        }
        requestAnimationFrame(tour);
      };
      requestAnimationFrame(tour);
    }
  },
};
