// Le niveau de gorgées d'une partie, au choix au lancement et avant « Rejouer ».
// Un seul choix pour tous les jeux : il est gardé d'un jeu à l'autre, et toute la table
// prend celui de la dernière partie lancée (`salon_jeu.niveau`). Le serveur en tire les
// gorgées (doses.py) et les publie dans `etat.doses`.
//
// commun/salon.js l'affiche en salle d'attente et le joint au message de lancement.
// La page ajoute seulement blocNiveau(jeu) au-dessus de son bouton « Rejouer ».

export const NIVEAUX = {
  tranquille: ['Tranquille', 'environ 10 gorgées par heure'],
  facile: ['Facile', 'environ 15 gorgées par heure'],
  moyenne: ['Moyenne', 'environ 25 gorgées par heure'],
  hardcore: ['Hardcore', '50 gorgées par heure ou plus'],
};
// Ceux dont le serveur a les quatre niveaux. Les autres ont leur propre réglage, ou pas encore.
const JEUX = ['buckshot', 'beerbattle', 'menteur', 'justepinte', 'quidenous', 'undercover', 'mime', 'baratin', 'bombe',
  'encheres', 'petitbac', 'pacte', 'eclair', 'bourse', 'poste', 'casse', 'blackout', 'patrons', 'faussaire', 'curseur',
  'loupgarou', 'pichenette'];
const CLE = 'shield.niveau';
const DEFAUT = 'moyenne';

export const aDesNiveaux = (jeu) => JEUX.includes(jeu);

let choisi = null;
export function niveauChoisi() {
  if (!choisi) try { choisi = localStorage.getItem(CLE); } catch (e) { /* navigation privée */ }
  return Object.hasOwn(NIVEAUX, choisi || '') ? choisi : DEFAUT;
}
export function choisirNiveau(n) {
  if (!Object.hasOwn(NIVEAUX, n || '')) return;
  choisi = n;
  try { localStorage.setItem(CLE, n); } catch (e) { /* tant pis */ }
}

// Les quatre boutons, à poser dans un panneau. Rien (fragment vide) pour un jeu sans niveaux.
export function blocNiveau(jeu) {
  if (!aDesNiveaux(jeu)) return document.createDocumentFragment();
  const bloc = document.createElement('div'), titre = document.createElement('div'), rangee = document.createElement('div');
  bloc.className = 'bloc-niveau';
  titre.className = 'titre-niveau';
  rangee.className = 'rangee';
  const montrer = () => {
    const n = niveauChoisi();
    titre.textContent = '🍺 Gorgées : ' + NIVEAUX[n][1] + ' et par personne';
    for (const b of rangee.children) {
      b.classList.toggle('choisi', b.dataset.niveau === n);
      b.setAttribute('aria-pressed', b.dataset.niveau === n);
    }
  };
  for (const [cle, [nom]] of Object.entries(NIVEAUX)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sombre petit';
    b.dataset.niveau = cle;
    b.textContent = nom;
    b.addEventListener('click', () => { choisirNiveau(cle); montrer(); });
    rangee.appendChild(b);
  }
  montrer();
  bloc.append(titre, rangee);
  return bloc;
}
