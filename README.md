# Lumiroll

Jeu mobile 3D (Android et iOS, portrait) : une balle roule automatiquement sur une piste flottante, au rythme d'une musique synchronisée. On glisse le doigt à gauche ou à droite pour éviter les obstacles.

Tout le contenu est original et produit par le code du jeu : niveaux, modèles 3D procéduraux, textures, musiques et effets sonores. Le jeu n'utilise aucun fichier externe et fonctionne hors ligne.

## Contenu

- **20 niveaux** dans **10 mondes** (Prisma, Néon Nocturne, Sylve, Dunes d'Ocre, Givre, Magma, Circuit, Nuées, Rouages, Cosmos), répartis sur 5 difficultés : Facile, Normal, Difficile, Très difficile, Extrême.
- **Obstacles** : blocs, murs, colonnes, barrières, pics, trous, marteaux-pendules, blocs coulissants, portes, barrières surgissantes, barres et engrenages rotatifs, blocs qui surgissent, lasers rythmés, planètes en orbite, portails, plateformes mobiles, dalles qui s'effondrent, qui surgissent ou qui explosent, lave, tremplins, coussins rebondissants, pentes et virages.
- **Objets à collecter** : diamants (monnaie), 3 étoiles par niveau, 3 couronnes (points de reprise), bonus aimant et bouclier, et un objet secret caché derrière un faux mur dans la plupart des niveaux.
- **Musique** : une chanson originale par niveau, générée en temps réel avec WebAudio. L'horloge audio pilote le jeu, ce qui synchronise obstacles, lasers, pulsations et couleurs avec le tempo.
- **Interface** : menu, sélection des niveaux, boutique, collection de 8 balles (+1 secrète), 18 succès, statistiques, paramètres (volumes, sensibilité, vibrations, qualité, 30/60 i/s), pause, victoire, défaite, chargement.
- **Mobile** : commandes tactiles uniquement, sans aucun bouton de déplacement à l'écran. Le jeu gère les zones sûres (encoches), se met en pause automatiquement lors d'un appel ou d'un passage en arrière-plan, gère le bouton retour Android et les vibrations, et adapte la qualité graphique à l'appareil.
- **Sauvegarde** locale automatique (stockage natif via Capacitor Preferences), avec une interface d'adaptateur et une fonction de fusion prêtes pour une sauvegarde cloud (`src/core/save.js`).

## Architecture

```
src/core/       logique pure (aucune dépendance au rendu)
  level.js      dalles, hauteurs, obstacles (formes de collision en fonction du temps)
  physics.js    physique déterministe de la balle (sous-pas de 1/240 s)
  solver.js     solveur qui vérifie que chaque niveau est réalisable
  levelgen.js   générateur modulaire : sections alignées sur les mesures + motifs par monde
  worlds.js     les 10 mondes et la méta des 20 niveaux
  save.js       sauvegarde versionnée
src/audio/      compositeur procédural + moteur WebAudio (musique et effets)
src/render/     Three.js : piste instanciée, pools d'obstacles, décors, particules, caméra, qualité
src/ui/         interface DOM tactile + styles
src/game.js     boucle de partie, entrées, collectes, points de reprise
tools/          génération/vérification des niveaux, build, icône
android/ ios/   projets natifs Capacitor (portrait, plein écran)
```

### Créer ou modifier des niveaux

Les niveaux se décrivent dans `src/core/worlds.js` (monde, tempo, durée, graine, obstacles autorisés). Les motifs d'obstacles se trouvent dans `src/core/levelgen.js` (objet `F`). Pour regénérer les niveaux :

```
npm run build:levels
```

Pour chaque section, le générateur lance le solveur avec la vraie physique du jeu et des marges de sécurité : collision élargie, support plus strict, et chaque déplacement doit encore réussir avec 35 ms de retard de réaction. Une section impossible est regénérée. Les 20 niveaux livrés sont ensuite rejoués depuis les données sérialisées, avec trois pas de temps variables, et chaque couronne est vérifiée comme point de reprise.

## Compiler

Prérequis : Node.js 20 ou plus récent.

```
npm install
npm run build:levels   # génère et vérifie les 20 niveaux
npm run sync           # construit www/index.html et le copie dans les projets natifs
```

### Android : APK de test et AAB Google Play

Avec Android Studio (JDK 21) :

```
npx cap open android        # ou : cd android && ./gradlew assembleDebug bundleRelease
```

- APK de test : `android/app/build/outputs/apk/debug/app-debug.apk`. Copiez-le sur le téléphone et installez-le (autorisez les sources inconnues).
- AAB Google Play : `android/app/build/outputs/bundle/release/app-release.aab`. Pour le signer, créez une clé avec
  `keytool -genkey -v -keystore lumiroll.jks -alias lumiroll -keyalg RSA -keysize 2048 -validity 10000`,
  puis définissez `LUMIROLL_KEYSTORE`, `LUMIROLL_KEYSTORE_PASSWORD`, `LUMIROLL_KEY_ALIAS` et `LUMIROLL_KEY_PASSWORD` avant `./gradlew bundleRelease`.

### iOS : projet Xcode et archive App Store

Il faut un Mac avec Xcode 16 ou plus récent :

```
npx cap open ios
```

Dans Xcode : *Signing & Capabilities* → choisissez votre équipe → *Product › Archive* → *Distribute App › App Store Connect*. Le projet utilise Swift Package Manager, sans CocoaPods.

### Sans installer Android Studio ni Xcode : GitHub Actions

Envoyez le projet dans un dépôt GitHub. Les workflows de `.github/workflows/` produisent alors :

- **Android** (à chaque push) : l'APK de test et l'AAB, téléchargeables dans l'onglet *Actions*. Pour obtenir un AAB signé, ajoutez les secrets `LUMIROLL_KEYSTORE_BASE64`, `LUMIROLL_KEYSTORE_PASSWORD`, `LUMIROLL_KEY_ALIAS` et `LUMIROLL_KEY_PASSWORD`.
- **iOS** (lancement manuel ou tag `v*`) : un build de vérification non signé sur macOS. Pour obtenir une archive signée et un .ipa pour l'App Store, ajoutez `IOS_CERT_P12_BASE64`, `IOS_CERT_PASSWORD`, `IOS_PROFILE_BASE64` et `IOS_TEAM_ID`. Il faut un compte Apple Developer.

### Signature de l'APK de test

`android/app/lumiroll-test.keystore` est une clé de test fixe et publique : elle permet d'installer chaque nouvelle version par-dessus la précédente. Ne l'utilisez jamais pour Google Play, créez votre propre clé (voir plus haut).

## Tests

- `npm test` : génère, rejoue et vérifie les 20 niveaux (physique réelle, pas de temps variables, points de reprise).
- `test/browser.py` : charge le jeu dans Chrome sans écran (format portrait tactile), prend des captures des menus et des niveaux, et fait jouer des niveaux entiers par un robot dans la vraie boucle de jeu.
- `test/all.py` : un robot joue les 20 niveaux en entier et vérifie le glissé tactile. `test/perf.py` : triangles, appels de dessin et temps de calcul. `test/thumbs.py` : regénère les vignettes des niveaux.
