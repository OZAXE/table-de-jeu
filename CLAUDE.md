# Consignes : site des jeux de soirée SHIELD (table-de-jeu)
Site des jeux de soirée qu'Enzo crée pour jouer avec ses potes, chacun sur son téléphone, dans une ambiance de bar en 3D.
Les pages affichent les jeux ; les salons et les règles sont tenus par le serveur, dépôt `kinito-serveur`.

## Commandes
- Lancer : `python -m http.server 8765` ici, `python tests/serveur_essai.py` dans `../kinito-serveur`, puis ouvrir
  http://localhost:8765 (sur localhost, les pages visent le serveur local toutes seules). Rien à compiler ni installer ici.
- Tester la connexion : `node tests/lien_essai.mjs`.
- Tester dans un navigateur, depuis `../kinito-serveur` : `bash tests/ci_navigateur.sh ../table-de-jeu <test>`
  (Node et Playwright ; Git Bash sous Windows). Le plus large : `mode_test_navigateur`, qui ouvre chaque jeu.
- Publier : pousser une branche, ouvrir une PR vers `main`, la fusionner (fusion classique) sans redemander dès que
  « Hors ligne » et « Navigateur » sont verts. GitHub Pages publie `main`. Un rouge se corrige, il ne se contourne pas.

## Pièges et choix invisibles dans le code
- Si le serveur change aussi, le fusionner d'abord : les pages publiées parlent au serveur publié.
- Des potes ont un iPhone, mais les tests ne tournent que sur Chromium : signaler toute nouveauté à essayer sur Safari.
- Dépôt public : jamais de secret, de code de soirée réel ni d'info sur les joueurs.
- Nouveau jeu 3D : partir de `creerSalon` (`commun/salon.js`), corrigé une fois pour tous. Le Gribouillophone a ses écrans.
- « Rejouer » passe par `Soiree.lancer` et transmet ses options, sinon le serveur refuse de remplacer la partie en cours.
- `da/mise-en-page.css` se charge en dernier : c'est lui qui empêche les superpositions sur téléphone.
- La Tournée : un objet animé doit être créé avec `mobile(...)`, sinon il reste figé (décor fusionné pour alléger).
- Accueil : `data-min` et `data-max` d'une carte = bornes du serveur. Décor changé = photo du jeu à refaire (README serveur).
- Enquête et Bingo parlent par `/ws-soiree`, jamais par une place à table. Nouvel An (`commun/fete.js`) : s'éteint seul, garder.
- Un texte vérifié par un test change : adapter d'abord le test (dépôt serveur) pour accepter l'ancien ET le nouveau.

## Règles de travail d'Enzo (et leur raison)
- Français, tutoiement, pas de tirets longs. (Il doit lire vite, sur son téléphone.)
- Avant une grosse fonctionnalité, vérifier le besoin et proposer plus simple si ça existe. (14 jeux à entretenir déjà.)
- En cas de doute, poser la question et avancer sur le reste. (Il répond parfois des heures après.)
- S'en tenir à la demande, signaler le reste sans y toucher. (Plusieurs chantiers avancent en même temps.)
- Avant de dire « fini » : lancer, tester, donner le résultat, ou dire que ce n'est pas testé. (Fusionner, c'est publier.)
- Tester une fois ce qui a changé, puis laisser la CI tout rejouer. (Relancer un test vert n'apprend rien.)
- Demander avant de supprimer des données ou d'ajouter une dépendance. (Pas de retour arrière ; une de plus peut casser.)
- Finir par un court résumé : quoi, pourquoi, reste à vérifier. (Il décide de la suite en un coup d'œil.)
