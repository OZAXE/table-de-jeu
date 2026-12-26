# table-de-jeu
## Mode test (jouer contre des bots)

Avec le pseudo **Admin01** (majuscules indifférentes), chaque jeu affiche un onglet 🧪 sur le
bord gauche, une fois la page connectée à une table. Il ouvre un petit panneau pour ajouter des
bots à sa table (« ＋ Ajouter un bot ») ou en faire partir un (✕). Les bots vivent sur le serveur
(`bots.py` du dépôt `kinito-serveur`) : ils s'assoient comme des joueurs ordinaires, jouent tout
seuls avec un temps de réflexion, et restent à la table quand elle change de jeu. Un jeu dont les
bots ne savent pas encore jouer le signale dans le panneau (ils restent assis sans jouer). La
liste des pseudos est `PSEUDOS_TEST` dans `commun/soiree.js` (et dans `serveur.py`).
`Soiree.modeTest(jeu)` (appelé par `verifierJeuEnCours`) ajoute l'onglet ; les routes sont `/salon/{code}/bots/ajouter|retirer?par=Admin01`.
Test : `node tests/mode_test_navigateur.js` (dépôt serveur).

## Le projet
Site des jeux de soirée (application installable « SHIELD »), publié depuis `main`.
Chaque jeu en ligne est une page `*-3d-jeu.html` (Three.js) : kinito, beerbattle, buckshot,
picolopoly, menteur (affiché « Cal 12 »), casino, undercover, conquete (affiché « Royaumes »), justepinte (affiché « Le Juste Pinte », thème `pub`), quidenous (affiché « Qui de nous ? », thème `plateau`), tournee (affiché « La Tournée », thème `tournee`, party game : ses mini-jeux sont des modules 2D `commun/minijeux/<id>.js`, un par entrée de `tournee_minijeux.json` côté serveur), loupgarou (affiché « Loup-Garou », thème `veillee`, 4 à 20 joueurs, rôles officiels cachés sans meneur), pichenette (affiché « Pichenette FC », thème `pub`, foot de comptoir à pichenettes : chacun voit le terrain depuis son but, tirs simultanés, trajectoire calculée par le serveur et rejouée), mime (affiché « Le Mime du comptoir », thème `cabaret`, 4 à 20 joueurs en deux équipes : décrire, un seul mot, mimer), baratin (affiché « Le Baratin », thème `foire`, 3 à 12 joueurs : inventer une fausse réponse, puis trouver la vraie ; une fiole de l'étal par réponse, avec la même lettre que sur les téléphones), bombe (affiché « La Bombe », thème `mine`, 3 à 12 joueurs : un mot qui contient la syllabe avant l'explosion ; le champ de saisie reste en place toute la partie pour garder le clavier du téléphone ouvert), encheres (affiché « Les Enchères », thème `ventes`, 3 à 12 joueurs : annoncer combien on peut citer de choses en 30 s, puis le prouver), petitbac (affiché « Le Petit Bac du comptoir », thème `ecole`, 3 à 12 joueurs : une lettre, cinq catégories, la table juge les réponses douteuses), pacte (affiché « Le Pacte », thème `pacte`, 3 à 12 joueurs : par deux, partager ou trahir en secret, les paires tournent),
eclair (affiché « Les Épreuves éclair », thème `forain` : les mini-jeux de La Tournée enchaînés, sans plateau), bourse (affiché « La Bourse du comptoir », thème `bourse`, 3 à 12 joueurs : six cours, un tuyau secret chacun, des rumeurs et un krach), poste (affiché « Le Poste-frontière », thème `poste`, 4 à 10 joueurs : un Douanier interroge la file à voix haute ; le rôle et le passeport arrivent dans `po_prive`, jamais dans l'état commun), casse (affiché « Le Casse », thème `casse`, 3 à 12 joueurs : trois salles à forcer ensemble, une fouille, puis le partage du butin), blackout (affiché « Black-out », thème `ville`, 3 à 12 joueurs : construire des centrales, fixer son prix, éclairer la ville), patrons (affiché « Les Patrons de bar », thème `rue`, 3 à 12 joueurs : un bar chacun, prix, équipe, concerts, travaux et coups bas anonymes), comptoirs (affiché « La Guerre des comptoirs », thème `comptoirs`, 2 à 12 joueurs : duels de cartes simultanés pour trois bars ; la main et les poses secrètes arrivent dans `gc_prive`), faussaire (affiché « Le Faussaire », thème `galerie`, 4 à 12 joueurs : un tableau commun, un trait chacun, un seul ne connaît pas le mot ; le rôle et le mot arrivent dans `fa_moi`, jamais dans l'état commun, et la carte du rôle a la même allure pour tous), curseur (affiché « Le Curseur », thème `brassin`, 4 à 20 joueurs en deux équipes : un seul indice pour placer une aiguille partagée entre deux extrêmes ; la zone arrive dans `cu_moi`, au Brasseur seul), coupdefeu (affiché « Le Coup de feu », thème `rush`, 2 à 12 joueurs dans la même équipe : la commande est chez l'un, les ingrédients chez les autres ; le poste et la commande arrivent dans `cf_prive`, jamais dans l'état commun). Exception : le Gribouillophone
(jeu de dessin, identifiant `telephone`) est une page 2D, `telephone-jeu.html`, sans Three.js ni `da/` (mêmes polices et couleurs, dans la page).
Le serveur multijoueur est le dépôt `kinito-serveur` (son README décrit tous les messages).

## Direction artistique (`da/`)
- `da/themes/<thème>.css|.js` : le décor et l'ambiance de chaque jeu (bistrot, brasserie, casino60...).
- `da/affiche.css` : l'identité du site dans les jeux 3D (panneaux déchirés, boutons, joueurs, règles, annonces), chargée après
  le thème. La couleur vient de `<html data-famille="bluff|duels|plateau|potes">`, la famille du jeu sur l'accueil.
  Un nouveau jeu 3D la charge et donne sa famille. Les écrans de résultat (`commun/soiree.js`) ont le même style.
- `da/parallele.css` : la même identité pour l'Enquête et le Bingo, chargée avant le style de la page (`data-famille` donne
  la couleur). Dans l'Enquête, l'univers garde le décor 3D, sa police pour le récit et sa couleur pour le narrateur.
- `da/mise-en-page.css` est chargé en DERNIER, après le style du jeu et son thème : il garantit
  que rien ne se superpose (téléphone, paysage). `da/cadrage.js` cadre la caméra sur la table
  dans la place qui reste.
- Salle d'attente : la rangée du bouton de lancement porte la classe `lancement` (elle reste collée en bas du panneau
  quand les réglages dépassent) ; le thème donne la couleur du bas de son panneau dans `--bas-panneau`.
- `da/patte.js` : les bases communes des jeux 3D, chaque jeu gardant son univers : lumière (`eclairer`), pinte qui se remplit
  (`pinte`, `remplir`), sous-bock, pion, dé et prénom à la couleur du joueur (même ordre de couleurs partout), boîtes arrondies.
  À reprendre pour tout nouveau jeu. Pour rester fluide : décor fixe cousu (`fusionner`), sol dessiné après la table
  (`renderOrder = 2`), grandes surfaces mates (`da/metal.js`). `da/themes/table.js` : table ronde de Cal 12, Undercover et Buckshot.
- `da/patte.css` : la patte des jeux en 2D (table éclairée, objets épais, prénoms à la couleur du joueur), pour le Bingo
  (carton de loto et jetons), le Gribouillophone (carnet et feutres) et le tirage (cadeau, `icons/salon-noel.svg`).
- Plan 3D de l'Enquête (`commun/manoir3d.js`) : décor cousu et ombres calculées une seule fois. Un objet animé passe par `mobile()`.
- Voir les autres pendant un mini-jeu ou un duel de La Tournée : `commun/minijeux/direct.js` (bande des joueurs en haut, 48 px retirés au mini-jeu).
  Le score est lu dans le `detail` passé à `entete` : garder « N points » ou « N / M », et n'y mettre aucune réponse. Un jeu à plusieurs reçoit `direct` dans `jouer`.
- Jouer un mini-jeu depuis une autre page que La Tournée : `commun/minijeux/calque.js` et `calque.css` (consignes, compte à rebours,
  autres joueurs en direct, score renvoyé après une coupure). Les Épreuves éclair s'en servent ; La Tournée garde sa propre version, dans sa page.
  Un nouveau mini-jeu ajouté à `tournee_minijeux.json` sort donc dans les deux jeux.
- Mini-jeux de La Tournée : `node tests/minijeux_essai.mjs` les fait jouer par des joueurs simulés (ne rien faire ou taper partout ne doit pas payer).
  Leurs dessins (objets, décors, étiquettes) sont dans `commun/minijeux/dessin.js`, l'équivalent 2D de `da/patte.js` : chaque objet y est peint une fois puis recopié. `dessin1.js` : la pinte vue de côté, le mur du bar, la tireuse, le tonneau. `dessin2.js` et `dessin3.js` : les objets des autres jeux.
- Décors 3D partagés dans `commun/` (`decors3d.js`, `manoir3d.js`). La Tournée pose chaque plateau dans un monde 3D
  (`commun/mondes3d.js` : port ensoleillé, ville de nuit, caves volcaniques) qui remplace la table pendant la partie.
  Une fois construit, le monde est regroupé en quelques dizaines d'ordres de dessin (`commun/fusion3d.js`) : tout objet
  animé doit être marqué `mobile(...)` à sa création, sinon il reste figé.
  Le monde suit le relief des cases (`y`) : terrain en hauteur, escaliers, ponts, boutiques, péage, transports.
  Sur la page, poche d'objets avant le dé (dé de 10) et panneau boutique ; les états `boutique` et `minijeu`
  passent devant les animations des pions (temps compté).

## La soirée (commun/soiree.js)

Signal « à toi » : `Soiree.sonnerTour()` joue deux notes et fait vibrer (Picopoly, Royaumes). Un navigateur refuse le son
tant que l'écran n'a pas été touché, et Safari n'a pas de vibreur : toujours l'accompagner d'une annonce à l'écran.
Chargé par l'accueil et par chaque page de jeu : prénom saisi une seule fois (`shield.nom`),
code de soirée commun à tous les jeux (`shield.soiree`). Quand le serveur annonce `salon_jeu`,
chaque page ouvre le nouveau jeu. Un téléphone coupé à ce moment-là l'apprend à son retour (`suivreGroupe`, dans `soiree.js`).
Une page de jeu doit appeler `Soiree.memoriser`, `Soiree.traiterMessage`,
`Soiree.verifierJeuEnCours` et passer son bouton de lancement par `Soiree.lancer`
(`commun/salon.js` s'en charge ; « Rejouer » reste à la page).

`Soiree.lancer` protège la partie en cours : si un autre jeu pas fini tourne à la table, il
demande confirmation (avec depuis quand et avec qui, via `/salon/{code}`) et n'ajoute
`remplacer: true` au message de démarrage qu'après un « Remplacer » explicite. Si la
vérification échoue (réseau), il envoie sans ce drapeau et le serveur refuse de remplacer.
Chaque page doit donc transmettre les options de `Soiree.lancer` à son message de démarrage.

« Changer de jeu » (`commun/changer.js`, posé par `soiree.js` sous ou à côté de « Règles ») : la liste des jeux qui vont au nombre
de présents (`jeux` de `/soiree/{code}`). Choisir ouvre la salle d'attente du jeu (`&changer=1` : pas de « Ta table joue à… »,
mais au bout de 20 s, si personne n'a rien lancé, un rappel que la partie continue, avec « Y retourner »).
« Faire voter la table » dans la même feuille : trois jeux tirés par le serveur (`vote.py`), un vote par téléphone, la salle d'attente du gagnant
s'ouvre chez tous. La page donne son envoi par `Soiree.envoyerTable`.
`Soiree.suivreAbsents(element)` : dans la salle d'attente, qui est dans la soirée sans être à table.

Serveur endormi (plan gratuit Render, 30 à 60 s de réveil) : `soiree.js` sonne le serveur
(`GET /`) dès l'ouverture de chaque page, et les appels de l'accueil et de création de salon
passent par `Soiree.appelReveil(url, surAttente)`, qui réessaie jusqu'à 90 s en affichant
`Soiree.texteReveil(secondes)`. Un pingueur cron-job.org garde aussi le serveur éveillé.

## La Grande Soirée (`commun/grande-soiree.js`)
Le mode qui enchaîne les jeux : pièces, paris, défis, étoiles, un vainqueur. Le serveur tient les règles, les prix et le temps, et envoie
son état complet (`gs_etat`) à chaque changement ; l'écran se redessine à partir de lui.
- L'accueil affiche le bloc « Grande Soirée » quand on est dans une soirée et que le serveur connaît le mode (clé `grande_soiree`
  de `GET /soiree/<code>`). Le bouton ouvre la page de jeu de la table avec `&gs=creer` ou `&gs=rejoindre`.
- `commun/soiree.js` charge le script au premier message `gs_...`. Les écrans sont un calque dans un « shadow root », pour que le style
  des jeux ne les touche pas. Il est retiré pendant le jeu : il reste l'onglet étoile à droite (classement, réglages de l'hôte).
- Un autre script du mode reçoit les mêmes messages avec `GrandeSoiree.ecouter(fonction)` et envoie avec `Soiree.envoyerTable(message)`.
- Ordre d'une pause : podium, moment des vols (phase `vols`, seulement si quelqu'un peut voler), puis mises, défis, achats. Plus aucun vol une fois les
  mises ouvertes. Un joueur sans rien à voler voit « Gare à tes pièces » : l'écran ne trahit jamais qui peut voler.
- Choix du prochain jeu (phase `choix`, à certaines pauses, avant les mises) : trois jeux au milieu de la table, par vote ou au choix d'un seul joueur, allumé en jaune.
- La table des potes (`da/table-soiree.js`) : le décor 3D des écrans, chargé dans les pages qui ont déjà la 3D. Chacun a sa place, ses pièces et ses étoiles ;
  l'objet du prochain jeu est au milieu (`OBJETS` : en ajouter un par nouveau jeu, sinon une carte avec son initiale). Vols, gains et achats s'animent
  tout seuls, en comparant les bourses de deux états. Sans 3D, les écrans s'affichent sans elle. Le dessin du jeu caché dessous est suspendu :
  sa boucle doit s'appeler `boucle` ou `animer`. Au repos, une douzaine d'images par seconde ; aucune en version légère.
- Un état peut arriver pendant un appui : le calque attend la fin du geste pour se redessiner. Garder ce mécanisme.
- Objets joués en pleine partie : `commun/objets-jeu.js` (onglet cadeau à gauche, fiche, résultat secret). Une page pose `window.objetPossible = (id) => vrai` quand c'est le bon moment.

## L'album de la soirée (`album.html`, style `da/album.css`)
Le podium, le plus gros buveur, la pire trahison et les meilleurs dessins, sur une page à partager par lien (`album.html?a=<id>`).
Le serveur compose l'album (son README, « Album de la soirée ») ; la page l'affiche et attend s'il dort. Elle redessine les traits
comme `telephone-jeu.html` et `faussaire-3d-jeu.html` : mêmes couleurs et mêmes épaisseurs, à changer aux deux endroits.
`Soiree.infoSoiree` garde sur le téléphone les cinq derniers albums (`shield.albums`) : l'accueil les propose le lendemain, même
sans soirée en cours. L'écran final de la Grande Soirée y mène aussi.

## Le pari des éliminés (`commun/paris.js`)

Panneau et textes communs à BeerBattle et Cal 12 ; les règles sont dans `paris.py` au serveur.

## Le salon, commun aux jeux 3D (`commun/salon.js` et `commun/lien.js`)
- `commun/lien.js` : la connexion seule (battement, reconnexion, resynchronisation), sans affichage.
  Test instantané : `node tests/lien_essai.mjs`, à lancer après toute modification.
  Une connexion bloquée est relancée après 20 s ; après l'abandon, le retour du réseau ou de l'écran relance tout seul.
  Remplacé par un autre onglet (4002) ou table complète (4005) : la page le dit et n'insiste pas.
- `commun/salon.js` : écran d'accueil, code de salon, salle d'attente, place gardée, « Déconnecté »,
  QR des règles. Une page appelle `creerSalon({...})` (options expliquées en tête du fichier) puis
  `salon.demarrer()`. Une correction s'y fait UNE fois pour tous les jeux.
- Toutes les pages 3D l'utilisent ; un nouveau jeu 3D part donc de `creerSalon`. Le Gribouillophone
  (`telephone-jeu.html`, 2D) a ses propres écrans et n'utilise que `commun/lien.js`.
- Créateur parti de la salle d'attente : le premier joueur de la liste reçoit le bouton de lancement.
- Prénoms : `Soiree.propre` nettoie partout pareil (16 caractères, émojis entiers, `/` devient `-`, ni vide ni fait que de points).
- Enquête et Bingo, hôte parti : `Soiree.hoteAbsent` fait apparaître « Reprendre la main » chez les autres inscrits.
- iPhone : un champ de saisie fait 16 px au moins, sinon Safari zoome sur la page ; `user-select` s'écrit aussi avec `-webkit-`.

## « Ça bugue » et « Trop long » (`commun/signaler.js`, `signalements.html`)
Un drapeau 🚩 au bord droit de chaque jeu (Enquête et Bingo compris) ouvre les deux boutons. Rien à faire dans un nouveau jeu 3D :
`verifierJeuEnCours` le pose. Il est seul au bord de l'écran, et pas deux boutons toujours visibles : sur un petit téléphone, la place manque
dans presque tous les jeux. Il s'efface pendant un mini-jeu au doigt (60 s au plus).
Partent avec : le titre à l'écran (`#bandeau`), le téléphone et les dernières erreurs JavaScript (`Soiree.erreurs`) ; le serveur ajoute
la durée de la partie et son étape. Sans réseau, tout reste dans `shield.signalements` et repart seul.
`signalements.html` (lien en bas de l'accueil) montre les 8 dernières soirées de ce téléphone (`shield.soirees`, gardées après la fête).

## L'accueil (`index.html`, style `da/mur.css`)
Un mur d'affiches de concert : fond noir, papier déchiré, titres en League Gothic, une couleur par famille de jeux
(Bluff rouge, Duels jaune, Plateau bleu, Entre potes rose). Le titre déchiré est `icons/titre.svg`,
l'icône de l'appli `icons/icone.svg` (les `icon-*.png` en sont des captures ; en changer = augmenter leur `?v=`).
`icone-ronde.svg` a plus de marge, pour les icônes rondes d'Android ; `onglet.svg` n'a pas le mot, illisible en tout petit.
Les versions `-fetes` servent à l'onglet et à l'ouverture de l'appli, jamais à l'icône installée : un iPhone la garderait toute l'année.
Une affiche par jeu : photo en gros points, nom, ce qu'on y fait, nombre de joueurs. Un nouveau jeu = une carte
`<a class="jeu ..." data-min data-max>` dans sa famille de `#liste-jeux` (mêmes bornes que le serveur) : le compteur,
le filtre « Vous êtes combien ? » et le nombre de places par table s'en servent. `--l` sur le nom est sa largeur en
League Gothic, en majuscules, pour une police de 1 px : c'est ce qui le fait tenir dans son affiche.
Les photos se font en deux temps, depuis le dépôt serveur, à relancer quand un décor change :
`node tests/vignettes_accueil.js ../table-de-jeu/icons/jeux [jeu]` (vraie partie, `<jeu>.webp`), puis
`node tests/trames_accueil.js ../table-de-jeu/icons/jeux [jeu]` (l'affiche, `<jeu>-trame.webp`, la seule affichée).
Les réglages (version légère, thème Nouvel An) sont sous les jeux.

## Le profil (`commun/profil.js`, onglet Profil de l'accueil)
Identifiant unique (`#Enzo26`, gardé dans `shield.profil`), points, classements de la soirée et de la saison (avec les saisons passées), amis à rejoindre.
Facultatif. `soiree.js` charge ce script sur toutes les pages : son signe de vie (30 s) dit au serveur à qui vont les
points, les jeux n'ont rien à faire. L'identifiant ouvre le compte sans code : ne jamais afficher celui d'un autre.
Le barème affiché recopie `profils_config.json` du serveur, dont le README décrit toutes les règles.

## Les jeux en parallèle (onglet « En parallèle » de l'accueil)
Enquête (`enquete.html`) et Bingo de soirée (`bingo.html`) tournent pendant toute la soirée, à côté
des jeux de table. Ils parlent au serveur par `/ws-soiree` (le Bingo avec `?page=bingo`), jamais par
la place à une table. Dans chaque jeu, `commun/soiree.js` ajoute leurs onglets 🔍 et 🎯 sur le bord
gauche, chacun seulement si son jeu est lancé et pas fini (`couches_en_cours` de `/soiree/{code}`,
revérifié toutes les 30 s) ; ils s'ouvrent dans un calque plein écran.
Leurs alertes (`soiree_alerte` du serveur) : bandeau par-dessus le jeu et pastille sur l'onglet. Ce qui est urgent (jury, interrogatoire)
passe devant ; le reste attend la fin d'un mini-jeu de La Tournée. Fini, l'onglet reste 15 min et le résultat s'annonce une fois.

## Nouvel An (temporaire)
- `commun/fete.js` : habillage de fêtes (Noël, Nouvel An, hiver), actif tout seul du 20 décembre au 2 janvier (`shield.fete` :
  `auto|oui|non`, interrupteur dans l'onglet Jeux). Classe `fete-nouvelan` sur `<html>` (l'accueil s'en habille avec `da/hiver.css` ; `tirage.html`,
  avec `da/tirage.css`, est en hiver toute l'année), décompte des 10 dernières secondes et
  « Bonne année » partout, sous-titres « soirée de boîte » des jeux (`Fete.RENOMMAGES`). Chargé par
  `soiree.js` s'il ne l'est pas déjà.
- Dans les jeux : une touche par-dessus leur univers, aux mêmes dates et avec le même interrupteur. `da/fetes3d.js` (3D) : bonnets
  sur les pintes et les pions (posés par `da/patte.js`, chapeaux pointus dès le 27 décembre), guirlande, sapin, cadeaux, neige dehors.
  Un nouveau jeu à table ronde appelle `decorerFetes(scene, …)` et `animerFetes(t)`. `da/fetes.css` : Enquête, Bingo,
  Gribouillophone. La neige des panneaux est dans `da/affiche.css`. Hors des fêtes, rien n'est créé.
- `commun/metiers.js` : catalogue des métiers et badge d'employé (`shield.badge`, photo facultative),
  purement visuel.
- `tirage.html` : tirage secret des récipients, fait à l'avance (couche `rcp` du serveur). Son code est
  gardé à part (`shield.tirage`, 45 jours) et sert de code de soirée le 31.

## Appli installée
`service-worker.js` sert toujours le réseau d'abord (la copie gardée n'est qu'un secours si le
réseau du bar est lent) : une mise à jour du site arrive tout de suite, inutile de changer
`CACHE` pour la publier. Pas de mode hors ligne : sans serveur, on ne joue pas.
