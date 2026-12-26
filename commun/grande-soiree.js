// La Grande Soirée : les écrans du mode qui enchaîne les jeux (lancement sur
// l'accueil, pause entre deux jeux, couronnement).
//
// Le serveur décide de tout (règles, prix, gains, temps). Il envoie son état complet
// à chaque changement (« gs_etat », voir recevoir) : l'écran se redessine à partir
// de lui, il n'y a donc aucun message à ne pas rater.
//
// Un seul calque plein écran, posé par-dessus la page de jeu, dans un « shadow root » :
// les thèmes des jeux imposent leur style à tous les boutons (da/affiche.css), il
// resterait sinon illisible. Script classique, exposé en window.GrandeSoiree.
(function () {
  if (window.GrandeSoiree) return;
  const ICI = (document.currentScript && document.currentScript.src) || location.href;
  const image = (jeu) => new URL('../icons/jeux/' + jeu + '-trame.webp', ICI).href;

  const STYLE = `
    :host { --noir: #161413; --papier: #fffaf0; --rouge: #ff5232; --jaune: #ffcf24; --bleu: #7db7f5; --rose: #ff9fc6; --plat: #38322f; --doux: #d8cfc4;
      --titre: 'League Gothic', 'Arial Narrow', Impact, sans-serif; --texte: 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif;
      --dechire: polygon(0 5px, 6% 9px, 13% 2px, 21% 7px, 29% 1px, 37% 6px, 45% 3px, 54% 9px, 62% 2px, 71% 7px, 79% 1px, 88% 6px, 95% 2px, 100% 7px,
        100% calc(100% - 4px), 93% calc(100% - 9px), 85% calc(100% - 2px), 76% calc(100% - 7px), 68% calc(100% - 1px), 59% calc(100% - 6px), 51% calc(100% - 10px),
        42% calc(100% - 3px), 34% calc(100% - 8px), 25% calc(100% - 1px), 16% calc(100% - 6px), 8% calc(100% - 2px), 0 calc(100% - 8px)); }
    :host(.fete) { --noir: #0f2238; --papier: #f7fbff; --rouge: #f4574a; --jaune: #f3c44d; --bleu: #a6d8f2; --rose: #6cc596; --plat: #24405f; --doux: #c9d9e8; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    [hidden] { display: none !important; }
    .tout { position: absolute; inset: 0; background: var(--noir); }
    .fond { position: fixed; inset: 0; display: flex; flex-direction: column; background: var(--noir); color: var(--papier);
      font: 700 18px/1.3 var(--texte); touch-action: manipulation; }
    button { font: 400 26px/1 var(--titre); color: inherit; background: none; border: 0; border-radius: 0; cursor: pointer; min-height: 52px; padding: 5px 14px 2px; touch-action: manipulation; }
    button:active { transform: translateY(2px); }
    button:disabled { opacity: 0.42; cursor: default; transform: none; }
    :focus-visible { outline: 3px solid var(--papier); outline-offset: 2px; }
    svg { width: 0.86em; height: 0.86em; vertical-align: -0.06em; fill: currentColor; }
    h1, h2 { font: 400 44px/0.95 var(--titre); }
    h2 { font-size: 34px; }

    /* La table des potes (da/table-soiree.js), derrière l'écran : la page glisse par-dessus. */
    .avec-table .fond { background: none; }
    .avec-table .haut { background: linear-gradient(rgba(12, 10, 14, 0.82), rgba(12, 10, 14, 0.5) 70%, transparent); }
    .avec-table .corps { padding-left: 0; padding-right: 0; }
    .avec-table .corps > .large { margin-top: var(--table); padding: 8px 10px 12px; background: var(--noir); min-height: calc(100% - var(--table)); }
    .avec-table .bas { background: var(--noir); }
    .avec-table .suspense { align-content: end; padding: 40px 16px 26px; background: linear-gradient(transparent 38%, rgba(12, 10, 14, 0.86) 58%, var(--noir) 74%); }
    .avec-table .suivant { display: block; }
    .avec-table .suivant div { display: flex; align-items: baseline; gap: 10px; }
    .avec-table .suivant h2 { font-size: 28px; }
    .avec-table .suivant + .pose { margin-top: 4px; }
    .avec-table .suivant img { display: none; }

    /* Ma bourse et le temps, toujours en haut */
    .haut { display: flex; align-items: center; gap: 16px; padding: max(8px, env(safe-area-inset-top)) 14px 6px; font: 400 34px/1 var(--titre); }
    .haut .temps { margin-left: auto; font-variant-numeric: tabular-nums; }
    .haut .temps.presse { background: var(--rouge); color: var(--noir); padding: 5px 9px 2px; }
    .haut .avoir { display: flex; align-items: baseline; gap: 6px; }
    .haut .avoir.etoiles { color: var(--jaune); }
    .haut button { min-height: 44px; min-width: 44px; padding: 0; font-size: 26px; }
    .corps { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 4px 10px 12px; }
    .large { max-width: 560px; margin: 0 auto; }
    .bas { padding: 8px 10px calc(10px + env(safe-area-inset-bottom)); display: flex; gap: 8px; }
    .bas .large { width: 100%; display: grid; gap: 6px; }
    .bas p { text-align: center; color: var(--doux); font-size: 16px; }
    .principal { width: 100%; min-height: 62px; background: var(--papier); color: var(--noir); font-size: 32px; }
    .principal.fait { background: var(--plat); color: var(--papier); }
    .lien { min-height: 44px; font: 700 17px/1.2 var(--texte); text-decoration: underline; text-underline-offset: 3px; color: var(--papier); }

    .feuille { --c: var(--papier); position: relative; background: var(--c); color: var(--noir); padding: 18px 14px; margin-bottom: 4px; clip-path: var(--dechire); }
    .feuille :focus-visible, .choix :focus-visible { outline-color: var(--noir); outline-offset: -6px; }
    .feuille p + p { margin-top: 6px; }
    .jaune { --c: var(--jaune); } .rouge { --c: var(--rouge); } .bleu { --c: var(--bleu); } .rose { --c: var(--rose); }

    /* Podium */
    .place { display: flex; align-items: flex-end; gap: 12px; }
    .place .rang { font: 400 112px/0.8 var(--titre); padding-top: 14px; }
    .place .rang sup { font-size: 0.4em; vertical-align: 1.1em; }
    .place .quoi { font-size: 19px; padding-bottom: 4px; }
    .place .quoi b { display: block; font: 400 42px/1 var(--titre); }
    .bilan { margin-top: 12px; border-top: 3px solid var(--noir); }
    .bilan li { list-style: none; display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-bottom: 3px solid var(--noir); }
    .bilan b { font: 400 25px/1 var(--titre); white-space: nowrap; }
    .rangs { list-style: none; }
    .rangs li { display: grid; grid-template-columns: 30px 1fr auto auto; align-items: center; gap: 10px; padding: 9px 10px 7px; border-bottom: 2px solid var(--plat); font: 400 26px/1 var(--titre); }
    .rangs li.moi { background: var(--papier); color: var(--noir); }
    .rangs .qui { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 2px 0; }
    .rangs small { font: 700 15px/1.2 var(--texte); display: block; white-space: normal; }
    .rangs .et { color: var(--jaune); min-width: 46px; text-align: right; }
    .rangs li.moi .et { color: inherit; }
    .rangs .pc { min-width: 52px; text-align: right; }
    .sous-titre { padding: 12px 4px 6px; font: 400 28px/1 var(--titre); }

    /* Mise */
    .suivant { display: grid; grid-template-columns: 104px 1fr; gap: 12px; align-items: center; }
    .suivant img { width: 104px; height: 78px; object-fit: cover; display: block; background: var(--c); }
    .suivant span { font-size: 16px; }
    .paris { display: grid; gap: 5px; margin-top: 12px; }
    .paris button { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 54px; border: 3px solid var(--noir); font-size: 28px; text-align: left; }
    .paris button[aria-pressed="true"] { background: var(--noir); color: var(--papier); }
    .combien { display: grid; grid-template-columns: 62px 1fr 62px; align-items: center; margin-top: 8px; text-align: center; }
    .combien button { min-height: 60px; font-size: 42px; background: var(--noir); color: var(--papier); padding: 0; }
    .combien b { font: 400 50px/1 var(--titre); padding-top: 4px; }
    .combien small { display: block; font: 700 15px/1.1 var(--texte); }
    .gain { margin-top: 6px; text-align: center; }
    .principal.miser { background: var(--jaune); }
    .pose { font: 400 34px/1.05 var(--titre); margin-top: 12px; }
    .lien.album { display: grid; place-items: center; }
    .feuille .lien { color: var(--noir); padding: 0; }
    .secret, .boire { margin-top: 10px; padding: 8px 10px; background: var(--noir); color: var(--papier); }
    .boire { font: 400 28px/1 var(--titre); padding-bottom: 6px; }

    .boire.etoile { color: var(--jaune); }
    .coups { display: grid; gap: 6px; margin-top: 12px; }
    .coups button { width: 100%; min-height: 62px; padding: 9px 12px 7px; text-align: left; background: var(--noir); color: var(--papier); font-size: 28px; }
    .coups small { display: block; margin-top: 2px; font: 700 16px/1.2 var(--texte); }
    .coups button:has(.voix) { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .coups button[aria-pressed="true"] { background: var(--papier); color: var(--noir); box-shadow: inset 0 0 0 3px var(--noir); }
    .bleu .coups button:disabled { opacity: 1; }
    .tuiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
    .tuiles button { --c: var(--jaune); background: var(--c); color: var(--noir); min-height: 88px; padding: 14px 6px 12px; clip-path: var(--dechire); font-size: 28px; }
    .tuiles small { display: block; margin-top: 3px; font: 700 15px/1.15 var(--texte); }
    .tuiles .bleu { --c: var(--bleu); } .tuiles .rose { --c: var(--rose); }
    .nouvelles { padding: 8px 4px 0; color: var(--doux); font-size: 16px; }
    .evenement { text-align: center; }
    .evenement h2 { font-size: 40px; }

    /* Feuille de choix qui monte du bas */
    .voile { position: absolute; inset: 0; z-index: 2; display: flex; align-items: flex-end; justify-content: center; background: rgba(10, 9, 9, 0.82); }
    .choix { width: 100%; max-width: 560px; max-height: 90%; overflow-y: auto; background: var(--papier); color: var(--noir); padding: 18px 14px calc(14px + env(safe-area-inset-bottom)); }
    .choix p { margin: 5px 0 10px; }
    .choix .liste { display: grid; gap: 6px; }
    .choix .liste button { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-height: 58px; text-align: left; background: var(--noir); color: var(--papier); font-size: 27px; }
    .choix .liste button.fort { background: var(--rouge); color: var(--noir); }
    .choix .liste button[aria-pressed="true"] { background: var(--jaune); color: var(--noir); }
    .choix .liste small { display: block; margin-top: 2px; font: 700 16px/1.2 var(--texte); }
    .choix .liste .droite { white-space: nowrap; font-size: 23px; }
    .choix .partie { margin: 10px 0 0; }
    .choix .fermer { width: 100%; margin-top: 8px; background: var(--doux); color: var(--noir); }
    .avis { position: absolute; left: 10px; right: 10px; top: calc(max(8px, env(safe-area-inset-top)) + 48px); z-index: 3; max-width: 540px; margin: 0 auto; font: 700 18px/1.3 var(--texte);
      background: var(--papier); color: var(--noir); padding: 12px 14px; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.6); }
    .avis.jaune { background: var(--jaune); } .avis.rose { background: var(--rose); } .avis.rouge { background: var(--rouge); }

    /* Lancement */
    .grille { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 10px; }
    .grille button, .niveaux button { border: 3px solid var(--noir); min-height: 64px; }
    .grille button { font-size: 34px; padding: 6px 4px 4px; }
    .grille button[aria-pressed="true"], .niveaux button[aria-pressed="true"] { background: var(--noir); color: var(--papier); }
    .grille small, .niveaux small { display: block; font: 700 15px/1.2 var(--texte); }
    .niveaux { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 10px; }
    .niveaux button { text-align: left; padding: 8px 10px 6px; font-size: 28px; }
    .programme { list-style: none; counter-reset: n; margin-top: 8px; border-top: 3px solid var(--noir); }
    .programme li { counter-increment: n; display: flex; align-items: center; gap: 8px; min-height: 52px; border-bottom: 3px solid var(--noir); font: 400 27px/1 var(--titre); }
    .programme li::before { content: counter(n); width: 20px; }
    .programme li.passe { opacity: 0.55; }
    .programme .nom { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 8px; padding: 0; font-size: 27px; text-align: left; align-items: center; }
    .programme small { display: block; font: 700 15px/1.2 var(--texte); }
    .programme .fin { margin-left: auto; font: 700 16px/1 var(--texte); text-decoration: underline; text-underline-offset: 3px; }
    .qr { display: block; width: 168px; height: 168px; margin: 12px auto 4px; }

    /* Couronnement */
    .sacre { text-align: center; padding: 34px 14px 30px; background: radial-gradient(circle, rgba(22, 20, 19, 0.2) 0 2.4px, transparent 2.8px) 0 0 / 12px 12px, var(--c); }
    .sacre .couronne { font-size: 78px; line-height: 1; }
    .sacre h1 { font-size: clamp(76px, 25vw, 132px); line-height: 0.86; overflow-wrap: anywhere; padding-top: 10px; }
    .sacre .total { font: 400 40px/1 var(--titre); margin-top: 10px; }
    .suspense { height: 100%; display: grid; place-content: center; text-align: center; gap: 14px; }
    .suspense h1 { font-size: clamp(56px, 18vw, 96px); }
    .suspense { padding: 0 16px; }
    .suspense h1.moyen { font-size: clamp(44px, 14vw, 76px); }
    .grande-etoile { color: var(--jaune); font-size: 120px; line-height: 0.9; }
    .suspense p { font-size: 21px; }
    .sacre h1.plusieurs { font-size: clamp(48px, 15vw, 84px); }
    .bonus { display: flex; align-items: center; gap: 14px; }
    .bonus > svg { width: 46px; height: 46px; flex: none; }
    .decompte { min-height: 110px; font: 400 120px/1 var(--titre); color: var(--jaune); font-variant-numeric: tabular-nums; }
    .arrive { animation: gs-arrive 0.45s cubic-bezier(.2, 1.4, .4, 1) both; }
    @keyframes gs-arrive { from { opacity: 0; transform: scale(1.5) rotate(-3deg); } to { opacity: 1; transform: none; } }
    @media (max-height: 460px) and (orientation: landscape) { .corps > .large { max-width: none; columns: 2; column-gap: 8px; } .feuille, .tuiles { break-inside: avoid; } }
    @media (prefers-reduced-motion: reduce) { .arrive { animation: none; } }
  `;

  // --- Petits outils ---
  function el(balise, attrs, ...enfants) {
    const e = document.createElement(balise);
    if (balise === 'button') e.type = 'button';
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'onclick') e.addEventListener('click', v);
      else if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    e.append(...enfants.flat(5).filter((x) => x != null && x !== false && x !== ''));
    return e;
  }
  function dessin(chemin) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', chemin);
    p.setAttribute('fill-rule', 'evenodd');
    s.appendChild(p);
    return s;
  }
  const etoile = () => dessin('M12 1l3.2 7.3 7.8.8-5.9 5.2 1.8 7.7L12 18l-6.9 4 1.8-7.7L1 9.100l7.800-.8z');
  // Une pièce : un disque percé d'une fente, lisible sans couleur et sur tous les téléphones (l'emoji pièce manque aux anciens).
  const piece = () => dessin('M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM10.300 6h3.400v12h-3.400z');
  const pluriel = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');
  const pieces = (n) => pluriel(n, 'pièce');
  const signe = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const rang = (n) => el('span', { class: 'rang' }, String(n), el('sup', {}, n === 1 ? 'er' : 'e'));
  const egal = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

  // --- Le calque ---
  let hote = null, racine = null, fond = null, tout = null;
  function poserCalque() {
    if (hote) return;
    hote = document.createElement('div');
    hote.id = 'grande-soiree';
    // Sous l'écran de résultat d'un jeu et les alertes de l'Enquête : ils passent devant, puis s'en vont.
    hote.style.cssText = 'position:fixed;inset:0;z-index:99985';
    racine = hote.attachShadow({ mode: 'open' });
    fond = el('div', { class: 'fond', role: 'dialog', 'aria-label': 'Grande Soirée' });
    tout = el('div', { class: 'tout' }, fond);
    racine.append(el('style', {}, STYLE), tout);
    document.body.appendChild(hote);
    habiller();
    // Un état arrive dès que quelqu'un est prêt. Redessiner entre l'appui et le relâchement ferait
    // disparaître le bouton sous le doigt : on attend la fin du geste.
    fond.addEventListener('pointerdown', () => { doigt = true; });
    // Double appui : le second tombait sur la feuille qui vient de s'ouvrir et choisissait un joueur au hasard.
    fond.addEventListener('click', (e) => {
      doigt = false;
      if (Date.now() - ouverteA < 350) e.stopPropagation();
    }, true);
    ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, () => {
      if (!doigt) return;
      setTimeout(() => { doigt = false; if (aRedessiner) dessiner(); }, 60);
    }));
  }
  let doigt = false, aRedessiner = false, ouverteA = 0;
  function habiller() { if (hote) hote.classList.toggle('fete', !!(window.Fete && Fete.active())); }
  window.addEventListener('shield-fete', habiller);
  function retirerCalque() {
    fermerTable();
    if (hote) hote.remove();
    hote = racine = fond = tout = null;
    doigt = aRedessiner = false;
  }

  // --- La table des potes, en 3D, derrière les écrans (da/table-soiree.js) ---
  // Un décor : s'il ne se charge pas (3D absente, réseau), les écrans vivent très bien sans lui.
  let moduleTable = null, demandee = false, table = null;
  function chargerTable() {
    if (demandee || !document.querySelector('script[type="importmap"]')) return;      // la page n'a pas de 3D
    demandee = true;
    import(new URL('../da/table-soiree.js', ICI).href).then((m) => { moduleTable = m; if (fond) { dresser(); dessiner(); } }).catch(() => {});
  }
  function ouvrirTable() {
    if (table || !moduleTable || !tout) return;
    const lieu = el('div', {});
    tout.insertBefore(lieu, fond);
    try { table = moduleTable.creerTableSoiree(lieu, { image: vraieImage }); } catch (e) { moduleTable = null; lieu.remove(); return; }
    if (!racine.querySelector('.st-table')) racine.prepend(el('style', { class: 'st-table' }, moduleTable.STYLE_TABLE));
    figer(true);
    // On arrive au podium avec les bourses d'avant le jeu : les gains tombent sous les yeux de tous.
    if (E.phase === 'podium') table.etat(surTable(true));
  }
  function fermerTable() {
    if (table) table.fermer();
    table = null;
    figer(false);
  }
  // Deux scènes 3D à la fois, c'est trop pour un téléphone : celle du jeu, cachée dessous, attend.
  const vraieImage = window.requestAnimationFrame.bind(window);
  let figee = false, attendent = [];
  window.requestAnimationFrame = (f) => {
    if (!figee || (f.name !== 'boucle' && f.name !== 'animer')) return vraieImage(f);
    attendent.push(f);
    return 0;
  };
  function figer(oui) {
    figee = oui;
    if (oui) return;
    const l = attendent; attendent = [];
    l.forEach(vraieImage);
  }
  const jeuPose = () => (E.phase === 'final' ? { jeu: 'trophee' } : E.phase === 'podium' ? { jeu: E.podium.jeu, titre: E.podium.titre } : suivant());
  function surTable(avantJeu) {
    let joueurs = E.joueurs.map((j) => Object.assign({}, j));
    if (avantJeu) {
      joueurs.forEach((j) => {
        const l = E.podium.lignes.find((x) => egal(x.nom, j.nom));
        if (l) { j.pieces -= bilan(l); j.etoiles -= l.etoile ? 1 : 0; }
      });
    }
    if (E.phase === 'final') {
      // Les étoiles bonus n'arrivent devant leur gagnant qu'au moment où on les annonce.
      const dites = revelation === null ? E.final.bonus.length : etapes().slice(0, revelation + 1).filter((x) => x.etoile).length;
      joueurs = E.final.classement.map((j) => Object.assign({}, j, { etoiles: j.etoiles - E.final.bonus.slice(dites).filter((b) => b.noms.some((n) => egal(n, j.nom))).length }));
    }
    const jeu = jeuPose(), c = E.phase === 'choix' && E.choix;
    return { joueurs, moi: moi() && moi().nom, jeux: c ? c.jeux : jeu.jeu ? [jeu] : [], choisit: c && c.par ? [c.par] : [], jeton: (moi() && moi().mise_pas) || 1 };
  }
  function dresser() {
    ouvrirTable();
    if (table) table.etat(surTable());
  }
  // Part de l'écran laissée à la table, et ce qu'on y regarde.
  const PARTS = { attente: 0.36, podium: 0.4, vols: 0.46, choix: 0.46, pause: 0.36, final: 0.48 };
  function cadrerTable() {
    const H = window.innerHeight, plein = E.phase === 'lancement' || (E.phase === 'final' && revelation !== null);
    // Téléphone couché : pas la place, sauf quand la table occupe tout l'écran.
    const visible = !!table && !consulter && E.joueurs.length > 0 && (plein || H > 460);
    tout.classList.toggle('avec-table', visible);
    if (!table) return;
    if (!visible) { table.cadrer(null); return; }
    const barre = fond.querySelector('.haut'), haut = barre ? barre.offsetHeight : 10;
    let regard = 'table', fete = null;
    if (E.phase === 'lancement') regard = 'jeu';
    if (E.phase === 'final') {
      const x = plein ? etapes()[revelation] : { etoile: true, noms: E.final.vainqueurs };
      regard = x.etoile ? (x.noms.length === 1 ? x.noms[0] : 'table') : revelation ? 'jeu' : 'table';
      if (x.etoile) fete = x.noms;
    }
    const hauteur = Math.round(H * (plein ? 1 : PARTS[E.phase] || 0.36));
    tout.style.setProperty('--table', Math.max(0, hauteur - haut - 12) + 'px');
    table.cadrer({ hauteur, haut, bas: plein ? Math.round(H * 0.4) : 26 }, regard);
    table.feter(fete);
  }
  window.addEventListener('resize', () => { if (fond && E) cadrerTable(); });

  const NIVEAUX = {
    tranquille: ['Tranquille', 8],
    facile: ['Facile', 12],
    moyenne: ['Moyenne', 20],
    hardcore: ['Hardcore', 50, 'presque une par minute de jeu, mise obligatoire'],
  };
  // Le rythme vient du serveur, qui règle les doses ; les chiffres ci-dessus ne servent que s'il ne le dit pas.
  const rythme = (k) => 'environ ' + ((E.reglages.gorgees_heure || {})[k] || NIVEAUX[k][1]) + ' gorgées par heure' + (NIVEAUX[k][2] ? ', ' + NIVEAUX[k][2] : '');
  const CRANS = [[0, 'Comme la table'], [1, 'Un cran plus bas'], ['sans', 'Sans alcool']];
  const RAISONS = { dernier: 'pour ta dernière place', exploit: 'pour ton exploit', bu: 'pour tout ce que tu as bu' };

  // --- Ce que l'écran retient entre deux états ---
  let E = null;            // dernier état du serveur
  let fin = 0;             // fin de la phase, à l'heure de ce téléphone
  let consulter = false;   // classement ouvert à la demande (pendant un jeu, ou depuis la pause)
  let pari = null, montant = 0, changer = false;       // mise en préparation
  let feuille = null;      // feuille de choix ouverte : { nom, ... }
  let cle = '';            // phase et numéro du jeu : ils changent, on repart de zéro
  let revelation = null;   // étape de la révélation finale ; null : le couronnement est affiché
  let quitte = false;      // retour à l'accueil depuis le classement final
  const moi = () => E.moi;
  const suivant = () => E.programme[E.numero - 1] || {};
  const jeSuisHote = () => !!moi() && moi().hote;
  const agir = (type, plus) => { if (Soiree.envoyerTable) Soiree.envoyerTable(Object.assign({ type }, plus)); };
  const ouvrir = (f) => { feuille = f; ouverteA = Date.now(); dessiner(); };
  const fermerPuis = (type, plus) => { feuille = null; agir(type, plus); dessiner(); };
  const PLEIN = ['attente', 'podium', 'vols', 'choix', 'pause', 'lancement', 'final'];

  // Appelé par commun/soiree.js pour chaque message « gs_… » du serveur.
  // Les autres scripts du mode (commun/objets-jeu.js) les reçoivent ensuite, par ecouter().
  const oreilles = [];
  let dernier = null;
  function ecouter(fonction) { oreilles.push(fonction); if (dernier) fonction(dernier); }
  function recevoir(msg) {
    if (msg.type === 'gs_etat') dernier = msg;
    traiter(msg);
    oreilles.forEach((f) => f(msg));
  }
  function traiter(msg) {
    // En plein jeu, calque fermé, le refus répond à un objet joué dans la partie : à lui de l'afficher.
    if (msg.type === 'gs_refus') { if (racine || !E || E.phase !== 'jeu') avis(msg.message); return; }
    if (msg.type === 'gs_annonce') { annoncer(msg); return; }
    if (msg.type !== 'gs_etat' || quitte) return;
    E = msg.phase === 'fermee' ? null : msg;
    document.documentElement.classList.toggle('gs-active', !!E);
    if (!E) { cle = ''; retirerCalque(); onglet(false); return; }
    fin = E.secondes == null ? 0 : Date.now() + E.secondes * 1000;
    const c = E.phase + '|' + E.numero;
    if (c !== cle) {
      const debut = !cle;
      cle = c;
      if (racine) racine.querySelectorAll('.avis').forEach((a) => a.remove());      // elle parlait de la phase d'avant
      if (E.phase === 'vols') debutVols = debut ? Date.now() / 1000 - 25 : derniereNouvelle() + 0.001;
      pari = null; changer = false; feuille = null; montant = 0; consulter = false;
      if (['vols', 'choix', 'pause'].includes(E.phase) && !debut) Soiree.sonnerTour();
      if (E.phase === 'final') {
        revelation = debut ? null : 0;       // page rechargée : pas de suspense une deuxième fois
        if (!debut) setTimeout(avancer, etapes()[0].duree);
        chercherAlbum();
      }
    }
    onglet(E.phase === 'jeu');
    chargerTable();
    afficher();
  }
  function afficher() {
    const ouvert = PLEIN.includes(E.phase) || consulter;
    document.documentElement.classList.toggle('gs-ouverte', ouvert);
    if (!ouvert) { feuille = null; retirerCalque(); return; }
    poserCalque();
    if (!consulter) dresser();
    dessiner();
  }
  function feter() {
    try { if (window.Fete) Fete.confettis({ duree: 9000, zIndex: 99986 }); } catch (e) { /* sans confettis */ }
    try { if (navigator.vibrate) navigator.vibrate([80, 60, 80, 60, 260]); } catch (e) { /* pas de vibreur */ }
  }

  // Dans la page de jeu : ce que la Grande Soirée cache (elle seule choisit le jeu suivant).
  const stPage = document.createElement('style');
  stPage.textContent = '.gs-active #btn-changer, .gs-ouverte :is(#onglet-enquete, #onglet-bingo, #onglet-test, #onglet-gs) { display: none !important; }' +
    ' #onglet-gs { right: 0; top: max(110px, calc(42% - 104px)); }' +
    // Téléphone debout : sous « Règles », au-dessus de la liste des joueurs, qui tient toute la largeur.
    ' @media (max-width: 760px) and (orientation: portrait) { #onglet-gs { top: calc(max(0px, env(safe-area-inset-top)) + 48px); padding: 5px 9px !important; } .gs-active #bandeau { min-height: 77px; } }' +
    // Téléphone couché : le panneau du jeu tient la droite (da/mise-en-page.css), l'onglet se met à côté.
    ' @media (max-height: 460px) and (orientation: landscape) { #onglet-gs { right: min(44vw, 400px); } .gs-active #joueurs { max-width: calc(56vw - 62px) !important; } }';
  document.head.appendChild(stPage);
  // « Rejouer » change de panneau et de forme selon les jeux : on le cache dès qu'il apparaît.
  setInterval(() => {
    if (!E || E.phase !== 'fin_jeu') return;
    document.querySelectorAll('button').forEach((b) => { if (b.textContent.trim() === 'Rejouer') b.style.setProperty('display', 'none', 'important'); });
  }, 300);

  // Pendant un jeu : un onglet sur le bord droit, au-dessus du panneau. Le gauche est pris (objets, test, Enquête, Bingo).
  function onglet(oui) {
    let b = document.getElementById('onglet-gs');
    if (!oui) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button');
    b.id = 'onglet-gs';
    b.type = 'button';
    b.setAttribute('aria-label', 'Classement de la Grande Soirée');
    b.style.cssText = 'position:fixed;z-index:99984;border:0 !important;padding:10px 8px !important;min-height:0;' +
      'font-size:20px !important;line-height:1 !important;background:#ffcf24 !important;color:#161413 !important;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4) !important';
    const e = etoile();
    e.style.cssText = 'display:block;width:24px;height:24px;fill:currentColor';
    b.appendChild(e);
    b.addEventListener('click', () => { consulter = true; afficher(); });
    document.body.appendChild(b);
  }

  function dessiner() {
    if (!fond || !E) return;
    if (doigt) { aRedessiner = true; return; }
    aRedessiner = false;
    const vue = E.phase + (consulter ? '-classement' : '');
    const avant = fond.querySelector('.corps'), haut = avant && avant.dataset.vue === vue ? avant.scrollTop : 0;
    const choixAvant = fond.querySelector('.choix'), hautChoix = choixAvant && feuille && choixAvant.dataset.nom === feuille.nom ? choixAvant.scrollTop : 0;
    // Phase inconnue (serveur plus récent que la page) : le classement.
    const ecran = consulter ? ecranClassement : { attente: ecranAttente, podium: ecranPodium, vols: ecranVols, choix: ecranChoix, pause: ecranPause, lancement: ecranLancement, final: ecranFinal }[E.phase] || ecranClassement;
    const contenu = ecran();
    fond.replaceChildren(...contenu.filter(Boolean), ...(feuille ? [feuilleOuverte()] : []));
    const apres = fond.querySelector('.corps');
    if (apres) { apres.dataset.vue = vue; }
    const choix = fond.querySelector('.choix');
    if (choix) { choix.dataset.nom = feuille.nom; choix.scrollTop = hautChoix; }
    cadrerTable();
    if (apres) apres.scrollTop = haut;
    battre();
  }
  const corps = (...contenu) => el('div', { class: 'corps' }, el('div', { class: 'large' }, ...contenu));
  const bas = (...contenu) => el('div', { class: 'bas' }, el('div', { class: 'large' }, ...contenu));

  // Le compte à rebours ne touche que son texte : rien ne bouge sous le doigt.
  function battre() {
    if (!fond || !E) return;
    const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    fond.querySelectorAll('.temps').forEach((t) => {
      t.textContent = E.attente ? 'en attente' : fin ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '';
      t.classList.toggle('presse', !E.attente && !!fin && s <= 10);
    });
    const gros = fond.querySelector('.decompte');
    if (gros) gros.textContent = s || '';
  }
  setInterval(battre, 250);

  function barreHaut() {
    const m = moi();
    return el('div', { class: 'haut' },
      m && el('span', { class: 'avoir etoiles', role: 'img', 'aria-label': pluriel(m.etoiles, 'étoile') }, etoile(), String(m.etoiles)),
      m && el('span', { class: 'avoir', role: 'img', 'aria-label': pieces(m.pieces) }, piece(), String(m.pieces)),
      el('span', { class: 'temps' }),
      m && el('button', { 'aria-label': 'Réglages de la soirée', onclick: () => ouvrir({ nom: 'reglages' }) }, dessin(ROUE)));
  }
  const ROUE = 'M4 5h9.200a3 3 0 0 1 5.600 0H21v2.500h-2.200a3 3 0 0 1-5.600 0H4zM4 11h2.200a3 3 0 0 1 5.600 0H21v2.500h-9.200a3 3 0 0 1-5.600 0H4zM4 17h9.200a3 3 0 0 1 5.600 0H21v2.500h-2.200a3 3 0 0 1-5.600 0H4z';

  // --- Avant de commencer : durée, niveau, programme ---
  function ecranAttente() {
    const h = jeSuisHote(), r = E.reglages, n = E.joueurs.length;
    const jeux = E.programme.length;
    const table = Soiree.soireeDe(E.table);
    return [el('div', { class: 'haut' }, el('span', {}, 'Grande Soirée'), el('span', { class: 'temps' }),
      moi() && el('button', { 'aria-label': 'Réglages de la soirée', onclick: () => ouvrir({ nom: 'reglages' }) }, dessin(ROUE))),
    corps(
      el('section', { class: 'feuille jaune' }, el('h2', {}, pluriel(n, 'joueur')), el('p', {}, E.joueurs.map((j) => j.nom).join(', ') || 'Personne pour l’instant'),
        el('p', {}, 'Les autres ouvrent SHIELD et rejoignent la soirée ' + table + '.'), qr(table)),
      el('section', { class: 'feuille rouge' }, el('h2', {}, 'Combien de jeux ?'),
        el('div', { class: 'grille' }, r.nb_jeux.map((k) => el('button', { 'aria-pressed': k === E.nb_jeux ? 'true' : 'false', disabled: !h && k !== E.nb_jeux, onclick: () => h && agir('gs_regler', { nb_jeux: k }) },
          k + ' jeux', el('small', {}, 'environ ' + heures(k))))),
        E.avertissement && el('p', { class: 'secret' }, E.avertissement)),
      el('section', { class: 'feuille bleu' }, el('h2', {}, 'Quel niveau ?'),
        el('div', { class: 'niveaux' }, r.niveaux.map((k) => el('button', { 'aria-pressed': k === E.niveau ? 'true' : 'false', disabled: !h && k !== E.niveau, onclick: () => h && agir('gs_regler', { niveau: k }) },
          NIVEAUX[k][0], el('small', {}, rythme(k)))))),
      el('section', { class: 'feuille' }, el('h2', {}, 'Au programme'), h && el('p', {}, 'Touche un jeu pour le changer.'), programme(h))),
    bas(h ? el('button', { class: 'principal', disabled: n < 2 || !jeux, onclick: () => agir('gs_lancer') }, n < 2 ? 'Il faut être au moins 2' : 'C’est parti')
      : el('p', {}, moi() ? E.hote + ' règle la soirée et la lance.' : 'Assieds-toi à la table pour jouer.'),
    reprendreMain(),
    h && el('button', { class: 'lien', onclick: () => agir('gs_fermer') }, 'Annuler la Grande Soirée'))];
  }
  // Un quart d'heure par jeu et deux minutes de pause entre deux.
  function heures(k) {
    const min = Math.round((k * 17) / 15) * 15;
    return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + String(min % 60).padStart(2, '0') : '');
  }
  function qr(code) {
    if (typeof QRious === 'undefined') return null;
    const base = location.protocol === 'file:' ? 'https://ozaxe.github.io/table-de-jeu/index.html' : new URL('../index.html', ICI).href;
    const c = el('canvas', { class: 'qr', role: 'img', 'aria-label': 'QR code de la soirée ' + code });
    new QRious({ element: c, value: base + '?soiree=' + encodeURIComponent(code), size: 360, level: 'M', background: '#fffaf0', foreground: '#0b1220' });
    return c;
  }
  // Le programme ; modifiable : chaque jeu pas encore joué ouvre la liste pour le remplacer.
  function programme(modifiable) {
    return el('ol', { class: 'programme' }, E.programme.map((j, i) => {
      const titre = (Soiree.JEUX[j.jeu] ? Soiree.JEUX[j.jeu].icone + ' ' : '') + j.titre;
      const note = j.etat === 'joue' ? 'joué' : j.etat === 'en_cours' ? 'en cours' : i === E.programme.length - 1 ? 'compte double' : j.equipes ? 'en équipes' : '';
      return el('li', { class: j.etat === 'joue' ? 'passe' : null }, modifiable && j.etat === 'a_venir'
        ? el('button', { class: 'nom', onclick: () => ouvrir({ nom: 'jeu', place: i }) }, el('span', {}, titre, note && el('small', {}, note)), el('span', { class: 'fin', 'aria-hidden': 'true' }, 'changer'))
        : el('span', { class: 'nom' }, el('span', {}, titre, note && el('small', {}, note))));
    }));
  }
  // Remplace le jeu d'une place ; s'il est déjà plus loin dans la soirée, les deux s'échangent.
  function changerJeu(place, jeu) {
    const liste = E.programme.map((j) => j.jeu);
    const ailleurs = liste.findIndex((x, i) => x === jeu && i !== place && E.programme[i].etat === 'a_venir');
    if (ailleurs >= 0) liste[ailleurs] = liste[place];
    liste[place] = jeu;
    if (E.phase === 'attente') fermerPuis('gs_regler', { programme: liste });
    else fermerPuis('gs_programme', { jeux: liste.filter((x, i) => E.programme[i].etat === 'a_venir') });
  }

  // --- Le podium du jeu qui vient de finir ---
  const rangs = (lignes) => el('ol', { class: 'rangs' }, lignes);
  // « total » est la bourse après le jeu : ce qu'il a rapporté est la somme des lignes.
  const bilan = (l) => l.gain + (l.pari ? l.pari.delta : 0) + l.defis.reduce((n, d) => n + d.delta, 0) + (l.prime || 0);
  const resultatPari = (p) => (p.gagne ? 'pari gagné' : p.rembourse ? 'mise rendue' : 'pari raté');
  const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const estMoi = (nom) => !!moi() && egal(nom, moi().nom);
  function ecranPodium() {
    const p = E.podium, m = p.lignes.find((l) => estMoi(l.nom)), blocs = [];
    if (m && m.place) {
      blocs.push(el('section', { class: 'feuille ' + (bilan(m) > 0 ? 'jaune' : 'rouge') },
        el('p', {}, p.titre + (m.detail ? ' : ' + m.detail.charAt(0).toLowerCase() + m.detail.slice(1) : '')),
        el('div', { class: 'place' }, rang(m.place), el('div', { class: 'quoi' }, bilan(m) < 0 ? 'Ce jeu te coûte' : 'Ce jeu te rapporte', el('b', {}, signe(bilan(m)) + (Math.abs(bilan(m)) > 1 ? ' pièces' : ' pièce')))),
        m.etoile ? el('p', { class: 'boire etoile' }, etoile(), ' Premier du dernier jeu : une étoile !') : null,
        p.nul ? el('p', { class: 'secret' }, 'Tout le monde à égalité : les mises sont rendues, les défis annulés.') : null,
        m.gorgees ? el('p', { class: 'boire' }, 'Pari raté : bois ' + pluriel(m.gorgees, 'gorgée')) : null,
        el('ul', { class: 'bilan' },
          el('li', {}, p.equipes ? 'Ton équipe' : 'Ta place', el('b', {}, signe(m.gain))),
          m.pari && el('li', {}, majuscule(resultatPari(m.pari)) + ' : ' + m.pari.texte, el('b', {}, signe(m.pari.delta))),
          m.defis.map((d) => el('li', {}, (d.delta > 0 ? 'Défi gagné contre ' : d.delta < 0 ? 'Défi perdu contre ' : 'Défi à égalité avec ') + d.contre, el('b', {}, signe(d.delta)))),
          m.prime ? el('li', {}, 'Devant le meneur de la soirée', el('b', {}, signe(m.prime))) : null,
          m.objet && el('li', {}, (m.poche_pleine ? 'Poche pleine, objet perdu' : 'Objet gagné ' + (RAISONS[m.raison_objet] || '')), el('b', {}, m.objet.titre)))));
    }
    blocs.push(el('h2', { class: 'sous-titre' }, m && m.place ? 'Toute la table' : p.titre), rangs(p.lignes.map((l) => el('li', { class: estMoi(l.nom) ? 'moi' : null },
      el('span', {}, l.place ? String(l.place) : ''),
      el('span', { class: 'qui' }, l.nom, el('small', {}, !l.place ? 'n’a pas joué' : [
        l.pari && resultatPari(l.pari) + ', ' + l.pari.texte,
        l.etoile && 'gagne une étoile', l.gorgees && 'boit ' + l.gorgees, l.objet && !l.poche_pleine && 'gagne ' + l.objet.titre].filter(Boolean).join(' · '))),
      el('span', {}), el('span', { class: 'pc' }, signe(bilan(l)))))));
    return [barreHaut(), corps(blocs), bas(boutonPret('Continuer'))];
  }
  function boutonPret(libelle, bloque) {
    const m = moi();
    const la = E.joueurs.filter((j) => j.present), prets = la.filter((j) => j.pret).length;
    return [m && el('button', { class: 'principal' + (m.pret ? ' fait' : ''), disabled: !m.pret && !!bloque, onclick: () => agir('gs_pret', { oui: !m.pret }) }, m.pret ? 'On attend les autres' : bloque || libelle),
      el('p', {}, prets + ' sur ' + la.length + (prets > 1 ? ' sont prêts' : ' est prêt')), reprendreMain()];
  }
  function reprendreMain() {
    const h = E.joueurs.find((j) => egal(j.nom, E.hote));
    return moi() && !jeSuisHote() && (!h || !h.present) && el('button', { class: 'lien', onclick: () => agir('gs_main') }, (E.hote || 'L’hôte') + ' est parti : prendre la main');
  }

  // --- Le classement de la soirée, à la demande ---
  const lignesSoiree = (joueurs) => rangs(joueurs.map((j) => el('li', { class: estMoi(j.nom) ? 'moi' : null },
    el('span', {}, String(j.rang || j.place)), el('span', { class: 'qui' }, j.nom, j.present === false && el('small', {}, 'absent')),
    el('span', { class: 'et' }, etoile(), ' ' + j.etoiles), el('span', { class: 'pc' }, piece(), ' ' + j.pieces))));
  function ecranClassement() {
    return [barreHaut(), corps(el('h2', { class: 'sous-titre' }, 'Classement de la soirée'), lignesSoiree(E.joueurs),
      el('h2', { class: 'sous-titre' }, 'Au programme'), el('section', { class: 'feuille' }, programme(jeSuisHote() && E.phase === 'pause')),
      E.bonus_possibles && E.bonus_possibles.length ? [el('h2', { class: 'sous-titre' }, 'Étoiles bonus de la fin'),
        el('p', { class: 'nouvelles' }, 'Deux de ces critères seront tirés au sort, une étoile pour le meilleur de chacun :'),
        E.bonus_possibles.map((b) => el('p', { class: 'nouvelles' }, '• ' + b.texte))] : null,
      E.journal.length ? el('h2', { class: 'sous-titre' }, 'Ce qui s’est passé') : null,
      E.journal.slice().sort((a, b) => b.quand - a.quand).slice(0, 12).map((t) => el('p', { class: 'nouvelles' }, t.texte))),
    bas(el('button', { class: 'principal', onclick: () => { consulter = false; afficher(); } }, E.phase === 'jeu' ? 'Retour au jeu' : 'Retour'))];
  }

  // --- Le moment des vols, avant les mises : personne ne met ses pièces à l'abri en misant ---
  const nouvelles = (depuis) => E.journal.filter((t) => /^vol/.test(t.genre) && t.quand >= depuis).sort((a, b) => b.quand - a.quand);
  let debutVols = 0;       // heure du serveur au premier état de cette phase, déduite du journal
  const derniereNouvelle = () => E.journal.reduce((n, t) => Math.max(n, t.quand), 0);
  function ecranVols() {
    const m = moi(), blocs = [], coups = [];
    if (E.evenement) blocs.push(el('section', { class: 'feuille jaune evenement' }, el('h2', {}, E.evenement.titre), el('p', {}, E.evenement.texte)));
    const coup = (titre, note, f, plus) => coups.push(el('button', Object.assign({ onclick: () => ouvrir(f) }, plus), el('span', {}, titre, el('small', {}, note))));
    if (m) {
      const autres = E.joueurs.filter((j) => !estMoi(j.nom) && j.present), riches = autres.filter((j) => j.pieces > 0), etoiles = autres.filter((j) => j.etoiles > 0);
      if (m.vol_pieces_possible && riches.length) coup('Voler des pièces', pieces(E.prix.vol_pieces) + ' à qui tu veux', { nom: 'voler', quoi: 'pieces' });
      m.objets.filter((o) => o.possible).forEach((o) => coup(o.titre, o.texte, o.cible ? { nom: 'cible', objet: o } : { nom: 'objets' }));
      if (m.vol_etoile_possible && etoiles.length) coup('Voler une étoile', 'ça te coûte ' + pieces(E.prix.vol_etoile), { nom: 'voler', quoi: 'etoile' });
      else if (E.vol_etoile_ouvert && etoiles.length) coup('Voler une étoile', m.disponible < E.prix.vol_etoile ? 'il te manque ' + pieces(E.prix.vol_etoile - m.disponible) : 'pas maintenant', null, { disabled: true });
    }
    // « pret » : rien à voler, ou déjà joué. Le serveur ne dit pas qui d'autre peut encore voler : l'écran non plus.
    const actifs = !!m && !m.pret;
    blocs.push(el('section', { class: 'feuille rose' }, el('h2', {}, 'Le moment des vols'),
      el('p', {}, actifs ? 'C’est maintenant ou jamais : ensuite, place aux mises.' : 'Gare à tes pièces, les voleurs sont de sortie. Les mises ouvrent juste après.'),
      actifs && coups.length ? el('div', { class: 'coups' }, coups) : null));
    const vols = nouvelles(debutVols);
    if (vols.length) blocs.push(el('h2', { class: 'sous-titre' }, 'Ça vient de tomber'), vols.map((t) => el('p', { class: 'nouvelles' }, t.texte)));
    blocs.push(el('h2', { class: 'sous-titre' }, 'Qui a quoi'), lignesSoiree(E.joueurs));
    return [barreHaut(), corps(blocs), bas(actifs ? el('button', { class: 'principal', onclick: () => agir('gs_pret', { oui: true }) }, 'Je ne vole pas') : el('p', {}, 'Les mises arrivent…'), reprendreMain())];
  }

  // --- Le choix du prochain jeu, à certaines pauses : la table vote, ou un seul joueur décide ---
  function ecranChoix() {
    const c = E.choix || { jeux: [] }, m = moi(), vote = c.type === 'vote', aMoi = !!m && (vote || egal(c.par, m.nom));
    const clair = aMoi && !vote;
    return [barreHaut(), corps(el('section', { class: 'feuille ' + (aMoi ? 'jaune' : 'bleu') },
      el('h2', {}, clair ? 'À toi de choisir' : c.titre || 'Le prochain jeu'),
      c.texte && el('p', {}, c.texte),
      el('div', { class: 'coups' }, c.jeux.map((j) => el('button', { disabled: !aMoi, 'aria-pressed': aMoi && m.vote === j.jeu ? 'true' : 'false', onclick: () => agir('gs_choisir', { jeu: j.jeu }) },
        el('span', {}, j.titre, j.deja_joue && el('small', {}, 'déjà joué ce soir')), vote && el('span', { class: 'voix' }, (j.voix || 0) + ' voix')))))),
    bas(el('p', {}, vote ? 'Tu peux changer d’avis jusqu’à la fin.' : aMoi ? 'Ton choix est définitif.' : (c.par || 'Quelqu’un') + ' choisit le prochain jeu…'), reprendreMain())];
  }

  // --- La pause : la mise, et les trois coups possibles ---
  // « mise_pas » : les mises vont de 5 en 5. Un serveur plus ancien ne l'envoie pas, il compte à la pièce.
  const plafond = () => { const m = moi(); return m.mise_pas ? Math.floor(m.mise_max / m.mise_pas) * m.mise_pas : m.mise_max; };
  const pas = () => {
    const max = plafond(), p = moi().mise_pas;
    if (p) return max > 100 ? p * 5 : max > 50 ? p * 2 : p;
    return max > 20 ? 5 : max > 10 ? 2 : 1;
  };
  function ecranPause() {
    const m = moi(), j = suivant(), blocs = [];
    if (E.evenement) blocs.push(el('section', { class: 'feuille rose evenement' }, el('h2', {}, E.evenement.titre), el('p', {}, E.evenement.texte)));
    const bloc = el('section', { class: 'feuille rouge' },
      el('div', { class: 'suivant' }, el('img', { src: image(j.jeu), alt: '' }),
        el('div', {}, el('span', {}, 'Jeu ' + E.numero + ' sur ' + E.nb_jeux + (E.dernier ? ', le dernier' : '')), el('h2', {}, j.titre))));
    if (E.dernier) bloc.append(el('p', { class: 'secret' }, 'Il compte double' + (E.etoile_dernier ? ', et le premier gagne une étoile !' : '.')));
    if (m) remplirMise(bloc, m, j);
    blocs.push(bloc);
    if (m) {
      const contre = E.defis.filter((d) => egal(d.a, m.nom)).map((d) => d.de);
      blocs.push(el('div', { class: 'tuiles' },
        el('button', { class: 'bleu', disabled: !m.objets.length, onclick: () => ouvrir({ nom: 'objets' }) }, 'Objets', el('small', {}, m.objet_utilise ? 'utilisé' : m.objets.some((o) => o.jeu === j.jeu) ? 'un sert ici !' : m.objets.length ? m.objets.length + ' en poche' : 'poche vide')),
        el('button', { class: 'rose', onclick: () => ouvrir({ nom: 'defi' }) }, 'Défi', el('small', {}, m.defi ? 'contre ' + m.defi : pieces(E.prix.defi) + ' en jeu')),
        el('button', { onclick: () => ouvrir({ nom: 'etoile' }) }, 'Étoile', el('small', {}, E.prix.etoile + ' pièces'))));
      if (contre.length) blocs.push(el('p', { class: 'nouvelles' }, contre.join(', ') + (contre.length > 1 ? ' te défient.' : ' te défie.')));
    }
    if (E.eau) blocs.push(el('p', { class: 'nouvelles' }, 'Pause verre d’eau pour tout le monde avant ce jeu.'));
    blocs.push(el('button', { class: 'lien', onclick: () => { consulter = true; dessiner(); } }, 'Classement et programme'));
    const bloque = m && m.mise_obligatoire && !m.mise && m.mise_max >= m.mise_min && 'Pose ta mise d’abord';
    // Un pari choisi n'est pas encore posé : le grand bouton sert d'abord à ça, sinon on partait
    // « prêt » en croyant avoir misé. Retoucher le pari l'enlève.
    if (m && (!m.mise || changer) && E.paris.some((o) => o.id === pari) && m.mise_max >= m.mise_min) {
      return [barreHaut(), corps(blocs), bas(el('button', { class: 'principal miser', onclick: () => {
        agir('gs_miser', { pari, montant });
        changer = false; pari = null;
      } }, 'Miser ' + pieces(montant)), el('p', {}, 'Retouche ton pari pour ne pas miser'))];
    }
    return [barreHaut(), corps(blocs), bas(boutonPret(m && m.mise ? 'Je suis prêt' : 'Prêt, sans miser', bloque))];
  }
  // Petit téléphone : le montant s'ouvre sous le bord de l'écran, on l'y amène.
  function montrerMontant() {
    const g = fond && fond.querySelector('.gain');
    if (g) g.scrollIntoView({ block: 'nearest' });
  }
  function remplirMise(bloc, m, j) {
    if (m.espion) {
      bloc.append(el('p', { class: 'secret' }, m.espion.pari ? m.espion.nom + ' mise ' + pieces(m.espion.pari.montant) + ' sur « ' + m.espion.pari.texte + ' ».' : m.espion.nom + ' n’a pas encore misé.'));
    }
    if (m.mise && !changer) {
      const o = E.paris.find((x) => x.id === m.mise.pari) || { texte: '', mult: 0 };
      bloc.append(el('p', { class: 'pose' }, pieces(m.mise.montant) + ' sur « ' + o.texte + ' »'),
        el('p', {}, 'Réussi, tu touches ' + pieces(m.mise.montant * o.mult) + '. Ta mise reste secrète jusqu’au podium.'),
        el('button', { class: 'lien', onclick: () => { changer = true; pari = m.mise.pari; montant = m.mise.montant; dessiner(); } }, 'Changer ma mise'));
      return;
    }
    if (m.mise_max < m.mise_min) {
      bloc.append(el('p', { class: 'pose' }, 'Rien à miser cette fois'), el('p', {}, 'Une bonne place à ce jeu te remplira les poches.'));
      return;
    }
    const mini = Math.max(1, m.mise_min), max = plafond();
    montant = Math.max(mini, Math.min(max, montant || pas()));
    const choisi = E.paris.find((o) => o.id === pari);
    bloc.append(el('p', { class: 'pose' }, j.equipes ? 'Ton camp va gagner ?' : 'Tu finis où ?'),
      el('div', { class: 'paris', role: 'group', 'aria-label': 'Ton pari' }, E.paris.map((o) => el('button',
        { 'aria-pressed': o.id === pari ? 'true' : 'false', onclick: () => { pari = pari === o.id ? null : o.id; dessiner(); montrerMontant(); } }, el('span', {}, o.texte), el('span', {}, '×' + o.mult)))));
    if (!choisi) return;
    // Toujours vers un compte rond, même en repartant du maximum.
    const bouger = (sens) => {
      const p = pas(), n = sens > 0 ? (Math.floor(montant / p) + 1) * p : (Math.ceil(montant / p) - 1) * p;
      montant = Math.max(mini, Math.min(max, n));
      dessiner();
    };
    bloc.append(el('div', { class: 'combien' },
      el('button', { 'aria-label': 'Miser moins', disabled: montant <= mini, onclick: () => bouger(-1) }, '−'),
      el('div', { 'aria-live': 'polite' }, el('b', {}, String(montant)), el('small', {}, montant === max ? (E.dernier ? 'tapis !' : 'ton maximum') : max + ' au maximum')),
      el('button', { 'aria-label': 'Miser plus', disabled: montant >= max, onclick: () => bouger(1) }, '+')),
    el('p', { class: 'gain' }, 'Réussi, tu touches ' + pieces(montant * choisi.mult)));
  }

  // --- Les feuilles de choix ---
  function feuilleOuverte() {
    const m = moi(), autres = E.joueurs.filter((j) => !estMoi(j.nom) && j.present), f = feuille;      // un absent ne se vole ni ne se défie
    const fermer = () => ouvrir(null);
    const poser = (titre, texte, ...liste) => {
      const c = el('div', { class: 'choix', role: 'dialog', 'aria-label': titre }, el('h2', {}, titre), texte && el('p', {}, texte),
        el('div', { class: 'liste' }, liste), el('button', { class: 'fermer', onclick: fermer }, 'Fermer'));
      const v = el('div', { class: 'voile' }, c);
      v.addEventListener('click', (e) => { if (e.target === v) fermer(); });
      return v;
    };
    const ligne = (titre, note, droite, action, plus) => el('button', Object.assign({ onclick: action }, plus), el('span', {}, titre, note && el('small', {}, note)), droite && el('span', { class: 'droite' }, droite));
    const avoir = (j) => [etoile(), ' ' + j.etoiles + '  ', piece(), ' ' + j.pieces];
    if (f.nom === 'defi') {
      return poser('Qui tu défies ?', 'Le moins bien classé des deux au prochain jeu donne ' + pieces(E.prix.defi) + ' à l’autre.',
        m.defi && ligne('Retirer mon défi', '', '', () => fermerPuis('gs_defier', { cible: null }), { class: 'fort' }),
        autres.map((j) => ligne(j.nom, '', avoir(j), () => fermerPuis('gs_defier', { cible: j.nom }), { 'aria-pressed': egal(j.nom, m.defi) ? 'true' : 'false' })));
    }
    // Un objet propre à un jeu dit où il sert, et quand ce jeu arrive.
    const usage = (o) => {
      if (!o.jeu) return o.texte + (o.quand === 'vols' ? ' Se joue au moment des vols, avant les mises.' : '');
      const i = E.programme.findIndex((j) => j.jeu === o.jeu && j.etat === 'a_venir'), titre = (Soiree.JEUX[o.jeu] || {}).titre || o.jeu;
      return o.texte + (i < 0 ? ' Sert à ' + titre + ', qui n’est plus au programme.' : i === E.numero - 1 ? ' Garde-le : il se joue pendant ' + titre + ', le prochain jeu.' : ' Se joue pendant ' + titre + ', jeu ' + (i + 1) + '.');
    };
    if (f.nom === 'objets') {
      return poser('Tes objets', m.objet_utilise ? 'Tu as déjà utilisé un objet pour ce jeu.' : 'Un seul par jeu.', m.objets.map((o) => ligne(o.titre, usage(o), '',
        () => (o.cible ? ouvrir({ nom: 'cible', objet: o }) : fermerPuis('gs_objet', { objet: o.id })), { disabled: !o.possible })));
    }
    if (f.nom === 'cible') {
      return poser(f.objet.titre + ' : sur qui ?', f.objet.texte, (f.objet.soi ? E.joueurs : autres).map((j) => ligne(estMoi(j.nom) ? 'Moi' : j.nom, '', avoir(j), () => fermerPuis('gs_objet', { objet: f.objet.id, cible: j.nom }))));
    }
    if (f.nom === 'etoile') {
      const manque = E.prix.etoile - m.disponible;
      return poser('Une étoile', 'Le plus d’étoiles gagne la soirée, les pièces départagent. Tu peux dépenser ' + pieces(m.disponible) + (m.mise ? ', en plus de ta mise.' : '.'),
        ligne('Acheter une étoile', m.etoile_possible ? '' : manque > 0 ? 'il te manque ' + pieces(manque) : 'pas maintenant', pieces(E.prix.etoile), () => fermerPuis('gs_acheter_etoile'), { disabled: !m.etoile_possible }));
    }
    if (f.nom === 'voler') {
      const etoiles = f.quoi === 'etoile';
      return poser(etoiles ? 'Voler une étoile à qui ?' : 'Voler des pièces à qui ?', etoiles ? 'Tu payes ' + pieces(E.prix.vol_etoile) + '.' : 'Tu lui prends ' + pieces(E.prix.vol_pieces) + ' au plus.',
        autres.filter((j) => (etoiles ? j.etoiles : j.pieces) > 0).map((j) => ligne(j.nom, '', avoir(j), () => fermerPuis(etoiles ? 'gs_voler_etoile' : 'gs_voler_pieces', { cible: j.nom }))));
    }
    if (f.nom === 'jeu') {
      const n = E.joueurs.filter((j) => j.present).length, actuel = E.programme[f.place];
      return poser('Jeu ' + (f.place + 1) + ' : lequel ?', 'S’il est déjà prévu plus loin, les deux échangent leur place.',
        E.reglages.jeux.map((j) => {
          const va = n >= j.min && n <= j.max;
          return ligne((Soiree.JEUX[j.jeu] ? Soiree.JEUX[j.jeu].icone + ' ' : '') + j.titre, va ? '' : 'de ' + j.min + ' à ' + j.max + ' joueurs', '', () => changerJeu(f.place, j.jeu), { disabled: !va, 'aria-pressed': actuel && j.jeu === actuel.jeu ? 'true' : 'false' });
        }));
    }
    if (f.nom === 'arreter') {
      return poser('Arrêter la soirée ?', 'On passe tout de suite au classement final. Les jeux qui restent ne seront pas joués.', ligne('Oui, on arrête là', '', '', () => fermerPuis('gs_arreter'), { class: 'fort' }));
    }
    // Réglages : son cran pour chacun, le reste pour l'hôte.
    const h = jeSuisHote();
    return poser('Réglages', 'Ton rythme, sans perdre de pièces :',
      CRANS.map(([id, nom]) => ligne(nom, '', '', () => agir('gs_cran', { cran: id }), { 'aria-pressed': id === m.cran ? 'true' : 'false' })),
      h && ['vols', 'choix', 'pause'].includes(E.phase) && [E.phase === 'pause' && [el('p', { class: 'partie' }, 'Le niveau de toute la table :'),
        E.reglages.niveaux.map((k) => ligne(NIVEAUX[k][0], rythme(k), '', () => agir('gs_niveau', { niveau: k }), { 'aria-pressed': k === E.niveau ? 'true' : 'false' }))],
        el('p', { class: 'partie' }, 'La pause :'),
        ligne(E.attente ? 'Relancer le chrono' : 'Arrêter le chrono', E.attente ? '' : 'le temps d’une vraie pause', '', () => fermerPuis('gs_attendre', { oui: !E.attente })),
        ligne(E.phase === 'vols' ? 'Passer à la suite' : E.phase === 'choix' ? 'Laisser faire le hasard' : 'Lancer le jeu maintenant', 'sans attendre les autres', '', () => fermerPuis('gs_lancer'))],
      h && E.phase === 'jeu' && ligne('Finir ce jeu', 'la manche en cours se termine, puis on classe', '', () => { consulter = false; feuille = null; agir('gs_finir_jeu'); afficher(); }),
      h && !['attente', 'final'].includes(E.phase) && ligne('Arrêter la soirée', '', '', () => ouvrir({ nom: 'arreter' }), { class: 'fort' }));
  }

  // --- Le jeu qui part ---
  function ecranLancement() {
    const j = suivant();
    return [el('div', { class: 'suspense' }, el('p', {}, 'Jeu ' + E.numero + ' sur ' + E.nb_jeux), el('h1', { class: 'arrive' }, j.titre),
      el('p', {}, E.dernier ? 'Le dernier, il compte double' : 'Les mises sont posées'), el('div', { class: 'decompte' }))];
  }

  // --- La révélation : les étoiles bonus une par une (le critère, puis qui la gagne), et le vainqueur ---
  // Le chiffre de l'étoile bonus, avec son unité (critères : grande_soiree_config.json du serveur). Critère inconnu : sans chiffre.
  const UNITES = { flambeur: 'pièce', parieur: 'pari', duelliste: 'défi', voleur: 'pièce', vole: 'pièce', exploits: 'exploit', outille: 'objet', remontee: 'place', chasseur: 'fois', perdant: 'pièce',
    regulier: 'fois', poisse: 'fois', cible: 'défi', fortune: 'pièce', ambitieux: 'pari', kinito: 'fois', buckshot: 'fois', beerbattle: 'fois', menteur: 'duel', justepinte: 'fois', quidenous: 'pari', mime: 'mot',
    baratin: 'joueur',
    bombe: 'mot',
    encheres: 'enchère',
    petitbac: 'réponse',
    pacte: 'trahison',
    eclair: 'épreuve',
    bourse: 'joueur',
    poste: 'passage',
    casse: 'fois',
    blackout: 'fois',
    patrons: 'fois',
    comptoirs: 'duel',
    faussaire: 'toile',
    curseur: 'point',
    coupdefeu: 'commande' };
  const compte = (x) => (!UNITES[x.id] || !x.valeur ? '' : UNITES[x.id] === 'fois' ? x.valeur + ' fois' : pluriel(x.valeur, UNITES[x.id]));
  function etapes() {
    const b = E.final.bonus, l = [];
    if (b.length) l.push({ duree: 2600, haut: 'Avant le classement', gros: b.length > 1 ? b.length + ' étoiles bonus' : 'Une étoile bonus' });
    b.forEach((x, i) => {
      const haut = (b.length > 1 ? (i ? 'Deuxième' : 'Première') + ' étoile' : 'L’étoile') + ' : ' + x.titre;
      l.push({ duree: 2800, haut, gros: x.texte, moyen: true }, { duree: 3200, haut: x.texte, gros: enListe(x.noms), etoile: true, plusieurs: x.noms.length > 1, noms: x.noms, bas: compte(x), pourMoi: x.noms.some(estMoi) });
    });
    l.push({ duree: 2800, haut: 'Tout est compté', gros: 'Et le vainqueur est…' });
    return l;
  }
  function avancer() {
    if (!E || E.phase !== 'final' || revelation === null) return;
    const liste = etapes();
    revelation++;
    if (revelation >= liste.length) { revelation = null; if (table) table.etat(surTable()); dessiner(); feter(); return; }
    if (liste[revelation].pourMoi) { try { if (navigator.vibrate) navigator.vibrate([80, 60, 200]); } catch (e) { /* pas de vibreur */ } }
    if (table) table.etat(surTable());
    dessiner();
    setTimeout(avancer, liste[revelation].duree);
  }
  const enListe = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '');
  function ecranRevelation() {
    const x = etapes()[revelation];
    return [el('div', { class: 'suspense' }, el('p', {}, x.haut), x.etoile && el('div', { class: 'grande-etoile arrive' }, etoile()),
      el('h1', { class: 'arrive' + (x.moyen ? ' moyen' : '') }, x.gros), x.etoile && el('p', {}, x.pourMoi ? 'Une étoile pour toi !' : x.plusieurs ? 'gagnent chacun une étoile' : 'gagne une étoile', x.bas ? ' (' + x.bas + ')' : ''))];
  }

  // --- Le couronnement ---
  let album = null;        // identifiant de l'album de la soirée ; null : pas de lien (ancien serveur, base endormie)
  async function chercherAlbum() {
    album = null;
    const s = Soiree.actuelle();
    if (!s) return;
    try { album = (await Soiree.infoSoiree(s.code, s.serveur)).album || null; } catch (e) { return; }
    if (album && E && E.phase === 'final' && revelation === null && racine) dessiner();
  }
  function ecranFinal() {
    if (revelation !== null) return ecranRevelation();
    const f = E.final, g = f.classement.find((x) => f.vainqueurs.some((n) => egal(n, x.nom))) || f.classement[0];
    const gagne = f.vainqueurs.some(estMoi), plusieurs = f.vainqueurs.length > 1;
    return [corps(
      el('section', { class: 'feuille jaune sacre' }, el('div', { class: 'couronne', 'aria-hidden': 'true' }, '👑'), el('h1', { class: plusieurs ? 'plusieurs' : null }, enListe(f.vainqueurs)),
        el('p', { class: 'total' }, pluriel(g.etoiles, 'étoile') + ' et ' + pieces(g.pieces)),
        el('p', {}, gagne ? 'Tu gagnes la Grande Soirée !' : plusieurs ? 'gagnent la Grande Soirée !' : 'gagne la Grande Soirée !')),
      album && el('a', { class: 'lien album', href: new URL('../album.html?a=' + album, ICI).href, target: '_blank', rel: 'noopener' }, 'Voir l’album de la soirée'),
      f.bonus.length ? el('h2', { class: 'sous-titre' }, 'Étoiles bonus') : null,
      f.bonus.map((b) => el('section', { class: 'feuille bleu bonus' }, etoile(), el('div', {}, el('h2', {}, enListe(b.noms)), el('p', {}, b.titre + ' : ' + b.texte.charAt(0).toLowerCase() + b.texte.slice(1))))),
      el('h2', { class: 'sous-titre' }, 'Classement final'), el('p', { class: 'nouvelles' }, 'Le plus d’étoiles d’abord, puis le plus de pièces.'), lignesSoiree(f.classement)),
    bas(el('button', { class: 'principal', onclick: () => {
      quitte = true;
      if (jeSuisHote()) agir('gs_fermer');
      setTimeout(() => { location.href = new URL('../index.html', ICI).href; }, 150);
    } }, 'Retour à l’accueil'), jeSuisHote() && el('p', {}, 'Ton retour ferme la soirée pour tout le monde.'))];
  }

  // Un refus du serveur (trop tard, pas assez de pièces) ou une nouvelle : ils s'effacent tout seuls.
  let minuteurAvis = null;
  function avis(texte, classe) {
    if (!racine) { Soiree.annonce('Grande Soirée', texte, { duree: 3 }); return; }
    racine.querySelectorAll('.avis').forEach((a) => a.remove());
    racine.appendChild(el('div', { class: 'avis ' + (classe || ''), role: 'alert' }, texte));
    clearTimeout(minuteurAvis);
    minuteurAvis = setTimeout(() => { if (racine) racine.querySelectorAll('.avis').forEach((a) => a.remove()); }, 4000);
  }
  function annoncer(a) {
    if (!E || !racine) return;         // en plein jeu : tout est dans le journal
    const vise = !!moi() && egal(a.a, moi().nom);
    avis(a.texte, { etoile: 'jaune', vol_pieces: 'rose', vol_etoile: 'rouge', evenement: 'rose' }[a.genre]);
    if (vise) { try { if (navigator.vibrate) navigator.vibrate([200, 80, 200]); } catch (e) { /* pas de vibreur */ } }
  }

  window.GrandeSoiree = { recevoir, ecouter };

  // Les objets joués en pleine partie ont leur propre onglet.
  const objetsJeu = document.createElement('script');
  objetsJeu.src = new URL('objets-jeu.js', ICI).href;
  document.head.appendChild(objetsJeu);
})();
