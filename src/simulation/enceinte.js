// Sortie et entrée de l'enceinte de la foreuse par la porte de la clôture (porte-cloture.js) : trajet de l'aide-foreur,
// battant et verrou d'interverrouillage, mains sur la poignée et sur le bouton du verrou.
//
// Consigne de la place de forage : « aucune fonction hydraulique n'est fonctionnelle lorsque la porte est ouverte ».
// Pour qu'une fonction hydraulique marche (rotation, avance, treuil, mandrin, tête), tout le monde est sorti de
// l'enceinte, la porte est fermée et son verrou engagé (voyant vert). Avant chaque fonction hydraulique, si
// l'aide-foreur est encore dans l'enceinte, le foreur lui fait signe de sortir ; l'aide-foreur sort, ferme la porte et
// pousse le verrou ; le voyant passe au vert, puis seulement la fonction démarre. Pour revenir dans l'enceinte (tout
// est arrêté), il tire le verrou (voyant rouge : plus rien ne peut marcher) et ouvre la porte.
//
// Le battant s'ouvre vers l'extérieur ; ouvert, il est le long de la galerie (pentures vers x −3,0, côté loquet vers
// −4,0), sa face extérieure (poignée, bouton du verrou) tournée vers la console. Pour le fermer de l'extérieur,
// l'aide-foreur passe le bout du battant, se place devant sa face extérieure et le pousse en marchant avec lui, la
// main gauche sur la poignée ; porte fermée, il est devant elle, face à l'enceinte, et pousse le verrou de la main
// droite. Pour entrer, il fait l'inverse.
//
// Repère : celui du décor (= monde de la simulation), comme porte-cloture.js. Durées et vitesse de marche : valeurs
// non validées (pas de référence).
import * as THREE from 'three';

const V_MARCHE = 0.9; // m/s, valeur non validée
const ACCEL = 1.8; // m/s² pour prendre ou perdre la vitesse de marche, valeur non validée
// Départ et arrêt plus progressifs, aux mêmes instants : la durée de chaque marche reste celle que donne ACCEL (les
// instants du cycle n'en changent pas), mais la vitesse y monte et y redescend à ACCEL_PAS seulement, en douceur au
// début (l'accélération croît pendant DOUX s), sur un peu plus d'un pas ; la vitesse de
// croisière monte d'autant (0,95 m/s environ au lieu de 0,9). Valeurs non validées.
const ACCEL_PAS = 0.95, DOUX = 0.4;
// Virages : il ralentit selon le rayon r du chemin (m), d'autant plus qu'il est serré : V_MARCHE × tanh(r / R_VIRAGE), soit
// 0,63 m/s à 0,4 m et 0,45 à 0,25 (relevé sur 40 marches captées qui tournent, archive CMU : 0,51 m/s à 0,3-0,4 m, 0,65 à
// 0,5-0,7, 0,78 en ligne droite). Avant, il tournait autour du battant à 1 m/s et 240°/s, comme sur un rail. Rayon pris sur
// ± COURBE m du chemin ; cap lissé sur ± LISSE_CAP m (le chemin change de courbure d'un coup à ses points). (COURBE, LISSE_CAP :
// valeurs non validées)
const R_VIRAGE = 0.46, COURBE = 0.15, LISSE_CAP = 0.25;
export const D_SIGNE = 3.0; // signe du foreur et réponse de l'aide-foreur (s), valeur non validée
const D_BATTANT = 2.4; // fermer ou ouvrir le battant (s), valeur non validée
const D_VERROU = 0.7; // pousser ou tirer le verrou (s), valeur non validée
const D_TOUR = 0.8; // se tourner sur place (s), valeur non validée
const D_MAINS = 0.6; // une main qui arrive sur la poignée ou le bouton, ou qui les lâche (s)
// Gestes faits pendant un temps d'attente du bloc (sans changer sa durée) : demi-tour vers la porte après le signe,
// main qui va à la poignée en fin de marche, main qui va au bouton du verrou, salut de la main (s), valeurs non validées
// (salut : la main monte en D_SALUT dès 0,5 s et redescend aussi lentement, en finissant pendant ses premiers pas ;
// lâcher la poignée en entrant : en D_LACHE, à partir de L_LACHE s avant la porte grande ouverte, quand le battant
// ne bouge presque plus : elle a lâché avant ses premiers pas, au lieu de traîner derrière lui)
const D_TOUR_SIGNE = 1.3, D_POIGNEE = 1.05, D_BOUTON = 1.0, D_SALUT = 1.55, D_LACHE = 1.3, L_LACHE = 0.4;
const T_SALUT = 0.5; // début du salut (s après le début du signe)
const AVANT = 0.5; // avant d'entrer, dehors, il approche déjà les mains de la poignée et du bouton du verrou (s)
// pas sur place par radian tourné (m) : un pas (demi-cycle de 1,15 m, personnage.js) pour 45° environ, chaque pied
// posé à sa place sans tourner au sol (le centre ne bouge pas : il tourne sur la plateforme sans en sortir) ; valeur
// non validée
const TOUR = 0.7;
// Place de l'aide-foreur qui pousse ou tire le battant : à R_ARC de l'axe des pentures le long du battant, à D_ARC
// devant sa face extérieure (la poignée est à 0,96 m de l'axe : il la tient de la main gauche, bras plié).
const R_ARC = 0.8, D_ARC = 0.5;
// Chemin entre la place devant le battant ouvert et la plateforme de l'opérateur (monde, x et z) : autour du bout du
// battant ouvert (à plus de 0,4 m du loquet), par le milieu de l'ouverture de la porte (z −0,85 à 0,13), puis le long
// du trajet des tubes (stm-1500.js, PASSAGE) jusqu'à côté de la plateforme.
const CHEMIN = [[-4.28, 0.62], [-4.5, 0.28], [-4.35, -0.12], [-3.7, -0.32], [-3.0, -0.31], [-1.7, -0.1], [-0.75, 0.37]];

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const borne = (k) => Math.max(0, Math.min(1, k));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // ramené entre −π et π

/**
 * porte : porteCloture(…) (ou null : porte absente, seule l'ouverture de la clôture compte) ; lent(x, z) : part de la
 * vitesse de marche à cet endroit (0 → 1 ; plus lent pour descendre ou monter la marche d'une plateforme) ; chemin :
 * points [x, z] entre la place devant le battant ouvert et le poste (par défaut CHEMIN, celui de la STM-1500).
 * Renvoie { Q0 (place de l'aide-foreur dehors, devant la porte fermée), CAP_DEHORS (face à l'enceinte), sortie(P, cap),
 * entree(P, cap), dehors(out), etat() }.
 */
export function creerEnceinte(porte, { lent = () => 1, chemin: CHEMIN_POSTE = CHEMIN } = {}) {
  const H = porte ? new THREE.Vector3(porte.axe.x, 0, porte.axe.z) : new THREE.Vector3(-3.01, 0, 0.2);
  const _d = new THREE.Vector3(), _n = new THREE.Vector3();
  const a = (o) => (-Math.PI / 2) * (1 - o); // rotation du battant depuis la pose ouverte (o : 0 fermée → 1 ouverte)
  const dir = (o, out) => out.set(-Math.cos(a(o)), 0, Math.sin(a(o))); // de l'axe vers le côté loquet
  const ext = (o, out) => out.set(Math.sin(a(o)), 0, Math.cos(a(o))); // normale de la face extérieure
  const place = (o, out) => out.copy(H).addScaledVector(dir(o, _d), R_ARC).addScaledVector(ext(o, _n), D_ARC);
  const capFace = (o) => a(o) + Math.PI; // face au battant (vers sa face extérieure)
  const Q0 = place(0, new THREE.Vector3()), Q1 = place(1, new THREE.Vector3());
  const L_ARC = Math.hypot(R_ARC, D_ARC) * (Math.PI / 2);
  const CAP_DEHORS = capFace(0); // devant la porte fermée, face à l'enceinte (+x)
  const _t = new THREE.Vector3();
  const capDe = (t) => Math.atan2(t.x, t.z);
  const proche = (c, ref) => ref + angle(c - ref); // c ramené au plus près de ref (pas de tour complet)

  /** Chemin de la place devant le battant ouvert (Q1) jusqu'au poste P dans l'enceinte. */
  function chemin(P) {
    const pts = [Q1.clone(), ...CHEMIN_POSTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), new THREE.Vector3(P.x, 0, P.z)];
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    return { c, L: c.getLength() };
  }
  /** Cap le long du chemin parcouru dans un sens (sens 1 : de Q1 au poste ; −1 : du poste à Q1), en fonction de
   *  l'avancement k (0 → 1) : table relevée d'avance, sans saut d'un tour (le chemin tourne de près de 180°) ;
   *  ref : le cap de départ est ramené près de ref. */
  function capsChemin(c, sens, ref) {
    const N = 120, tab = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const s = Math.min(0.999, Math.max(0.001, sens > 0 ? i / N : 1 - i / N));
      c.getTangentAt(s, _t).multiplyScalar(sens);
      const v = capDe(_t);
      tab[i] = i ? proche(v, tab[i - 1]) : proche(v, ref);
    }
    const n = Math.round((LISSE_CAP * N) / c.getLength()), brut = tab.slice();
    for (let i = 0; i <= N; i++) { // (fenêtre symétrique, plus étroite aux deux bouts : caps de départ et d'arrivée inchangés)
      const m = Math.min(n, i, N - i);
      let t = 0, w = 0;
      for (let j = -m; j <= m; j++) { const p = m + 1 - Math.abs(j); t += p * brut[i + j]; w += p; }
      tab[i] = t / w;
    }
    return (k) => { const x = borne(k) * N, i = Math.min(N - 1, Math.floor(x)); return tab[i] + (tab[i + 1] - tab[i]) * (x - i); };
  }
  /** Marche le long du chemin (sens 1 : de Q1 au poste ; −1 : du poste à Q1) : la vitesse monte et redescend (ACCEL)
   *  et baisse là où lent() le demande et dans les virages (R_VIRAGE). Renvoie { W (durée, s), k(u) : avancement (0 → 1) à u s du départ }. */
  function marcheChemin(c, L, sens) {
    const N = 240, ds = L / N, T = new Float64Array(N + 1), v0 = 0.08;
    const P = new THREE.Vector3();
    // vitesse permise à une distance s du départ (ou de l'arrivée) : accélération qui croît d'abord (pendant DOUX s),
    // puis constante
    const rampe = (s, a) => {
      const j = a / DOUX, s1 = (a * DOUX * DOUX) / 6, v1 = (a * DOUX) / 2;
      if (s < s1) { const t = Math.cbrt((6 * s) / j); return (j * t * t) / 2; }
      return Math.sqrt(v1 * v1 + 2 * a * (s - s1));
    };
    // vitesse permise en chaque point : lent() et rayon du virage
    const libre = new Float64Array(N + 1), t0 = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const u = sens > 0 ? i / N : 1 - i / N, u0 = Math.max(0, u - COURBE / L), u1 = Math.min(1, u + COURBE / L);
      c.getPointAt(u, P); c.getTangentAt(u0, t0); c.getTangentAt(u1, _t);
      const r = ((u1 - u0) * L) / Math.max(1e-4, t0.angleTo(_t));
      libre[i] = V_MARCHE * Math.min(lent(P.x, P.z), Math.tanh(r / R_VIRAGE));
    }
    // (il ralentit avant le virage et reprend sa vitesse après, avec la même accélération qu'au départ)
    const vites = (a) => {
      const v = new Float64Array(N + 1), am = a || ACCEL;
      for (let i = 0; i <= N; i++) {
        const s = i * ds;
        v[i] = Math.max(v0, Math.min(libre[i], a ? rampe(s, a) : Math.sqrt(2 * ACCEL * s + v0 * v0), a ? rampe(L - s, a) : Math.sqrt(2 * ACCEL * (L - s) + v0 * v0)));
        if (i) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * am * ds));
      }
      for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * am * ds));
      return v;
    };
    // durée de la marche avec ACCEL (instants du cycle), puis temps de passage avec ACCEL_PAS, ramenés à cette durée
    let W = 0, v = vites(0);
    for (let i = 1; i <= N; i++) W += (2 * ds) / (v[i - 1] + v[i]);
    v = vites(ACCEL_PAS);
    for (let i = 1; i <= N; i++) T[i] = T[i - 1] + (2 * ds) / (v[i - 1] + v[i]);
    for (let i = 1; i <= N; i++) T[i] *= W / T[N];
    return {
      W,
      k(u) {
        if (u <= 0) return 0;
        if (u >= W) return 1;
        let a = 0, b = N;
        while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; }
        return (a + (u - T[a]) / (T[b] - T[a])) / N;
      },
    };
  }

  // Mains : { point, axe } que la main tient (poignée : rond vertical ; bouton du verrou : dans l'axe du verrou)
  const prise = () => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() });
  function mains(o, verrou, out, wG, wD) {
    out.wG = wG; out.wD = wD;
    if (porte && wG > 0) { porte.poignee(o, verrou, out.gauche.point); out.gauche.axe.set(0, 1, 0); }
    if (porte && wD > 0) { porte.bouton(o, verrou, out.droite.point); dir(o, out.droite.axe); }
  }

  /** Pose de départ d'un état (out) : rien dans les mains, porte telle quelle. */
  function etat() {
    return { p: new THREE.Vector3(), cap: 0, d: 0, ouvre: 0, verrou: 0, gauche: prise(), droite: prise(), wG: 0, wD: 0, salut: 0, regard: null, phase: '' };
  }

  /**
   * Sortie : l'aide-foreur, au poste P (cap0), reçoit le signe du foreur, le salue de la main, sort, ferme la porte et
   * pousse le verrou. pose(u, out) : u, temps depuis le début du signe (s). duree : fin du bloc ; vert : instant où le
   * verrou s'engage (voyant vert) ; dTotal : pas faits (m).
   */
  function sortie(P, cap0) {
    const { c, L } = chemin(P);
    const capK = capsChemin(c, -1, cap0);
    const capA = capK(0); // départ du poste, vers la porte
    const capB = capK(1); // arrivée devant le battant ouvert
    const capC = proche(capFace(1), capB);
    const M = marcheChemin(c, L, -1), W = M.W;
    // il voit le signe (0,5 s), se tourne vers le foreur (et la porte), lève la main (compris), part
    const T = { tourne: 0.45, marche: Math.max(D_SIGNE, 0.45 + D_TOUR_SIGNE) };
    T.face = T.marche + W; T.pousse = T.face + D_TOUR; T.verrou = T.pousse + D_BATTANT;
    T.lache = T.verrou + D_VERROU; T.fin = T.lache + D_MAINS;
    const d1 = TOUR * Math.abs(capA - cap0), d2 = d1 + L, d3 = d2 + TOUR * Math.abs(capC - capB), d4 = d3 + L_ARC;
    // instant où le verrou entre dans la tête d'interverrouillage (verrou < 0,35, porte-cloture.js)
    let k0 = 0, k1 = 1;
    for (let i = 0; i < 30; i++) { const k = (k0 + k1) / 2; if (1 - lisse(k) < 0.35) k1 = k; else k0 = k; }
    const vert = T.verrou + k1 * D_VERROU;
    // main levée (0 → 1 → 0) : monte, puis redescend aussitôt, aussi lentement (elle finit de descendre en marchant)
    const salut = (u) => Math.min(lisse((u - T_SALUT) / D_SALUT), 1 - lisse((u - T_SALUT - D_SALUT) / D_SALUT));
    function pose(u, out) {
      out.salut = 0; out.regard = null; out.wG = out.wD = 0;
      if (u < T.marche) { // reçoit le signe, regarde le foreur, se tourne vers lui (et la porte), lève la main droite (compris)
        const k = lisse((u - T.tourne) / D_TOUR_SIGNE);
        out.p.copy(P); out.cap = cap0 + (capA - cap0) * k; out.d = d1 * k;
        out.ouvre = 1; out.verrou = 1;
        out.salut = salut(u);
        out.regard = u > 0.5 ? 'foreur' : null; out.phase = 'signe';
        return out;
      }
      if (u < T.face) { // marche jusqu'au battant ouvert, en passant son bout
        const k = M.k(u - T.marche);
        c.getPointAt(1 - k, out.p); out.p.y = 0;
        out.cap = capK(k);
        out.d = d1 + L * k; out.ouvre = 1; out.verrou = 1; out.phase = 'sort';
        out.salut = salut(u); // (la main finit de redescendre pendant les premiers pas)
        if (u > T.face - 1.2) out.regard = 'poignee';
        // en arrivant au battant, la main gauche va déjà vers la poignée
        if (u > T.face + D_MAINS - D_POIGNEE) mains(1, 1, out, lisse((u - T.face - D_MAINS + D_POIGNEE) / D_POIGNEE), 0);
        return out;
      }
      if (u < T.pousse) { // se tourne face au battant, la main gauche va à la poignée
        const k = lisse((u - T.face) / D_TOUR);
        out.p.copy(Q1); out.cap = capB + (capC - capB) * k; out.d = d2 + (d3 - d2) * k;
        out.ouvre = 1; out.verrou = 1; out.phase = 'ferme';
        mains(1, 1, out, lisse((u - T.face - D_MAINS + D_POIGNEE) / D_POIGNEE), 0);
        out.regard = 'poignee';
        return out;
      }
      if (u < T.verrou) { // pousse le battant en marchant avec lui ; la main droite va au bouton du verrou
        const k = lisse((u - T.pousse) / D_BATTANT), o = 1 - k;
        place(o, out.p); out.cap = capC + (capFace(o) - capFace(1)); out.d = d3 + (d4 - d3) * k;
        out.ouvre = o; out.verrou = 1; out.phase = 'ferme';
        mains(o, 1, out, 1, lisse((u - T.verrou + D_BOUTON) / D_BOUTON));
        out.regard = u > T.verrou - 0.5 ? 'bouton' : 'poignee';
        return out;
      }
      const k = lisse((u - T.verrou) / D_VERROU), v = 1 - k; // pousse le verrou, regarde le voyant, lâche
      place(0, out.p); out.cap = capC + (capFace(0) - capFace(1)); out.d = d4;
      out.ouvre = 0; out.verrou = v; out.phase = u < vert ? 'verrou' : 'vert';
      // la main gauche quitte la poignée pendant qu'il pousse le verrou, la droite lâche le bouton quand le verrou est
      // presque poussé (en 0,88 s au lieu de 0,6 : pas de doigts qui sautent ; le bloc finit au même instant)
      mains(0, v, out, 1 - lisse((u - T.verrou) / (D_VERROU + D_MAINS)), 1 - lisse((u - T.verrou - 0.6 * D_VERROU) / (0.4 * D_VERROU + D_MAINS)));
      out.regard = 'voyant';
      return out;
    }
    return { duree: T.fin, vert, signe: [0, T.marche], dTotal: d4, capFin: capC + (capFace(0) - capFace(1)), pose };
  }

  /**
   * Entrée : l'aide-foreur, dehors devant la porte fermée, tire le verrou (voyant rouge), ouvre la porte en reculant
   * avec le battant, passe son bout et va au poste P (cap1). pose(u, out) : u, temps depuis le début du bloc (s) ;
   * rouge : instant où le verrou sort de la tête d'interverrouillage.
   */
  function entree(P, cap1, cap0 = CAP_DEHORS) {
    const { c, L } = chemin(P);
    const capA = proche(capFace(0), cap0);
    const capB = capA + (capFace(1) - capFace(0)); // face au battant ouvert
    const capK = capsChemin(c, 1, capB);
    const capC = capK(0); // départ vers le bout du battant
    const capD = capK(1); // arrivée au poste
    const capE = proche(cap1, capD);
    const M = marcheChemin(c, L, 1), W = M.W;
    const T = { verrou: D_MAINS };
    T.tire = T.verrou + D_VERROU; T.tourne = T.tire + D_BATTANT; T.marche = T.tourne + D_TOUR; T.arrive = T.marche + W; T.fin = T.arrive + D_TOUR;
    const d1 = L_ARC, d2 = d1 + TOUR * Math.abs(capC - capB), d3 = d2 + L, d4 = d3 + TOUR * Math.abs(capE - capD);
    let k0 = 0, k1 = 1;
    for (let i = 0; i < 30; i++) { const k = (k0 + k1) / 2; if (lisse(k) > 0.35) k1 = k; else k0 = k; }
    const rouge = T.verrou + k1 * D_VERROU;
    function pose(u, out) {
      out.salut = 0; out.regard = null; out.wG = out.wD = 0;
      if (u < T.tire) { // les mains vont à la poignée et au bouton (depuis AVANT s : approche) ; tire le verrou
        const v = lisse((u - T.verrou) / D_VERROU);
        place(0, out.p); out.cap = capA; out.d = 0; out.ouvre = 0; out.verrou = v;
        out.phase = u < rouge ? 'deverrouille' : 'rouge';
        const w = lisse((u + AVANT) / (D_MAINS + AVANT));
        mains(0, v, out, w, w);
        out.regard = 'voyant';
        return out;
      }
      if (u < T.tourne) { // tire le battant en reculant avec lui ; la main droite lâche le bouton
        const k = lisse((u - T.tire) / D_BATTANT);
        place(k, out.p); out.cap = capA + (capFace(k) - capFace(0)); out.d = d1 * k;
        out.ouvre = k; out.verrou = 1; out.phase = 'ouvre';
        // la main gauche reste sur la poignée tant que le battant bouge (elle commence à lâcher quand il ne bouge
        // presque plus) ; la droite lâche le bouton
        mains(k, 1, out, 1 - lisse((u - T.tourne + L_LACHE) / D_LACHE), 1 - lisse((u - T.tire) / D_BOUTON));
        out.regard = 'poignee';
        return out;
      }
      if (u < T.marche) { // lâche la poignée (porte ouverte), se tourne vers le bout du battant
        const k = lisse((u - T.tourne) / D_TOUR);
        out.p.copy(Q1); out.cap = capB + (capC - capB) * k; out.d = d1 + (d2 - d1) * k;
        out.ouvre = 1; out.verrou = 1; out.phase = 'entre';
        mains(1, 1, out, 1 - lisse((u - T.tourne + L_LACHE) / D_LACHE), 0);
        return out;
      }
      if (u < T.arrive) { // marche jusqu'au poste
        const k = M.k(u - T.marche);
        c.getPointAt(k, out.p); out.p.y = 0;
        out.cap = capK(k);
        out.d = d2 + L * k; out.ouvre = 1; out.verrou = 1; out.phase = 'entre';
        if (u < T.tourne - L_LACHE + D_LACHE) mains(1, 1, out, 1 - lisse((u - T.tourne + L_LACHE) / D_LACHE), 0); // (finit de lâcher la poignée)
        return out;
      }
      const k = lisse((u - T.arrive) / D_TOUR); // se tourne vers son travail
      out.p.set(P.x, 0, P.z); out.cap = capD + (capE - capD) * k; out.d = d3 + (d4 - d3) * k;
      out.ouvre = 1; out.verrou = 1; out.phase = 'entre';
      return out;
    }
    return { duree: T.fin, rouge, dTotal: d4, capFin: capE, pose };
  }

  /** Dehors, porte fermée et verrouillée, u s avant une entrée (u < 0) : les mains approchent déjà de la poignée et
   *  du bouton du verrou (dans les AVANT dernières secondes), comme au début de l'entrée. Rien d'autre ne change. */
  function approche(u, out) {
    if (u <= -AVANT || u >= 0) return out;
    const w = lisse((u + AVANT) / (D_MAINS + AVANT));
    mains(0, 0, out, w, w);
    return out;
  }

  /** Dehors, devant la porte fermée et verrouillée, face à l'enceinte. */
  function dehors(out, cap = CAP_DEHORS) {
    out.p.copy(Q0); out.cap = cap; out.d = 0; out.ouvre = 0; out.verrou = 0;
    out.wG = out.wD = 0; out.salut = 0; out.regard = null; out.phase = 'dehors';
    return out;
  }

  return { Q0, CAP_DEHORS, sortie, entree, dehors, approche, etat };
}
