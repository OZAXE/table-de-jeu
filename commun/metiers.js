// Les métiers du Nouvel An et le badge d'employé de chaque joueur.
//
// Thème de la soirée : chacun vient habillé en métier. Le métier est PUREMENT
// visuel (aucun effet en jeu) : il habille le badge du joueur (couleurs,
// motif, employeur, emoji) et l'avatar s'il a mis une photo.
//
// - Le badge est gardé sur l'appareil (shield.badge) et envoyé au tirage des
//   récipients (tirage.html), qui le montre aux autres.
// - Metiers.badge(infos) fabrique la carte ; Metiers.editeur(...) le
//   formulaire pour choisir son métier et sa photo.
// Script classique, exposé en window.Metiers.
(function () {
  const CLE_BADGE = 'shield.badge';
  const PHOTO_MAX = 13000;       // caractères de la data URL (le serveur en accepte 14 000)

  // motif : fond CSS de la carte (au-dessus de b2), dessiné en dégradés.
  const LISTE = [
    { id: 'pompier', nom: 'Pompier', emoji: '🧑‍🚒', employeur: 'Caserne centrale', b1: '#c8102e', b2: '#2a0a0e', encre: '#fff',
      motif: 'repeating-linear-gradient(0deg, transparent 0 46%, rgba(255,214,0,.35) 46% 50%, rgba(220,220,220,.45) 50% 54%, rgba(255,214,0,.35) 54% 58%, transparent 58% 100%)' },
    { id: 'policier', nom: 'Policier', emoji: '👮', employeur: 'Commissariat central', b1: '#1b2a4a', b2: '#0b1222', encre: '#fff',
      motif: 'repeating-conic-gradient(rgba(255,255,255,.08) 0 25%, transparent 0 50%) 0 0 / 18px 18px' },
    { id: 'medecin', nom: 'Médecin', emoji: '🩺', employeur: 'Hôpital Saint-Shield', b1: '#0f7b6c', b2: '#062723', encre: '#fff',
      motif: 'linear-gradient(rgba(255,255,255,.07) 0 0) 50% 50% / 6px 22px no-repeat, linear-gradient(rgba(255,255,255,.07) 0 0) 50% 50% / 22px 6px no-repeat' },
    { id: 'infirmier', nom: 'Infirmier', emoji: '💉', employeur: 'Service des urgences', b1: '#2b8fd6', b2: '#0a1f33', encre: '#fff',
      motif: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,.08) 0 18%, transparent 19%) 0 0 / 40px 40px' },
    { id: 'chef', nom: 'Chef cuisinier', emoji: '👨‍🍳', employeur: 'Brasserie du Port', b1: '#f4f1ea', b2: '#1c1c1c', encre: '#1c1c1c',
      motif: 'repeating-linear-gradient(0deg, rgba(200,30,40,.16) 0 8px, transparent 8px 16px), repeating-linear-gradient(90deg, rgba(200,30,40,.16) 0 8px, transparent 8px 16px)' },
    { id: 'barman', nom: 'Barman', emoji: '🍸', employeur: 'Le Comptoir', b1: '#7a4a24', b2: '#1e120a', encre: '#fbe8c8',
      motif: 'repeating-linear-gradient(100deg, rgba(255,255,255,.03) 0 3px, transparent 3px 9px)' },
    { id: 'pilote', nom: 'Pilote de ligne', emoji: '✈️', employeur: 'Shield Airlines', b1: '#13284d', b2: '#08101f', encre: '#f0d27a',
      motif: 'linear-gradient(transparent 0 78%, rgba(240,210,122,.5) 78% 80%, transparent 80% 83%, rgba(240,210,122,.5) 83% 85%, transparent 85%)' },
    { id: 'astronaute', nom: 'Astronaute', emoji: '🧑‍🚀', employeur: 'Agence spatiale', b1: '#e8e8ee', b2: '#05050d', encre: '#111',
      motif: 'radial-gradient(1px 1px at 12% 20%, #fff, transparent), radial-gradient(1.5px 1.5px at 70% 60%, #fff, transparent), radial-gradient(1px 1px at 40% 80%, #fff, transparent), radial-gradient(1px 1px at 85% 25%, #fff, transparent)' },
    { id: 'militaire', nom: 'Militaire', emoji: '🎖️', employeur: '1er Régiment de fête', b1: '#4b5320', b2: '#1f2410', encre: '#f2ecd0',
      motif: 'radial-gradient(ellipse 30% 20% at 20% 30%, rgba(90,70,40,.55), transparent 70%), radial-gradient(ellipse 25% 18% at 70% 65%, rgba(30,40,20,.7), transparent 70%), radial-gradient(ellipse 28% 22% at 45% 85%, rgba(120,110,70,.4), transparent 70%)' },
    { id: 'chantier', nom: 'Ouvrier du BTP', emoji: '👷', employeur: 'BTP & Fils', b1: '#f5c400', b2: '#1a1a1a', encre: '#111',
      motif: 'repeating-linear-gradient(-45deg, rgba(245,196,0,.22) 0 10px, transparent 10px 20px)' },
    { id: 'electricien', nom: 'Électricien', emoji: '⚡', employeur: 'Haute Tension & Cie', b1: '#ffd400', b2: '#14213d', encre: '#14213d',
      motif: 'linear-gradient(115deg, transparent 0 46%, rgba(255,212,0,.18) 46% 50%, transparent 50% 100%)' },
    { id: 'ingenieur', nom: 'Ingénieur', emoji: '📐', employeur: 'Bureau d\'études', b1: '#1e4f8a', b2: '#0b2342', encre: '#fff',
      motif: 'linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px) 0 0 / 14px 14px, linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px) 0 0 / 14px 14px' },
    { id: 'plombier', nom: 'Plombier', emoji: '🔧', employeur: 'Plomberie Express', b1: '#1565c0', b2: '#0a2240', encre: '#fff',
      motif: 'radial-gradient(circle at 50% 50%, transparent 0 9px, rgba(255,255,255,.07) 9px 12px, transparent 12px) 0 0 / 30px 30px' },
    { id: 'avocat', nom: 'Avocat', emoji: '⚖️', employeur: 'Cabinet & Associés', b1: '#111', b2: '#2a0d14', encre: '#e8d9b0',
      motif: 'repeating-linear-gradient(90deg, rgba(232,217,176,.06) 0 1px, transparent 1px 12px)' },
    { id: 'prof', nom: 'Professeur', emoji: '📚', employeur: 'Lycée Victor-Shield', b1: '#2f5d3a', b2: '#15291a', encre: '#fff',
      motif: 'radial-gradient(ellipse at 30% 40%, rgba(255,255,255,.07), transparent 60%)' },
    { id: 'scientifique', nom: 'Scientifique', emoji: '🧪', employeur: 'Laboratoire national', b1: '#e9f2f7', b2: '#13303d', encre: '#13303d',
      motif: 'radial-gradient(circle, rgba(120,220,255,.16) 0 3px, transparent 4px) 0 0 / 22px 22px' },
    { id: 'trader', nom: 'Trader', emoji: '📈', employeur: 'Salle des marchés', b1: '#0b6e4f', b2: '#04140f', encre: '#fff',
      motif: 'linear-gradient(160deg, transparent 0 55%, rgba(0,255,150,.12) 55% 57%, transparent 57%), linear-gradient(20deg, transparent 0 40%, rgba(255,80,80,.1) 40% 42%, transparent 42%)' },
    { id: 'artiste', nom: 'Artiste', emoji: '🎨', employeur: 'Atelier des Beaux-Arts', b1: '#e2376c', b2: '#221033', encre: '#fff',
      motif: 'radial-gradient(circle at 15% 25%, rgba(255,200,0,.3) 0 12%, transparent 13%), radial-gradient(circle at 80% 70%, rgba(0,200,255,.3) 0 10%, transparent 11%), radial-gradient(circle at 60% 20%, rgba(120,255,120,.25) 0 7%, transparent 8%)' },
    { id: 'dj', nom: 'DJ', emoji: '🎧', employeur: 'Club Minuit', b1: '#b517ff', b2: '#0d0221', encre: '#fff',
      motif: 'repeating-linear-gradient(90deg, rgba(0,255,240,.12) 0 3px, transparent 3px 7px, rgba(255,0,200,.1) 7px 9px, transparent 9px 14px)' },
    { id: 'detective', nom: 'Détective', emoji: '🕵️', employeur: 'Agence Loupe & Fils', b1: '#7b5a3a', b2: '#21170e', encre: '#f3e6cf',
      motif: 'repeating-linear-gradient(45deg, rgba(255,255,255,.04) 0 2px, transparent 2px 6px), repeating-linear-gradient(-45deg, rgba(0,0,0,.15) 0 2px, transparent 2px 6px)' },
    { id: 'agriculteur', nom: 'Agriculteur', emoji: '🚜', employeur: 'Ferme du Coin', b1: '#6a8f2e', b2: '#2b1d0e', encre: '#fff',
      motif: 'repeating-linear-gradient(8deg, rgba(160,120,60,.2) 0 4px, transparent 4px 14px)' },
    { id: 'sportif', nom: 'Sportif pro', emoji: '🏅', employeur: 'Club omnisports', b1: '#ff6b1a', b2: '#1b0f05', encre: '#fff',
      motif: 'linear-gradient(90deg, transparent 0 48%, rgba(255,255,255,.12) 48% 52%, transparent 52%)' },
    { id: 'facteur', nom: 'Facteur', emoji: '✉️', employeur: 'Courrier express', b1: '#f2c230', b2: '#1d2a52', encre: '#1d2a52',
      motif: 'repeating-linear-gradient(-45deg, rgba(220,40,40,.22) 0 8px, transparent 8px 16px, rgba(40,80,200,.22) 16px 24px, transparent 24px 32px)' },
    { id: 'autre', nom: 'Autre métier', emoji: '💼', employeur: 'Shield Corp.', b1: '#c9a24a', b2: '#0d1530', encre: '#0d1530',
      motif: 'linear-gradient(135deg, rgba(201,162,74,.12), transparent 60%)' },
  ];
  // Métier pas encore dévoilé (celui des autres, caché jusqu'à la révélation).
  const SECRET = { id: 'secret', nom: 'Métier secret', emoji: '🤫', employeur: 'Top secret', b1: '#6b7088', b2: '#14161f', encre: '#fff',
    motif: 'repeating-linear-gradient(45deg, rgba(255,255,255,.05) 0 6px, transparent 6px 12px)' };
  const PAR_ID = {};
  LISTE.forEach((m) => { PAR_ID[m.id] = m; });

  function lire() {
    try { return JSON.parse(localStorage.getItem(CLE_BADGE) || 'null'); } catch (e) { return null; }
  }
  function ecrire(v) {
    try { localStorage.setItem(CLE_BADGE, JSON.stringify(v)); } catch (e) { /* tant pis : trop gros ou bloqué */ }
  }
  function photoSure(p) { return typeof p === 'string' && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : null; }

  // Petit numéro fixe tiré du prénom : il ne change pas d'un écran à l'autre.
  function matricule(nom) {
    let h = 7;
    for (const c of String(nom || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 9973;
    return '31-12-' + String(h).padStart(4, '0');
  }

  let stylesPoses = false;
  function styles() {
    if (stylesPoses) return;
    stylesPoses = true;
    const s = document.createElement('style');
    s.textContent = `
.badge-metier { --b1:#c9a24a; --b2:#0d1530; --encre:#0d1530; position:relative; width:100%; max-width:340px; aspect-ratio:1.586;
  border-radius:16px; overflow:hidden; color:#fff; font-family:Outfit, system-ui, sans-serif; text-align:left;
  background: var(--motif, none), linear-gradient(150deg, color-mix(in srgb, var(--b2) 82%, #fff), var(--b2) 60%);
  box-shadow:0 14px 34px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,255,255,.12); display:grid; grid-template-rows:auto 1fr auto; }
.badge-metier::after { content:''; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(115deg, transparent 30%, rgba(255,255,255,.14) 45%, transparent 55%); }
.badge-metier .bm-tete { display:flex; align-items:center; gap:8px; padding:9px 14px 8px; background:var(--b1); color:var(--encre);
  font-weight:700; font-size:.82rem; letter-spacing:.04em; text-transform:uppercase; }
.badge-metier .bm-tete .bm-logo { font-size:1.05rem; }
.badge-metier .bm-trou { position:absolute; top:7px; left:50%; width:38px; height:7px; margin-left:-19px; border-radius:999px;
  background:rgba(0,0,0,.45); box-shadow:inset 0 1px 2px rgba(0,0,0,.6); }
.badge-metier .bm-tete { padding-top:19px; }
.badge-metier .bm-corps { display:flex; align-items:center; gap:14px; padding:10px 14px; min-height:0; }
.badge-metier .bm-photo { flex:0 0 auto; width:30%; aspect-ratio:.82; border-radius:10px; overflow:hidden; display:grid; place-items:center;
  background:color-mix(in srgb, var(--b1) 30%, #000); border:2px solid var(--b1); font-size:2.3rem; }
.badge-metier .bm-photo img { width:100%; height:100%; object-fit:cover; display:block; }
.badge-metier .bm-infos { display:grid; gap:3px; min-width:0; }
.badge-metier .bm-nom { font-size:1.35rem; font-weight:800; letter-spacing:-.02em; line-height:1.05; overflow-wrap:anywhere; }
.badge-metier .bm-metier { font-size:.9rem; font-weight:600; color:color-mix(in srgb, var(--b1) 70%, #fff); }
.badge-metier .bm-matricule { font-size:.68rem; letter-spacing:.08em; opacity:.7; text-transform:uppercase; }
.badge-metier .bm-pied { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:6px 14px 9px;
  font-size:.64rem; letter-spacing:.08em; text-transform:uppercase; opacity:.85; }
.badge-metier .bm-codebarre { flex:0 0 42%; height:16px; opacity:.8;
  background:repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 3px, #fff 3px 5px, transparent 5px 6px, #fff 6px 7px, transparent 7px 10px); }
.badge-mini { display:inline-flex; align-items:center; gap:6px; padding:4px 10px 4px 4px; border-radius:999px; font:600 .85rem Outfit, system-ui, sans-serif;
  background:color-mix(in srgb, var(--b2) 70%, #000); border:1px solid var(--b1); color:#fff; }
.badge-mini .bm-pastille { width:24px; height:24px; border-radius:50%; display:grid; place-items:center; overflow:hidden; background:var(--b1); font-size:.9rem; }
.badge-mini .bm-pastille img { width:100%; height:100%; object-fit:cover; }
.editeur-badge { display:grid; gap:10px; }
.editeur-badge .eb-metiers { display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:6px; }
.editeur-badge .eb-metiers button { display:grid; justify-items:center; gap:2px; padding:8px 4px; border-radius:12px; cursor:pointer;
  border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.05); color:inherit; font:500 .74rem Outfit, system-ui, sans-serif; }
.editeur-badge .eb-metiers button span { font-size:1.4rem; }
.editeur-badge .eb-metiers button[aria-pressed="true"] { border-color:var(--b1, #e9c46a); background:color-mix(in srgb, var(--b1, #e9c46a) 22%, transparent); }
.editeur-badge .eb-ligne { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.editeur-badge input[type=text] { flex:1 1 160px; min-width:0; border-radius:12px; border:1px solid rgba(255,255,255,.14);
  background:rgba(0,0,0,.25); color:inherit; padding:10px 12px; font:500 .95rem Outfit, system-ui, sans-serif; }
.editeur-badge .eb-bouton { border:1px solid rgba(255,255,255,.16); border-radius:12px; padding:9px 13px; cursor:pointer;
  background:rgba(255,255,255,.08); color:inherit; font:600 .88rem Outfit, system-ui, sans-serif; }
.editeur-badge .eb-note { font-size:.8rem; opacity:.7; }
`;
    document.head.appendChild(s);
  }

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function couleurs(e, m) {
    e.style.setProperty('--b1', m.b1);
    e.style.setProperty('--b2', m.b2);
    e.style.setProperty('--encre', m.encre);
    e.style.setProperty('--motif', m.motif);
  }

  const Metiers = {
    LISTE,
    get(id) { return id == null ? SECRET : PAR_ID[id] || PAR_ID.autre; },
    // Libellé affiché : le texte libre s'il y en a un (« Cheffe de chantier »), sinon le métier.
    libelle(infos) {
      const m = Metiers.get(infos && infos.metier);
      if (m === SECRET) return SECRET.nom;
      return (infos && infos.libre) || (m.id === 'autre' ? 'Employé du mois' : m.nom);
    },

    // Le métier est obligatoire au tirage : un métier du catalogue, ou « Autre » avec son intitulé.
    renseigne(b) { return !!b && ((!!PAR_ID[b.metier] && b.metier !== 'autre') || !!(b.libre || '').trim()); },

    // --- Le badge gardé sur l'appareil ---
    monBadge() {
      const b = lire();
      if (!b || !PAR_ID[b.metier]) return null;
      return { metier: b.metier, libre: typeof b.libre === 'string' ? b.libre.slice(0, 28) : '', photo: photoSure(b.photo) };
    },
    definirBadge(b) {
      ecrire({ metier: PAR_ID[b.metier] ? b.metier : 'autre', libre: (b.libre || '').slice(0, 28), photo: photoSure(b.photo) });
      try { window.dispatchEvent(new CustomEvent('shield-badge')); } catch (e) { /* vieux navigateur */ }
    },

    // --- La carte ---
    // infos : { nom, metier, libre, photo }
    badge(infos) {
      styles();
      const m = Metiers.get(infos.metier);
      const carte = el('div', 'badge-metier');
      couleurs(carte, m);
      carte.setAttribute('role', 'img');
      carte.setAttribute('aria-label', 'Badge de ' + (infos.nom || '?') + ', ' + Metiers.libelle(infos));
      carte.appendChild(el('span', 'bm-trou'));
      const tete = el('div', 'bm-tete');
      tete.append(el('span', 'bm-logo', m.emoji), el('span', '', m.employeur));
      const corps = el('div', 'bm-corps');
      const photo = el('div', 'bm-photo');
      const p = photoSure(infos.photo);
      if (p) { const img = el('img'); img.alt = ''; img.src = p; photo.appendChild(img); }
      else photo.textContent = m.emoji;
      const txt = el('div', 'bm-infos');
      txt.append(el('b', 'bm-nom', infos.nom || 'Ton prénom'), el('span', 'bm-metier', Metiers.libelle(infos)),
        el('span', 'bm-matricule', 'Matricule ' + matricule(infos.nom)));
      corps.append(photo, txt);
      const pied = el('div', 'bm-pied');
      pied.append(el('span', '', 'Soirée du 31 décembre'), el('span', 'bm-codebarre'));
      carte.append(tete, corps, pied);
      return carte;
    },
    // Petite pastille pour les listes : photo ou emoji, prénom, couleurs du métier.
    mini(infos) {
      styles();
      const m = Metiers.get(infos.metier);
      const c = el('span', 'badge-mini');
      couleurs(c, m);
      c.title = Metiers.libelle(infos);
      const rond = el('span', 'bm-pastille');
      const p = photoSure(infos.photo);
      if (p) { const img = el('img'); img.alt = ''; img.src = p; rond.appendChild(img); } else rond.textContent = m.emoji;
      c.append(rond, el('span', '', infos.nom || ''));
      return c;
    },

    // --- Photo : recadrée en carré, compressée jusqu'à tenir dans PHOTO_MAX ---
    async photo(fichier) {
      const url = URL.createObjectURL(fichier);
      try {
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
        for (const cote of [150, 120, 96, 72]) {
          const c = document.createElement('canvas');
          c.width = Math.round(cote * 0.82); c.height = cote;
          const ctx = c.getContext('2d');
          const r = c.width / c.height;
          let sw = img.width, sh = img.height;
          if (sw / sh > r) sw = sh * r; else sh = sw / r;
          ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
          for (const q of [0.8, 0.65, 0.5]) {
            const d = c.toDataURL('image/jpeg', q);
            if (d.length <= PHOTO_MAX) return d;
          }
        }
        throw new Error('photo trop lourde');
      } finally { URL.revokeObjectURL(url); }
    },

    // --- Formulaire : métier, précision, photo. auChangement(badge) à chaque modification ---
    editeur(conteneur, depart, auChangement) {
      styles();
      // Sans badge de départ, aucun métier n'est présélectionné : chacun choisit le sien.
      let b = Object.assign({ metier: null, libre: '', photo: null }, depart || {});
      conteneur.textContent = '';
      const boite = el('div', 'editeur-badge');
      const grille = el('div', 'eb-metiers');
      const boutons = {};
      LISTE.forEach((m) => {
        const bt = el('button');
        bt.type = 'button';
        bt.style.setProperty('--b1', m.b1);
        bt.append(el('span', '', m.emoji), document.createTextNode(m.nom));
        bt.addEventListener('click', () => { b.metier = m.id; maj(); });
        boutons[m.id] = bt;
        grille.appendChild(bt);
      });
      const ligne = el('div', 'eb-ligne');
      const libre = el('input');
      libre.type = 'text'; libre.maxLength = 28; libre.value = b.libre || '';
      libre.placeholder = 'Précise ton métier (facultatif)';
      libre.setAttribute('aria-label', 'Intitulé de ton métier');
      libre.addEventListener('input', () => { b.libre = libre.value; maj(true); });
      ligne.appendChild(libre);
      const lignePhoto = el('div', 'eb-ligne');
      const fichier = el('input');
      fichier.type = 'file'; fichier.accept = 'image/*'; fichier.setAttribute('capture', 'user'); fichier.hidden = true;
      const prendre = el('button', 'eb-bouton', '📷 Ma photo');
      prendre.type = 'button';
      prendre.addEventListener('click', () => fichier.click());
      const retirer = el('button', 'eb-bouton', 'Retirer la photo');
      retirer.type = 'button';
      retirer.addEventListener('click', () => { b.photo = null; maj(); });
      const note = el('span', 'eb-note', 'Facultatif : sans photo, l\'emoji du métier sert d\'avatar.');
      fichier.addEventListener('change', async () => {
        const f = fichier.files && fichier.files[0];
        fichier.value = '';
        if (!f) return;
        note.textContent = 'Photo en cours…';
        try { b.photo = await Metiers.photo(f); note.textContent = 'Photo ajoutée.'; maj(); }
        catch (e) { note.textContent = 'Cette photo ne passe pas, essaie une autre.'; }
      });
      lignePhoto.append(prendre, retirer, fichier, note);
      boite.append(grille, ligne, lignePhoto);
      conteneur.appendChild(boite);
      let attente = null;
      function maj(differer) {
        Object.entries(boutons).forEach(([id, bt]) => bt.setAttribute('aria-pressed', id === b.metier ? 'true' : 'false'));
        retirer.hidden = !b.photo;
        clearTimeout(attente);
        const envoi = () => { Metiers.definirBadge(b); if (auChangement) auChangement(Object.assign({}, b)); };
        if (differer) attente = setTimeout(envoi, 500); else envoi();
      }
      Object.entries(boutons).forEach(([id, bt]) => bt.setAttribute('aria-pressed', id === b.metier ? 'true' : 'false'));
      retirer.hidden = !b.photo;
      return boite;
    },
  };

  window.Metiers = Metiers;
})();
