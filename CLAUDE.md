# Consignes pour Claude

## Fusion systématique
Après chaque modification demandée, sans redemander l'accord :
1. commiter et pousser sur la branche de travail ;
2. ouvrir une pull request vers `main` ;
3. la fusionner dans `main` (fusion classique) dès que les vérifications passent : le test
   « Hors ligne » doit être vert. Les tests
   « Navigateur » de GitHub Actions (`.github/workflows/tests.yml`, script dans `kinito-serveur`)
   doivent tous être verts. Un échec se corrige (chercher un vrai bug d'abord), il ne se contourne pas.
   Si un texte ou un élément vérifié par un test change, adapter d'abord le test dans `kinito-serveur`
   pour qu'il accepte l'ancien ET le nouveau.

Si le serveur (dépôt `kinito-serveur`) change aussi, fusionner d'abord le serveur, puis ce dépôt :
les pages appellent le serveur publié sur Render (`Soiree.SERVEURS` dans `commun/soiree.js`).

## Le projet
Site des jeux de soirée (application installable « SHIELD »), publié depuis `main`.
Chaque jeu en ligne est une page `*-3d-jeu.html` (Three.js) : kinito, beerbattle, buckshot,
picolopoly, menteur (affiché « Cal 12 »), casino, undercover, conquete (affiché « Royaumes »), justepinte (affiché « Le Juste Pinte », thème `pub`), quidenous (affiché « Qui de nous ? », thème `plateau`), tournee (affiché « La Tournée », thème `tournee`, party game : ses mini-jeux sont des modules 2D `commun/minijeux/<id>.js`, un par entrée de `tournee_minijeux.json` côté serveur), loupgarou (affiché « Loup-Garou », thème `veillee`, 4 à 20 joueurs, rôles officiels cachés sans meneur), pichenette (affiché « Pichenette FC », thème `pub`, foot de comptoir à pichenettes : chacun voit le terrain depuis son but, tirs simultanés, trajectoire calculée par le serveur et rejouée). Exception : le Gribouillophone
(jeu de dessin, identifiant `telephone`) est une page 2D, `telephone-jeu.html`, sans Three.js ni `da/`.
Le serveur multijoueur est le dépôt `kinito-serveur` (son README décrit tous les messages).

## Direction artistique (`da/`)
- `da/themes/<thème>.css|.js` : l'identité de chaque jeu (bistrot, brasserie, casino60...).
- `da/mise-en-page.css` est chargé en DERNIER, après le style du jeu et son thème : il garantit
  que rien ne se superpose (téléphone, paysage). `da/cadrage.js` cadre la caméra sur la table
  dans la place qui reste.
- Salle d'attente : la rangée du bouton de lancement porte la classe `lancement` (elle reste collée en bas du panneau
  quand les réglages dépassent) ; le thème donne la couleur du bas de son panneau dans `--bas-panneau`.
- Décors 3D partagés dans `commun/` (`decors3d.js`, `manoir3d.js`). La Tournée pose chaque plateau dans un monde 3D
  (`commun/mondes3d.js` : port ensoleillé, ville de nuit, caves volcaniques) qui remplace la table pendant la partie.
  Une fois construit, le monde est regroupé en quelques dizaines d'ordres de dessin (`commun/fusion3d.js`) : tout objet
  animé doit être marqué `mobile(...)` à sa création, sinon il reste figé.
  Le monde suit le relief des cases (`y`) : terrain en hauteur, escaliers, ponts, boutiques, péage, transports.
  Sur la page, poche d'objets avant le dé (dé de 10) et panneau boutique ; les états `boutique` et `minijeu`
  passent devant les animations des pions (temps compté).

## La soirée (commun/soiree.js)
Chargé par l'accueil et par chaque page de jeu : prénom saisi une seule fois (`shield.nom`),
code de soirée commun à tous les jeux (`shield.soiree`). Quand le serveur annonce `salon_jeu`,
chaque page ouvre le nouveau jeu.
Une page de jeu doit appeler `Soiree.memoriser`, `Soiree.traiterMessage`,
`Soiree.verifierJeuEnCours` et passer son bouton de lancement par `Soiree.lancer`
(`commun/salon.js` s'en charge ; « Rejouer » reste à la page).

`Soiree.lancer` protège la partie en cours : si un autre jeu pas fini tourne à la table, il
demande confirmation (avec depuis quand et avec qui, via `/salon/{code}`) et n'ajoute
`remplacer: true` au message de démarrage qu'après un « Remplacer » explicite. Si la
vérification échoue (réseau), il envoie sans ce drapeau et le serveur refuse de remplacer.
Chaque page doit donc transmettre les options de `Soiree.lancer` à son message de démarrage.

Serveur endormi (plan gratuit Render, 30 à 60 s de réveil) : `soiree.js` sonne le serveur
(`GET /`) dès l'ouverture de chaque page, et les appels de l'accueil et de création de salon
passent par `Soiree.appelReveil(url, surAttente)`, qui réessaie jusqu'à 90 s en affichant
`Soiree.texteReveil(secondes)`. Un pingueur cron-job.org garde aussi le serveur éveillé.

## Le salon, commun aux jeux 3D (`commun/salon.js` et `commun/lien.js`)
- `commun/lien.js` : la connexion seule (battement, reconnexion, resynchronisation), sans affichage.
  Test instantané : `node tests/lien_essai.mjs`, à lancer après toute modification.
- `commun/salon.js` : écran d'accueil, code de salon, salle d'attente, place gardée, « Déconnecté »,
  QR des règles. Une page appelle `creerSalon({...})` (options expliquées en tête du fichier) puis
  `salon.demarrer()`. Une correction s'y fait UNE fois pour tous les jeux.
- Toutes les pages 3D l'utilisent ; un nouveau jeu 3D part donc de `creerSalon`. Le Gribouillophone
  (`telephone-jeu.html`, 2D) a ses propres écrans et n'utilise que `commun/lien.js`.

## Mode test (pseudo `Admin01`)
`Soiree.modeTest(jeu)` (appelé par `verifierJeuEnCours`) ajoute l'onglet 🧪 : un panneau qui
ajoute ou retire des bots à la table (`/salon/{code}/bots/ajouter|retirer?par=Admin01`). Les bots
vivent sur le serveur (`bots.py`, un cerveau par jeu) et jouent tout seuls ; plus de contrôle manuel.
Test : `node tests/mode_test_navigateur.js` (dépôt serveur).

## L'accueil (`index.html`, onglet Jeux)
Une carte compacte par jeu : photo `icons/jeux/<jeu>.webp`, une phrase, nombre de joueurs. Un nouveau jeu =
une carte `<a class="jeu ..." data-min data-max>` dans `#liste-jeux` (mêmes bornes que le serveur) : le compteur,
le filtre « Vous êtes combien ? » et le nombre de places par table s'en servent. Les photos viennent de vraies parties :
`node tests/vignettes_accueil.js ../table-de-jeu/icons/jeux [jeu]` (dépôt serveur), à relancer quand un décor change.
Les réglages (version légère, thème Nouvel An) sont sous les jeux.

## Les jeux en parallèle (onglet « En parallèle » de l'accueil)
Enquête (`enquete.html`) et Bingo de soirée (`bingo.html`) tournent pendant toute la soirée, à côté
des jeux de table. Ils parlent au serveur par `/ws-soiree` (le Bingo avec `?page=bingo`), jamais par
la place à une table. Dans chaque jeu, `commun/soiree.js` ajoute leurs onglets 🔍 et 🎯 sur le bord
gauche, chacun seulement si son jeu est lancé et pas fini (`couches_en_cours` de `/soiree/{code}`,
revérifié toutes les 30 s) ; ils s'ouvrent dans un calque plein écran.

## Nouvel An (temporaire)
- `commun/fete.js` : habillage du Nouvel An, actif tout seul du 20 décembre au 2 janvier (`shield.fete` :
  `auto|oui|non`, interrupteur dans l'onglet Jeux). Classe `fete-nouvelan` sur `<html>` (seul l'accueil et
  `tirage.html` s'en habillent, les jeux 3D gardent leur décor), décompte des 10 dernières secondes et
  « Bonne année » partout, sous-titres « soirée de boîte » des jeux (`Fete.RENOMMAGES`). Chargé par
  `soiree.js` s'il ne l'est pas déjà.
- `commun/metiers.js` : catalogue des métiers et badge d'employé (`shield.badge`, photo facultative),
  purement visuel.
- `tirage.html` : tirage secret des récipients, fait à l'avance (couche `rcp` du serveur). Son code est
  gardé à part (`shield.tirage`, 45 jours) et sert de code de soirée le 31.

## Appli installée
`service-worker.js` sert toujours le réseau d'abord (la copie gardée n'est qu'un secours si le
réseau du bar est lent) : une mise à jour du site arrive tout de suite, inutile de changer
`CACHE` pour la publier. Pas de mode hors ligne : sans serveur, on ne joue pas.
