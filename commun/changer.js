// Bouton « Changer de jeu », dans toutes les pages de jeu : la liste des jeux
// qui vont au nombre de présents, sans repasser par l'accueil. Choisir un jeu
// ouvre sa salle d'attente ; la partie en cours n'est remplacée que si
// quelqu'un le lance, et après confirmation (Soiree.lancer).
//
// Posé par commun/soiree.js à la connexion d'une page de jeu : Changer.poser(jeu).
// Script classique, exposé en window.Changer.
(function () {
  if (window.Changer) return;
  let jeuPage = null, bouton = null;

  const st = document.createElement('style');
  st.textContent = `
    #btn-changer { position: absolute; z-index: 5; pointer-events: auto; cursor: pointer; font-size: 15px; padding: 8px 14px; white-space: nowrap; }
    @media (max-width: 760px) and (orientation: portrait) {
      #btn-changer { padding: 6px 12px; }
      /* Sous « Règles » : la liste des joueurs commence plus bas que les deux boutons. */
      .a-changer #bandeau { min-height: 66px; }
    }
    @media (max-width: 760px), (max-height: 460px) { #btn-changer { font-size: 13px; padding: 6px 12px; } }
    .changer-voile { position: fixed; inset: 0; z-index: 99997; background: rgba(10, 9, 9, 0.85); display: flex; align-items: flex-end; justify-content: center; }
    .changer-feuille { width: 100%; max-width: 560px; max-height: 88vh; overflow-y: auto; -webkit-overflow-scrolling: touch; box-sizing: border-box;
      background: #fffaf0; color: #161413; padding: 18px 14px calc(16px + env(safe-area-inset-bottom, 0px)); font: 700 17px/1.3 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif; }
    .changer-feuille h2 { margin: 0; font: 400 34px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif; color: #161413; }
    .changer-feuille p { margin: 6px 0 12px; color: #161413; }
    .changer-feuille button { border: 0 !important; border-radius: 0 !important; box-shadow: none !important; cursor: pointer; min-height: 48px; text-align: left;
      padding: 10px 12px !important; background: #161413 !important; color: #fffaf0 !important; font: 400 23px/1.05 'League Gothic', 'Arial Narrow', Impact, sans-serif !important; }
    .changer-feuille .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .changer-feuille .pied { display: flex; gap: 8px; margin-top: 12px; }
    .changer-feuille .pied button { flex: 1; text-align: center; background: #d8cfc4 !important; color: #161413 !important; }
    @media (min-width: 761px) { .changer-voile { align-items: center; } }
  `;
  document.head.appendChild(st);

  // Repère : le bouton « Règles », ou la rangée de boutons des jeux qui en ont plusieurs.
  // En portrait sur téléphone on se met dessous (le titre du jeu prend la gauche), sinon à côté.
  function placer() {
    const repere = document.getElementById('boutons-haut') || document.getElementById('btn-regles');
    if (!bouton || !repere) return;
    const r = repere.getBoundingClientRect();
    if (!r.width) return;
    const dessous = matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
    bouton.style.top = (dessous ? r.bottom + 6 : r.top) + 'px';
    bouton.style.right = (dessous ? innerWidth - r.right : innerWidth - r.left + 8) + 'px';
  }

  function poser(jeu) {
    jeuPage = jeu;
    if (bouton) return;
    bouton = document.createElement('button');
    bouton.id = 'btn-changer';
    bouton.type = 'button';
    bouton.textContent = 'Changer de jeu';
    bouton.addEventListener('click', ouvrir);
    const overlay = document.getElementById('overlay');
    const entete = document.querySelector('main > header');
    if (overlay) {
      overlay.appendChild(bouton);
      document.documentElement.classList.add('a-changer');
      placer();
      window.addEventListener('resize', placer);
      // Les boutons changent de largeur (police chargée, « Recentrer » qui apparaît).
      const repere = document.getElementById('boutons-haut') || document.getElementById('btn-regles');
      if (repere && window.ResizeObserver) new ResizeObserver(placer).observe(repere);
    } else if (entete) {
      // Gribouillophone : une page à défilement, le bouton va dans son en-tête.
      bouton.style.position = 'static';
      bouton.className = 'petit';
      bouton.style.order = 1;           // passe à la ligne sur un écran étroit
      entete.insertBefore(bouton, entete.querySelector('.retour'));
    }
  }

  async function ouvrir() {
    const s = Soiree.actuelle();
    if (!s || document.querySelector('.changer-voile')) return;
    const voile = document.createElement('div');
    voile.className = 'changer-voile';
    const feuille = document.createElement('div');
    feuille.className = 'changer-feuille';
    feuille.setAttribute('role', 'dialog');
    feuille.setAttribute('aria-label', 'Changer de jeu');
    const fermer = () => voile.remove();
    voile.addEventListener('click', (e) => { if (e.target === voile) fermer(); });
    voile.appendChild(feuille);
    document.body.appendChild(voile);

    const el = (balise, texte, classe) => {
      const e = document.createElement(balise);
      if (texte) e.textContent = texte;
      if (classe) e.className = classe;
      return e;
    };
    const dessiner = (info) => {
      feuille.textContent = '';
      feuille.appendChild(el('h2', 'Changer de jeu'));
      const table = info && (info.tables || []).find((t) => t.code === s.table);
      const n = table ? (table.joueurs || []).length + Soiree.pasATable(info).length : 0;
      const bornes = (info && info.jeux) || {};
      const jeux = Object.keys(Soiree.JEUX).filter((j) => j !== jeuPage && (!n || !bornes[j] || (n >= bornes[j][0] && n <= bornes[j][1])));
      feuille.appendChild(el('p', (n && info.jeux ? 'Les jeux qui vont à ' + n + '. ' : '') +
        'Tu ouvres la salle d’attente du jeu : la partie en cours continue tant que personne ne le lance.'));
      const grille = el('div', '', 'grille');
      jeux.forEach((j) => {
        const b = el('button', Soiree.JEUX[j].icone + ' ' + Soiree.JEUX[j].titre);
        b.type = 'button';
        b.dataset.jeu = j;
        b.addEventListener('click', () => { location.href = Soiree.lienJeu(j, s.table) + '&changer=1'; });
        grille.appendChild(b);
      });
      feuille.appendChild(grille);
      const pied = el('div', '', 'pied');
      const accueil = el('button', 'Accueil'), rester = el('button', 'Rester ici');
      accueil.type = rester.type = 'button';
      accueil.addEventListener('click', () => { location.href = 'index.html'; });
      rester.addEventListener('click', fermer);
      pied.append(accueil, rester);
      feuille.appendChild(pied);
    };
    feuille.append(el('h2', 'Changer de jeu'), el('p', 'Un instant…'));
    let info = null;
    try { info = await Soiree.infoSoiree(s.code, s.serveur); } catch (e) { /* serveur injoignable : tous les jeux */ }
    dessiner(info);
  }

  window.Changer = { poser };
})();
