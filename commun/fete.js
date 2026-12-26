// Habillage temporaire du Nouvel An (thème de la soirée : les métiers).
//
// - Actif tout seul du 20 décembre au 2 janvier ; l'accueil permet de le
//   forcer ou de le couper (shield.fete : 'auto' | 'oui' | 'non').
// - Pose la classe « fete-nouvelan » sur <html> : l'accueil (da/hiver.css) et
//   les pages hors 3D (tirage) s'habillent avec. Les jeux ajoutent une touche
//   d'hiver à leur univers (da/fetes3d.js en 3D, da/fetes.css pour les autres).
// - Partout (chargé par commun/soiree.js) : les 10 dernières secondes avant
//   minuit en grand, puis « Bonne année » avec des confettis, une fois par
//   appareil. Rien ne bloque la partie : le décompte laisse passer les doigts.
// - Renommage léger des jeux, façon soirée d'entreprise (Fete.renommage).
// Script classique, exposé en window.Fete.
(function () {
  if (window.Fete) return;
  const CLE = 'shield.fete';
  const CLE_CELEBRE = 'shield.fete.celebre';
  let celebre = null;      // année déjà fêtée sur cette page (si le stockage est bloqué)

  // Les jeux, version « soirée de boîte » : seulement un sous-titre, les règles ne changent pas.
  const RENOMMAGES = {
    kinito: 'La réunion de 9 h',
    beerbattle: 'Le bras de fer syndical',
    buckshot: 'L\'entretien annuel',
    picolopoly: 'Le marché immobilier',
    menteur: 'La négociation salariale',
    casino: 'La salle des marchés',
    undercover: 'L\'infiltré des RH',
    telephone: 'Le brief créatif',
    conquete: 'La fusion-acquisition',
    justepinte: 'Le devis au pif',
    quidenous: 'L\'évaluation à 360°',
    tournee: 'La tournée des chantiers',
    loupgarou: 'Le conseil d\'administration',
    pichenette: 'Le tournoi inter-services',
    mime: 'Le séminaire de cohésion',
    baratin: 'Le discours du directeur',
    bombe: 'Le dossier brûlant',
    encheres: 'L\'appel d\'offres',
    pacte: 'La clause secrète',
    poste: 'Le contrôle des notes de frais',
    enquete: 'L\'audit interne',
    bingo: 'Le bingo de la réunion',
    tirage: 'Le Secret Santa de la boîte',
    petitbac: 'Le formulaire administratif',
    eclair: 'Les objectifs trimestriels',
    bourse: 'Le délit d\'initié',
    casse: 'Le détournement de fonds',
    blackout: 'Le stagiaire a débranché la prise',
    patrons: 'La concurrence déloyale',
    comptoirs: 'La guerre des services',
    faussaire: 'La signature imitée',
    curseur: 'Le curseur de la direction',
    coupdefeu: 'Le rush de fin d\'année',
  };

  function lire(cle) { try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch (e) { return null; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* tant pis */ } }

  function dansPeriode(d) {
    const m = d.getMonth(), j = d.getDate();
    return (m === 11 && j >= 20) || (m === 0 && j <= 2);
  }
  // Le prochain 1er janvier à 0 h (heure du téléphone), ou celui qui vient de passer en janvier.
  function minuit() {
    const d = new Date();
    return new Date(d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1, 0, 1, 0, 0, 0);
  }

  const Fete = {
    RENOMMAGES,
    reglage() { const r = lire(CLE); return r === 'oui' || r === 'non' ? r : 'auto'; },
    definir(r) { ecrire(CLE, r === 'oui' || r === 'non' ? r : 'auto'); Fete.appliquer(); },
    active() { const r = Fete.reglage(); return r === 'oui' || (r === 'auto' && dansPeriode(new Date())); },
    // L'interrupteur de l'accueil : revenir à ce que le calendrier donne déjà remet « auto »,
    // sinon un thème coupé puis rallumé en décembre restait allumé toute l'année.
    basculer(actif) { Fete.definir(actif === dansPeriode(new Date()) ? 'auto' : actif ? 'oui' : 'non'); },
    minuit,
    renommage(jeu) { return Fete.active() ? RENOMMAGES[jeu] || null : null; },
    appliquer() {
      document.documentElement.classList.toggle('fete-nouvelan', Fete.active());
      // L'onglet porte le bouclier enneigé. Pas l'icône installée : le téléphone la garderait toute l'année.
      const onglet = document.querySelector('link[rel="icon"]');
      if (onglet) onglet.href = onglet.href.replace(/onglet(-fetes)?-96/, Fete.active() ? 'onglet-fetes-96' : 'onglet-96');
      try { window.dispatchEvent(new CustomEvent('shield-fete')); } catch (e) { /* vieux navigateur */ }
    },
    // « Plus que 10 j 09 h 25 min » ; null une fois minuit passé.
    texteDecompte(avecSecondes) {
      const ms = minuit() - Date.now();
      if (ms <= 0) return null;
      const s = Math.floor(ms / 1000);
      const j = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, sec = s % 60;
      const deux = (n) => String(n).padStart(2, '0');
      if (j > 0) return j + ' j ' + deux(h) + ' h ' + deux(m) + ' min' + (avecSecondes ? ' ' + deux(sec) + ' s' : '');
      if (h > 0) return h + ' h ' + deux(m) + ' min ' + deux(sec) + ' s';
      return m + ' min ' + deux(sec) + ' s';
    },
    confettis,
    celebration,
  };

  // --- La neige qui tombe sur une page : un élément par flocon, sans <canvas> ---
  // Sur un Android, le calque canvas plein écran gardait par endroits les anciennes positions
  // des flocons (longs traits blancs sur l'accueil) : ici il n'y a rien à effacer.
  function flocons({ densite, parent, zIndex }) {
    const calque = document.createElement('div');
    calque.className = 'fete-neige';
    calque.setAttribute('aria-hidden', 'true');
    calque.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:' + zIndex;
    if (!calque.animate) return () => {};
    parent.appendChild(calque);
    const horloge = setInterval(() => {
      if (document.hidden) return;
      const f = document.createElement('i');
      const taille = 3.3 + Math.random() * 2.5;
      f.style.cssText = 'position:absolute;left:0;top:-12px;border-radius:50%;background:#fff;width:' + taille + 'px;height:' + taille +
        'px;opacity:' + (0.35 + Math.random() * 0.3);
      calque.appendChild(f);
      const x = Math.random() * innerWidth, derive = (Math.random() - 0.5) * 40, chute = innerHeight + 32;
      const secondes = chute / (30 + Math.random() * 30);
      const pas = [0, 1, 2, 3, 4].map((k) => ({
        transform: 'translate3d(' + (x + derive * secondes * k / 4 + (k % 2 ? 9 : 0)) + 'px,' + (chute * k / 4) + 'px,0)',
      }));
      f.animate(pas, { duration: secondes * 1000, fill: 'both' }).onfinish = () => f.remove();
    }, 1000 / densite);
    return () => { clearInterval(horloge); calque.remove(); };
  }

  // --- Confettis : un calque <canvas> qui laisse passer les doigts ---
  // duree en ms (0 = sans fin, renvoie de quoi l'arrêter) ; densite : morceaux par seconde.
  // neige : des flocons à la place, sans fin, qui disparaissent dès qu'on les arrête.
  function confettis({ duree = 6000, densite = 70, parent = document.body, zIndex = 99997, neige = false } = {}) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    if (neige) return flocons({ densite, parent, zIndex });
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + zIndex;
    parent.appendChild(c);
    const ctx = c.getContext('2d');
    const couleurs = ['#e9c46a', '#f6e7b4', '#ffffff', '#c9a24a', '#7aa2d6', '#f2a7c3'];
    const bouts = [];
    let fini = false, dernier = performance.now(), cumul = 0;
    const debut = dernier;
    function taille() {
      const r = Math.min(devicePixelRatio || 1, 2);
      c.width = innerWidth * r; c.height = innerHeight * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
    }
    taille();
    addEventListener('resize', taille);
    function tic(t) {
      const dt = Math.min(0.05, (t - dernier) / 1000);
      dernier = t;
      if (document.hidden) { requestAnimationFrame(tic); return; }
      const emettre = !fini && (!duree || t - debut < duree);
      if (emettre) {
        cumul += densite * dt;
        while (cumul >= 1) {
          cumul -= 1;
          bouts.push({ x: Math.random() * innerWidth, y: -12, vx: (Math.random() - 0.5) * 40, vy: 90 + Math.random() * 120,
            r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 8, l: 6 + Math.random() * 6,
            c: couleurs[(Math.random() * couleurs.length) | 0] });
        }
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = bouts.length - 1; i >= 0; i--) {
        const b = bouts[i];
        b.x += b.vx * dt + Math.sin(t / 600 + i) * 0.3; b.y += b.vy * dt; b.r += b.vr * dt;
        if (b.y > innerHeight + 20) { bouts.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c;
        ctx.fillRect(-b.l / 2, -b.l / 4, b.l, b.l / 2);
        ctx.restore();
      }
      if (!emettre && !bouts.length) { removeEventListener('resize', taille); c.remove(); return; }
      requestAnimationFrame(tic);
    }
    requestAnimationFrame(tic);
    // Arrêtés, les confettis finissent leur chute.
    return () => { fini = true; };
  }

  // --- Minuit : « Bonne année » plein écran, une fois par appareil ---
  function celebration() {
    const an = minuit().getFullYear();
    celebre = an;
    ecrire(CLE_CELEBRE, an);
    const voile = document.createElement('div');
    voile.style.cssText = 'position:fixed;inset:0;z-index:99996;display:grid;place-items:center;text-align:center;cursor:pointer;' +
      'background:radial-gradient(circle at 50% 40%, rgba(233,196,106,.28), rgba(7,11,36,.92) 70%);font-family:League Gothic, Outfit, system-ui, sans-serif;' +
      'color:#f6e7b4;animation:fete-entree .6s ease both';
    const st = document.createElement('style');
    st.textContent = '@keyframes fete-entree{from{opacity:0;transform:scale(1.08)}to{opacity:1;transform:none}}' +
      '@keyframes fete-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}';
    const bloc = document.createElement('div');
    const gros = document.createElement('div');
    gros.append('Bonne année', document.createElement('br'), an + ' !');
    gros.style.cssText = 'font-weight:800;font-size:clamp(2.4rem,14vw,6rem);letter-spacing:-.03em;line-height:1;' +
      'text-shadow:0 0 30px rgba(233,196,106,.6);animation:fete-pulse 1.6s ease-in-out infinite';
    const petit = document.createElement('div');
    petit.textContent = '🥂 Tout le monde lève son récipient ! · Touche pour revenir';
    petit.style.cssText = 'margin-top:18px;font-size:1rem;color:#fff;opacity:.85';
    bloc.append(gros, petit);
    voile.append(st, bloc);
    document.body.appendChild(voile);
    const stop = confettis({ duree: 0, densite: 120 });
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]); } catch (e) { /* tant pis */ }
    const fermer = () => { stop(); voile.remove(); };
    voile.addEventListener('click', fermer);
    setTimeout(fermer, 15000);
  }

  // --- Les 10 dernières secondes, en grand par-dessus tout (sans bloquer) ---
  let chiffre = null;
  function decompteFinal(reste) {
    if (!chiffre) {
      chiffre = document.createElement('div');
      chiffre.setAttribute('aria-live', 'assertive');
      chiffre.style.cssText = 'position:fixed;inset:0;z-index:99996;display:grid;place-items:center;pointer-events:none;' +
        'font:800 clamp(6rem,40vw,18rem) League Gothic, Outfit, system-ui, sans-serif;color:#f6e7b4;text-shadow:0 0 40px rgba(233,196,106,.8), 0 6px 30px rgba(0,0,0,.6)';
      document.body.appendChild(chiffre);
    }
    chiffre.textContent = String(reste);
  }

  function surveiller() {
    if (window.top !== window) return;       // dans un calque (Enquête, Bingo) : la page du dessous s'en charge
    setInterval(() => {
      // Appli restée ouverte au passage du 20 décembre ou du 3 janvier : l'habillage suit le calendrier.
      if (document.documentElement.classList.contains('fete-nouvelan') !== Fete.active()) Fete.appliquer();
      if (!Fete.active() || !document.body) return;
      const an = minuit().getFullYear();
      const ms = minuit() - Date.now();
      if (ms > 0 && ms <= 10500) decompteFinal(Math.ceil(ms / 1000));
      else if (chiffre) { chiffre.remove(); chiffre = null; }
      // Juste après minuit (ou en ouvrant l'appli dans le quart d'heure qui suit).
      if (ms <= 0 && ms > -15 * 60 * 1000 && celebre !== an && lire(CLE_CELEBRE) !== an) celebration();
    }, 250);
  }

  window.Fete = Fete;
  Fete.appliquer();
  surveiller();
})();
