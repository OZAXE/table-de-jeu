// Entrée dans un jeu, commune à toutes les pages 3D : écran d'accueil, code de
// salon, salle d'attente, place gardée après une coupure, QR des règles. La
// connexion elle-même est dans commun/lien.js.
//
// La page garde ce qui lui est propre (son panneau, ses boutons, sa partie) et
// le passe à creerSalon :
//
//   const salon = creerSalon({
//     jeu: 'justepinte',                  // identifiant du jeu (Soiree.JEUX)
//     titre: 'Le Juste Pinte',            // affiché en haut de l'écran d'accueil
//     accroche: 'Une question chiffrée…', // ligne sous le titre
//     joueursMin: 2, joueursMax: 8,       // joueursMax facultatif (le serveur vérifie aussi)
//     ui: { ouvrirPanneau, cacherPanneau, bouton, aide, message, rappel, compteur },
//     enPartie: () => enPartie,
//     moi: () => MOI,
//     recevoir: clientRecevoir,           // messages du jeu
//     attente: {
//       invitation,                       // phrase d'invitation
//       reglages: (p, n, redessiner) => {}, // facultatif : réglages du créateur
//       note: (n) => texte,               // facultatif : ligne vue par tous
//       pourTous: (p) => {},              // facultatif : ce que chacun peut remplir avant la partie
//       bouton: 'Démarrer la partie',
//       demarrer: () => ({ type: ... }),  // message de lancement
//       peutLancer: (n) => bool,          // facultatif, en plus du nombre de joueurs
//       aide: texte,                      // facultatif : sous le bouton, quand on peut lancer
//       trop: (n) => texte,               // trop de joueurs
//       invite: texte,                    // vu par ceux qui n'ont pas créé le salon
//     },
//     deconnecte: texte,                  // ce que devient la place pendant l'absence
//     qrEnPartie: texte,                  // sous le QR des règles, partie en cours (ou fonction)
//   });
//
// Facultatif aussi :
//   qrCouleurs { fond, encre }
//   essaisMax, silenceMax     voir lien.js
//   avantMessage(msg)         vrai = message traité, on s'arrête là
//   avantDeconnecte()         juste avant le panneau « Déconnecté »
//   ecranConnexion()          affiché à la connexion au lieu de la salle d'attente
//   avantCreation()           async, vrai = ne pas créer de salon finalement
//   confirmerQuitter()        async, faux = rester sur le panneau « Déconnecté »
//   ui.rappeler(texte, alerte)  à la place d'écrire dans ui.rappel
//   ui.secondaire             classe des boutons secondaires (« sombre » par défaut)
//
// Puis, tout en bas de la page : salon.demarrer().
import { creerLien } from './lien.js';
import { aDesNiveaux, blocNiveau, choisirNiveau, niveauChoisi } from './niveaux.js';

const SITE = 'https://ozaxe.github.io/table-de-jeu/';

function element(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function rangee(marge) {
  const r = element('div', 'rangee');
  if (marge) r.style.marginTop = marge;
  return r;
}
export function champTexte(id, placeholder, longueurMax) {
  const i = element('input');
  i.type = 'text';
  i.id = id;
  i.placeholder = placeholder;
  i.autocomplete = 'off';
  if (longueurMax) i.maxLength = longueurMax;
  return i;
}

export function creerSalon(o) {
  const { ui, jeu } = o;
  const { ouvrirPanneau, cacherPanneau, bouton, aide } = ui;
  const secondaire = ui.secondaire || 'sombre';
  // alerte : tout ce qui n'est pas la simple présentation du jeu ou du salon.
  const rappeler = (texte, alerte = true) => {
    if (ui.rappeler) ui.rappeler(texte, alerte); else ui.rappel.textContent = texte;
  };

  let nom = Soiree.nom();     // prénom de la soirée, saisi une seule fois
  let code = '';
  let createur = false;       // c'est lui qui voit les réglages et « Démarrer »
  let jeton = null;           // permet de retrouver sa place après une coupure
  let joueurs = [];
  let enLigne = false;        // déjà connecté au moins une fois à un salon
  let deconnecte = false;     // le panneau « Déconnecté » est affiché
  // Page servie en local : on vise le serveur local par défaut.
  let serveur = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'local' : 'render';

  // --- Place gardée sur ce téléphone ---
  // localStorage peut lever (navigation privée, données bloquées) : tout est gardé.
  const CLE_SESSION = jeu + '3d.session';
  function lireSession() {
    try { return JSON.parse(localStorage.getItem(CLE_SESSION) || 'null'); } catch (e) { return null; }
  }
  function ecrireSession(s) {
    try { localStorage.setItem(CLE_SESSION, JSON.stringify(s)); } catch (e) { /* tant pis */ }
  }
  function oublierSession() {
    try { localStorage.removeItem(CLE_SESSION); } catch (e) { /* tant pis */ }
  }

  // --- Connexion ---
  const lien = creerLien({
    essaisMax: o.essaisMax,
    silenceMax: o.silenceMax,
    adresse() {
      // bat=1 : cette page envoie des battements de cœur.
      return Soiree.SERVEURS[serveur].ws + '/ws/' + code + '/' + encodeURIComponent(nom) + '?bat=1&page=' + jeu +
        (jeton ? '&jeton=' + encodeURIComponent(jeton) : '');
    },
    ouvert(retour) {
      rappeler(retour ? 'Reconnecté.' : '', retour);   // efface « Connexion au serveur... »
      enLigne = true;
      // Reconnecté sans avoir touché « Reconnecter » (réseau retrouvé, écran rallumé).
      if (deconnecte) { deconnecte = false; cacherPanneau(); }
      if (!o.enPartie()) (o.ecranConnexion || panneauAttente)();
      Soiree.verifierJeuEnCours(jeu);
    },
    recu(msg) {
      if (msg.type === 'salon_jeu' && msg.jeu === jeu) choisirNiveau(msg.niveau);   // celui de la table
      if (o.avantMessage && o.avantMessage(msg)) return;
      if (Soiree.traiterMessage(msg, jeu)) return;
      if (msg.type === 'remplace') { lien.arreter(); panneauRemplace(); return; }
      o.recevoir(msg);
    },
    perdu() { rappeler('Connexion perdue, reconnexion…'); },
    abandon() { panneauDeconnecte(); },
    remplace: panneauRemplace,
    complet() { panneauDeconnecte('Table complète', 'Il n’y a plus de place à cette table. Attends que quelqu’un parte, ou ouvre une autre table depuis l’accueil.'); },
    erreur() { rappeler('Erreur de connexion au serveur'); },
  });

  Soiree.envoyerTable = lien.envoyer;

  // Un lancement (« Démarrer » ou « Rejouer ») part avec le niveau de gorgées choisi.
  const envoyer = (msg) => lien.envoyer(aDesNiveaux(jeu) && /^(.._)?demarrer$/.test(msg.type) ? { niveau: niveauChoisi(), ...msg } : msg);

  function seConnecter() {
    Soiree.memoriser(code, serveur);
    if (!jeton) {
      const s = lireSession();
      if (s && s.code === code && s.jeton) jeton = s.jeton;
    }
    lien.connecter();
  }

  // --- Écran allumé pendant la partie ---
  // On parle parfois plusieurs minutes sans toucher l'écran : le téléphone se mettait en veille,
  // la connexion tombait et la table jouait sans lui. Le verrou saute dès que la page est cachée,
  // et le téléphone peut le refuser (batterie faible, vieux navigateur) : on le redemande.
  let verrou = null, demandeVerrou = false;
  async function garderAllume() {
    if (!navigator.wakeLock || demandeVerrou) return;
    if (!o.enPartie()) {
      if (verrou) { verrou.release().catch(() => {}); verrou = null; }
      return;
    }
    if (document.hidden || (verrou && !verrou.released)) return;
    demandeVerrou = true;
    try { verrou = await navigator.wakeLock.request('screen'); } catch (e) { verrou = null; }
    demandeVerrou = false;
  }
  setInterval(garderAllume, 5000);
  document.addEventListener('visibilitychange', garderAllume);

  function quitter() {
    oublierSession();
    lien.fermer();
    location.href = location.pathname;
  }

  // --- Écrans d'entrée ---
  function lignePrenom(p) {
    const l = rangee();
    const pseudo = champTexte('pseudo', 'Ton prénom', 16);
    pseudo.value = nom;
    l.appendChild(pseudo);
    p.appendChild(l);
  }
  function lireNom() {
    const champ = document.getElementById('pseudo');
    nom = champ ? champ.value.trim() : '';
    if (nom) nom = Soiree.definirNom(nom);
    if (!nom) { rappeler('Entre ton prénom'); return false; }
    return true;
  }
  function boutonServeur() {
    const libelle = () => (serveur === 'render' ? 'Serveur : Render' : 'Serveur : local');
    const b = bouton(libelle(), secondaire + ' petit', () => {
      serveur = serveur === 'render' ? 'local' : 'render';
      b.textContent = libelle();
    });
    return b;
  }

  function panneauAccueil() {
    ui.message.textContent = o.titre;
    rappeler(o.accroche, false);
    if (ui.compteur) ui.compteur.innerHTML = '';
    const p = ouvrirPanneau('Jouer en ligne');
    lignePrenom(p);

    const l2 = rangee('10px');
    l2.appendChild(bouton('Créer un salon', '', nouveauSalon));
    p.appendChild(l2);

    const l3 = rangee('10px');
    l3.appendChild(champTexte('code-salon', 'CODE', 6));
    l3.appendChild(bouton('Rejoindre', secondaire, () => {
      if (!lireNom()) return;
      const saisi = document.getElementById('code-salon').value.trim().toUpperCase();
      if (!Soiree.estTable(saisi)) { rappeler('Le code fait 4 lettres'); return; }
      code = saisi;
      rejoindre('Salon introuvable');
    }));
    p.appendChild(l3);

    const l4 = rangee('14px');
    l4.appendChild(boutonServeur());
    p.appendChild(l4);
    p.appendChild(element('div', 'note', 'Le serveur peut mettre une minute à se réveiller : la page patiente toute seule.'));

    // Partie quittée en cours : on propose de reprendre sa place.
    const s = lireSession();
    if (s && s.code && s.jeton) {
      const l5 = rangee('12px');
      l5.appendChild(bouton('Reprendre la partie ' + s.code, secondaire, () => {
        nom = s.nom; code = s.code; jeton = s.jeton;
        serveur = s.serveur || 'render';
        // Le créateur garde son bouton « Démarrer » après une coupure : sinon
        // plus personne ne pourrait lancer la partie.
        createur = !!s.createur;
        rappeler('Reconnexion...');
        seConnecter();
      }));
      p.appendChild(l5);
    }
  }

  // Arrivée par le lien ou le QR d'un salon, prénom pas encore connu.
  function panneauRejoindreDirect(codeLien) {
    code = codeLien;
    ui.message.textContent = o.titre;
    rappeler('Salon ' + code, false);
    const p = ouvrirPanneau('Rejoindre le salon');
    p.appendChild(element('div', 'code-salon', code));
    lignePrenom(p);

    const l2 = rangee('10px');
    l2.appendChild(bouton('Rejoindre', '', () => { if (lireNom()) rejoindre('Ce salon n’existe plus'); }));
    p.appendChild(l2);

    const l3 = rangee('12px');
    l3.appendChild(boutonServeur());
    l3.appendChild(bouton('Autre salon', secondaire + ' petit', panneauAccueil));
    p.appendChild(l3);
  }

  async function nouveauSalon() {
    if (!lireNom()) return;
    if (o.avantCreation && await o.avantCreation()) return;
    rappeler('Connexion au serveur...');
    try {
      const rep = await Soiree.appelReveil(Soiree.http(serveur) + '/creer-salon', (s) => rappeler(Soiree.texteReveil(s)));
      code = (await rep.json()).code;
      createur = true;
      seConnecter();
    } catch (e) {
      rappeler('Serveur injoignable : vérifie ta connexion et réessaie.');
    }
  }

  async function rejoindre(siAbsent) {
    rappeler('Connexion au serveur...');
    try {
      if (!(await Soiree.info(code, serveur)).existe) { rappeler(siAbsent); return; }
      createur = false;
      seConnecter();
    } catch (e) {
      rappeler('Serveur injoignable.');
    }
  }

  // --- Salle d'attente ---
  function panneauAttente() {
    const a = o.attente;
    const n = joueurs.length;
    ui.message.textContent = o.titre;   // efface un « Connexion perdue »
    const p = ouvrirPanneau('Salle d’attente');
    // Le code et le QR de la soirée sont sur l'accueil : inutile de les répéter ici.
    p.appendChild(element('p', 'invitation-soiree', a.invitation));
    p.appendChild(element('div', 'liste-attente', n
      ? joueurs.map((nomJ, i) => (i === o.moi() ? nomJ + ' (toi)' : nomJ)).join(' · ')
      : 'En attente de joueurs...'));
    p.appendChild(Soiree.suivreAbsents(element('p', 'absents-soiree aide')));
    const note = a.note && a.note(n);
    if (note) p.appendChild(aide(note));
    if (a.pourTous) a.pourTous(p);
    // Créateur parti : le premier de la liste prend la main, sinon plus personne ne pourrait lancer.
    if (!createur && !(n && o.moi() === 0)) { p.appendChild(aide(a.invite)); return; }

    p.appendChild(blocNiveau(jeu));     // en premier : sur un petit téléphone, il partait sous le bouton
    if (a.reglages) a.reglages(p, n, panneauAttente);
    const trop = !!o.joueursMax && n > o.joueursMax;
    const manque = o.joueursMin - n;
    // Avec des réglages au-dessus, la rangée reste collée en bas du panneau
    // quand ils dépassent (classe « lancement », da/mise-en-page.css).
    const regle = a.reglages || aDesNiveaux(jeu);
    const r = regle ? rangee() : rangee('6px');
    if (regle) r.classList.add('lancement');
    const b = bouton(a.bouton, '', () => Soiree.lancer(jeu, (options) => envoyer({ ...a.demarrer(), ...options })));
    b.disabled = manque > 0 || trop || (!!a.peutLancer && !a.peutLancer(n));
    r.appendChild(b);
    p.appendChild(r);
    if (manque > 0) p.appendChild(aide('Encore ' + manque + ' joueur' + (manque > 1 ? 's' : '') + ' avant de pouvoir lancer.'));
    else if (trop) p.appendChild(element('div', 'alerte', a.trop(n)));
    else if (a.aide) p.appendChild(aide(a.aide));
  }

  // --- Connexion perdue ou reprise ailleurs ---
  function boutonReprendre(texte) {
    return bouton(texte, '', () => { deconnecte = false; cacherPanneau(); lien.reprendre(); });
  }
  // Notre place a été reprise depuis un autre onglet ou un autre appareil (même
  // prénom) : surtout ne pas se reconnecter tout seul, sinon les deux écrans se
  // la voleraient à tour de rôle.
  function panneauRemplace() {
    ui.message.textContent = 'Partie reprise ailleurs';
    const p = ouvrirPanneau('Tu joues sur un autre écran');
    p.appendChild(element('p', '', 'Ta place a été reprise depuis un autre onglet ou un autre téléphone, avec le même prénom.'));
    const r = rangee();
    r.appendChild(boutonReprendre('Reprendre ici'));
    r.appendChild(bouton('Tous les jeux', secondaire, () => { location.href = 'index.html'; }));
    p.appendChild(r);
  }
  function panneauDeconnecte(titre = 'Déconnecté', texte = o.deconnecte) {
    deconnecte = true;
    ui.message.textContent = titre === 'Déconnecté' ? 'Connexion perdue' : titre;
    if (o.avantDeconnecte) o.avantDeconnecte();
    const p = ouvrirPanneau(titre);
    p.appendChild(aide(texte));
    const r = rangee();
    r.appendChild(boutonReprendre('Reconnecter'));
    r.appendChild(bouton('Quitter', secondaire, async () => {
      if (!o.confirmerQuitter || await o.confirmerQuitter()) quitter();
    }));
    p.appendChild(r);
  }

  // --- QR sous les règles ---
  // Il reste joignable une fois la partie lancée : c'est justement là qu'on a
  // besoin de renvoyer le lien à un retardataire ou à quelqu'un qui s'est fait couper.
  function majQR() {
    const bloc = document.getElementById('bloc-qr-regles');
    if (!bloc) return;
    if (!enLigne || !code) { bloc.className = 'cache'; return; }
    bloc.className = '';
    document.getElementById('qr-code-salon').textContent = code;

    // Page ouverte en fichier local (double-clic) : un QR vers file:// ne
    // mènerait nulle part sur le téléphone de celui qui scanne.
    const fichierLocal = location.protocol === 'file:';
    const url = (fichierLocal ? SITE + Soiree.JEUX[jeu].page : location.origin + location.pathname) +
      '?salon=' + encodeURIComponent(code);
    const cv = document.getElementById('qr-regles');
    const note = document.getElementById('qr-note-regles');
    const couleurs = o.qrCouleurs || { fond: '#f4ebe0', encre: '#26100e' };

    cv.style.display = 'none';
    if (typeof QRious !== 'undefined') {
      try {
        new QRious({ element: cv, value: url, size: 340, level: 'M', background: couleurs.fond, foreground: couleurs.encre });
        cv.style.display = '';
      } catch (e) { /* pas de QR : le code à 4 lettres suffit */ }
    }

    const avertissements = [];
    if (fichierLocal) {
      avertissements.push('Ce QR mène au site en ligne : la page est ouverte en fichier local, il n’y a pas d’adresse à partager.');
      if (serveur === 'local') avertissements.push('Tu joues sur le serveur local : ceux qui scannent arriveront sur le serveur en ligne.');
    }
    if (o.enPartie()) avertissements.push(typeof o.qrEnPartie === 'function' ? o.qrEnPartie() : o.qrEnPartie);
    note.textContent = avertissements.join(' ');

    // onclick plutôt qu'addEventListener : la modale peut être rouverte dix
    // fois, on ne veut pas empiler dix gestionnaires sur le même bouton.
    document.getElementById('copier-lien-regles').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        note.textContent = 'Lien copié : ' + url;
      } catch (e) {
        note.textContent = url;
      }
    };
  }

  return {
    get code() { return code; },
    get createur() { return createur; },
    // Fin de partie : le créateur relance. S'il est parti, c'est le premier joueur encore là,
    // comme en salle d'attente (sinon plus personne n'aurait « Rejouer »).
    peutRelancer(partis) { return createur || partis.indexOf(false) === o.moi(); },
    get joueurs() { return joueurs; },
    set joueurs(liste) { joueurs = liste; },
    envoyer,
    envoyerSiLibre: lien.envoyerSiLibre,
    // Redemande l'état complet de la partie au serveur.
    demanderEtat() { return lien.envoyer({ type: 'resync' }); },
    // Message « ton_index » : le jeton reçu garde notre place sur ce téléphone.
    garderPlace(msg) {
      if (!msg.jeton) return;
      jeton = msg.jeton;
      ecrireSession({ code, nom, jeton, serveur, createur });
    },
    panneauAttente,
    majQR,
    quitter,
    // Quitter le salon sans recharger la page (retour au menu des jeux).
    oublier() { lien.arreter(); oublierSession(); },
    // Ouverture de la page : par un lien de salon (?salon=ABCD, ou ABCD-2 à
    // ABCD-9 pour les autres tables de la soirée), sinon l'écran d'accueil.
    demarrer() {
      const codeLien = (new URLSearchParams(location.search).get('salon') || '').toUpperCase();
      if (!Soiree.estTable(codeLien)) { panneauAccueil(); return; }
      if (!nom) { panneauRejoindreDirect(codeLien); return; }
      // Prénom déjà connu (soirée en cours, lien de l'accueil) : on rejoint
      // directement. Dans une soirée, chacun peut lancer le jeu suivant.
      code = codeLien;
      createur = true;
      seConnecter();
    },
  };
}
