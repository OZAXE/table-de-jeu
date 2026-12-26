// La soirée, commune à tous les jeux du site.
//
// - Le prénom est saisi UNE fois (sur l'accueil ou dans le premier jeu) et
//   repris partout : le serveur reconnaît un joueur à son prénom d'un jeu à
//   l'autre (index, jetons et sessions changent, le prénom reste).
// - La soirée a UN code de salon pour tous les jeux. Quand quelqu'un lance un
//   autre jeu, le serveur prévient tout le monde (message « salon_jeu ») et
//   chaque téléphone ouvre tout seul la page du nouveau jeu.
// - Lancer un jeu alors qu'un AUTRE tourne demande confirmation : il est
//   remplacé pour tout le monde.
//
// Script classique (pas un module) : il est chargé avant le script du jeu et
// s'expose en window.Soiree. localStorage peut lever (navigation privée,
// données bloquées) : tout est gardé, le site marche alors sans mémoire.
(function () {
  const CLE_NOM = 'shield.nom';
  const CLE_SOIREE = 'shield.soiree';
  // Le tirage des récipients se fait des jours avant la soirée : son code est
  // gardé à part, sans l'oubli au bout de 18 h (DUREE_TIRAGE).
  const CLE_TIRAGE = 'shield.tirage';
  // Les albums des soirées passées (album.html) : la page se retrouve le lendemain, sans le lien.
  const CLE_ALBUMS = 'shield.albums';
  const ALBUMS_MAX = 5;
  const DUREE_TIRAGE = 45 * 24 * 3600 * 1000;
  const ICI = (document.currentScript && document.currentScript.src) || '';

  // Page rechargée en pleine partie : tant que personne n'a touché l'écran, le navigateur refuse
  // de vibrer et le note comme une erreur. On ne le lui demande donc pas.
  if (navigator.vibrate && navigator.userActivation) {
    const vibrer = navigator.vibrate.bind(navigator);
    navigator.vibrate = (motif) => navigator.userActivation.hasBeenActive && vibrer(motif);
  }

  // Les dernières erreurs de la page, jointes à un « Ça bugue » (commun/signaler.js).
  const erreurs = [];
  const noterErreur = (e) => {
    const x = e.reason || e.error;
    erreurs.push(String((x && x.message) || e.message || x || 'erreur').slice(0, 160) +
      (e.filename ? ' (' + e.filename.split('/').pop().split('?')[0] + ':' + e.lineno + ')' : ''));
    if (erreurs.length > 3) erreurs.shift();
  };
  window.addEventListener('error', noterErreur);
  window.addEventListener('unhandledrejection', noterErreur);

  // Les soirées de ce téléphone, gardées après la fête : le code ouvre la liste des signalements.
  const CLE_SOIREES = 'shield.soirees';
  const SOIREES_GARDEES = 8;
  function retenirSoiree(code, serveur) {
    const liste = Soiree.soirees();
    if (liste[0] && liste[0].code === code && liste[0].serveur === serveur) return;
    ecrire(CLE_SOIREES, [{ code, serveur }, ...liste.filter((x) => x.code !== code)].slice(0, SOIREES_GARDEES));
  }

  // Une soirée oubliée de la veille ne doit pas renvoyer dans un vieux salon.
  const DUREE_SOIREE = 18 * 3600 * 1000;

  // Réveil du serveur endormi (voir Soiree.appelReveil) : temps total accepté,
  // durée d'un essai, pause entre deux essais, et délai avant d'afficher le compte.
  const REVEIL_MAX = 90 * 1000;
  const REVEIL_ESSAI = 20 * 1000;
  const REVEIL_PAUSE = 1500;
  const REVEIL_SIGNALE = 2500;

  const SERVEURS = {
    render: { http: 'https://kinito-serveur.onrender.com', ws: 'wss://kinito-serveur.onrender.com' },
    local:  { http: 'http://127.0.0.1:8000',               ws: 'ws://127.0.0.1:8000' },
  };

  const JEUX = {
    kinito:     { titre: 'Kinito',     page: 'kinito-3d-jeu.html',     icone: '🎲' },
    beerbattle: { titre: 'BeerBattle', page: 'beerbattle-3d-jeu.html', icone: '🃏' },
    buckshot:   { titre: 'Buckshot',   page: 'buckshot-3d-jeu.html',   icone: '💥' },
    picolopoly: { titre: 'Picopoly',   page: 'picolopoly-3d-jeu.html', icone: '🍕' },
    menteur:    { titre: 'Cal 12',     page: 'menteur-3d-jeu.html',    icone: '⚓' },
    casino:     { titre: 'Casino',     page: 'casino-3d-jeu.html',     icone: '🎰' },
    undercover: { titre: 'Undercover', page: 'undercover-3d-jeu.html', icone: '🕵️' },
    telephone:  { titre: 'Gribouillophone', page: 'telephone-jeu.html', icone: '🖍️' },
    conquete:   { titre: 'Royaumes',   page: 'conquete-3d-jeu.html',   icone: '🏰' },
    justepinte: { titre: 'Le Juste Pinte', page: 'justepinte-3d-jeu.html', icone: '🎯' },
    coupdefeu: { titre: 'Le Coup de feu', page: 'coupdefeu-3d-jeu.html', icone: '🛎️' },
    quidenous: { titre: 'Qui de nous ?', page: 'quidenous-3d-jeu.html', icone: '👉' },
    tournee: { titre: 'La Tournée', page: 'tournee-3d-jeu.html', icone: '🏆' },
    loupgarou: { titre: 'Loup-Garou', page: 'loupgarou-3d-jeu.html', icone: '🐺' },
    pichenette: { titre: 'Pichenette FC', page: 'pichenette-3d-jeu.html', icone: '⚽' },
    mime: { titre: 'Le Mime du comptoir', page: 'mime-3d-jeu.html', icone: '🎭' },
    baratin: { titre: 'Le Baratin', page: 'baratin-3d-jeu.html', icone: '🗣️' },
    bombe: { titre: 'La Bombe', page: 'bombe-3d-jeu.html', icone: '💣' },
    encheres: { titre: 'Les Enchères', page: 'encheres-3d-jeu.html', icone: '🔨' },
    petitbac: { titre: 'Le Petit Bac du comptoir', page: 'petitbac-3d-jeu.html', icone: '🔤' },
    pacte: { titre: 'Le Pacte', page: 'pacte-3d-jeu.html', icone: '🤝' },
    eclair: { titre: 'Les Épreuves éclair', page: 'eclair-3d-jeu.html', icone: '⚡' },
    bourse: { titre: 'La Bourse du comptoir', page: 'bourse-3d-jeu.html', icone: '📈' },
    poste: { titre: 'Le Poste-frontière', page: 'poste-3d-jeu.html', icone: '🛂' },
    casse: { titre: 'Le Casse', page: 'casse-3d-jeu.html', icone: '💰' },
    blackout: { titre: 'Black-out', page: 'blackout-3d-jeu.html', icone: '💡' },
    patrons: { titre: 'Les Patrons de bar', page: 'patrons-3d-jeu.html', icone: '🍻' },
    comptoirs: { titre: 'La Guerre des comptoirs', page: 'comptoirs-3d-jeu.html', icone: '⚔️' },
    faussaire: { titre: 'Le Faussaire', page: 'faussaire-3d-jeu.html', icone: '🎨' },
    curseur: { titre: 'Le Curseur', page: 'curseur-3d-jeu.html', icone: '🎯' },
  };

  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) { return null; }
  }
  function ecrire(cle, valeur) {
    try {
      if (valeur == null) localStorage.removeItem(cle);
      else localStorage.setItem(cle, JSON.stringify(valeur));
    } catch (e) { /* tant pis */ }
  }
  // Une question au serveur, 8 s au plus : sur un Wi-Fi sans Internet, la réponse n'arrive jamais
  // et « Démarrer » ou « Rejoindre » ne faisaient plus rien. Refus du serveur (trop de demandes) : erreur aussi.
  async function lireVite(adresse) {
    const abandon = new AbortController();
    const delai = setTimeout(() => abandon.abort(), 8000);
    try {
      const rep = await fetch(adresse, { signal: abandon.signal });
      if (!rep.ok) throw new Error('réponse ' + rep.status);
      return await rep.json();
    } finally { clearTimeout(delai); }
  }

  // Le prénom voyage dans l'adresse de connexion : une barre « / » ou un prénom fait
  // seulement de points n'y passe pas. On coupe par caractères entiers : un emoji
  // coupé en deux rendait l'adresse illisible.
  function propre(nom) {
    const n = Array.from(String(nom || '').replace(/\s+/g, ' ').trim().replace(/\//g, '-')).slice(0, 16).join('').trim();
    return /^\.*$/.test(n) || !/[^\s\u200b-\u200f\u2060\ufeff]/.test(n) ? '' : n;
  }

  // Polices de l'identité du site (da/mur.css, da/affiche.css), avec un repli pour les pages qui ne les chargent pas.
  const POLICE_TITRE = "'League Gothic', 'Arial Narrow', Impact, sans-serif";
  const POLICE_TEXTE = "'Archivo Narrow', 'Arial Narrow', Arial, sans-serif";

  // Bandeau discret en haut de l'écran, au-dessus de tout (scène 3D comprise).
  let bandeau = null;
  function afficherBandeau(texte, boutons) {
    clearTimeout(finTourInactif);
    if (!bandeau) {
      bandeau = document.createElement('div');
      bandeau.setAttribute('role', 'status');
      bandeau.style.cssText = [
        'position:fixed', 'left:12px', 'right:12px', 'top:max(12px, env(safe-area-inset-top))',
        'z-index:99999', 'display:flex', 'flex-wrap:wrap', 'align-items:center', 'gap:8px 12px',
        'padding:12px 14px', 'background:#fffaf0', 'box-shadow:0 6px 24px rgba(0,0,0,.6)',
        'color:#161413', 'font:700 17px/1.3 ' + POLICE_TEXTE, 'max-width:560px',
        'margin:0 auto',
      ].join(';');
      document.body.appendChild(bandeau);
    }
    bandeau.textContent = '';
    const t = document.createElement('span');
    t.style.flex = '1 1 200px';
    t.textContent = texte;
    bandeau.appendChild(t);
    (boutons || []).forEach(([libelle, action, discret]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = libelle;
      b.style.cssText = 'border:0;padding:10px 14px 8px;font:400 20px/1 ' + POLICE_TITRE + ';cursor:pointer;' +
        (discret ? 'background:#d8cfc4;color:#161413' : 'background:#161413;color:#fffaf0');
      b.addEventListener('click', action);
      bandeau.appendChild(b);
    });
    bandeau.style.display = 'flex';
  }
  function cacherBandeau() {
    if (bandeau) bandeau.style.display = 'none';
  }

  // Confirmation dessinée dans la page. Surtout pas confirm() : la boîte
  // native fige toute la page (battement de cœur compris) ; un joueur qui
  // met plus de 25 s à répondre était alors déclaré parti par le serveur,
  // sa connexion coupée, et son « oui » partait dans le vide.
  // ---------------- Animation de défaite (et petite victoire) ----------------
  // =====================================================================
  // ÉCRANS DE RÉSULTAT, communs à tous les jeux
  //
  // Le serveur annonce « table_resultat » à toute la table (manche de
  // Kinito, fin de partie de chaque jeu...). TOUT LE MONDE voit le même
  // écran : qui perd, qui gagne, et combien chacun boit. Le titre est
  // personnel (« Perdu ! », « Bien joué ! », « Fin de la manche ») et la
  // ligne du joueur est mise en avant. L'écran est une affiche déchirée :
  // rouge quand on perd, jaune quand on gagne, papier sinon ; il se ferme
  // seul après quelques secondes, ou d'un toucher.
  //
  // annonce() : la grande annonce d'un coup de jeu (un tir, une révélation),
  // en haut de l'écran, au-dessus de la 3D.
  // =====================================================================
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];
  function stylesResultat() {
    if (document.getElementById('styles-resultat')) return;
    const st = document.createElement('style');
    st.id = 'styles-resultat';
    st.textContent = `
      /* Une affiche déchirée : aplat vif, trame de points, encre noire. Mêmes couleurs que da/mur.css. */
      .res-voile, .res-annonce { --encre-res: #161413; --papier-res: #fffaf0; --titre-res: 'League Gothic', 'Arial Narrow', Impact, sans-serif;
        --texte-res: 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif; }
      .res-voile { position: fixed; inset: 0; z-index: 99993; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; overflow: hidden auto; padding: 16px;
        --fond-res: #fffaf0; font: 700 18px/1.25 var(--texte-res); animation: res-entre 0.35s ease-out both; cursor: pointer; background: var(--encre-res); }
      .res-voile.sort { animation: res-sort 0.35s ease-in forwards; }
      .res-voile.perdu { --fond-res: #ff5232; }
      .res-voile.gagne { --fond-res: #ffcf24; }
      .res-carte { position: relative; z-index: 2; width: min(440px, 100%); box-sizing: border-box; text-align: center; color: var(--encre-res);
        padding: 30px 18px 26px; background: radial-gradient(circle, rgba(22, 20, 19, 0.2) 0 2.4px, transparent 2.8px) 0 0 / 12px 12px, var(--fond-res);
        clip-path: polygon(0 5px, 6% 11px, 12% 3px, 19% 9px, 26% 2px, 33% 8px, 41% 4px, 49% 12px, 57% 3px, 64% 9px, 72% 1px, 80% 8px, 88% 4px, 95% 11px, 100% 3px,
          calc(100% - 3px) 30%, 100% 62%, calc(100% - 4px) 85%, 100% calc(100% - 6px), 93% calc(100% - 12px), 85% calc(100% - 3px), 77% calc(100% - 10px), 69% calc(100% - 2px),
          61% calc(100% - 8px), 52% calc(100% - 13px), 44% calc(100% - 4px), 36% calc(100% - 10px), 27% calc(100% - 2px), 18% calc(100% - 9px), 9% calc(100% - 4px), 0 calc(100% - 11px), 4px 70%, 0 38%);
        animation: res-secousse 0.5s 0.45s both; }
      .res-emoji { font-size: 64px; line-height: 1; display: inline-block; animation: res-chute 0.9s cubic-bezier(.3, 1.6, .5, 1) both; }
      .res-titre { margin-top: 4px; font: 400 clamp(64px, 21vw, 96px)/0.9 var(--titre-res); overflow-wrap: anywhere; animation: res-titre 0.5s 0.3s both; }
      .res-sous { margin-top: 8px; font-size: 20px; animation: res-titre 0.5s 0.45s both; }
      .res-moi { display: inline-block; margin-top: 14px; padding: 10px 18px 7px; background: var(--encre-res); color: var(--papier-res);
        font: 400 34px/1 var(--titre-res); transform: rotate(-1.5deg); animation: res-monte 0.5s 0.6s backwards; }
      .res-liste { margin: 16px auto 0; display: flex; flex-direction: column; border-bottom: 3px solid var(--encre-res); animation: res-monte 0.45s 0.75s both; }
      .res-ligne { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-top: 3px solid var(--encre-res); font-size: 19px; text-align: left; }
      .res-ligne .n { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .res-ligne .g { white-space: nowrap; }
      .res-ligne.moi { background: var(--encre-res); color: var(--papier-res); }
      .res-fermer { margin-top: 14px; font-size: 15px; animation: res-monte 0.4s 1s both; }
      .res-pluie { position: absolute; z-index: 1; top: -60px; font-size: 32px; pointer-events: none; animation: res-pluie linear forwards; }
      .res-annonce { position: fixed; left: calc(var(--zone-gauche, 0px) + 8px); right: calc(var(--zone-droite, 0px) + 8px); top: calc(var(--haut-libre, 16vh) + 6px); z-index: 99970; text-align: center; pointer-events: none; }
      .res-annonce .gros { font: 400 clamp(52px, 17vmin, 120px)/0.95 var(--titre-res); color: var(--c); text-shadow: 0 3px 0 var(--encre-res), 0 0 14px rgba(0, 0, 0, 0.75); animation: res-pop 0.45s cubic-bezier(.2, 1.6, .4, 1) both; }
      .res-annonce .petit { display: inline-block; margin-top: 10px; padding: 8px 16px; background: var(--encre-res); color: var(--papier-res);
        font: 700 clamp(18px, 5vw, 24px)/1.2 var(--texte-res); animation: res-monte 0.4s 0.12s both; }
      .res-annonce.sort { animation: res-sort 0.3s ease-in forwards; }
      .res-flash { position: fixed; inset: 0; z-index: 99969; pointer-events: none; background: var(--c); animation: res-flash 0.6s ease-out forwards; }
      @keyframes res-entre { from { opacity: 0; } to { opacity: 1; } }
      @keyframes res-sort { to { opacity: 0; } }
      @keyframes res-chute { 0% { transform: translateY(-120vh) rotate(-30deg) scale(.6); } 70% { transform: translateY(0) rotate(8deg) scale(1.1); } 100% { transform: none; } }
      @keyframes res-titre { from { opacity: 0; transform: scale(1.8); } to { opacity: 1; transform: none; } }
      @keyframes res-monte { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
      @keyframes res-pop { from { opacity: 0; transform: scale(2.2) rotate(-6deg); } to { opacity: 1; transform: none; } }
      @keyframes res-flash { 0% { opacity: 0.5; } 100% { opacity: 0; } }
      @keyframes res-secousse { 0%, 100% { transform: none; } 20% { transform: translateX(-14px) rotate(-2deg); } 40% { transform: translateX(12px) rotate(2deg); }
        60% { transform: translateX(-8px); } 80% { transform: translateX(5px); } }
      @keyframes res-pluie { to { transform: translateY(115vh) rotate(var(--tour, 200deg)); } }
      @media (prefers-reduced-motion: reduce) { .res-carte, .res-emoji, .res-titre, .res-sous, .res-moi, .res-liste, .res-annonce .gros, .res-annonce .petit { animation: none; } .res-pluie, .res-flash { display: none; } }
    `;
    document.head.appendChild(st);
  }

  const egal = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
  function texteDose(n, passe) {
    if (n === null) return passe ? 'cul sec' : 'cul sec !';
    if (typeof n === 'number' && n > 0) return (passe ? '' : '+') + n + ' gorgée' + (n > 1 ? 's' : '');
    return passe ? '0 gorgée' : '';
  }

  // donnees : {
  //   evt: 'manche' | 'victoire',
  //   perdants: [noms], gagnants: [noms],
  //   gorgees: { nom: n | null (cul sec) }  -> à boire MAINTENANT,
  //   bues:    { nom: n }                   -> déjà bues (bilan, ex. Buckshot),
  //   joueurs: [noms] (facultatif : pour lister aussi ceux qui ne boivent pas),
  //   notes:   { nom: texte } (facultatif : ce qu'on écrit à droite quand il ne boit pas,
  //            ex. « distribue 2 🍺 » au casino),
  //   titre, sous (facultatifs : remplacent les textes par défaut),
  //   duree (s, défaut 5.5)
  // }
  let ecranCourant = null;
  function ecranResultat(d) {
    stylesResultat();
    if (ecranCourant) ecranCourant.remove();
    const moi = Soiree.nom();
    const perdants = d.perdants || [], gagnants = d.gagnants || [];
    const gorgees = d.gorgees || {}, bues = d.bues || null;
    const perdu = !!moi && perdants.some(n => egal(n, moi));
    const gagne = !!moi && !perdu && gagnants.some(n => egal(n, moi));
    const partie = d.evt === 'victoire';

    const voile = document.createElement('div');
    voile.className = 'res-voile ' + (perdu ? 'perdu' : gagne ? 'gagne' : 'neutre');
    voile.setAttribute('role', 'alertdialog');
    voile.setAttribute('aria-live', 'assertive');
    const carte = document.createElement('div');
    carte.className = 'res-carte';
    const emoji = document.createElement('div');
    emoji.className = 'res-emoji';
    emoji.textContent = perdu ? hasard(['💀', '🥴', '🤡', '😵', '🫠']) : gagne ? hasard(['🏆', '👑', '🥇']) : (partie ? '🏁' : '🍻');
    const titre = document.createElement('div');
    titre.className = 'res-titre';
    titre.textContent = d.titre || (perdu ? hasard(['Perdu !', 'Aïe aïe aïe…', 'Raté !']) : gagne ? hasard(['Bien joué !', 'Victoire !'])
      : partie ? 'Fin de la partie' : 'Fin de la manche');
    const sous = document.createElement('div');
    sous.className = 'res-sous';
    const liste = (l) => l.length > 2 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l.join(' et ');
    sous.textContent = d.sous || [
      gagnants.length ? liste(gagnants) + (gagnants.length > 1 ? ' gagnent' : ' gagne') + (partie ? ' la partie' : ' la manche') : '',
      perdants.length ? liste(perdants) + (perdants.length > 1 ? ' perdent' : ' perd') + (partie && !gagnants.length ? ' la partie' : '') : '',
    ].filter(Boolean).join(' · ');
    carte.append(emoji, titre, sous);

    // Ma dose, en gros : c'est ce qu'il faut voir de loin.
    const maDose = moi ? Object.keys(gorgees).find(n => egal(n, moi)) : undefined;
    if (maDose !== undefined && (gorgees[maDose] === null || gorgees[maDose] > 0)) {
      const m = document.createElement('div');
      m.className = 'res-moi';
      m.textContent = '🍺 Tu bois : ' + texteDose(gorgees[maDose], true);
      carte.appendChild(m);
    }

    // Toute la table : perdants d'abord, puis les autres, puis les gagnants.
    const noms = [];
    const ajouter = (n) => { if (n && !noms.some(x => egal(x, n))) noms.push(n); };
    perdants.forEach(ajouter);
    Object.keys(gorgees).forEach(ajouter);
    if (bues) Object.keys(bues).sort((a, b) => (bues[b] || 0) - (bues[a] || 0)).forEach(ajouter);
    (d.joueurs || []).forEach(ajouter);
    gagnants.forEach(ajouter);
    if (noms.length) {
      const l = document.createElement('div');
      l.className = 'res-liste';
      noms.forEach(n => {
        const ligne = document.createElement('div');
        const estPerdant = perdants.some(x => egal(x, n)), estGagnant = gagnants.some(x => egal(x, n));
        ligne.className = 'res-ligne' + (estPerdant ? ' perdant' : estGagnant ? ' gagnant' : '') + (moi && egal(n, moi) ? ' moi' : '');
        const a = document.createElement('span');
        a.className = 'n';
        a.textContent = (estPerdant ? '💀 ' : estGagnant ? '🏆 ' : '') + n + (moi && egal(n, moi) ? ' (toi)' : '');
        const b = document.createElement('span');
        b.className = 'g';
        const k = Object.keys(gorgees).find(x => egal(x, n));
        if (k !== undefined && (gorgees[k] === null || gorgees[k] > 0)) b.textContent = '🍺 ' + texteDose(gorgees[k], false);
        else if (bues) { const kb = Object.keys(bues).find(x => egal(x, n)); b.textContent = '🍺 ' + texteDose(kb !== undefined ? bues[kb] : 0, true); }
        else {
          const kn = d.notes ? Object.keys(d.notes).find(x => egal(x, n)) : undefined;
          b.textContent = kn !== undefined ? d.notes[kn] : estGagnant ? 'ne boit pas' : '';
        }
        ligne.append(a, b);
        l.appendChild(ligne);
      });
      carte.appendChild(l);
    }
    const fermer = document.createElement('div');
    fermer.className = 'res-fermer';
    fermer.textContent = 'Touche pour fermer';
    carte.appendChild(fermer);
    voile.appendChild(carte);

    if (perdu || gagne) {
      const pluie = perdu ? ['🍺', '💀', '🤡', '🍺', '🥴'] : ['🎉', '✨', '🏆', '🎊'];
      for (let i = 0; i < 14; i++) {
        const g = document.createElement('span');
        g.className = 'res-pluie';
        g.textContent = hasard(pluie);
        g.style.left = Math.round(Math.random() * 96) + 'vw';
        g.style.animationDuration = (1.4 + Math.random() * 1.2).toFixed(2) + 's';
        g.style.animationDelay = (0.2 + Math.random() * 0.9).toFixed(2) + 's';
        g.style.setProperty('--tour', Math.round(Math.random() * 360 - 180) + 'deg');
        voile.appendChild(g);
      }
      try { if (navigator.vibrate) navigator.vibrate(perdu ? [90, 60, 220] : [40, 40, 40]); } catch (e) { /* pas de vibreur */ }
    }
    const fin = () => {
      if (!voile.isConnected) return;
      voile.classList.add('sort');
      setTimeout(() => voile.remove(), 360);
      if (ecranCourant === voile) ecranCourant = null;
    };
    voile.addEventListener('click', fin);
    document.body.appendChild(voile);
    ecranCourant = voile;
    setTimeout(fin, (d.duree || 5.5) * 1000);
  }

  // La partie affichée existe-t-elle encore sur le serveur ? S'il a redémarré
  // (nouvelle version) ou si toute la table est partie trop longtemps, on se
  // reconnecte à un salon vide : la page gardait l'ancien plateau, figé, sans
  // rien dire. « ton_index » donne le jeu de la table (null : plus aucun).
  let partieVue = false, partiePerdue = null;
  // Le jeu de la table au dernier message. S'il change sans que « salon_jeu » soit arrivé
  // (téléphone coupé à ce moment-là), on suit quand même le groupe : la page restait
  // sinon sur l'ancienne partie, figée sur « Au tour de… », sans rien dire.
  let jeuTable;
  function suivrePartie(msg, jeuPage) {
    if ((msg.type === 'ton_index' || msg.type === 'salon_jeu') && msg.jeu !== undefined) {
      const avant = jeuTable;
      jeuTable = msg.jeu;
      if (msg.type === 'ton_index' && avant !== undefined && msg.jeu && msg.jeu !== avant && msg.jeu !== jeuPage) {
        clearTimeout(partiePerdue);
        suivreGroupe(msg.jeu);
        return;
      }
    }
    if ((msg.type === 'ton_index' || msg.type === 'salon_jeu') && msg.jeu) {
      partieVue = msg.jeu === jeuPage;
      clearTimeout(partiePerdue);
      partiePerdue = null;
    } else if (msg.type === 'ton_index' && msg.jeu === null && partieVue && !partiePerdue) {
      // Un court délai : quand un autre jeu remplace celui-ci, le serveur
      // passe aussi par une table sans jeu, juste avant d'annoncer le nouveau.
      partiePerdue = setTimeout(() => {
        const s = ici();
        afficherBandeau('La partie n’existe plus (le serveur a redémarré). Retour en salle d’attente…');
        partiePerdue = setTimeout(() => { location.href = Soiree.lienJeu(jeuPage, s && s.table); }, 3000);
      }, 1500);
    }
  }

  // Le groupe a changé de jeu : on ouvre sa page.
  let depart = null;
  function suivreGroupe(jeu, titre, page) {
    if (depart) clearTimeout(depart);
    const s = ici();
    afficherBandeau('Le groupe passe à ' + (titre || (JEUX[jeu] || {}).titre || 'un autre jeu') + '…');
    depart = setTimeout(() => { location.href = Soiree.lienJeu(page || jeu, s && s.table); }, 1200);
  }

  // La Grande Soirée (commun/grande-soiree.js) : le serveur enchaîne les jeux lui-même.
  let grandeSoiree = null;       // sa phase, null hors Grande Soirée
  function recevoirGrandeSoiree(msg, jeuPage) {
    if (msg.type === 'gs_etat') {
      grandeSoiree = msg.phase === 'fermee' ? null : msg.phase;
      if (grandeSoiree && grandeSoiree !== 'jeu') {
        // Entre deux jeux, la table n'a plus de partie : c'est voulu, elle n'est pas perdue.
        clearTimeout(partiePerdue);
        partiePerdue = null;
        partieVue = false;
        cacherBandeau();
      }
      // Téléphone rallumé ou page rouverte sur un autre jeu : il rattrape la table sans rien demander.
      const enCours = grandeSoiree === 'jeu' && msg.moi && (msg.programme || []).find((j) => j.etat === 'en_cours');
      if (enCours && enCours.jeu !== jeuPage && !depart) suivreGroupe(enCours.jeu);
    }
    chargerScript('grande-soiree.js', 'GrandeSoiree', () => GrandeSoiree.recevoir(msg));
  }
  // Un script de commun/, chargé la première fois qu'on en a besoin. Les suites passent dans l'ordre.
  const scriptsAttendus = {};
  function chargerScript(fichier, nom, suite) {
    if (window[nom]) { suite(); return; }
    if (!ICI) return;
    if (scriptsAttendus[nom]) { scriptsAttendus[nom].push(suite); return; }
    scriptsAttendus[nom] = [suite];
    const sc = document.createElement('script');
    sc.src = ICI.replace(/soiree\.js(\?.*)?$/, fichier);
    sc.onload = () => { scriptsAttendus[nom].forEach((f) => f()); delete scriptsAttendus[nom]; };
    // Réseau coupé : le prochain état retentera.
    sc.onerror = () => { delete scriptsAttendus[nom]; sc.remove(); };
    document.head.appendChild(sc);
  }

  // Kinito, Buckshot, BeerBattle : un joueur qui ne fait rien pendant 90 s perd
  // son tour. Le serveur le prévient, puis dit à la table pourquoi ça avance.
  let finTourInactif = null;
  function suivreInactif(msg) {
    if (msg.type !== 'tour_bientot_passe' && msg.type !== 'tour_passe') return false;
    const prevenir = msg.type === 'tour_bientot_passe';
    afficherBandeau(prevenir
      ? 'La table t’attend : ton tour passe dans ' + msg.secondes + ' s.'
      : msg.nom + ' n’a pas joué : son tour passe.');
    if (prevenir && navigator.vibrate) navigator.vibrate(200);
    clearTimeout(finTourInactif);
    finTourInactif = setTimeout(cacherBandeau, prevenir ? 8000 : 4000);
    return true;
  }

  // Le signal « à toi » : deux notes fabriquées par le navigateur (aucun fichier
  // à charger). Un téléphone n'accepte le son qu'après un toucher : on prépare
  // donc la sortie audio au premier, et on la rouvre aux suivants (un iPhone la
  // coupe quand l'écran s'éteint).
  let audio = null;
  function preparerSon() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audio) audio = new Audio();
      if (audio.state !== 'running') { const p = audio.resume(); if (p) p.catch(() => { /* refusé : au prochain toucher */ }); }
    } catch (e) { audio = null; /* pas de son : l'annonce reste */ }
  }
  ['touchend', 'click', 'keydown'].forEach((t) => document.addEventListener(t, preparerSon, { capture: true, passive: true }));

  function sonnerTour() {
    try { if (navigator.vibrate) navigator.vibrate([140, 70, 140]); } catch (e) { /* pas de vibreur */ }
    if (!audio || audio.state !== 'running') return false;
    try {
      [[659.3, 0], [987.8, 0.16]].forEach(([frequence, debut]) => {
        const t = audio.currentTime + debut;
        const note = audio.createOscillator(), volume = audio.createGain();
        note.type = 'triangle';
        note.frequency.value = frequence;
        volume.gain.setValueAtTime(0.0001, t);
        volume.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        note.connect(volume);
        volume.connect(audio.destination);
        note.start(t);
        note.stop(t + 0.5);
      });
      return true;
    } catch (e) { return false; }
  }

  let annonceCourante = null, minuteurAnnonce = null;
  function annonce(gros, petit, { couleur = '#f4f1ea', duree = 1.8, flash = false, vibrer = null } = {}) {
    stylesResultat();
    if (annonceCourante) annonceCourante.remove();
    clearTimeout(minuteurAnnonce);
    const a = document.createElement('div');
    a.className = 'res-annonce';
    a.setAttribute('role', 'status');
    a.style.setProperty('--c', couleur);
    const g = document.createElement('div'); g.className = 'gros'; g.textContent = gros; a.appendChild(g);
    if (petit) { const p = document.createElement('div'); p.className = 'petit'; p.textContent = petit; a.appendChild(p); }
    if (flash) {
      const f = document.createElement('div'); f.className = 'res-flash'; f.style.setProperty('--c', couleur);
      document.body.appendChild(f); setTimeout(() => f.remove(), 700);
    }
    if (vibrer) { try { if (navigator.vibrate) navigator.vibrate(vibrer); } catch (e) { /* pas de vibreur */ } }
    document.body.appendChild(a);
    annonceCourante = a;
    minuteurAnnonce = setTimeout(() => { a.classList.add('sort'); setTimeout(() => { a.remove(); if (annonceCourante === a) annonceCourante = null; }, 320); }, duree * 1000);
  }

  function animerResultat(msg) {
    if (!Array.isArray(msg.perdants)) return;
    // Laisse le jeu jouer son propre coup (révélation, tir) d'abord.
    setTimeout(() => ecranResultat({
      evt: msg.evt, perdants: msg.perdants, gagnants: msg.gagnants || [],
      gorgees: msg.gorgees || {}, bues: msg.bues || null, joueurs: msg.joueurs || [], notes: msg.notes || null,
    }), msg.delai != null ? msg.delai : 1200);
  }

  function confirmer(texte, oui, non) {
    return new Promise((resolve) => {
      const voile = document.createElement('div');
      voile.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,9,9,.8);display:grid;place-items:center;padding:20px';
      const boiteC = document.createElement('div');
      boiteC.setAttribute('role', 'dialog');
      boiteC.style.cssText = 'max-width:420px;width:100%;box-sizing:border-box;background:#fffaf0;color:#161413;padding:22px 18px 18px;' +
        'font:700 18px/1.35 ' + POLICE_TEXTE;
      const p = document.createElement('p');
      p.style.whiteSpace = 'pre-line';
      p.textContent = texte;
      const ligne = document.createElement('div');
      ligne.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap';
      const bouton = (libelle, valeur, principal) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = libelle;
        b.style.cssText = 'border:0;padding:12px 16px 9px;font:400 22px/1 ' + POLICE_TITRE + ';cursor:pointer;' +
          (principal ? 'background:#ff5232;color:#161413' : 'background:#d8cfc4;color:#161413');
        b.addEventListener('click', () => { voile.remove(); resolve(valeur); });
        return b;
      };
      ligne.append(bouton(non || 'Annuler', false, false), bouton(oui || 'Confirmer', true, true));
      boiteC.append(p, ligne);
      voile.appendChild(boiteC);
      document.body.appendChild(voile);
    });
  }

  // Jeu de la page ouverte (connu dès sa première connexion). Sert au réveil
  // du téléphone : s'il dormait pendant que le groupe changeait de jeu, il a
  // pu rater l'annonce « salon_jeu » (connexion restée ouverte mais muette),
  // et la page croirait encore jouer à l'ancien jeu.
  let jeuDeLaPage = null;
  // La table de cette page. Celle en mémoire du téléphone peut changer dans un autre onglet
  // (autre table, soirée quittée) : une page de jeu ne s'y fie pas.
  let tablePage = null;
  const ici = () => (jeuDeLaPage && tablePage) || Soiree.actuelle();
  let absentsLus = 0;            // dernière lecture de Soiree.suivreAbsents
  let texteAbsents = '';         // dernière liste de Soiree.suivreAbsents, gardée quand la salle d'attente se redessine
  let questionPosee = false;     // « Remplacer la partie ? » déjà à l'écran
  let jeuConnu = null;           // le jeu de la table quand on est venu par « Changer de jeu »
  // Parti choisir un autre jeu sans que personne le lance : sa partie continue sans lui. On le lui
  // rappelle une fois, un peu plus tard (sinon chacun attend dans une salle différente).
  let rappel = null;
  function rappelerPartie(jeuPage) {
    clearTimeout(rappel);
    rappel = setTimeout(async () => {
      const s = ici();
      if (!s || depart) return;
      try {
        const info = await Soiree.info(s.table, s.serveur);
        if (depart || !info.existe || info.fini || info.jeu !== jeuConnu || info.jeu === jeuPage) return;
        afficherBandeau('La partie de ' + JEUX[info.jeu].titre + ' continue à ta table.', [
          ['Y retourner', () => { location.href = Soiree.lienJeu(info.jeu, s.table); }],
          ['Rester ici', cacherBandeau, true],
        ]);
      } catch (e) { /* serveur injoignable : rien à dire */ }
    }, 20000);
  }

  function memoriserAlbum(id) {
    const avant = Soiree.albums(), premier = avant[0];
    if (premier && premier.id === id && Date.now() - premier.vu < 60000) return;
    ecrire(CLE_ALBUMS, [{ id, vu: Date.now() }, ...avant.filter((a) => a.id !== id)].slice(0, ALBUMS_MAX));
    if (!premier || premier.id !== id) window.dispatchEvent(new Event('shield-album'));
  }

  const Soiree = {
    JEUX,
    SERVEURS,

    // --- Écrans communs : résultat de manche / partie, annonce d'un coup ---
    ecranResultat,
    annonce,
    sonnerTour,

    // --- Prénom ---
    propre,
    nom() { return propre(lire(CLE_NOM)); },
    definirNom(nom) {
      nom = propre(nom);
      if (nom) ecrire(CLE_NOM, nom);
      return nom;
    },

    // --- Soirée en cours ---
    // code : la soirée (4 lettres, c'est aussi sa table 1) ;
    // table : la table où l'on joue ("ABCD", "ABCD-2"...).
    actuelle() {
      const s = lire(CLE_SOIREE);
      if (!s || !/^[A-Z]{4}$/.test(s.code || '')) return null;
      if (Date.now() - (s.vu || 0) > DUREE_SOIREE) { ecrire(CLE_SOIREE, null); return null; }
      if (!Soiree.estTable(s.table) || Soiree.soireeDe(s.table) !== s.code) s.table = s.code;
      return s;
    },
    estTable(code) { return /^[A-Z]{4}(-[2-9])?$/.test(String(code || '')); },
    soireeDe(code) { return String(code || '').split('-')[0]; },
    numeroTable(code) { const n = String(code || '').split('-')[1]; return n ? Number(n) : 1; },
    // Dans une page de jeu : la table où elle est connectée. Ailleurs : la soirée en cours.
    ici,
    // Appelé à chaque connexion d'une page de jeu, et par l'accueil.
    memoriser(code, serveur) {
      code = String(code || '').toUpperCase();
      if (!Soiree.estTable(code)) return;
      tablePage = { code: Soiree.soireeDe(code), table: code, serveur: SERVEURS[serveur] ? serveur : 'render', vu: Date.now() };
      ecrire(CLE_SOIREE, tablePage);
      retenirSoiree(tablePage.code, tablePage.serveur);
    },
    oublier() { ecrire(CLE_SOIREE, null); },
    // [{ code, serveur }], la plus récente d'abord.
    soirees() {
      const l = lire(CLE_SOIREES);
      return Array.isArray(l) ? l.filter((x) => x && /^[A-Z]{4}$/.test(x.code || '')) : [];
    },

    // --- Le drapeau « Ça bugue » / « Trop long » (commun/signaler.js) ---
    erreurs,
    signalement(jeu) { chargerScript('signaler.js', 'Signaler', () => Signaler.poser(jeu)); },

    // --- Tirage des récipients (tirage.html) : le code reste jusqu'au soir ---
    tirage() {
      const t = lire(CLE_TIRAGE);
      if (!t || !/^[A-Z]{4}$/.test(t.code || '')) return null;
      if (Date.now() - (t.vu || 0) > DUREE_TIRAGE) { ecrire(CLE_TIRAGE, null); return null; }
      return { code: t.code, serveur: SERVEURS[t.serveur] ? t.serveur : 'render' };
    },
    memoriserTirage(code, serveur) {
      code = Soiree.soireeDe(String(code || '').toUpperCase());
      if (!/^[A-Z]{4}$/.test(code)) return;
      ecrire(CLE_TIRAGE, { code, serveur: SERVEURS[serveur] ? serveur : 'render', vu: Date.now() });
    },
    oublierTirage() { ecrire(CLE_TIRAGE, null); },

    http(serveur) { return (SERVEURS[serveur] || SERVEURS.render).http; },

    // --- Réveil du serveur ---
    // Sur le plan gratuit de Render, le serveur s'endort après 15 min sans
    // requête et met 30 à 60 s à se réveiller. Pendant ce temps, l'appel
    // échoue ou reste suspendu : on réessaie tout seul et on affiche le compte.
    // surAttente(secondes) n'est appelé que si l'attente dure (serveur endormi).
    async appelReveil(url, surAttente, dureeMax) {
      const debut = Date.now();
      const max = dureeMax || REVEIL_MAX;
      let minuteur = null;
      if (surAttente) {
        minuteur = setInterval(() => {
          const ms = Date.now() - debut;
          if (ms >= REVEIL_SIGNALE) surAttente(Math.round(ms / 1000));
        }, 1000);
      }
      try {
        for (;;) {
          const reste = max - (Date.now() - debut);
          if (reste <= 0) throw new Error('serveur injoignable');
          const abandon = new AbortController();
          const delai = setTimeout(() => abandon.abort(), Math.min(REVEIL_ESSAI, reste));
          try {
            const rep = await fetch(url, { signal: abandon.signal, cache: 'no-store' });
            // 502/503 : la page d'attente de Render, pas encore notre serveur.
            if (rep.status < 500) return rep;
          } catch (e) { /* endormi ou réseau coupé : on réessaie */ }
          finally { clearTimeout(delai); }
          await new Promise((ok) => setTimeout(ok, REVEIL_PAUSE));
        }
      } finally {
        if (minuteur) clearInterval(minuteur);
      }
    },
    // Vrai quand le serveur répond (après l'avoir attendu s'il dormait).
    async attendreServeur(serveur, surAttente) {
      try { await Soiree.appelReveil(Soiree.http(serveur) + '/', surAttente); return true; }
      catch (e) { return false; }
    },
    texteReveil(secondes) {
      return 'Le serveur se réveille… ' + secondes + ' s (ça peut prendre une minute)';
    },
    // Coup de sonnette dès l'ouverture d'une page : le serveur démarre pendant
    // qu'on tape son prénom. On n'attend pas la réponse.
    reveiller(serveur) {
      try { fetch(Soiree.http(serveur) + '/', { cache: 'no-store' }).catch(() => {}); } catch (e) { /* tant pis */ }
    },
    async info(code, serveur) {
      return lireVite(Soiree.http(serveur) + '/salon/' + encodeURIComponent(code));
    },
    // nom : se compter présent dans la soirée (la liste « Dans la soirée » de l'accueil)
    // table : la sienne, pour qu'on puisse le rejoindre depuis la liste des présents
    async infoSoiree(code, serveur, nom, table) {
      const info = await lireVite(Soiree.http(serveur) + '/soiree/' + encodeURIComponent(code) +
        (nom ? '?nom=' + encodeURIComponent(nom) + (table ? '&table=' + encodeURIComponent(table) : '') : ''));
      if (info.album) memoriserAlbum(info.album);
      return info;
    },
    // Les albums gardés sur ce téléphone, le plus récent d'abord : [{ id, vu }].
    albums() {
      const l = lire(CLE_ALBUMS);
      return Array.isArray(l) ? l.filter((a) => a && /^[0-9a-f]{24}$/.test(a.id)) : [];
    },
    // L'hôte d'un jeu en parallèle est-il parti de la soirée (ni table, ni page, ni accueil) ?
    async hoteAbsent(hote, code, serveur) {
      try {
        const info = await Soiree.infoSoiree(code, serveur);
        return !!info.existe && Array.isArray(info.presents) && !info.presents.some((x) => egal(x.nom, hote));
      } catch (e) { return false; }
    },
    async nouvelleTable(code, serveur) {
      const rep = await fetch(Soiree.http(serveur) + '/soiree/' + encodeURIComponent(code) + '/nouvelle-table');
      return rep.json();
    },
    // Salle d'attente : qui est dans la soirée sans être assis à une table. L'élément se remplit
    // seul, et se met à jour tant qu'il est affiché.
    suivreAbsents(element) {
      const s = ici();
      if (!s) return element;
      element.textContent = texteAbsents;
      element.style.display = texteAbsents ? '' : 'none';
      const lire = async () => {
        if (!element.isConnected) return;
        // La salle d'attente se redessine à chaque arrivée : à vingt, ces lectures
        // dépassaient ce que le serveur accepte d'un même Wi-Fi.
        const attente = absentsLus + 4000 - Date.now();
        if (attente > 0) { setTimeout(lire, attente); return; }
        if (!document.hidden) {
          absentsLus = Date.now();
          try {
            const info = await Soiree.infoSoiree(s.code, s.serveur);
            const noms = Soiree.pasATable(info).map((x) => x.nom);
            const debut = noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0];
            texteAbsents = !noms.length ? '' : debut + (noms.length > 1 ? ' sont dans la soirée, mais pas encore à table.' : ' est dans la soirée, mais pas encore à table.');
          } catch (e) { /* serveur injoignable : on garde la dernière liste */ }
          element.textContent = texteAbsents;
          element.style.display = texteAbsents ? '' : 'none';
        }
        setTimeout(lire, 5000);
      };
      setTimeout(lire, 0);      // une fois l'élément posé dans la page
      return element;
    },
    // Les présents de la soirée (réponse de infoSoiree) qui ne sont assis à aucune table.
    pasATable(info) {
      const assis = (info.tables || []).flatMap((t) => t.joueurs || []);
      return (info.presents || []).filter((x) => !assis.some((n) => egal(n, x.nom)));
    },
    // La Grande Soirée se retrouve à une table : la page du jeu où elle en est, Kinito sinon.
    lienGrandeSoiree(table, jeu, creer) {
      return Soiree.lienJeu(JEUX[jeu] ? jeu : 'kinito', table) + '&gs=' + (creer ? 'creer' : 'rejoindre');
    },
    lienJeu(jeu, code) {
      const page = JEUX[jeu] ? JEUX[jeu].page : jeu;
      return code ? page + '?salon=' + encodeURIComponent(code) : page;
    },

    // --- Dans une page de jeu ---

    // Envoi vers la table, donné par la page (commun/salon.js) : sert au vote pour le jeu suivant.
    envoyerTable: null,

    // À appeler sur chaque message du serveur, avant le jeu. Renvoie vrai si
    // le message concernait la soirée (le jeu n'a alors rien à en faire).
    traiterMessage(msg, jeuPage) {
      jeuDeLaPage = jeuPage;
      if (!msg || typeof msg.type !== 'string') return false;
      const s = ici();
      if (msg.type === 'table_resultat') { animerResultat(msg); return true; }
      suivrePartie(msg, jeuPage);
      if (suivreInactif(msg)) return true;
      if (msg.type === 'soiree_alerte') { recevoirAlerte(msg); return true; }
      if (msg.type.startsWith('gs_')) { recevoirGrandeSoiree(msg, jeuPage); return true; }
      if (/^vote_(ouvert|etat|fin|refus)$/.test(msg.type)) {
        // Un vote a fait changer de jeu : la partie s'arrête exprès, elle n'est pas perdue.
        if (msg.gagnant) { clearTimeout(partiePerdue); partieVue = false; }
        chargerChanger(() => Changer.vote(msg));
        return true;
      }
      if (msg.type === 'salon_jeu') {
        if (msg.jeu === jeuPage) { clearTimeout(depart); cacherBandeau(); return true; }
        suivreGroupe(msg.jeu, msg.titre, msg.page);
        return true;
      }
      if (msg.type === 'salon_retour') {
        // Retour en salle d'attente : on recharge la page, qui rejoint le
        // salon et affiche sa salle d'attente.
        location.href = Soiree.lienJeu(jeuPage, s && s.table);
        return true;
      }
      return false;
    },

    // Après la connexion : si un AUTRE jeu tourne dans la soirée, on le dit
    // et on propose de le rejoindre (on arrive sinon dans une salle
    // d'attente vide de sens).
    async verifierJeuEnCours(jeuPage) {
      jeuDeLaPage = jeuPage;
      Soiree.ongletsParalleles();
      Soiree.modeTest(jeuPage);
      Soiree.signalement(jeuPage);
      chargerChanger();
      const s = ici();
      if (!s) return;
      if (grandeSoiree) return;       // elle emmène chacun au bon jeu
      // Venu de l'accueil pour la Grande Soirée : on l'ouvre une fois assis à la table.
      const adresse = new URLSearchParams(location.search);
      if (adresse.has('gs')) {
        const creer = adresse.get('gs') === 'creer';
        adresse.delete('gs');
        history.replaceState(null, '', location.pathname + '?' + adresse);
        if (creer && Soiree.envoyerTable) Soiree.envoyerTable({ type: 'gs_creer', jeux: Object.keys(Soiree.JEUX) });
        return;
      }
      // Venu par « Changer de jeu » : il sait très bien à quoi joue sa table, tant qu'elle n'en change pas.
      // Le repère quitte l'adresse : il ne vaut que pour cette arrivée (ni retour arrière, ni rechargement).
      const parametres = new URLSearchParams(location.search);
      const arrivee = parametres.has('changer');
      if (arrivee) {
        parametres.delete('changer');
        history.replaceState(null, '', location.pathname + '?' + parametres);
      }
      try {
        const info = await Soiree.info(s.table, s.serveur);
        if (arrivee) jeuConnu = info.jeu;
        if (depart) return;           // déjà en route vers le nouveau jeu
        if (info.existe && info.jeu && info.jeu !== jeuPage && JEUX[info.jeu]) {
          if (info.jeu === jeuConnu) { cacherBandeau(); if (!info.fini) rappelerPartie(jeuPage); return; }
          const j = JEUX[info.jeu];
          const ou = Soiree.numeroTable(s.table) > 1 ? ' (table ' + Soiree.numeroTable(s.table) + ')' : '';
          afficherBandeau(j.icone + ' Ta table joue à ' + j.titre + ou + '.', [
            ['Rejoindre', () => { location.href = Soiree.lienJeu(info.jeu, s.table); }],
            ['Rester ici', cacherBandeau, true],
          ]);
        } else {
          cacherBandeau();
        }
      } catch (e) { /* serveur injoignable : rien à dire */ }
    },

    // Bouton « Démarrer » d'un jeu : si un autre jeu tourne, il sera remplacé
    // pour tout le monde, donc on demande d'abord. envoyer({ remplacer: true })
    // seulement après un « Remplacer » explicite : sans ce drapeau, le serveur
    // refuse de remplacer une partie pas finie. Ainsi, une page qui rame et
    // n'arrive pas à vérifier ce qui tourne ne casse plus la partie des autres.
    async lancer(jeuPage, envoyer) {
      const s = ici();
      let options = {};
      if (s) {
        try {
          const info = await Soiree.info(s.table, s.serveur);
          if (info.existe && info.jeu && info.jeu !== jeuPage && JEUX[info.jeu]) {
            if (questionPosee) return;      // double appui : une seule question
            const titre = JEUX[info.jeu].titre;
            const min = info.depuis ? Math.round(info.depuis / 60) : 0;
            const depuis = min >= 1 ? ' depuis ' + (min >= 60 ? Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0') : min + ' min') : '';
            const qui = (info.joueurs || []).length ? ' avec ' + info.joueurs.join(', ') : '';
            questionPosee = true;
            const ok = await confirmer((info.fini ? 'La partie de ' + titre + ' est finie à ta table.\n'
              : '⚠️ Une partie de ' + titre + ' est en cours à ta table' + depuis + qui + '.\n') +
              'La remplacer par ' + (JEUX[jeuPage] || {}).titre + ' pour toute la table ?' +
              (info.fini ? '' : ' Elle sera perdue pour tout le monde.'), 'Remplacer', 'Garder ' + titre);
            questionPosee = false;
            if (!ok) return;
            options = { remplacer: true };
          }
        } catch (e) { /* serveur injoignable : on envoie sans « remplacer », le serveur protège la partie en cours */ }
      }
      cacherBandeau();
      envoyer(options);
    },
  };

  // Retour sur la page (téléphone déverrouillé, appli rouverte, réseau
  // revenu) : on revérifie quel jeu tourne dans la soirée.
  let cacheeDepuis = 0;
  function auReveil() {
    if (!jeuDeLaPage) return;
    const absence = cacheeDepuis ? Date.now() - cacheeDepuis : 0;
    cacheeDepuis = 0;
    if (absence > 2000) Soiree.verifierJeuEnCours(jeuDeLaPage);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cacheeDepuis = Date.now(); else auReveil();
  });
  window.addEventListener('online', () => { if (jeuDeLaPage) Soiree.verifierJeuEnCours(jeuDeLaPage); });

  // --- Les jeux en parallèle par-dessus le jeu (Enquête, Bingo) ---
  // Un onglet sur le bord gauche ouvre la page du jeu parallèle dans un
  // calque plein écran. Elle a sa propre connexion (« soirée ») : la partie
  // en cours n'est pas dérangée. Fermer le calque le cache sans le détruire,
  // pour garder la connexion et l'état.
  const PARALLELES = {
    enquete: { icone: '🔍', titre: 'l\'enquête', page: 'enquete.html?dans=1', haut: '42%', couleur: '#ff5232', message: 'enquete' },
    bingo: { icone: '🎯', titre: 'le bingo', page: 'bingo.html?dans=1', haut: 'calc(42% + 52px)', couleur: '#ff9fc6', message: null },
  };
  const calques = {};
  function boutonParallele(cle) {
    const p = PARALLELES[cle];
    if (document.getElementById('onglet-' + cle) || !ici()) return;
    const b = document.createElement('button');
    b.id = 'onglet-' + cle;
    b.type = 'button';
    b.setAttribute('aria-label', 'Ouvrir ' + p.titre);
    b.textContent = p.icone;
    // !important : les boutons des jeux 3D ont leur propre style imposé (da/affiche.css).
    b.style.cssText = 'position:fixed;left:0;top:' + p.haut + ';z-index:99990;border:0 !important;' +
      'padding:10px 9px 10px 7px !important;min-height:0;font-size:20px !important;line-height:1 !important;' +
      'background:' + p.couleur + ' !important;color:#161413 !important;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4) !important';
    b.addEventListener('click', () => ouvrirParallele(cle));
    document.body.appendChild(b);
  }
  function ouvrirParallele(cle) {
    const p = PARALLELES[cle];
    oublierAlertes(cle);
    let calque = calques[cle];
    if (!calque) {
      calque = calques[cle] = document.createElement('div');
      calque.style.cssText = 'position:fixed;inset:0;z-index:99995;background:#161413;display:flex;flex-direction:column';
      const fermer = document.createElement('button');
      fermer.type = 'button';
      fermer.textContent = '✕ Retour au jeu';
      fermer.style.cssText = 'align-self:flex-end;margin:max(10px, env(safe-area-inset-top)) 12px 0 0;border:0 !important;' +
        'padding:11px 14px 8px !important;min-height:0;background:#fffaf0 !important;color:#161413 !important;font:400 20px/1 ' + POLICE_TITRE + ' !important;cursor:pointer';
      const cadre = document.createElement('iframe');
      fermer.addEventListener('click', () => {
        calque.style.display = 'none';
        // La maison 3D de l'enquête se met en pause : un seul rendu 3D à la fois.
        if (p.message) try { cadre.contentWindow.postMessage(p.message + ':pause', '*'); } catch (e) { /* tant pis */ }
      });
      cadre.src = p.page;
      cadre.title = p.titre;
      cadre.style.cssText = 'flex:1;border:0;width:100%';
      calque.append(fermer, cadre);
      document.body.appendChild(calque);
    }
    // Un seul calque visible à la fois.
    Object.entries(calques).forEach(([k, c]) => { if (k !== cle) c.style.display = 'none'; });
    calque.style.display = 'flex';
    const cadreOuvert = calque.querySelector('iframe');
    if (p.message) try { cadreOuvert.contentWindow.postMessage(p.message + ':reprise', '*'); } catch (e) { /* tant pis */ }
  }
  // Chaque onglet n'apparaît que si son jeu est en cours dans la soirée
  // (couche « enq » pour l'Enquête, « bng » pour le Bingo), et disparaît
  // quand il se termine. Revérifié toutes les 30 s et au retour sur l'appli : une enquête
  // lancée pendant la partie fait apparaître sa loupe sans recharger.
  const COUCHES = { enquete: 'enq', bingo: 'bng' };

  // --- Leurs alertes, par-dessus le jeu en cours ---
  // Le serveur prévient chaque joueur à sa place à table (« soiree_alerte ») : un
  // bandeau quelques secondes, et une pastille sur l'onglet jusqu'à son ouverture.
  // Une alerte urgente (on attend ce joueur) passe devant et reste jusqu'à l'échéance.
  const DUREE_ALERTE = 7000;
  let alertes = [], alerteVue = null, elAlerte = null, minuteurAlerte = null;
  const calqueVisible = (cle) => !!calques[cle] && calques[cle].style.display !== 'none';
  function recevoirAlerte(a) {
    const cle = Object.keys(COUCHES).find((k) => COUCHES[k] === a.couche);
    if (!cle || (a.fin && !resultatNouveau(a.couche, a.fin))) return;
    if (calqueVisible(cle)) return;           // il l'a déjà sous les yeux
    boutonParallele(cle);
    marquerOnglet(cle, true);
    // Du même jeu, une alerte ordinaire chasse la précédente ; la fin de partie chasse tout.
    alertes = alertes.filter((x) => x.cle !== cle || (x.urgent && !a.fin));
    alertes.push({ cle, texte: a.texte, bouton: a.bouton, urgent: !!a.urgent,
      duree: a.duree ? a.duree * 1000 : DUREE_ALERTE, limite: a.urgent && a.duree ? Date.now() + a.duree * 1000 : 0 });
    if (a.urgent) { try { if (navigator.vibrate) navigator.vibrate([200, 80, 200]); } catch (e) { /* pas de vibreur */ } }
    if (!alerteVue || (a.urgent && !alerteVue.urgent) || !alertes.includes(alerteVue)) montrerAlerte();
  }
  function montrerAlerte() {
    clearTimeout(minuteurAlerte);
    alerteVue = null;
    alertes = alertes.filter((x) => !x.limite || x.limite > Date.now());
    const a = alertes.find((x) => x.urgent) || alertes[0];
    if (!a) { if (elAlerte) elAlerte.style.display = 'none'; return; }
    // Mini-jeu de La Tournée au doigt et au chrono : ce qui n'est pas urgent attend.
    if (!a.urgent && document.querySelector('#calque-minijeu.ouvert')) {
      if (elAlerte) elAlerte.style.display = 'none';
      minuteurAlerte = setTimeout(montrerAlerte, 2000);
      return;
    }
    alerteVue = a;
    if (!elAlerte) {
      elAlerte = document.createElement('div');
      elAlerte.id = 'alerte-soiree';
      elAlerte.setAttribute('role', 'status');
      document.body.appendChild(elAlerte);
    }
    // Sous le bandeau de la table s'il est affiché : les deux restent lisibles.
    const dessous = bandeau && bandeau.style.display !== 'none' ? bandeau.getBoundingClientRect().bottom + 8 + 'px' : 'max(12px, env(safe-area-inset-top))';
    elAlerte.style.cssText = 'position:fixed;left:12px;right:12px;top:' + dessous + ';z-index:99991;display:flex;align-items:center;gap:10px;' +
      'box-sizing:border-box;max-width:560px;margin:0 auto;padding:10px 8px 10px 12px;background:' + PARALLELES[a.cle].couleur + ';color:#161413;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.6);font:700 17px/1.25 ' + POLICE_TEXTE;
    elAlerte.textContent = '';
    const t = document.createElement('span');
    t.style.flex = '1';
    t.textContent = PARALLELES[a.cle].icone + ' ' + a.texte;
    const bouton = (texte, style, action) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = texte;
      b.style.cssText = 'border:0 !important;min-height:0;cursor:pointer;color:#161413 !important;box-shadow:none !important;' + style;
      b.addEventListener('click', action);
      return b;
    };
    const fermer = bouton('✕', 'padding:12px 10px !important;background:none !important;font:700 18px/1 ' + POLICE_TEXTE + ' !important', () => {
      alertes = alertes.filter((x) => x !== a);
      montrerAlerte();
    });
    fermer.setAttribute('aria-label', 'Fermer');
    elAlerte.append(t, bouton(a.bouton || 'Ouvrir', 'padding:12px 14px 9px !important;background:#161413 !important;color:#fffaf0 !important;font:400 20px/1 ' + POLICE_TITRE + ' !important',
      () => ouvrirParallele(a.cle)), fermer);
    minuteurAlerte = setTimeout(() => {
      alertes = alertes.filter((x) => x !== a);
      montrerAlerte();
    }, a.limite ? a.limite - Date.now() : a.duree);
  }
  function oublierAlertes(cle) {
    marquerOnglet(cle, false);
    alertes = alertes.filter((x) => x.cle !== cle);
    if (alerteVue && alerteVue.cle === cle) montrerAlerte();
  }
  function marquerOnglet(cle, oui) {
    const b = document.getElementById('onglet-' + cle);
    if (!b) return;
    let p = b.querySelector('.pastille-alerte');
    if (!oui) { if (p) p.remove(); return; }
    if (p) return;
    p = document.createElement('span');
    p.className = 'pastille-alerte';
    p.textContent = '!';
    p.style.cssText = 'position:absolute;top:-8px;right:-9px;width:22px;height:22px;border-radius:50%;background:#fffaf0;color:#161413;' +
      'font:700 16px/22px ' + POLICE_TEXTE + ';text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.5)';
    b.appendChild(p);
  }
  // Le résultat final ne s'annonce qu'une fois par téléphone (alerte reçue ou lecture de la soirée).
  function resultatNouveau(couche, id) {
    if (lire('shield.fin.' + couche) === id) return false;
    ecrire('shield.fin.' + couche, id);
    return true;
  }

  let suiviParalleles = null;
  async function majOngletsParalleles() {
    const s = ici();
    let couches = [], finies = {};
    if (s) {
      try {
        const info = await Soiree.infoSoiree(s.code, s.serveur, Soiree.nom(), s.table);
        // Seulement les jeux LANCÉS (pas une enquête restée en salle
        // d'attente ni un bingo terminé). Ancien serveur sans cette liste :
        // aucun onglet plutôt que des onglets fantômes.
        couches = info.existe ? info.couches_en_cours || [] : [];
        // Fini depuis peu : l'onglet reste un moment, pour lire le résultat.
        finies = info.existe ? info.couches_finies || {} : {};
      } catch (e) { return; }      // serveur injoignable : on ne touche à rien
    }
    Object.entries(COUCHES).forEach(([cle, couche]) => {
      if (couches.includes(couche)) boutonParallele(cle);
      else if (finies[couche]) {
        boutonParallele(cle);
        const f = finies[couche];
        recevoirAlerte({ couche, texte: f.texte, bouton: 'Voir', urgent: true, duree: 20, fin: f.id });
      } else {
        const b = document.getElementById('onglet-' + cle);
        if (b) b.remove();
        // Calque fermé ou jamais ouvert : on l'oublie (il se recréera au besoin).
        if (calques[cle] && calques[cle].style.display === 'none') { calques[cle].remove(); delete calques[cle]; }
      }
    });
  }
  Soiree.ongletsParalleles = function () {
    majOngletsParalleles();
    if (suiviParalleles) return;
    suiviParalleles = setInterval(() => { if (!document.hidden) majOngletsParalleles(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) majOngletsParalleles(); });
  };
  // Anciens noms, gardés pour les pages qui les appelleraient encore.
  Soiree.boutonEnquete = Soiree.ongletsParalleles;
  Soiree.boutonBingo = Soiree.ongletsParalleles;


  // =====================================================================
  // MODE TEST (jouer seul contre des bots)
  //
  // Réservé aux pseudos de PSEUDOS_TEST. Un onglet 🧪 apparaît sur le bord
  // gauche : il ouvre un petit panneau pour ajouter ou retirer des bots à ta
  // table. Les bots vivent sur le serveur (bots.py du dépôt kinito-serveur) :
  // ce sont des joueurs comme les autres, qui jouent tout seuls. Ils restent
  // à la table quand elle change de jeu ; un jeu sans « cerveau » de bot les
  // laisse assis sans jouer (le panneau le signale).
  // =====================================================================
  const PSEUDOS_TEST = ['admin01'];
  function estPseudoTest(nom) { return PSEUDOS_TEST.includes(propre(nom).toLowerCase()); }

  let test = null;      // { jeu, table, serveur, panneau, liste, note, erreur, onglet, ouvert, demandes }
  function adresseBots(action, extra) {
    return Soiree.http(test.serveur) + '/salon/' + encodeURIComponent(test.table) + '/bots/' + action +
      '?par=' + encodeURIComponent(Soiree.nom()) + (extra || '');
  }
  function styleTest(el, css) { el.style.cssText = 'all:initial;box-sizing:border-box;font-family:Outfit, system-ui, sans-serif;' + css; return el; }
  function boutonTest(texte, action, titre) {
    // Pas un <button> : les thèmes des jeux imposent leur style à tous les
    // boutons (avec !important), le panneau de test doit rester lisible partout.
    const b = styleTest(document.createElement('div'),
      'cursor:pointer;white-space:nowrap;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:7px 12px;' +
      'font-weight:700;font-size:14px;background:rgba(255,255,255,.08);color:#ecfdf5');
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    b.textContent = texte;
    if (titre) b.title = titre;
    b.addEventListener('click', action);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); } });
    return b;
  }
  function dessinerBots(rep) {
    test.liste.textContent = '';
    const noms = (rep && rep.bots) || [];
    noms.forEach(nom => {
      const ligne = styleTest(document.createElement('div'), 'display:flex;align-items:center;gap:8px;justify-content:space-between;color:#ecfdf5;font-size:15px;font-weight:600');
      const n = styleTest(document.createElement('span'), 'color:#ecfdf5;font-size:15px;font-weight:600');
      n.textContent = '🤖 ' + nom;
      ligne.append(n, boutonTest('✕', () => actionBots('retirer', '&nom=' + encodeURIComponent(nom)), 'Faire partir ' + nom));
      test.liste.appendChild(ligne);
    });
    if (!noms.length) {
      const vide = styleTest(document.createElement('div'), 'color:#a7f3d0;font-size:14px;line-height:1.4');
      vide.textContent = 'Aucun bot à ta table pour l\'instant.';
      test.liste.appendChild(vide);
    }
    const jeux = (rep && rep.bots_jeux) || null;
    const sait = !jeux || jeux.includes(test.jeu);
    test.note.style.display = sait ? 'none' : 'block';
  }
  // Chaque appui envoie sa demande (deux appuis rapides = deux bots) ; le
  // serveur les traite une par une. Seule la dernière réponse redessine.
  async function actionBots(action, extra) {
    const numero = ++test.demandes;
    test.erreur.textContent = '';
    try {
      const rep = await fetch(adresseBots(action, extra), { cache: 'no-store' });
      const donnees = await rep.json();
      if (!rep.ok) throw new Error(donnees.detail || 'Refusé par le serveur.');
      if (numero === test.demandes) dessinerBots(donnees);
    } catch (e) {
      test.erreur.textContent = e && e.message && e.message !== 'Failed to fetch' ? e.message : 'Serveur injoignable, réessaie.';
      if (numero === test.demandes) lireBots();
    }
  }
  async function lireBots() {
    try {
      const info = await Soiree.info(test.table, test.serveur);
      if (info && info.existe) dessinerBots(info);
    } catch (e) { /* tant pis, la liste reste comme elle est */ }
  }
  function basculerTest(ouvert) {
    test.ouvert = ouvert;
    test.panneau.style.display = ouvert ? 'flex' : 'none';
    if (ouvert) lireBots();
  }
  function construireTest() {
    const panneau = styleTest(document.createElement('div'),
      'position:fixed;left:44px;top:calc(42% - 52px);z-index:99996;width:min(300px, calc(100vw - 60px));display:none;' +
      'flex-direction:column;gap:10px;padding:14px;border-radius:16px;background:#052e1c;color:#ecfdf5;' +
      'border:1px solid rgba(167,243,208,.45);box-shadow:0 12px 30px rgba(0,0,0,.5);max-height:70vh;overflow-y:auto');
    panneau.id = 'mode-test';
    const titre = styleTest(document.createElement('div'), 'display:flex;align-items:center;justify-content:space-between;gap:8px');
    const t = styleTest(document.createElement('b'), 'font-size:17px;font-weight:800;color:#a7f3d0');
    t.textContent = '🧪 Bots de test';
    titre.append(t, boutonTest('Fermer', () => basculerTest(false)));
    const aide = styleTest(document.createElement('div'), 'font-size:13px;line-height:1.45;color:#d1fae5');
    aide.textContent = 'Les bots s\'assoient à ta table et jouent tout seuls. Ajoute-les avant de lancer la partie, ils te suivent d\'un jeu à l\'autre.';
    const note = styleTest(document.createElement('div'), 'display:none;font-size:13px;line-height:1.45;color:#fde68a');
    note.textContent = 'Les bots ne savent pas encore jouer à ce jeu : ils resteront assis sans jouer.';
    const liste = styleTest(document.createElement('div'), 'display:flex;flex-direction:column;gap:6px');
    const erreur = styleTest(document.createElement('div'), 'font-size:13px;color:#fca5a5');
    const ajouter = boutonTest('＋ Ajouter un bot', () => actionBots('ajouter'), 'Ajouter un bot à ta table');
    ajouter.style.textAlign = 'center';
    ajouter.style.background = '#a7f3d0';
    ajouter.style.color = '#052e1c';
    panneau.append(titre, aide, note, liste, ajouter, erreur);
    document.body.appendChild(panneau);
    const onglet = document.createElement('div');
    onglet.id = 'onglet-test';
    onglet.setAttribute('role', 'button');
    onglet.tabIndex = 0;
    onglet.setAttribute('aria-label', 'Mode test : bots');
    onglet.textContent = '🧪';
    onglet.style.cssText = 'all:initial;position:fixed;left:0;top:calc(42% - 52px);z-index:99990;border:1px solid rgba(167,243,208,.55);' +
      'border-left:0;border-radius:0 14px 14px 0;padding:10px 9px 10px 7px;font-size:20px;line-height:1;' +
      'background:rgba(5,46,28,.9);color:#ecfdf5;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4)';
    const ouvrir = () => basculerTest(!test.ouvert);
    onglet.addEventListener('click', ouvrir);
    onglet.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } });
    document.body.appendChild(onglet);
    return { panneau, liste, note, erreur, onglet };
  }
  // Appelé par chaque page de jeu à sa connexion (via verifierJeuEnCours),
  // et par l'Enquête et le Bingo (qui n'ont pas de table : rien à faire).
  Soiree.modeTest = function (jeuPage) {
    if (window.top !== window || !estPseudoTest(Soiree.nom())) return;
    if (!JEUX[jeuPage]) return;
    const s = ici();
    if (!s) return;
    if (test) return;       // déjà en place (reconnexion de la page)
    test = { jeu: jeuPage, table: s.table, serveur: s.serveur, ouvert: false, demandes: 0 };
    Object.assign(test, construireTest());
  };
  Soiree.estPseudoTest = estPseudoTest;

  Soiree.confirmer = confirmer;
  Soiree.animerResultat = animerResultat;
  window.Soiree = Soiree;

  {
    const s = Soiree.actuelle();
    Soiree.reveiller(s ? s.serveur : 'render');
  }

  // Habillage du Nouvel An (commun/fete.js) : décompte de minuit et « Bonne
  // année » sur toutes les pages. L'accueil le charge lui-même avant ce script.
  if (!window.Fete && ICI) {
    const sc = document.createElement('script');
    sc.src = ICI.replace(/soiree\.js(\?.*)?$/, 'fete.js');
    document.head.appendChild(sc);
  }
  // Le bouton « Changer de jeu » (commun/changer.js), dans les pages de jeu seulement.
  let suitesChanger = null;      // à faire une fois le script chargé
  function chargerChanger(suite) {
    if (window.Changer) { Changer.poser(jeuDeLaPage); if (suite) suite(); return; }
    if (!ICI) return;
    if (suitesChanger) { if (suite) suitesChanger.push(suite); return; }
    suitesChanger = suite ? [suite] : [];
    const sc = document.createElement('script');
    sc.src = ICI.replace(/soiree\.js(\?.*)?$/, 'changer.js');
    sc.onload = () => { Changer.poser(jeuDeLaPage); suitesChanger.forEach((f) => f()); };
    document.head.appendChild(sc);
  }
  // Un signalement resté sur ce téléphone (réseau coupé pendant le jeu) repart de n'importe quelle page.
  if ((lire('shield.signalements') || []).length) chargerScript('signaler.js', 'Signaler', () => {});
  // Le profil du joueur (commun/profil.js) : son signe de vie, sur toutes les
  // pages, dit au serveur à qui vont les points. L'accueil le charge lui-même.
  if (ICI && !document.getElementById('onglet-profil')) {
    const sc = document.createElement('script');
    sc.src = ICI.replace(/soiree\.js(\?.*)?$/, 'profil.js');
    document.head.appendChild(sc);
  }
})();
