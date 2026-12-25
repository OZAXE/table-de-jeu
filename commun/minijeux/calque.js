// Jouer un mini-jeu de La Tournée depuis une autre page : le calque plein écran (consignes,
// compte à rebours, module du mini-jeu), les autres en direct, et le score qui ne se perd pas.
// Styles : calque.css. Les mini-jeux et direct.js sont ceux de La Tournée, tels quels.
//
//   const calque = creerCalque({ couleur, typeDirect, envoyerDirect, envoyerScore, change });
//   calque.suivre({ m, moi, joueurs, partis, faits, delai, titre, notes });   // à chaque état ; null hors épreuve
//   calque.direct(msg)     message « direct » du serveur
//   calque.accuser(score)  le serveur a bien reçu mon score
//   calque.revenir()       après une coupure
//   calque.bande(hote)     la bande des joueurs, dans un panneau
//   calque.ouvert, calque.score
import { creerDirect } from './direct.js';

const VOIR_SON_SCORE = 1600;     // ms avant de refermer le mini-jeu fini

function element(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

export function nomEquipe(format, k) {
  return ['🔵', '🔴', '🟢', '🟡'][k % 4] + (format === 'duos' ? ' Duo ' : ' Équipe ') + (k + 1);
}

export function creerCalque({ couleur, typeDirect, envoyerDirect, envoyerScore, change }) {
  const hote = element('div');
  hote.id = 'calque-minijeu';
  document.body.appendChild(hote);

  let E = null;             // la dernière épreuve suivie
  let cle = null;           // graine de l'épreuve ouverte (ou finie) sur ce téléphone
  let score = null;         // mon score pour cette épreuve
  let enAttente = null;     // { cle, msg } : score parti, pas encore confirmé
  let revenu = false;       // la liaison vient de revenir : ce qui était parti s'est peut-être perdu
  let partie = null;        // le mini-jeu en cours
  let direct = null, enAvance = null;

  const jeJoue = () => E && E.moi < E.joueurs.length && !E.partis[E.moi];

  function fermer() {
    if (partie) { const p = partie; partie = null; try { p.arreter(); } catch (e) { /* déjà fini */ } }
    if (direct) direct.taire();
    const etaitOuvert = hote.classList.contains('ouvert');
    hote.classList.remove('ouvert');
    hote.innerHTML = '';
    if (etaitOuvert) change();
  }

  function suivreDirect() {
    if (direct && (!E || direct.cle !== E.m.graine)) { direct.fermer(); direct = null; }
    if (!E) return;
    const { m, moi, joueurs, partis, faits } = E;
    if (!direct) {
      direct = creerDirect({
        cle: m.graine, jeu: m.id, sens: m.sens, moi, equipes: m.equipes,
        joueurs: joueurs.map((nom, i) => ({ i, nom, couleur: couleur(i) })).filter(j => !partis[j.i]),
        envoyer: msg => envoyerDirect({ ...msg, type: typeDirect }),
      });
      if (enAvance && enAvance.cle === m.graine) direct.recevoir(enAvance.j);
      enAvance = null;
    }
    direct.suivre(partis, i => !!faits[i]);
  }

  function rapporter(maCle, valeur, gorgees) {
    if (cle !== maCle || !E || E.m.graine !== maCle) return;
    score = Math.round(valeur);
    const msg = { score, graine: maCle };
    if (gorgees > 0) msg.gorgees = Math.round(gorgees);
    enAttente = { cle: maCle, msg };
    if (direct) direct.terminer(score);
    envoyerScore(msg);
    change();
  }

  function montrerConsignes(secondes, puis) {
    const { m, moi, joueurs, titre, notes } = E, maCle = cle;
    const c = element('div', 'consignes');
    if (titre) c.appendChild(element('div', 'etape-ec', titre));
    c.append(element('h2', '', m.nom), element('p', '', m.regle));
    if (m.equipes) {
      const eq = element('div', 'equipes');
      m.equipes.forEach((membres, k) => {
        const mienne = membres.includes(moi), d = element('div', mienne ? 'mienne' : '');
        d.append(element('b', '', nomEquipe(m.format, k) + (!mienne ? '' : m.format === 'duos' ? ' (le tien)' : ' (la tienne)')),
          membres.map(j => joueurs[j]).join(', '));
        eq.appendChild(d);
      });
      c.append(eq, element('p', 'note-equipes', 'La moyenne de ' + (m.format === 'duos' ? 'ton duo' : 'ton équipe') + ' compte pour chacun.'));
    }
    (notes || []).forEach(n => c.appendChild(element('p', 'note-equipes', n)));
    if (m.gorgees_max) c.appendChild(element('p', 'note-equipes', '🍺 Ici, un raté peut coûter une gorgée (jamais plus de ' + m.gorgees_max + ').'));
    const decompte = element('div', 'decompte');
    c.appendChild(decompte);
    hote.appendChild(c);
    const fin = Date.now() + secondes * 1000;
    (function tic() {
      if (cle !== maCle || !c.isConnected) return;
      const s = Math.ceil((fin - Date.now()) / 1000);
      decompte.textContent = s > 0 ? String(s) : 'Go !';
      if (s > 0) setTimeout(tic, 200); else setTimeout(puis, 350);
    })();
  }

  async function lancer(m, maCle, duree) {
    const encore = () => cle === maCle && E && E.m.graine === maCle && hote.classList.contains('ouvert');
    if (!encore()) return;
    let module;
    try { module = await import('./' + m.id + '.js').catch(() => import('./' + m.id + '.js?essai=2')); }
    catch (e) {
      // Mini-jeu introuvable (réseau) : le pire score, pour ne pas faire attendre la table.
      // Zéro ferait GAGNER les jeux où le plus petit score l'emporte.
      console.error(e);
      if (encore()) { rapporter(maCle, m.sens === 'petit' ? 1e9 : 0); fermer(); }
      return;
    }
    if (!encore()) return;
    hote.querySelectorAll('.consignes').forEach(c => c.remove());       // la bande des joueurs reste
    const jeu = element('div', 'jeu');
    hote.appendChild(jeu);
    if (direct) direct.ecouter();
    const { moi, joueurs } = E;
    let fini = false;
    partie = module.jouer({
      hote: jeu, graine: m.graine, duree, deja: Math.max(0, m.duree - duree), court: false,
      groupe: { moi, noms: joueurs.slice(), couleurs: joueurs.map((_, i) => couleur(i)), equipes: m.equipes || null, ensemble: null, objectif: null },
      direct: direct && direct.pourLeJeu,
      rapporter(valeur, extra) {
        if (fini) return;
        fini = true;
        rapporter(maCle, valeur, extra && extra.gorgees);
        setTimeout(() => { if (cle === maCle) fermer(); }, VOIR_SON_SCORE);
      },
    });
  }

  function ouvrir() {
    const { m, moi, faits, delai } = E, fait = !!faits[moi];
    // Fini pendant une coupure : le score n'est jamais arrivé, on le renvoie.
    if (revenu && enAttente && enAttente.cle === m.graine && !fait) envoyerScore(enAttente.msg);
    revenu = false;
    if (cle === m.graine) return;
    fermer();
    cle = m.graine;
    score = null;
    if (fait) return;
    // Le temps déjà passé (page rechargée en plein mini-jeu).
    const passe = Math.max(0, m.consignes + m.duree + m.marge - (delai || 0));
    const duree = Math.min(m.duree, m.consignes + m.duree - passe);
    if (duree < 3) return;
    hote.classList.add('ouvert');
    direct.afficher(hote);
    const maCle = cle;
    montrerConsignes(Math.max(0, m.consignes - passe), () => lancer(m, maCle, duree));
  }

  return {
    suivre(epreuve) {
      E = epreuve;
      // Tout le monde a fini : celui qui vient de jouer garde son score sous les yeux un instant.
      if (!E && score === null) fermer();
      suivreDirect();
      if (jeJoue()) ouvrir();
    },
    direct(msg) {
      if (direct && direct.cle === msg.cle) direct.recevoir(msg.j);
      else enAvance = { cle: msg.cle, j: { ...(enAvance && enAvance.cle === msg.cle ? enAvance.j : {}), ...msg.j } };
    },
    accuser(valeur) { enAttente = null; score = valeur; },
    revenir() { revenu = true; if (direct) direct.renvoyer(); },
    bande(ou) { if (direct) direct.afficher(ou, { avecMoi: true }); },
    get ouvert() { return hote.classList.contains('ouvert'); },
    get score() { return score; },
  };
}
