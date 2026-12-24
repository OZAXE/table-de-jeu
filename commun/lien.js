// Le lien avec le serveur, commun à toutes les pages de jeu : battement de
// cœur, reconnexion automatique et resynchronisation. Aucun affichage ici : la
// page (ou commun/salon.js) dit quoi montrer avec les fonctions qu'elle passe.
//
// Un téléphone qui se verrouille, change de réseau ou passe en arrière-plan
// perd souvent sa connexion sans que la page le sache. Le lien :
//  - envoie un battement toutes les 5 s : le serveur sait ainsi qu'un téléphone
//    muet est parti, et la partie continue sans lui ;
//  - se reconnecte tout seul dès que la connexion tombe ;
//  - au retour sur la page, vérifie la connexion et redemande l'état de la
//    partie, pour ne rien rater de ce qui s'est passé pendant la veille.
//
// Tests hors navigateur : node tests/lien_essai.mjs

const BATTEMENT = 5000;       // entre deux battements
const SILENCE_MAX = 15000;    // sans rien recevoir malgré nos battements : lien mort
const ABSENCE_RESYNC = 2000;  // page cachée plus longtemps : on redemande l'état
const DELAI_MAX = 5000;       // attente la plus longue entre deux essais
const OUVERTURE_MAX = 20000;  // connexion qui ne s'ouvre jamais (Wi-Fi sans Internet) : on en essaie une autre
// Fermetures décidées par le serveur : se reconnecter tout seul ne ferait que recommencer.
const REMPLACE = 4002;        // la place a été reprise par une autre page
const COMPLET = 4005;         // plus de place à cette table

// o.adresse()      adresse WebSocket complète, demandée à chaque connexion
// o.recu(msg)      message du serveur (les « pong » sont déjà retirés)
// o.ouvert(retour) connexion établie ; retour = vrai après une coupure
// o.perdu()        connexion tombée, un nouvel essai est programmé
// o.abandon()      plus d'essais : au joueur de relancer (reprendre), ou au
//                  téléphone de revenir (écran rallumé, réseau retrouvé)
// o.remplace()     la place est tenue par une autre page (même prénom)
// o.complet()      facultatif : la table n'a plus de place
// o.erreur()       facultatif : erreur alors qu'on ne cherche plus à se connecter
// o.essaisMax      14 par défaut, soit une minute : le temps que le serveur
//                  gratuit se réveille
// o.silenceMax     15 s par défaut (en ms) ; plus long pour un jeu dont l'état,
//                  lourd, met du temps à arriver sur un réseau qui rame
export function creerLien(o) {
  const essaisMax = o.essaisMax || 14;
  const silenceMax = o.silenceMax || SILENCE_MAX;
  let ws = null;
  let actif = false;          // on est dans un salon : il faut y rester connecté
  let abandonne = false;      // trop d'essais ratés : on attend un signe du joueur ou du réseau
  let essais = 0;
  let minuteur = null;
  let dernierSignal = 0;
  let cacheeDepuis = 0;

  const estOuvert = () => !!ws && ws.readyState === WebSocket.OPEN;

  function envoyerTexte(texte) {
    if (!estOuvert()) return false;
    try { ws.send(texte); return true; } catch (e) { return false; /* elle se fermera */ }
  }

  // Pour ce qui peut se perdre (le direct des mini-jeux) : rien ne part si le réseau n'a pas
  // encore avalé les messages précédents, pour ne pas faire la queue devant une vraie action.
  function envoyerSiLibre(msg) {
    if (!estOuvert() || ws.bufferedAmount > 1000) return false;
    return envoyerTexte(JSON.stringify(msg));
  }

  function annulerEssai() {
    clearTimeout(minuteur);
    minuteur = null;
  }

  function connecter() {
    annulerEssai();
    actif = true;
    abandonne = false;
    const socket = new WebSocket(o.adresse());
    // L'ancienne connexion (morte ou muette) n'est pas fermée ici : le serveur
    // s'en charge en voyant arriver celle-ci. Seule la connexion en cours
    // compte : les messages et la fermeture d'une ancienne sont ignorés.
    ws = socket;
    dernierSignal = Date.now();
    socket.onopen = () => {
      if (ws !== socket) return;
      const retour = essais > 0;
      essais = 0;
      dernierSignal = Date.now();
      o.ouvert(retour);
    };
    socket.onmessage = (e) => {
      if (ws !== socket) return;
      dernierSignal = Date.now();
      const msg = JSON.parse(e.data);
      if (msg.type !== 'pong') o.recu(msg);
    };
    socket.onerror = () => { if (ws === socket && !actif && o.erreur) o.erreur(); };
    socket.onclose = (e) => {
      if (ws !== socket || !actif) return;
      const raison = e && e.code;
      if (raison === REMPLACE || raison === COMPLET) {
        actif = false;
        const suite = raison === REMPLACE ? o.remplace : o.complet || o.abandon;
        if (suite) suite();
        return;
      }
      programmer();
    };
  }

  function programmer() {
    if (!actif || minuteur) return;
    essais++;
    if (essais > essaisMax) { actif = false; abandonne = true; o.abandon(); return; }
    o.perdu();
    minuteur = setTimeout(() => { minuteur = null; if (actif) connecter(); }, Math.min(1000 * essais, DELAI_MAX));
  }

  // Le joueur (ou le retour sur la page) relance : le compte repart de zéro.
  function reprendre() {
    essais = 0;
    connecter();
  }

  // Retour sur la page (téléphone déverrouillé, appli rouverte, réseau revenu).
  function verifier() {
    if (abandonne && !document.hidden) { reprendre(); return; }
    if (!actif) return;
    const absence = cacheeDepuis ? Date.now() - cacheeDepuis : 0;
    cacheeDepuis = 0;
    if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
      reprendre();
    } else if (absence > ABSENCE_RESYNC && envoyerTexte('{"type":"ping"}')) {
      // Connexion encore ouverte, mais des messages ont pu se perdre pendant la veille.
      envoyerTexte('{"type":"resync"}');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cacheeDepuis = Date.now(); else verifier();
  });
  window.addEventListener('pageshow', verifier);
  window.addEventListener('online', verifier);

  setInterval(() => {
    if (actif && ws && ws.readyState === WebSocket.CONNECTING && Date.now() - dernierSignal > OUVERTURE_MAX) {
      const bloquee = ws;
      ws = null;
      try { bloquee.close(); } catch (e) { /* déjà fermée */ }
      programmer();
      return;
    }
    if (!actif || !estOuvert()) return;
    envoyerTexte('{"type":"ping"}');
    // Connexion morte sans le dire (Wi-Fi changé...) : on en ouvre une neuve.
    if (!document.hidden && Date.now() - dernierSignal > silenceMax) connecter();
  }, BATTEMENT);

  return {
    connecter,
    reprendre,
    envoyer(msg) { return envoyerTexte(JSON.stringify(msg)); },
    envoyerSiLibre,
    // Ne plus se reconnecter tout seul, sans fermer la connexion.
    arreter() { actif = abandonne = false; annulerEssai(); },
    fermer() {
      actif = abandonne = false;
      annulerEssai();
      if (ws) { try { ws.close(); } catch (e) { /* déjà fermé */ } }
    },
  };
}
