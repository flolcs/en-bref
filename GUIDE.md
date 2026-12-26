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

**Icône sombre.** Avec l'apparence **Sombre** des icônes, iOS assombrit lui-même l'icône installée, sans rien changer dans l'application. Pour avoir en permanence la version sombre dessinée, ouvrez dans Safari l'adresse suivie de `?icone=sombre`, puis ajoutez-la à l'écran d'accueil. C'est une nouvelle installation : choisissez de nouveau vos réglages et réactivez les alertes.

## 4. Activer les alertes (facultatif, iOS 16.4 ou plus récent)

À faire sur chaque appareil, depuis l'application installée :

1. **Réglages > Activer les alertes**, acceptez, puis **Copier le code**.
2. Dans le dépôt GitHub : **Settings > Secrets and variables > Actions > New repository secret**.
3. Nom : `ALERTES_IPHONE` ou `ALERTES_IPAD`. Collez le code dans **Secret**, puis enregistrez.
4. Pour vérifier : **Actions > Publier les actualités > Run workflow**, cochez la notification d'essai.

Ce code est personnel : ne le mettez jamais dans un fichier du dépôt, qui est public. Si vous changez de pays ou de département, recopiez le nouveau code.

## Fonctionnement

- Toutes les 2 heures, jour et nuit, GitHub lit environ 300 flux de presse, regroupe les articles qui parlent du même fait et les classe. Le nombre de médias qui en parlent compte le plus.
- Les onglets Monde, pays et local sont actualisés à chaque passage, sans IA. Chaque passage lance le suivant, grâce au minuteur de l'environnement `minuteur` (Settings > Environments du projet, 120 minutes). Pour tout arrêter : Actions > Relancer toutes les 2 heures > Disable workflow.
- **Le point du matin** paraît une fois par jour, à 6 h. Il est préparé dans la nuit, à partir de 2 h, et couvre le monde et la France. Chaque sujet y a une synthèse écrite par l'IA, dans un encadré coloré ; les extraits d'articles sont présentés à part. L'actualité locale reste dans son onglet.
- Dans les réglages, la **quantité d'information** (minimale, moyenne, maximale) change le nombre de sujets et la longueur des textes. Le **point du matin** a trois formats : **Court** (4 sujets au plus pour le monde et 4 pour le pays, synthèse seule), **Normal** (8 et 8, avec un extrait d'article) et **Complet** (tous les sujets, avec deux extraits).
- **Depuis ce matin** ne montre que les faits nouveaux et importants. Une alerte exige au moins 5 médias pour le monde et le pays, 3 pour le local.
- Les textes sont des extraits des résumés publiés par les médias, avec leur nom et le lien vers l'article.
- **Synthèses automatiques** : pour les sujets du point du matin, tous traités par plusieurs médias, une petite IA libre (Ministral 3 8B) écrit de 1 à 3 phrases. Elle tourne sur le serveur de GitHub : ni clé, ni abonnement, ni token. Elle ne lit que les titres et les résumés des médias, pas les articles complets.
- Chaque synthèse est contrôlée : si elle contient un nombre, un nom ou un détail absent des sources, l'IA la réécrit, jusqu'à quatre essais. Un sujet important sans synthèse fiable reste dans le point du matin avec un ou deux extraits d'articles ; un sujet secondaire en est retiré. Ces contrôles ne voient pas tout : vérifiez dans les sources ce qui compte pour vous.
- Le regroupement est automatique : il peut parfois rapprocher deux faits voisins ou en séparer un en deux.

## Personnaliser

- `reglages.json` : heure de parution du point du matin (`heureMatin`), début de sa préparation (`heurePreparation`) et fuseau horaire. Pour vivre à La Réunion, par exemple : `"Indian/Reunion"`.
- `reglages.json`, partie `synthese` : `active` (`true` ou `false`), `zones` à synthétiser et `minutes` de calcul au maximum par passage avant la parution. Zones possibles : `monde` et les pays, comme `pays-fr`. Si vous choisissez un autre pays dans l'application, ajoutez-le ici pour qu'il figure dans le point du matin.
- Pour juger l'IA : **Actions**, dernier passage, étape **Préparer les actualités**. Le journal indique les synthèses faites, les sujets écartés et la durée.
- `moteur/zones.mjs` : liste des sources.
