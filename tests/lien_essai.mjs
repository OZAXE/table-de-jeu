// Essais du lien avec le serveur (commun/lien.js), sans navigateur ni serveur :
// horloge et WebSocket sont simulés, les essais sont instantanés.
// Usage : node tests/lien_essai.mjs
import assert from 'node:assert/strict';

// --- Horloge simulée ---
let maintenant = 0;
let taches = [];
let numero = 0;
Date.now = () => maintenant;
globalThis.setTimeout = (f, d) => { taches.push({ id: ++numero, a: maintenant + d, f }); return numero; };
globalThis.setInterval = (f, d) => { taches.push({ id: ++numero, a: maintenant + d, f, tous: d }); return numero; };
globalThis.clearTimeout = globalThis.clearInterval = (id) => { taches = taches.filter(t => t.id !== id); };
function avancer(ms) {
  const fin = maintenant + ms;
  for (;;) {
    const t = taches.filter(x => x.a <= fin).sort((x, y) => x.a - y.a || x.id - y.id)[0];
    if (!t) break;
    maintenant = t.a;
    if (t.tous) t.a += t.tous; else taches = taches.filter(x => x !== t);
    t.f();
  }
  maintenant = fin;
}

// --- Navigateur simulé ---
class FausseSocket {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  constructor(url) { this.url = url; this.readyState = 0; this.envoyes = []; sockets.push(this); }
  send(t) { this.envoyes.push(JSON.parse(t).type); }
  close() { this.tomber(); }
  ouvrir() { this.readyState = 1; this.onopen(); }
  dire(msg) { this.onmessage({ data: JSON.stringify(msg) }); }
  tomber(code) { this.readyState = 3; if (this.onclose) this.onclose({ code }); }
}
let sockets = [];
const ecouteurs = {};
const ecouter = (nom, f) => { (ecouteurs[nom] = ecouteurs[nom] || []).push(f); };
globalThis.WebSocket = FausseSocket;
globalThis.document = { hidden: false, addEventListener: ecouter };
globalThis.window = { addEventListener: ecouter };
const evenement = (nom) => (ecouteurs[nom] || []).forEach(f => f());
const cacher = (oui) => { document.hidden = oui; evenement('visibilitychange'); };

const { creerLien } = await import('../commun/lien.js');

function nouveau(options) {
  taches = []; sockets = [];
  Object.keys(ecouteurs).forEach(k => delete ecouteurs[k]);
  document.hidden = false;
  const journal = [];
  const lien = creerLien({
    adresse: () => 'ws://essai/' + sockets.length,
    ouvert: (retour) => journal.push(retour ? 'retour' : 'ouvert'),
    recu: (msg) => journal.push('recu:' + msg.type),
    perdu: () => journal.push('perdu'),
    abandon: () => journal.push('abandon'),
    erreur: () => journal.push('erreur'),
    ...options,
  });
  return { lien, journal };
}
const derniere = () => sockets[sockets.length - 1];

const essais = {
  'connexion, messages, « pong » gardé pour soi'() {
    const { lien, journal } = nouveau();
    assert.equal(lien.envoyer({ type: 'x' }), false);
    lien.connecter();
    assert.equal(lien.envoyer({ type: 'x' }), false, 'pas encore ouverte');
    derniere().ouvrir();
    derniere().dire({ type: 'pong' });
    derniere().dire({ type: 'etat' });
    assert.equal(lien.envoyer({ type: 'jouer' }), true);
    assert.deepEqual(journal, ['ouvert', 'recu:etat']);
    assert.deepEqual(derniere().envoyes, ['jouer']);
  },
  'battement toutes les 5 s'() {
    const { lien } = nouveau();
    lien.connecter(); derniere().ouvrir();
    avancer(10000);
    assert.deepEqual(derniere().envoyes, ['ping', 'ping']);
  },
  'coupure : reconnexion toute seule, puis « retour »'() {
    const { lien, journal } = nouveau();
    lien.connecter(); derniere().ouvrir(); derniere().tomber();
    avancer(999); assert.equal(sockets.length, 1);
    avancer(1); assert.equal(sockets.length, 2);
    derniere().ouvrir();
    assert.deepEqual(journal, ['ouvert', 'perdu', 'retour']);
  },
  'attente croissante (1 à 5 s), abandon après 14 essais, reprise à la main'() {
    const { lien, journal } = nouveau();
    lien.connecter(); derniere().ouvrir(); derniere().tomber();
    const attentes = [];
    while (!journal.includes('abandon')) {
      const debut = maintenant, n = sockets.length;
      while (sockets.length === n) avancer(500);
      attentes.push((maintenant - debut) / 1000);
      derniere().tomber();
    }
    assert.deepEqual(attentes, [1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]);
    const n = sockets.length;
    avancer(60000);
    assert.equal(sockets.length, n, 'plus rien tant que rien ne change');
    lien.reprendre();
    derniere().tomber(); avancer(1000);
    assert.equal(sockets.length, n + 2, 'le compte est reparti de zéro');
  },
  'après l’abandon, le réseau ou l’écran qui revient relance tout seul'() {
    for (const signe of [() => evenement('online'), () => { cacher(true); cacher(false); }]) {
      const { lien, journal } = nouveau({ essaisMax: 1 });
      lien.connecter(); derniere().ouvrir(); derniere().tomber(); avancer(1000); derniere().tomber();
      assert.equal(journal.at(-1), 'abandon');
      const n = sockets.length;
      signe();
      assert.equal(sockets.length, n + 1);
      evenement('online');
      assert.equal(sockets.length, n + 1, 'une seule connexion à la fois');
    }
  },
  'connexion qui ne s’ouvre jamais : abandonnée au bout de 20 s, puis un autre essai'() {
    const { lien, journal } = nouveau();
    lien.connecter();
    avancer(20000); assert.equal(sockets.length, 1);
    avancer(7000);
    assert.equal(sockets.length, 2);
    assert.equal(sockets[0].readyState, 3);
    assert.deepEqual(journal, ['perdu']);
  },
  'place reprise ailleurs ou table complète : on n’insiste pas'() {
    for (const [code, attendu] of [[4002, 'remplace'], [4005, 'complet']]) {
      const { lien, journal } = nouveau({ remplace: () => journal.push('remplace'), complet: () => journal.push('complet') });
      lien.connecter(); derniere().ouvrir(); derniere().tomber(code);
      avancer(60000); evenement('online');
      assert.equal(sockets.length, 1);
      assert.deepEqual(journal, ['ouvert', attendu]);
    }
  },
  'essaisMax réglable'() {
    const { lien, journal } = nouveau({ essaisMax: 2 });
    lien.connecter(); derniere().tomber(); avancer(1000); derniere().tomber(); avancer(2000); derniere().tomber();
    assert.deepEqual(journal, ['perdu', 'perdu', 'abandon']);
  },
  'serveur muet 15 s : nouvelle connexion, l’ancienne est ignorée'() {
    const { lien, journal } = nouveau();
    lien.connecter(); const vieille = derniere(); vieille.ouvrir();
    avancer(15000); assert.equal(sockets.length, 1);
    avancer(5000); assert.equal(sockets.length, 2);
    vieille.dire({ type: 'etat' }); vieille.tomber();
    avancer(3000);
    assert.equal(sockets.length, 2);
    assert.deepEqual(journal, ['ouvert']);
  },
  'page cachée : pas de reconnexion pour silence, resync au retour'() {
    const { lien } = nouveau();
    lien.connecter(); derniere().ouvrir();
    cacher(true); avancer(30000); assert.equal(sockets.length, 1);
    derniere().envoyes.length = 0;
    cacher(false);
    assert.deepEqual(derniere().envoyes, ['ping', 'resync']);
    cacher(true); avancer(1000); cacher(false);
    assert.deepEqual(derniere().envoyes, ['ping', 'resync'], 'absence courte : rien à redemander');
  },
  'retour sur la page avec une connexion tombée : reconnexion immédiate, une seule'() {
    const { lien } = nouveau();
    lien.connecter(); derniere().ouvrir();
    cacher(true); derniere().tomber(); cacher(false);
    assert.equal(sockets.length, 2);
    derniere().ouvrir(); avancer(4000);
    assert.equal(sockets.length, 2, 'l’essai programmé a été annulé');
  },
  'arrêter ou fermer : plus de reconnexion'() {
    for (const action of ['arreter', 'fermer']) {
      const { lien, journal } = nouveau();
      lien.connecter(); derniere().ouvrir();
      lien[action]();
      if (action === 'arreter') derniere().tomber();
      evenement('pageshow'); avancer(60000);
      assert.equal(sockets.length, 1);
      assert.deepEqual(journal, ['ouvert']);
    }
  },
};

let echecs = 0;
for (const [nom, essai] of Object.entries(essais)) {
  try { essai(); console.log('OK     ' + nom); }
  catch (e) { echecs++; console.log('ÉCHEC  ' + nom + '\n       ' + e.message); }
}
console.log(echecs ? echecs + ' échec(s)' : 'Tout passe.');
process.exitCode = echecs ? 1 : 0;
