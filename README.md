# Hors Antenne — Studio 9

Jeu d'horreur de survie en vue subjective : vous êtes gardien de nuit dans la régie d'une chaîne de télé fermée en 1996, de 00:00 à 06:00. Quatre animatroniques en 3D (Bobo, Mira, Ratacâble, Audimat) rôdent dans le studio.

![Bobo](icon-512.png)

## Installer l'APK sur Android

1. Ouvrez l'onglet **Releases** du dépôt sur votre téléphone et prenez la dernière pré-version « Hors Antenne (APK) ».
2. Téléchargez `HorsAntenne.apk`.
3. Ouvrez le fichier ; si Android le demande, autorisez l'installation depuis cette source.

Au premier lancement, le bouton du menu affiche « Chargement des bandes… » le temps que les animatroniques 3D soient calculés par le téléphone. Si la 3D fait planter l'appli, elle se désactive automatiquement au lancement suivant (les personnages 2D prennent le relais).

## Comment l'APK est construit

Ce projet vit dans la branche `hors-antenne`, séparée du reste du dépôt. À chaque `push` sur cette branche, le workflow GitHub Actions `.github/workflows/build-apk.yml` :
compile l'appli (Gradle + SDK Android), puis publie `HorsAntenne.apk` dans les Releases et dans les artefacts de l'onglet **Actions**.
L'APK est publié en « pré-version » (sans devenir la version principale du dépôt).

## Structure

- `app/src/main/assets/index.html` — le jeu complet (HTML/CSS/JS, WebGL, Web Audio), en un seul fichier.
- `app/src/main/java/.../MainActivity.java` — l'appli Android : un WebView plein écran, en paysage, écran toujours allumé.
- `web/index.html` — la même version, à ouvrir dans un navigateur (3D en option dans le menu).

## Commandes

Tactile : boutons du pupitre. Bouton retour Android : pause.
Clavier (navigateur) : Q/E lumières, A/D portes, G grille, Espace moniteur, 1–7 caméras, L leurre, P pause.
