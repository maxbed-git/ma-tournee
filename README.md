# Ma tournée infirmière

Application web installable sur iPhone : elle calcule l'ordre de passage d'une journée de soins à domicile.

## Installer sur l'iPhone

1. Ouvrir l'adresse de l'application dans Safari.
2. Toucher Partager, puis « Sur l'écran d'accueil ».
3. L'ouvrir ensuite toujours depuis son icône.

## Mettre en ligne avec GitHub Pages

Settings > Pages > Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.

## Données

Ce dépôt ne contient que le code et des patients fictifs. Les fiches saisies, les informations de facturation et les cotations enregistrées restent dans le navigateur de l'appareil. Ne jamais ajouter ici une sauvegarde exportée depuis l'application.

La recherche d'adresses envoie uniquement l'adresse saisie au service de géocodage de l'IGN (data.geopf.fr). La carte de la tournée charge les photos aériennes de l'IGN pour la zone de la tournée ; elle se désactive dans les Réglages.

## Fichiers

- `planner.js` : calcul de l'ordre de passage
- `nomenclature.js` : actes, tarifs et règles de la NGAP (version du 1er janvier 2027)
- `actes.js` : recherche dans la nomenclature
- `moteur.js` : règles de cotation et de cumul
- `cotation.js` : aide à la cotation
- `themes.css` et `fonts/` : styles Tropical, Bonbon et Électrique (polices sous licence OFL)
- `app.js` : écrans et enregistrement
- `sw.js` : fonctionnement hors ligne
