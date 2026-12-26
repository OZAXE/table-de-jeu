// Le drapeau 🚩 au bord droit de chaque jeu : « Ça bugue » et « Trop long ».
// Un appui note le jeu, le moment et le téléphone ; la liste se lit le
// lendemain sur signalements.html (lien en bas de l'accueil).
//
// Posé par commun/soiree.js (Soiree.signalement(jeu)). L'envoi passe par HTTP,
// pas par la connexion du jeu : c'est peut-être elle qui est en panne. Sans
// réseau, le signalement est gardé sur le téléphone et repart tout seul.
//
// Script classique, exposé en window.Signaler.
(function () {
  if (window.Signaler) return;
  const CLE = 'shield.signalements';      // ceux qui ne sont pas encore partis
  const GARDES = 20;
  let jeuPage = null, onglet = null, envoi = false;

  const st = document.createElement('style');
  // !important : les boutons des jeux 3D ont leur propre style imposé (da/affiche.css).
  // Étroit et placé sous l'onglet de la Grande Soirée : plus bas ou plus large, il cachait des chiffres (La Bourse).
  st.textContent = `
    #onglet-signaler { position: fixed; right: 0; top: max(160px, calc(42% - 50px)); z-index: 99980; border: 0 !important; border-radius: 0 !important; min-height: 0 !important;
      min-width: 0 !important; width: auto !important; margin: 0 !important; padding: 13px 2px 13px 4px !important; font-size: 13px !important; line-height: 1 !important;
      background: rgba(22, 20, 19, 0.6) !important; color: #fffaf0 !important; box-shadow: none !important; cursor: pointer; -webkit-tap-highlight-color: transparent; }
    /* Mini-jeu au doigt et au chrono : le drapeau s'efface, sauf si le mini-jeu dure trop (il est peut-être bloqué). */
    body:has(#calque-minijeu.ouvert) #onglet-signaler { animation: sig-efface 60s step-end; }
    @keyframes sig-efface { from { visibility: hidden; } to { visibility: visible; } }
    .sig-voile { position: fixed; inset: 0; z-index: 99998; background: rgba(10, 9, 9, 0.85); display: grid; place-items: center; padding: 16px; }
    .sig-feuille { width: 100%; max-width: 420px; box-sizing: border-box; background: #fffaf0; color: #161413; padding: 18px 14px 14px;
      font: 700 17px/1.3 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif; }
    .sig-feuille h2 { margin: 0; font: 400 34px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif; color: #161413; }
    .sig-feuille p { margin: 6px 0 14px; color: #161413; }
    .sig-feuille button { display: block; width: 100%; margin: 0 0 8px !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important;
      cursor: pointer; min-height: 60px; padding: 12px !important; color: #161413 !important; font: 400 30px/1 'League Gothic', 'Arial Narrow', Impact, sans-serif !important; }
    .sig-feuille .bug { background: #ff5232 !important; }
    .sig-feuille .long { background: #ffcf24 !important; }
    .sig-feuille .rien { background: #d8cfc4 !important; min-height: 46px; font-size: 22px !important; margin: 0 !important; }
  `;
  document.head.appendChild(st);

  function lire() {
    try { const l = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  let enMemoire = lire();       // navigation privée : localStorage peut refuser, la page garde alors sa propre liste
  function ecrire(liste) {
    enMemoire = liste;
    try { localStorage.setItem(CLE, JSON.stringify(liste)); } catch (e) { /* tant pis */ }
  }

  function poser(jeu) {
    jeuPage = jeu;
    if (onglet) return;
    onglet = document.createElement('button');
    onglet.id = 'onglet-signaler';
    onglet.type = 'button';
    onglet.textContent = '🚩';
    onglet.setAttribute('aria-label', 'Signaler : ça bugue, ou trop long');
    onglet.addEventListener('click', ouvrir);
    document.body.appendChild(onglet);
  }

  // Ce que le joueur a sous les yeux au moment où il ouvre le drapeau : le titre du jeu, en haut.
  function ecran() {
    const titre = document.getElementById('bandeau') || document.querySelector('.consigne');
    return titre ? titre.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
  }
  function appareil() {
    const ua = navigator.userAgent;
    const quoi = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad'
      : /Android/.test(ua) ? 'Android' : 'Ordinateur';
    return quoi + ' ' + innerWidth + 'x' + innerHeight;
  }

  function ouvrir() {
    if (document.querySelector('.sig-voile')) return;
    const vu = { appui: Date.now(), ecran: ecran() };
    const voile = document.createElement('div');
    voile.className = 'sig-voile';
    const feuille = document.createElement('div');
    feuille.className = 'sig-feuille';
    feuille.setAttribute('role', 'dialog');
    feuille.setAttribute('aria-label', 'Signaler');
    const h = document.createElement('h2');
    h.textContent = 'Un souci ?';
    const p = document.createElement('p');
    p.textContent = 'Un appui et c’est noté pour demain, avec le jeu et le moment. La partie continue.';
    feuille.append(h, p);
    const fermer = () => voile.remove();
    [['bug', '🐞 Ça bugue'], ['long', '🐌 Trop long'], ['rien', 'Non, rien']].forEach(([genre, texte]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = genre;
      b.textContent = texte;
      b.addEventListener('click', () => { fermer(); if (genre !== 'rien') noter(genre, vu); });
      feuille.appendChild(b);
    });
    voile.addEventListener('click', (e) => { if (e.target === voile) fermer(); });
    voile.appendChild(feuille);
    document.body.appendChild(voile);
  }

  function noter(genre, vu) {
    const s = Soiree.ici();
    if (!s) return;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (o) => o.toString(16).padStart(2, '0')).join('');
    ecrire([...lireTout(), {
      id, genre, jeu: jeuPage, table: s.table, serveur: s.serveur, nom: Soiree.nom(), appui: vu.appui,
      ecran: vu.ecran, appareil: appareil(), erreurs: genre === 'bug' ? Soiree.erreurs.slice(-3) : [],
    }].slice(-GARDES));
    Soiree.annonce('C’est noté', genre === 'bug' ? 'Si l’écran est bloqué, recharge la page : ta place est gardée.' : 'Merci, la partie continue.', { duree: 2.4 });
    vider();
  }

  // Un autre onglet (l'Enquête par-dessus le jeu) a pu en ajouter ou en envoyer : on relit avant de toucher à la liste.
  function lireTout() {
    try { if (localStorage.getItem(CLE) !== null) return lire(); } catch (e) { /* pas de mémoire */ }
    return enMemoire;
  }

  async function vider() {
    if (envoi) return;
    envoi = true;
    try {
      for (const x of lireTout()) {
        const { appui, serveur, ...corps } = x;
        const abandon = new AbortController();
        const delai = setTimeout(() => abandon.abort(), 20000);
        let rep;
        try {
          rep = await fetch(Soiree.http(serveur) + '/signaler', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abandon.signal,
            body: JSON.stringify({ ...corps, age: Math.max(0, (Date.now() - appui) / 1000) }),
          });
        } finally { clearTimeout(delai); }
        // 400 : le serveur n'en voudra jamais. Le reste (endormi, trop de demandes) : on le garde.
        if (!rep.ok && rep.status !== 400) break;
        ecrire(lireTout().filter((y) => y.id !== x.id));
      }
    } catch (e) { /* pas de réseau : au prochain essai */ }
    finally { envoi = false; }
  }
  window.addEventListener('online', vider);
  setInterval(() => { if (!document.hidden && lireTout().length) vider(); }, 15000);
  vider();

  window.Signaler = { poser };
})();
