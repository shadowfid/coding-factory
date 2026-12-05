---
name: mobile-conventions
description: "Conventions mobiles .NET MAUI et React Native : navigation, état, stockage sécurisé, hors ligne, permissions, iOS et Android, performance. À utiliser avant d'écrire ou de relire du code mobile."
---

# Conventions mobile

La stack (MAUI ou React Native) se lit dans `coding-factory.json` ou dans le prompt recu ; `stack-profiles` ne sert que si elle reste ambigue.

## Regles communes

### Le reseau est un cas nominal

Sur mobile, la perte de connexion n'est pas une exception : c'est un etat de fonctionnement normal. Toute vue qui charge des donnees traite **chargement / erreur / vide / hors ligne**.

Strategie minimale attendue :
- detection de l'etat reseau ;
- cache local des donnees consultees ;
- file d'attente des actions a rejouer, ou blocage explicite de l'action avec un message clair.

### Stockage

| Donnee | Emplacement |
|---|---|
| Jetons, identifiants, donnees personnelles | Stockage securise plateforme (Keychain / Keystore) |
| Preferences non sensibles | Preferences applicatives |
| Cache de donnees | Base locale (SQLite) |

Aucun secret dans le bundle : un binaire mobile se decompile.

### Les deux preuves

Le hors ligne et le stockage du jeton se prouvent par deux tests, lances par la cle `test-mobile` :

- **.NET MAUI** : la logique (ViewModel, connectivite, stockage) vit dans `src/App.Mobile.Core`, une bibliotheque `net10.0` qui ne voit de MAUI que `IConnectivity`, `ISecureStorage` et `IPreferences` ; les tests xUnit les remplacent par des doublures. Le trait `HorsLigne` prouve qu'avec `NetworkAccess.None` l'ecran expose l'etat hors ligne ; le trait `Jeton`, qu'apres la connexion le jeton est dans `ISecureStorage` et dans aucune valeur d'`IPreferences`. Portes : `node scripts/gates/gate-run.mjs test-mobile -- --filter Category=HorsLigne`, puis la meme avec `Category=Jeton`. La cle `test-mobile` lance `dotnet test tests/App.Mobile.Core.Tests --settings tests.runsettings` : un filtre qui ne trouve aucun test fait echouer la porte.
- **React Native** : deux tests de composant, avec jest-expo et React Native Testing Library. `hors-ligne.test.tsx` simule NetInfo hors ligne et voit l'ecran montrer l'etat hors ligne ; `jeton.test.tsx` verifie que le jeton passe par `expo-secure-store` et que le contenu entier d'AsyncStorage ne le contient jamais. Portes : `node scripts/gates/gate-run.mjs test-mobile -- hors-ligne`, puis `node scripts/gates/gate-run.mjs test-mobile -- jeton`.

Quand une porte rougit, corrige l'ecran ou le stockage, puis relance la porte jusqu'au vert. Le test ne s'affaiblit jamais pour passer. Sans le workload `maui`, le build MAUI ne se prouve pas : le rapport le dit. Les commandes et les doublures sont dans le livre de recettes de la skill `implementation-plan`.

### Permissions

Demandees au moment ou elles servent, avec une explication de l'usage. Le refus est un chemin normal a gerer — l'application ne plante pas et propose une alternative ou une explication.

### Differences plateformes a traiter explicitement

- Zone sure (encoche, barre de geste).
- Bouton retour materiel Android.
- Comportement du clavier et decalage des champs.
- Cycle de vie : suspension, reprise, terminaison par le systeme.
- Selecteurs natifs (date, heure) au rendu different.

### Performance

- Listes virtualisees : `CollectionView` (MAUI) ; en React Native, `FlashList` par defaut pour toute liste de donnees, `FlatList` seulement pour une courte liste fixe. Jamais une boucle qui rend tous les elements.
- Images redimensionnees a l'affichage, jamais en pleine resolution.
- Aucune operation longue sur le fil principal.
- Surveiller le temps de demarrage a froid.

## .NET MAUI

- MVVM avec `CommunityToolkit.Mvvm` : `[ObservableProperty]`, `[RelayCommand]`.
- Navigation par Shell avec routes nommees ; parametres passes par `QueryProperty`.
- Injection de dependances via `MauiProgram.CreateMauiApp()`. Les ViewModels sont enregistres, pas instancies a la main.
- `SecureStorage` pour les donnees sensibles, `Preferences` pour le reste. Les ViewModels les recoivent par leurs interfaces (`ISecureStorage`, `IPreferences`, `IConnectivity`), injectees depuis `SecureStorage.Default`, `Preferences.Default` et `Connectivity.Current`.
- `Connectivity.Current.NetworkAccess` pour l'etat reseau.
- Code specifique a une plateforme dans `Platforms/` ou via `#if ANDROID` / `#if IOS`, jamais disperse.
- Mise a jour d'interface depuis un fil de fond via `MainThread.BeginInvokeOnMainThread`.

## React Native

- TypeScript strict.
- Navigation via React Navigation (ou Expo Router si le projet l'a choisi — pas les deux), types de routes declares.
- Partage avec le web React : logique metier et client d'API genere depuis l'OpenAPI, via `packages/shared` — **jamais des composants d'UI** entre web et natif.
- `react-native-keychain` ou `expo-secure-store` pour les donnees sensibles ; `AsyncStorage` **jamais** pour un jeton.
- `@react-native-community/netinfo` pour l'etat reseau.
- TanStack Query avec persistance pour le cache hors ligne.
- Code specifique via `Platform.OS` ou extensions `.ios.tsx` / `.android.tsx`, jamais disperse en conditions repetees.
- Animations sur le fil natif (Reanimated) plutot que sur le fil JS.
- Expo : rester dans le managed workflow tant qu'aucun module natif ne l'empeche ; le passage en bare/prebuild est une decision d'architecture, pas une commodite — la remonter.
- Verifier les builds des deux plateformes ; signaler explicitement ce qui n'a pas pu etre verifie faute d'environnement.
