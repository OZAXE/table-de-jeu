// Les gorgées réglées au lancement (Grande Soirée) : le serveur publie `etat.doses`.
// Sans réglage, ou avec un serveur pas encore à jour, chaque jeu garde ses textes habituels.

const HABITUELLES = {
  kinito: { pourcent: 0, cul_sec: 0, cinquante_et_un: 1, pari: 1 },
  buckshot: { coups: 1, gorgees: 1 },
  beerbattle: { coups: 1, gorgees: 1 },
  menteur: { clic: 1, balle: 0 },
  justepinte: { dernier: 2, avant_dernier: 1, avant_dernier_des: 5, sans_reponse: 2, mille_distribue: 3, fin_dernier: 3 },
  quidenous: { designe: 2, mauvais_pari: 1, sans_vote: 1, fin_dernier: 2, jamais_distribue: 2 },
  undercover: { demasque: 3, civil: 1, accusateur: 2, perdant: 2, white: 3 },
  mime: { manche_max: 3, faute: 1 },
  baratin: { coups: 1, gorgees: 1, sans_reponse: 1, distribue: 2, fin_dernier: 2 },
  bombe: { explosion: 3, toutes: 1, fin_dernier: 2 },
  encheres: { rate: 2, defi_perdu: 2, adjuge: 1, table: 0, muet: 1, fin_dernier: 2 },
  petitbac: { refusee: 1, fausse_alerte: 1, dernier: 1, bac_distribue: 2, fin_dernier: 3 },
  pacte: { trahi: 2, double: 3, sans_signature: 2, indic_rate: 1, fin_dernier: 3 },
  eclair: { dernier: 1, manche: 2 },
  bourse: { berne: 1, menteur: 1, krach: 2, renfloue: 1, fin_dernier: 3 },
  poste: { innocent: 1, passe: 1, attrape: 2, repere: 2, calomnie: 1, fin_dernier: 2 },
  casse: { obstacle: 1, pince: 2, accuse: 1, bagarre: 1, prison: 2, fin_dernier: 3 },
  blackout: { panne: 3, invendu: 1, salee: 1, fin_dernier: 3 },
  patrons: { tournee: 2, refus: 1, victime: 0, pris: 2, accuse_faux: 1, fin_dernier: 3 },
  comptoirs: { mise: 1, prise: 1, egalite: 1, pari_rate: 1, fin_dernier: 2 },
  faussaire: { pris: 3, vole: 1, berne: 1, distribue: 2, sans_trait: 1, sans_vote: 1, fin_dernier: 2 },
  curseur: { rate: 2, mille: 2, pari_rate: 1, fin_perdants: 2 },
  // La Tournée : sans niveau, chaque plateau a ses gorgées (ici celles du Pub).
  tournee: { piege: 1, tournee: 2, duel: 2, minijeu_dernier: 2, fin_dernier: 3, videur: 0, tous: 1, carte: 2, objet: 2, rate: 9, minijeu_tous: 1 },
  conquete: { region_perdue: 1, regions: 1, plafond_par_attaque: 3, declin_distribue: 2, dernier_boit: 3, vainqueur_distribue: 5, vengeance_distribue: 1 },
  loupgarou: { mort: 2, elimine: 2, loup_demasque: 3, accusateur_innocent: 1, perdant: 2, pari: 1 },
  pichenette: { but_encaisse: 1, contre_son_camp: 2, defaite: 5, cul_sec: 2 },
  coupdefeu: { rate: 2, parfait: 3, maladroit: 1, ferme: 3 },
  telephone: { meilleur_album: 2, meilleur_soiree: 3, mal_compris: 1, retard: 1, incompris: 0 },
};

// « 1 gorgée », « 3 gorgées », « rien ».
export const gorgees = (n) => (n > 0 ? n + ' gorgée' + (n > 1 ? 's' : '') : 'rien');

// Les doses de la partie, complètes même si le serveur n'en dit rien.
export const dosesDe = (jeu, etat) => ({ ...HABITUELLES[jeu], ...((etat && etat.doses) || {}) });

export function dosesReglees(jeu, etat) {
  const d = dosesDe(jeu, etat);
  return Object.keys(HABITUELLES[jeu]).some(k => d[k] !== HABITUELLES[jeu][k]);
}

// Buckshot et BeerBattle comptent des coups : ce qu'on boit en passant de `avant` à `apres`
// (même calcul que gorgees_dues, doses.py).
export function gorgeesDues(d, avant, apres) {
  const pas = Math.max(1, d.coups);
  return (Math.floor(apres / pas) - Math.floor(avant / pas)) * d.gorgees;
}

const tousLes = (n, un, plusieurs) => (n > 1 ? 'tous les ' + n + ' ' + plusieurs : 'à chaque ' + un);

const PHRASES = {
  kinito(d) {
    const l = [];
    if (d.pourcent) {
      const g = (n) => Math.max(1, Math.floor(n * d.pourcent / 100 + 0.5));   // appliquer_difficulte (serveur)
      const plage = (a, b) => (g(a) === g(b) ? gorgees(g(a)) : g(a) + ' à ' + gorgees(g(b)));
      l.push('Perdre une manche : ' + plage(3, 12) + ' selon le score.', 'Menteur démasqué : ' + plage(6, 24) + '.');
    }
    l.push('Sanction du 21 : ' + (d.cul_sec ? gorgees(d.cul_sec) : 'cul sec') + '.',
      '51 : ' + (d.cinquante_et_un ? gorgees(d.cinquante_et_un) + ' pour tout le monde.' : 'personne ne boit.'),
      d.pari ? 'Pari : ' + gorgees(d.pari) + ' à donner ou à boire.' : 'Les paris ne font pas boire.');
    return l;
  },
  buckshot: (d) => ['Tu bois ' + gorgees(d.gorgees) + ' ' + tousLes(d.coups, 'coup encaissé', 'coups encaissés') + '.',
    'Une réelle compte pour un coup, deux avec la scie, le double à la dernière manche.',
    'Celui qui encaisse le plus de coups perd toujours la partie.'],
  beerbattle: (d) => ['Les cartes remplissent ton verre de 20 crans, mais tu bois seulement ' + gorgees(d.gorgees) + ' '
    + tousLes(d.coups, 'cran', 'crans') + '.', 'À 20 crans, tu es éliminé comme d’habitude.'],
  menteur: (d) => ['Clic : ' + gorgees(d.clic) + '.', 'BANG : ' + (d.balle ? gorgees(d.balle) : 'cul sec') + ', et tu es éliminé.'],
  justepinte: (d) => ['Le plus loin : ' + gorgees(d.dernier) + '.',
    'L’avant-dernier, dès ' + d.avant_dernier_des + ' joueurs : ' + gorgees(d.avant_dernier) + '.',
    'Pas de réponse : ' + gorgees(d.sans_reponse) + '.',
    'Dans le mille et le plus proche : ' + (d.mille_distribue ? gorgees(d.mille_distribue) + ' à distribuer.' : 'rien à distribuer.'),
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  quidenous: (d) => ['Le plus désigné : ' + gorgees(d.designe) + '.',
    'Carte « a déjà… », réponse « Jamais » : ' + gorgees(d.jamais_distribue) + ' à distribuer.',
    'Mauvais pari : ' + gorgees(d.mauvais_pari) + '. Pas de vote : ' + gorgees(d.sans_vote) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  undercover: (d) => ['Infiltré démasqué : ' + gorgees(d.demasque) + '.',
    'Civil éliminé : ' + gorgees(d.civil) + ' pour lui, ' + gorgees(d.accusateur) + ' pour chacun de ses accusateurs.',
    'Fin de partie, chaque perdant : ' + gorgees(d.perdant) + ' (' + d.white + ' si Mr White a trouvé le mot).'],
  mime: (d) => ['Fin de manche, l’équipe derrière : 1 gorgée par mot d’écart, ' + d.manche_max + ' au plus.',
    'Faute : ' + gorgees(d.faute) + '.'],
  baratin: (d) => ['Piégé ' + (d.coups > 1 ? d.coups + ' fois' : 'par un mensonge') + ' : ' + gorgees(d.gorgees) + '.',
    'Rien écrit ou pas voté : ' + gorgees(d.sans_reponse) + '.',
    'Celui qui piège le plus de monde, au moins 2 joueurs : ' + (d.distribue ? gorgees(d.distribue) + ' à distribuer.' : 'rien à distribuer.'),
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  bombe: (d) => [d.toutes > 1 ? 'Tu bois ' + gorgees(d.explosion) + ' toutes les ' + d.toutes + ' explosions que tu prends.' : 'Tu exploses : ' + gorgees(d.explosion) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  encheres: (d) => ['Enchère ratée : ' + gorgees(d.rate) + '. Défi perdu : ' + gorgees(d.defi_perdu) + '.',
    'Enchère tenue sans défi, chacun des autres : ' + gorgees(d.adjuge) + '.',
    ...(d.table ? ['Enchère tenue malgré un défi, chacun des autres sauf celui qui a défié : ' + gorgees(d.table) + '.'] : []),
    'Ouvrir et ne rien dire : ' + gorgees(d.muet) + '. Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  petitbac: (d) => ['Réponse refusée par la table : ' + gorgees(d.refusee) + '.',
    'Réponse contestée mais gardée : ' + gorgees(d.fausse_alerte) + ' pour celui qui l’a contestée.',
    'La plus petite feuille de la lettre : ' + gorgees(d.dernier) + '.',
    'Premier « Bac ! », cinq réponses valables : ' + (d.bac_distribue ? gorgees(d.bac_distribue) + ' à distribuer.' : 'rien à distribuer.'),
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  pacte: (d) => ['Trahi : ' + gorgees(d.trahi) + '. Deux trahisons : ' + gorgees(d.double) + ' chacun.',
    'Pas signé à temps : ' + gorgees(d.sans_signature) + '. Pari raté de l’indic : ' + gorgees(d.indic_rate) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  eclair: (d) => ['Dernier d’une épreuve : ' + gorgees(d.dernier) + '.',
    'Dernier d’une manche de cinq : ' + gorgees(d.manche) + ' de plus.'],
  bourse: (d) => ['Suivre une rumeur fausse : ' + gorgees(d.berne) + '. Une fausse rumeur que personne ne suit : ' + gorgees(d.menteur) + ' pour son auteur.',
    'Krach, avec des bouteilles en cave : ' + gorgees(d.krach) + '. Renfloué par le patron : ' + gorgees(d.renfloue) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  poste: (d) => ['Douanier : ' + gorgees(d.passe) + ' par contrebandier passé, ' + gorgees(d.innocent) + ' par innocent arrêté.',
    'Contrebandier arrêté : ' + gorgees(d.attrape) + '. Indic démasqué : ' + gorgees(d.repere) + '.',
    'Lettre contre un innocent : ' + gorgees(d.calomnie) + '. Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  casse: (d) => ['Obstacle raté : ' + gorgees(d.obstacle) + ' pour ceux qui étaient dessus. Pris les poches pleines : ' + gorgees(d.pince) + '.',
    'Montrer un innocent, s’il est fouillé : ' + gorgees(d.accuse) + '. Bagarre au partage : ' + gorgees(d.bagarre) + '.',
    'Braquage raté, pour tous : ' + gorgees(d.prison) + '. Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  blackout: (d) => ['Black-out : ' + gorgees(d.panne) + ' pour tout le monde.',
    'Facture salée (18 € ou plus) : ' + gorgees(d.salee) + ' pour qui a fixé le prix. Rien vendu : ' + gorgees(d.invendu) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  patrons: (d) => ['Du monde refusé (5 ou plus) : ' + gorgees(d.refus) + '. Tournée de la meilleure recette : ' + gorgees(d.tournee) + ' pour qui elle veut.',
    'Bar saboté : ' + gorgees(d.victime) + '. Saboteur démasqué : ' + gorgees(d.pris) + '. Accusation fausse : ' + gorgees(d.accuse_faux) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  comptoirs: (d) => ['Duel perdu : ' + gorgees(d.mise) + ', le double si la mise a doublé.', d.prise ? 'Bar pris par l’autre : ' + gorgees(d.prise) + '.' : 'Bar pris : personne ne boit.', 'Égalité : ' + gorgees(d.egalite) + ' chacun.', 'Pari raté : ' + gorgees(d.pari_rate) + '.', 'Dernier à la fin : ' + gorgees(d.fin_dernier) + '.'],
  faussaire: (d) => ['Faussaire pris : ' + gorgees(d.pris) + ' pour lui. Mot volé : ' + gorgees(d.vole) + ' pour chaque artiste.',
    'Faussaire pas trouvé : ' + gorgees(d.berne) + ' pour qui a accusé un autre' + (d.distribue ? ', et il en distribue ' + d.distribue : '') + '.',
    'Rien dessiné à son tour : ' + gorgees(d.sans_trait) + '. Pas voté : ' + gorgees(d.sans_vote) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  curseur: (d) => ['À côté de la zone, toute l’équipe : ' + gorgees(d.rate) + '.',
    'En plein dedans, ceux d’en face : ' + gorgees(d.mille) + ', sauf s’ils l’avaient parié. Mauvais pari : ' + gorgees(d.pari_rate) + '.',
    'Équipe battue à la fin : ' + gorgees(d.fin_perdants) + '.'],
  tournee: (d) => ['Case Piège : ' + (d.piege ? gorgees(d.piege) + ' et des pièces perdues.' : 'des pièces perdues, personne ne boit.'),
    'Case Tournée : ' + gorgees(d.tournee) + ' à distribuer. Duel perdu : ' + gorgees(d.duel) + '.',
    'Dernier du mini-jeu : ' + gorgees(d.minijeu_dernier) + (d.minijeu_tous > 1 ? ', un tour sur ' + d.minijeu_tous + ' seulement.' : '.'),
    ...(d.videur ? ['S’arrêter sur le videur : ' + gorgees(d.videur) + '.'] : []),
    'Tournée générale ou apéro : ' + gorgees(d.tous) + '. Cartes « bois un coup » : ' + gorgees(d.carte) + '. Tournée offerte : ' + gorgees(d.objet) + '.',
    'Dernier de la partie : ' + gorgees(d.fin_dernier) + '.'],
  conquete: (d) => [(d.regions > 1 ? 'Toutes les ' + d.regions + ' régions que tu perds : ' : 'Région perdue : ') + gorgees(d.region_perdue) + '.',
    'Déclin : ' + gorgees(d.declin_distribue) + ' à distribuer.',
    'Fin de partie : le dernier boit ' + d.dernier_boit + ', le vainqueur en distribue ' + d.vainqueur_distribue + '.',
    'Vengeance (option) : ' + (d.vengeance_distribue ? gorgees(d.vengeance_distribue) + ' à distribuer.' : 'rien.')],
  loupgarou: (d) => ['Mort (la nuit, abattu ou de chagrin) : ' + gorgees(d.mort) + '.',
    'Éliminé au vote : ' + gorgees(d.elimine) + ', ' + gorgees(d.loup_demasque) + ' pour un loup démasqué.',
    d.accusateur_innocent ? 'Innocent éliminé : chacun de ses accusateurs boit ' + d.accusateur_innocent + '.' : 'Innocent éliminé : ses accusateurs ne boivent pas.',
    'Camp perdant à la fin : ' + gorgees(d.perdant) + '.',
    'Pari des fantômes : ' + gorgees(d.pari) + ' à donner ou à boire.'],
  pichenette: (d) => ['But encaissé, chaque joueur de l’équipe : ' + gorgees(d.but_encaisse) + '.',
    'Contre son camp : ' + gorgees(d.contre_son_camp) + ' de plus pour le tireur.',
    'Défaite, chaque perdant : ' + gorgees(d.defaite) + '.',
    'Objet « Cul sec » : ' + gorgees(d.cul_sec) + ' à un adversaire.'],
  coupdefeu: (d) => ['Service raté, tout le monde : ' + gorgees(d.rate) + '. Bar fermé, tout le monde : ' + gorgees(d.ferme) + '.',
    'Service parfait, ceux que vous désignez : ' + gorgees(d.parfait) + '.',
    'Le plus maladroit du service : ' + gorgees(d.maladroit) + '.'],
  telephone: (d) => ['Meilleur moment d’un album : ' + gorgees(d.meilleur_album) + ' à distribuer. Meilleur moment de la partie : ' + gorgees(d.meilleur_soiree) + ' à distribuer.',
    'Dessin le plus mal compris : ' + gorgees(d.mal_compris) + '. Page vide à la fin du temps : ' + gorgees(d.retard) + '.',
    ...(d.incompris ? ['Dessin que le suivant n’a pas compris : ' + gorgees(d.incompris) + ' pour son auteur (pas en Knock-Off).'] : [])],
};

// En tête des règles, les gorgées de cette partie quand elles ne sont pas celles du jeu.
export function reglesDoses(jeu, etat) {
  const carte = document.querySelector('#modale-regles h2');
  if (!carte) return;
  let bloc = document.getElementById('doses-regles');
  if (!dosesReglees(jeu, etat)) { if (bloc) bloc.remove(); return; }
  const lignes = PHRASES[jeu](dosesDe(jeu, etat)), cle = lignes.join('|');
  if (bloc && bloc.dataset.cle === cle) return;
  if (bloc) bloc.remove();
  bloc = document.createElement('div');
  bloc.id = 'doses-regles';
  bloc.dataset.cle = cle;
  const h = document.createElement('h3'), p = document.createElement('p'), ul = document.createElement('ul');
  h.textContent = '🍺 Les gorgées de cette partie';
  p.textContent = 'Elles remplacent celles écrites plus bas.';
  lignes.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  bloc.append(h, p, ul);
  carte.after(bloc);
}
