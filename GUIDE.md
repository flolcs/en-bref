# En bref : mise en ligne et installation

Aucun compte développeur Apple, aucun Mac, aucun abonnement. Il faut un compte GitHub gratuit.

## 1. Créer le dépôt

1. Sur [github.com/new](https://github.com/new), nommez le dépôt `en-bref`, choisissez **Public**, puis **Create repository**.
2. Dans le dépôt : **Settings > Pages > Build and deployment > Source**, choisissez **GitHub Actions**.

Faites bien cette étape avant d'envoyer les fichiers.

## 2. Envoyer les fichiers

1. Sur la page du dépôt, cliquez sur **uploading an existing file**.
2. Faites glisser tout le contenu de ce dossier : `.github`, `moteur`, `public`, `reglages.json` et `GUIDE.md`.
3. Vérifiez que `.github/workflows/publier.yml` figure dans la liste, puis cliquez sur **Commit changes**.

S'il manque, cliquez sur **Add file > Create new file**, tapez `.github/workflows/publier.yml` comme nom et collez-y le contenu du fichier.

La publication démarre seule. Suivez-la dans l'onglet **Actions**. Quand la pastille est verte, l'application est à l'adresse `https://VOTRE-NOM.github.io/en-bref/`.

## 3. Installer sur l'iPhone et l'iPad

1. Ouvrez l'adresse dans **Safari**.
2. Touchez **Partager**, puis **Sur l'écran d'accueil**.
3. Ouvrez **En bref** depuis son icône et choisissez votre pays, votre région et votre département avec le bouton en haut à droite.

## 4. Activer les alertes (facultatif, iOS 16.4 ou plus récent)

À faire sur chaque appareil, depuis l'application installée :

1. **Réglages > Activer les alertes**, acceptez, puis **Copier le code**.
2. Dans le dépôt GitHub : **Settings > Secrets and variables > Actions > New repository secret**.
3. Nom : `ALERTES_IPHONE` ou `ALERTES_IPAD`. Collez le code dans **Secret**, puis enregistrez.
4. Pour vérifier : **Actions > Publier les actualités > Run workflow**, cochez la notification d'essai.

Ce code est personnel : ne le mettez jamais dans un fichier du dépôt, qui est public. Si vous changez de pays ou de département, recopiez le nouveau code.

## Fonctionnement

- Toutes les demi-heures environ, de 4 h à 23 h 30 en hiver et de 5 h à 0 h 30 en été, GitHub lit environ 300 flux de presse, regroupe les articles qui parlent du même fait et les classe. Le nombre de médias qui en parlent compte le plus.
- **Le point du matin** est figé au premier passage après 6 h. GitHub peut avoir du retard, surtout aux heures chargées.
- Dans les réglages, la **quantité d'information** (minimale, moyenne, maximale) change le nombre de sujets et la longueur des textes. Le **point du matin** se règle sur 5, 10 ou 15 minutes ; il est plus court si l'actualité ne suffit pas à le remplir.
- **Depuis ce matin** ne montre que les faits nouveaux et importants. Une alerte exige au moins 5 médias pour le monde et le pays, 3 pour le local.
- Les textes sont des extraits des résumés publiés par les médias, avec leur nom et le lien vers l'article.
- **Synthèses automatiques** : dans le point du matin seulement, pour les sujets traités par plusieurs médias, une petite IA libre (Ministral 3 8B) écrit de 1 à 3 phrases. Elle tourne sur le serveur de GitHub : ni clé, ni abonnement, ni token. Elle ne lit que les titres et les résumés des médias, pas les articles complets.
- Chaque synthèse est contrôlée : un nombre ou un nom absent des sources la fait écarter, les phrases contenant un détail absent des sources sont retirées, et les extraits restent affichés. Ces contrôles ne voient pas tout : vérifiez dans les sources ce qui compte pour vous.
- Le regroupement est automatique : il peut parfois rapprocher deux faits voisins ou en séparer un en deux.

## Personnaliser

- `reglages.json` : heure de l'édition (`heureMatin`) et fuseau horaire. Pour vivre à La Réunion, par exemple : `"Indian/Reunion"`.
- `reglages.json`, partie `synthese` : `active` (`true` ou `false`), `zones` à synthétiser et `minutes` de calcul au maximum par passage. Zones possibles : `monde`, `pays-fr`, `dep-63` pour un département, `reg-ara` pour une région. Ce fichier est public : y inscrire votre département le rend visible de tous.
- Pour juger l'IA : **Actions**, dernier passage, étape **Préparer les actualités**. Le journal indique le nombre de synthèses faites ou écartées, et la durée.
- `moteur/zones.mjs` : liste des sources.
