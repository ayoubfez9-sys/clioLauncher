# Hors Antenne — Studio 9

Jeu d'horreur de survie en vue subjective : vous êtes gardien de nuit dans la régie d'une chaîne de télé fermée en 1996, de minuit à 6 heures. Plus personne ne porte les costumes de l'émission. Ils marchent quand même.

| Qui | Où | Quoi faire |
|---|---|---|
| **Le Cerf** | plateau, coulisses, couloir ouest, porte de gauche | il se fige quand une caméra le filme ; fermer à gauche quand ses bois raclent |
| **Le Cheval** | loge, couloir est, porte de droite | l'éclairer et tenir la lumière sur lui |
| **Le Noyé** (dès la nuit 2) | gaine inondée, grille | fermer la grille quand ça gratte et que ça coule |
| **Le Corbeau** (dès la nuit 3) | derrière la vitre | lancer un leurre ; il imite les voix |
| **El Silbón** (dès la nuit 2) | dans la pièce | mettre le masque quand le sifflement devient à peine audible, attendre « trois » |

Les cinq sont des modèles 3D animés en direct : squelettes articulés, pieds et mains placés par calcul, ombres portées dans la pièce. Les voix sont en anglais, sous-titrées en français. La tension monte puis retombe : de longs silences alternent avec les attaques.

![Hors Antenne](icon-512.png)

## Installer l'APK sur Android

1. Ouvrez l'onglet **Releases** du dépôt sur votre téléphone et prenez la dernière pré-version « Hors Antenne (APK) ».
2. Téléchargez `HorsAntenne.apk` et ouvrez-le ; si Android le demande, autorisez l'installation depuis cette source.
3. Si une version 3.x est déjà installée, désinstallez-la d'abord (sa signature était différente). À partir de la 4.0, les mises à jour s'installent par-dessus.

Le jeu fonctionne sans connexion et ne demande aucun accès à Internet.

## Comment l'APK est construit

Ce projet vit dans la branche `hors-antenne`, séparée du reste du dépôt. À chaque `push` sur cette branche, le workflow GitHub Actions `.github/workflows/build-apk.yml` :
compile l'appli (Gradle + SDK Android), puis publie `HorsAntenne.apk` dans les Releases et dans les artefacts de l'onglet **Actions**.
L'APK est publié en « pré-version » (sans devenir la version principale du dépôt).

## Structure

- `app/src/main/assets/index.html` — le jeu complet (images, voix et sons compris) en un seul fichier.
- `app/src/main/java/.../MainActivity.java` — l'appli Android : un WebView plein écran, en paysage, écran toujours allumé.
- `sources/` — ce qui a servi à fabriquer le jeu : scènes et personnages Blender (Python), voix (Kokoro) et bruitages (Python), moteur et interface (JavaScript, HTML).

## Commandes

Tactile : glisser pour tourner la tête, boutons sur les côtés, ou toucher directement les portes, la grille et l'écran. Bouton retour : pause.
Clavier (navigateur) : Q/E lumières, A/D portes, G grille, F masque, Espace caméras, 1 à 7 caméras, L leurre, M raccrocher, P pause.
