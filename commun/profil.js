// Le profil du joueur : identifiant unique (#Enzo26), points, classements, amis.
//
// - Sur TOUTES les pages (chargé par commun/soiree.js) : un signe de vie toutes
//   les 30 s dit au serveur sous quel prénom et dans quelle soirée joue ce
//   profil. C'est ce qui lui donne ses points et le montre à ses amis. Les
//   jeux n'ont rien à faire.
// - Sur l'accueil : l'onglet Profil (#onglet-profil).
//
// Pas de code secret : l'identifiant suffit pour ouvrir le compte. Un seul
// téléphone à la fois, et c'est le serveur qui tranche (profils.py du dépôt
// kinito-serveur). Ne jamais afficher l'identifiant d'un autre joueur.
(function () {
  const CLE = 'shield.profil';          // { id, jeton }
  const SIGNE = 30000;
  const SERVEUR = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'local' : 'render';

  function lire() {
    try { const p = JSON.parse(localStorage.getItem(CLE) || 'null'); return p && p.id ? p : null; } catch (e) { return null; }
  }
  function ecrire(p) {
    try { if (p) localStorage.setItem(CLE, JSON.stringify(p)); else localStorage.removeItem(CLE); } catch (e) { /* tant pis */ }
  }

  // Rend la réponse, ou lève { raison, detail, attente }.
  async function appel(methode, chemin, corps, compte) {
    const entetes = {};
    if (compte) entetes['X-Profil'] = compte.id + ':' + (compte.jeton || '');
    if (corps) entetes['Content-Type'] = 'application/json';
    let rep, donnees;
    try {
      rep = await fetch(Soiree.http(SERVEUR) + chemin,
        { method: methode, headers: entetes, body: corps ? JSON.stringify(corps) : undefined, cache: 'no-store' });
      donnees = await rep.json();
    } catch (e) {
      throw { raison: 'reseau', detail: 'Serveur injoignable : réessaie dans un instant.' };
    }
    if (!rep.ok) throw { raison: donnees.raison || 'refus', detail: donnees.detail || 'Refusé par le serveur.', attente: donnees.attente };
    if (compte && donnees.jeton && donnees.jeton !== compte.jeton) {
      // Un autre onglet a pu se déconnecter ou changer de compte entre-temps.
      const p = lire();
      if (p && p.id === compte.id) ecrire({ id: compte.id, jeton: donnees.jeton });
    }
    return donnees;
  }

  // --- Signe de vie ---
  let etat = { souci: null, nomPris: false, demandes: 0 };
  const ecouteurs = [];
  function changer(plus) {
    etat = Object.assign({}, etat, plus);
    ecouteurs.forEach((f) => f(etat));
  }
  async function signe() {
    const p = lire();
    if (!p || document.hidden) return;
    const champ = document.getElementById('prenom');
    if (champ && champ === document.activeElement) return;    // prénom en cours de frappe
    const s = Soiree.actuelle();
    try {
      const r = await appel('POST', '/profil/signe', { nom: Soiree.nom(), soiree: s ? s.code : null }, p);
      changer({ souci: null, nomPris: r.nom_pris, demandes: r.demandes });
    } catch (e) {
      if (e.raison === 'occupe' || e.raison === 'inconnu') changer({ souci: e });
    }
  }
  if (window.top === window) {
    setInterval(signe, SIGNE);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) signe(); });
    signe();
  }

  window.Profil = { lire, signe, appel };

  // =====================================================================
  // Onglet Profil de l'accueil
  // =====================================================================
  const zone = document.getElementById('onglet-profil');
  if (!zone) return;

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function bouton(texte, action, classe) {
    const b = el('button', classe || '', texte);
    b.type = 'button';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try { await action(); } finally { b.disabled = false; }
    });
    return b;
  }
  function carte(titre, detail) {
    const c = el('section', 'soiree profil');
    const h = el('h3', '', titre);
    if (detail) h.appendChild(el('small', '', detail));
    c.appendChild(h);
    return c;
  }
  const pluriel = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');

  const zoneCompte = el('div'), zoneAmis = el('div'), zoneClassement = el('div');
  zoneCompte.id = 'profil-compte';
  zoneAmis.id = 'profil-amis';
  zoneClassement.id = 'profil-classement';
  zone.append(zoneCompte, zoneAmis, zoneClassement);

  let profil = null;            // dernière réponse du serveur
  let general = false;          // classement affiché : la saison, ou la soirée
  let saison = '';              // saison regardée ('' : celle en cours)
  const visible = () => !zone.hidden && !document.hidden;

  // Le prénom de la soirée et le nom du profil sont le même : un seul à changer.
  function poserNom(nom) {
    const champ = document.getElementById('prenom');
    champ.value = Soiree.definirNom(nom);
    champ.dispatchEvent(new Event('input'));
  }

  // --- Pas encore de profil ---
  function dessinerEntree(message, idConnu) {
    profil = null;
    zoneCompte.textContent = '';
    zoneAmis.textContent = '';
    const c = carte('Ton profil');
    c.appendChild(el('p', 'etat', 'Garde tes points d\'une soirée à l\'autre et retrouve tes potes. Choisis un identifiant unique : lui ne changera plus, ton nom si.'));
    const champNom = el('div', 'champ');
    const lNom = el('label', '', 'Ton nom affiché');
    const nom = el('input');
    nom.type = 'text'; nom.id = 'profil-nom'; nom.maxLength = 16; nom.value = Soiree.nom(); nom.autocomplete = 'nickname';
    lNom.htmlFor = nom.id;
    champNom.append(lNom, nom);
    const champId = el('div', 'champ');
    const lId = el('label', '', 'Ton identifiant');
    const diese = el('div', 'diese');
    const id = el('input');
    id.type = 'text'; id.id = 'profil-identifiant'; id.maxLength = 17; id.placeholder = 'Enzo26'; id.value = idConnu || '';
    id.autocomplete = 'username'; id.autocapitalize = 'off'; id.spellcheck = false;
    lId.htmlFor = id.id;
    diese.appendChild(id);
    champId.append(lId, diese);
    const erreur = el('div', 'erreur', message || '');
    erreur.setAttribute('role', 'alert');
    const saisi = () => id.value.trim().replace(/^#/, '');
    async function ouvrir(creer) {
      erreur.textContent = '';
      if (!saisi()) { erreur.textContent = 'Entre un identifiant.'; id.focus(); return; }
      if (creer && !nom.value.trim()) { erreur.textContent = 'Entre d\'abord ton nom.'; nom.focus(); return; }
      try {
        // Le serveur dort peut-être : on l'attend avant d'envoyer.
        if (!await Soiree.attendreServeur(SERVEUR, (s) => { erreur.textContent = Soiree.texteReveil(s); })) throw { detail: 'Serveur injoignable : réessaie dans un instant.' };
        const r = creer ? await appel('POST', '/profil/creer', { identifiant: saisi(), nom: nom.value })
          : await appel('GET', '/profil', null, { id: saisi(), jeton: '' });
        ecrire({ id: r.profil.identifiant, jeton: r.jeton });
        poserNom(r.profil.nom);
        changer({ souci: null });
        await signe();
        await rafraichir();
      } catch (e) {
        erreur.textContent = (e.detail || 'Ça n\'a pas marché.') + (e.raison === 'occupe' ? ' ' + texteAttente(e.attente) : '');
      }
    }
    const l = el('div', 'ligne');
    l.style.marginTop = '12px';
    l.append(bouton('Créer mon profil', () => ouvrir(true)), bouton('J\'ai déjà un identifiant', () => ouvrir(false), 'discret'));
    c.append(champNom, champId, l, erreur);
    zoneCompte.appendChild(c);
  }

  function texteAttente(s) {
    return 'Déconnecte-le là-bas, ou ferme SHIELD et attends ' + (s > 60 ? Math.ceil(s / 60) + ' min' : pluriel(s || 1, 'seconde')) + '.';
  }

  // Un autre téléphone tient le compte : ici, on joue sans lui.
  function dessinerOccupe(souci) {
    profil = null;
    zoneCompte.textContent = '';
    zoneAmis.textContent = '';
    const c = carte('Compte ouvert ailleurs');
    c.appendChild(el('p', 'etat', '#' + lire().id + ' est ouvert sur un autre téléphone, qui garde la place. ' + texteAttente(souci.attente)));
    c.appendChild(el('p', 'etat', 'Tu peux jouer quand même, mais tes points n\'iront pas sur ce profil.'));
    const l = el('div', 'ligne');
    l.append(bouton('Réessayer', async () => { await signe(); await rafraichir(); }),
      bouton('Un autre identifiant', () => { ecrire(null); changer({ souci: null }); dessinerEntree(); }, 'discret'));
    c.appendChild(l);
    zoneCompte.appendChild(c);
  }

  // --- Mon profil ---
  function dessinerCompte() {
    const p = profil;
    const c = carte(p.nom, etat.nomPris ? '' : 'connecté');
    c.appendChild(el('div', 'identifiant', '#' + p.identifiant));
    c.appendChild(el('p', 'etat', 'Retiens-le : il rouvre ton profil sur un autre téléphone. Comme il n\'y a pas de code, garde-le pour toi.'));
    if (etat.nomPris) c.appendChild(el('div', 'erreur', 'Quelqu\'un s\'appelle déjà ' + p.nom + ' dans cette soirée : change ton nom, sinon tes points iront à l\'autre.'));
    const chiffres = el('div', 'chiffres');
    [[p.points, 'point'], [p.parties, 'partie'], [p.victoires, 'victoire']].forEach(([n, mot]) => {
      const d = el('div');
      d.append(el('b', '', n), el('span', '', mot + (n > 1 ? 's' : '')));
      chiffres.appendChild(d);
    });
    c.appendChild(chiffres);
    const prefere = Object.entries(p.jeux).sort((a, b) => b[1][0] - a[1][0])[0];
    if (prefere && Soiree.JEUX[prefere[0]]) {
      const j = Soiree.JEUX[prefere[0]];
      const t = el('p', 'etat', 'Jeu préféré : ' + j.icone + ' ' + j.titre + ' (' + pluriel(prefere[1][0], 'partie') + ', ' + pluriel(prefere[1][1], 'victoire') + ')');
      t.style.marginTop = '10px';
      c.appendChild(t);
    }

    const champ = el('div', 'champ');
    const label = el('label', '', 'Changer de nom');
    const ligne = el('div', 'ligne');
    const nom = el('input');
    nom.type = 'text'; nom.id = 'profil-nom'; nom.maxLength = 16; nom.value = p.nom;
    label.htmlFor = nom.id;
    ligne.append(nom, bouton('Changer', async () => {
      if (!nom.value.trim()) return;
      poserNom(nom.value);
      await signe();
      await rafraichir();
    }, 'discret'));
    champ.append(label, ligne);
    if (Soiree.tirage()) champ.appendChild(el('p', 'etat', '🎁 Le tirage des récipients te connaît sous ton nom d\'inscription : si tu le changes ici, change-le aussi là-bas.'));
    c.appendChild(champ);

    if (p.soirees.length) {
      const d = el('details');
      d.id = 'profil-soirees';
      d.appendChild(el('summary', '', 'Mes soirées (' + p.soirees.length + ')'));
      const l = el('div', 'lignes');
      p.soirees.forEach((s) => {
        const r = el('div', 'rang');
        const q = el('div', 'qui');
        q.append(el('b', '', new Date(s.debut * 1000).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
          el('small', '', pluriel(s.parties, 'partie') + ', ' + pluriel(s.victoires, 'victoire')));
        r.append(el('span', 'place', '🍻'), q, el('span', 'pts', s.points + ' pts'));
        l.appendChild(r);
      });
      d.appendChild(l);
      c.appendChild(d);
    }
    const fin = el('div', 'ligne');
    fin.style.marginTop = '12px';
    fin.appendChild(bouton('Se déconnecter', async () => {
      if (!await Soiree.confirmer('Se déconnecter de #' + p.identifiant + ' sur ce téléphone ?\nTon profil est gardé : ton identifiant suffit pour le rouvrir.', 'Se déconnecter')) return;
      try {
        await appel('POST', '/profil/quitter', {}, lire());
        ecrire(null);
        changer({ demandes: 0 });
        dessinerEntree();
      } catch (e) { c.appendChild(el('div', 'erreur', e.detail)); }
    }, 'discret'));
    c.appendChild(fin);
    zoneCompte.textContent = '';
    zoneCompte.appendChild(c);
  }

  // --- Amis ---
  async function agirAmi(corps, erreur) {
    try {
      profil = (await appel('POST', '/profil/amis', corps, lire())).profil;
      changer({ demandes: profil.demandes.length });
      dessinerAmis();
      return true;
    } catch (e) {
      erreur.textContent = e.detail;
      return false;
    }
  }
  function lieu(a) {
    if (!a.soiree) return a.en_ligne ? 'En ligne' : 'Hors ligne';
    const j = a.table && Soiree.JEUX[a.jeu];
    return j ? 'Joue à ' + j.icone + ' ' + j.titre : 'Dans la soirée ' + a.soiree;
  }
  async function rejoindre(a) {
    const j = a.table && Soiree.JEUX[a.jeu];
    const ok = await Soiree.confirmer('Rejoindre ' + a.nom + ' ?\n' + (j ? 'Tu entres dans sa partie : ' + j.icone + ' ' + j.titre + '.' : 'Tu entres dans la soirée ' + a.soiree + '.'), 'Rejoindre');
    if (!ok) return;
    Soiree.memoriser(a.table || a.soiree, SERVEUR);
    if (j) location.href = Soiree.lienJeu(a.jeu, a.table);
    else { location.hash = 'soiree'; location.reload(); }
  }
  function dessinerAmis() {
    const p = profil;
    const c = carte('Tes amis', p.amis.length ? p.amis.filter((a) => a.en_ligne).length + ' en ligne sur ' + p.amis.length : '');
    const erreur = el('div', 'erreur');
    erreur.setAttribute('role', 'alert');
    const ligneAmi = (a, detail, enLigne) => {
      const l = el('div', 'ami' + (enLigne ? ' en-ligne' : ''));
      const q = el('div', 'qui');
      q.append(el('b', '', a.nom), el('small', '', detail));
      l.appendChild(q);
      return l;
    };
    const liste = (titre, lignes) => {
      if (!lignes.length) return;
      if (titre) c.appendChild(el('div', 'sous-titre', titre));
      const l = el('div', 'lignes');
      l.append(...lignes);
      c.appendChild(l);
    };
    liste('Demandes', p.demandes.map((d) => {
      const l = ligneAmi(d, 'veut t\'ajouter');
      l.append(bouton('Accepter', () => agirAmi({ action: 'accepter', pub: d.pub }, erreur)),
        bouton('Refuser', () => agirAmi({ action: 'refuser', pub: d.pub }, erreur), 'discret'));
      return l;
    }));
    if (!p.amis.length && !p.proches.length) c.appendChild(el('p', 'etat', 'Quand tu es dans la même soirée qu\'un pote qui a un profil, il apparaît ici et tu peux l\'ajouter. Ensuite, tu vois où il joue et tu le rejoins d\'un toucher.'));
    liste(p.demandes.length ? 'Amis' : '', p.amis.map((a) => {
      const l = ligneAmi(a, lieu(a), a.en_ligne);
      if (a.soiree) l.appendChild(bouton('Rejoindre', () => rejoindre(a)));
      const x = bouton('✕', async () => {
        if (await Soiree.confirmer('Retirer ' + a.nom + ' de tes amis ?', 'Retirer')) await agirAmi({ action: 'retirer', pub: a.pub }, erreur);
      }, 'retirer');
      x.setAttribute('aria-label', 'Retirer ' + a.nom);
      l.appendChild(x);
      return l;
    }));
    liste('Dans ta soirée', p.proches.map((a) => {
      const l = ligneAmi(a, a.demande ? 'demande envoyée' : 'a un profil');
      if (!a.demande) l.appendChild(bouton('Ajouter', () => agirAmi({ action: 'demander', pub: a.pub }, erreur), 'discret'));
      return l;
    }));
    c.appendChild(erreur);
    zoneAmis.textContent = '';
    zoneAmis.appendChild(c);
  }

  // --- Classements ---
  const BAREME = [['Moins de 10 min', 1, 3], ['10 à 25 min', 2, 6], ['25 à 50 min', 4, 10], ['Plus de 50 min', 6, 16]];
  // « 2026-hiver » -> « Hiver 2026-2027 »
  function nomSaison(s) {
    const [annee, nom] = s.split('-');
    return { hiver: '❄️ Hiver', printemps: '🌸 Printemps', ete: '☀️ Été', automne: '🍂 Automne' }[nom] + ' ' +
      (nom === 'hiver' ? annee + '-' + (Number(annee) + 1) : annee);
  }
  function regles() {
    const d = el('details');
    d.id = 'profil-regles';
    d.appendChild(el('summary', '', 'Comment on marque des points ?'));
    d.appendChild(el('p', '', 'Plus la partie a duré, plus elle rapporte.'));
    const t = el('table');
    const ligne = (cases, balise) => { const r = el('tr'); cases.forEach((x) => r.appendChild(el(balise, '', x))); t.appendChild(r); };
    ligne(['Durée', 'Participer', 'Gagner'], 'th');
    BAREME.forEach((b) => ligne(b, 'td'));
    d.append(t,
      el('p', '', 'Quand plus de la moitié de la table gagne (le village au Loup-Garou), la victoire vaut moitié moins.'),
      el('p', '', 'Kinito, Buckshot et Casino n\'ont pas de fin (sauf un tournoi au Casino, compté comme une partie) : les comptes se font tous les quarts d\'heure. Gagne celui qui a perdu le moins de manches, bu le moins de gorgées ou raflé le plus de jetons.'),
      el('p', '', 'Le classement de la saison repart de zéro les 21 décembre, mars, juin et septembre. Les points de ton profil, eux, restent à vie.'),
      el('p', '', 'Il faut être au moins deux, et rien ne compte contre les bots.'));
    return d;
  }
  let saisonDessinee = null;
  async function dessinerClassement() {
    const s = Soiree.actuelle();
    const p = profil ? lire() : null;
    let r = null, souci = '';
    try { r = await appel('GET', '/classement?soiree=' + (s ? s.code : '') + '&saison=' + saison, null, p); }
    catch (e) { souci = e.detail; }
    // Liste des saisons ouverte sous le doigt : on redessinera au passage suivant.
    if (document.activeElement && document.activeElement.id === 'profil-saison' && r && saison === saisonDessinee && general) return;
    saisonDessinee = saison;
    const ouverts = [...zoneClassement.querySelectorAll('details[open]')].length > 0;
    const c = carte('Classement');
    const b = el('div', 'bascule');
    [['Cette soirée', false], ['Saison', true]].forEach(([texte, valeur]) => {
      const x = bouton(texte, () => { general = valeur; return dessinerClassement(); });
      x.setAttribute('aria-pressed', general === valeur ? 'true' : 'false');
      b.appendChild(x);
    });
    c.appendChild(b);
    if (general && r && r.general) {
      const choix = el('select');
      choix.id = 'profil-saison';
      choix.setAttribute('aria-label', 'Saison');
      r.saisons.forEach((x, i) => {
        const o = el('option', '', nomSaison(x) + (i ? '' : ' (en cours)'));
        o.value = x;
        o.selected = x === r.saison;
        choix.appendChild(o);
      });
      choix.addEventListener('change', () => { saison = choix.selectedIndex ? choix.value : ''; dessinerClassement(); });
      c.appendChild(choix);
    }
    const lignes = r && (general ? r.general : r.soiree);
    if (souci) c.appendChild(el('div', 'erreur', souci));
    else if (general && !lignes) c.appendChild(el('p', 'etat', 'Crée ton profil pour entrer au classement de la saison.'));
    else if (!general && !s) c.appendChild(el('p', 'etat', 'Tu n\'es dans aucune soirée pour l\'instant.'));
    else if (!lignes.length) c.appendChild(el('p', 'etat', 'Aucune partie comptée pour l\'instant. La première lance le classement.'));
    else {
      const l = el('div', 'lignes');
      lignes.forEach((x) => {
        const d = el('div', 'rang' + (x.moi ? ' moi' : ''));
        const q = el('div', 'qui');
        q.append(el('b', '', x.nom + (x.moi ? ' (toi)' : '')), el('small', '', pluriel(x.parties, 'partie') + ', ' + pluriel(x.victoires, 'victoire')));
        d.append(el('span', 'place', ['🥇', '🥈', '🥉'][x.rang - 1] || x.rang), q, el('span', 'pts', x.points + ' pts'));
        l.appendChild(d);
      });
      c.appendChild(l);
    }
    const paragraphe = c.querySelector('.bascule + .etat, select + .etat');
    if (paragraphe) paragraphe.style.marginTop = '12px';
    const reg = regles();
    reg.open = ouverts;
    c.appendChild(reg);
    zoneClassement.textContent = '';
    zoneClassement.appendChild(c);
  }

  // Ne pas redessiner sous les doigts de quelqu'un qui écrit.
  const ecrit = (z) => z.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';

  async function rafraichir() {
    const p = lire();
    if (!p) { if (!ecrit(zoneCompte)) dessinerEntree(); }
    else {
      try {
        profil = (await appel('GET', '/profil', null, p)).profil;
        if (etat.souci) changer({ souci: null });
        changer({ demandes: profil.demandes.length });
        const soirees = zoneCompte.querySelector('#profil-soirees[open]');
        if (!ecrit(zoneCompte)) {
          dessinerCompte();
          if (soirees) zoneCompte.querySelector('#profil-soirees').open = true;
        }
        if (!ecrit(zoneAmis)) dessinerAmis();
      } catch (e) {
        if (e.raison === 'occupe') dessinerOccupe(e);
        else if (e.raison === 'inconnu') { if (!ecrit(zoneCompte)) dessinerEntree('Le serveur ne connaît pas #' + p.id + '.', p.id); }
        else if (!profil) {
          zoneCompte.textContent = '';
          const c = carte('Ton profil');
          c.append(el('p', 'etat', e.detail));
          zoneCompte.appendChild(c);
        }
      }
    }
    await dessinerClassement();
  }

  const pastille = document.getElementById('pastille-profil');
  ecouteurs.push((e) => { pastille.hidden = !e.demandes; });
  // À l'ouverture de l'onglet, puis toutes les 15 s tant qu'il est sous les yeux.
  new MutationObserver(() => { if (visible()) rafraichir(); }).observe(zone, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(() => { if (visible()) rafraichir(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (visible()) rafraichir(); });
  if (visible()) rafraichir();
})();
