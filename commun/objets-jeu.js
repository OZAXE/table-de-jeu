// Les objets de la Grande Soirée qui se jouent PENDANT un jeu : l'onglet sur le bord
// gauche, la fiche de l'objet, le choix d'un joueur, et ce que l'objet apprend en secret.
//
// Chargé par commun/grande-soiree.js, qui passe chaque message « gs_… » (ecouter).
// Le serveur tient la poche et applique l'objet (jeux/objets.py). Une page de jeu peut
// poser window.objetPossible = (id) => vrai si c'est le bon moment ; sinon, l'onglet
// reste actif et le serveur refuse avec une phrase.
(function () {
  if (window.ObjetsJeu) return;
  const STYLE = `
    :host { --noir: #161413; --papier: #fffaf0; --rose: #ff9fc6; --doux: #d8cfc4;
      --titre: 'League Gothic', 'Arial Narrow', Impact, sans-serif; --texte: 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    button { font: 400 27px/1 var(--titre); color: inherit; border: 0; border-radius: 0; cursor: pointer; touch-action: manipulation; }
    button:disabled { opacity: 0.45; cursor: default; }
    .onglet { position: fixed; left: 0; top: calc(42% - 104px); z-index: 99984; width: 46px; height: 46px; display: grid; place-items: center;
      background: var(--doux); color: var(--noir); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4); }
    .onglet.pret { background: var(--rose); animation: bat 0.8s ease-in-out 3; }
    .onglet svg { width: 26px; height: 26px; fill: currentColor; }
    .voile { position: fixed; inset: 0; z-index: 99986; display: flex; align-items: flex-end; justify-content: center; background: rgba(10, 9, 9, 0.6); }
    .fiche { width: 100%; max-width: 560px; max-height: 90%; overflow-y: auto; background: var(--papier); color: var(--noir);
      padding: 18px 14px calc(14px + env(safe-area-inset-bottom)); font: 700 19px/1.3 var(--texte); }
    h2 { font: 400 40px/1 var(--titre); }
    p { margin: 6px 0 12px; }
    .liste { display: grid; gap: 6px; }
    .liste button { width: 100%; min-height: 56px; padding: 6px 14px 3px; background: var(--noir); color: var(--papier); overflow-wrap: anywhere; }
    .liste .fort { background: var(--rose); color: var(--noir); }
    .liste .fermer { background: var(--doux); color: var(--noir); }
    :focus-visible { outline: 3px solid var(--noir); outline-offset: -6px; }
    @keyframes bat { 50% { transform: translateX(5px); } }
    @media (prefers-reduced-motion: reduce) { .onglet.pret { animation: none; } }
  `;
  const PAQUET = 'M7.500 1.500a3.500 3.500 0 0 1 4.500 2 3.500 3.500 0 0 1 4.500-2c2.300.8 2.700 3 1.700 4.500H23v5H1V6h4.800c-1-1.500-.6-3.700 1.700-4.500zM2.500 12.500h8V23h-8zM13.500 12.500h8V23h-8z';

  let E = null;            // dernier état de la soirée
  let hote = null, racine = null;
  let fiche = null;        // { objet } ou { titre, texte }
  let envoye = null;       // l'objet parti au serveur, tant qu'il n'a pas répondu
  let ouverteA = 0;

  function el(balise, attrs, ...enfants) {
    const e = document.createElement(balise);
    if (balise === 'button') e.type = 'button';
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'onclick') e.addEventListener('click', v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    });
    e.append(...enfants.filter((x) => x != null && x !== false));
    return e;
  }
  // Les objets de ma poche qui servent dans ce jeu, si je n'en ai pas déjà joué un.
  function jouables() {
    if (!E || E.phase !== 'jeu' || !E.moi) return [];
    return (E.moi.objets || []).filter((o) => o.jeu && o.possible);
  }
  function bonMoment(o) {
    try { return typeof window.objetPossible !== 'function' || !!window.objetPossible(o.id); } catch (e) { return true; }
  }

  let peint = '';
  function dessiner(force) {
    const objets = jouables();
    if (fiche && fiche.objet && !objets.some((o) => o.id === fiche.objet.id)) fiche = null;
    const visible = !document.documentElement.classList.contains('gs-ouverte') && (objets.length > 0 || !!fiche);
    if (!visible) {
      if (hote) hote.remove();
      hote = racine = null;
      peint = '';
      return;
    }
    const prets = objets.filter(bonMoment);
    // Redessiné seulement si quelque chose change : le bouton ne bouge pas sous le doigt.
    const signature = JSON.stringify([objets, prets.map((o) => o.id), fiche, envoye]);
    if (!force && signature === peint) return;
    peint = signature;
    if (!hote) {
      hote = document.createElement('div');
      hote.id = 'objets-jeu';
      racine = hote.attachShadow({ mode: 'open' });
      document.body.appendChild(hote);
    }
    racine.replaceChildren(el('style', {}, STYLE), ...(objets.length ? [onglet(objets, prets)] : []), ...(fiche ? [dessinerFiche(prets)] : []));
  }
  function onglet(objets, prets) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    c.setAttribute('d', PAQUET);
    s.appendChild(c);
    return el('button', { class: 'onglet' + (prets.length ? ' pret' : ''), 'aria-label': 'Mon objet : ' + objets.map((o) => o.titre).join(', '),
      onclick: () => ouvrir({ objet: prets[0] || objets[0] }) }, s);
  }
  function ouvrir(f) { fiche = f; ouverteA = Date.now(); dessiner(); }
  function fermer() { fiche = null; dessiner(); }

  function dessinerFiche(prets) {
    const o = fiche.objet;
    const liste = el('div', { class: 'liste' });
    if (o) {
      const pret = prets.some((x) => x.id === o.id) && !envoye;
      if (o.cible) {
        const autres = (E.joueurs || []).filter((j) => j.present !== false && (o.soi || j.nom !== E.moi.nom));
        autres.forEach((j) => liste.append(el('button', { disabled: !pret, onclick: () => envoyer(o, j.nom) }, j.nom === E.moi.nom ? 'Moi' : j.nom)));
      } else liste.append(el('button', { class: 'fort', disabled: !pret, onclick: () => envoyer(o) }, pret || envoye ? 'Utiliser' : 'Pas maintenant'));
      // Deux objets pour le même jeu : on passe de l'un à l'autre.
      jouables().filter((x) => x.id !== o.id).forEach((x) => liste.append(el('button', { class: 'fermer', onclick: () => ouvrir({ objet: x }) }, 'Voir : ' + x.titre)));
    }
    liste.append(el('button', { class: 'fermer', onclick: fermer }, o ? 'Garder pour plus tard' : 'Compris'));
    const boite = el('div', { class: 'fiche', role: 'dialog', 'aria-label': o ? o.titre : fiche.titre },
      el('h2', {}, o ? o.titre : fiche.titre), el('p', {}, o ? o.texte : fiche.texte), liste);
    const voile = el('div', { class: 'voile', onclick: (e) => { if (e.target === voile) fermer(); } }, boite);
    // Double appui sur l'onglet : le second jouerait l'objet sans avoir lu la fiche.
    voile.addEventListener('click', (e) => { if (Date.now() - ouverteA < 350) e.stopPropagation(); }, true);
    return voile;
  }

  let sansReponse = null;
  function envoyer(o, cible) {
    if (envoye || !Soiree.envoyerTable) return;
    envoye = { id: o.id, titre: o.titre };
    Soiree.envoyerTable(cible === undefined ? { type: 'gs_objet', objet: o.id } : { type: 'gs_objet', objet: o.id, cible });
    // Connexion coupée à cet instant : on peut réessayer.
    clearTimeout(sansReponse);
    sansReponse = setTimeout(() => { envoye = null; dessiner(); }, 5000);
    dessiner();
  }

  function recevoir(msg) {
    if (msg.type === 'gs_etat') {
      E = msg.phase === 'fermee' ? null : msg;
      if (!E || E.phase !== 'jeu') { fiche = null; envoye = null; }
      // Servi : il a quitté la poche.
      if (envoye && !jouables().some((o) => o.id === envoye.id)) envoye = null;
    } else if (msg.type === 'gs_objet_effet') {
      ouvrir({ titre: envoye ? envoye.titre : 'Ton objet', texte: msg.texte });
    } else if (msg.type === 'gs_refus' && envoye) {
      const titre = envoye.titre;
      envoye = null;
      ouvrir({ titre, texte: msg.message });
    }
    dessiner();
  }

  // Le bon moment dépend de la partie, que seule la page connaît : on lui redemande souvent.
  setInterval(() => { if (E && E.phase === 'jeu') dessiner(); }, 300);
  window.ObjetsJeu = { recevoir };
  GrandeSoiree.ecouter(recevoir);
})();
