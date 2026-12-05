---
name: mobile-conventions
description: "Conventions mobiles React Native / Expo : navigation, état, stockage sécurisé, hors ligne, permissions, iOS et Android, performance. À utiliser avant d'écrire ou de relire du code mobile."
---

# Conventions mobile — React Native / Expo

Determiner le mode (Expo managed ou bare workflow) via `app.json`/`app.config.*` ; `stack-profiles` ne sert que si le doute reste.

## Regles communes

### Le reseau est un cas nominal

Sur mobile, la perte de connexion n'est pas une exception : c'est un etat de fonctionnement normal. Toute vue qui charge des donnees traite **chargement / erreur / vide / hors ligne**.

Strategie minimale attendue :
- detection de l'etat reseau (`@react-native-community/netinfo`) ;
- cache local des donnees consultees (TanStack Query avec persistance) ;
- file d'attente des actions a rejouer, ou blocage explicite de l'action avec un message clair.

### Stockage

| Donnee | Emplacement |
|---|---|
| Jetons, identifiants, donnees personnelles | Stockage securise plateforme : `expo-secure-store` ou `react-native-keychain` (Keychain iOS / Keystore Android) |
| Preferences non sensibles | `AsyncStorage` par defaut, a la version fixee par Expo (`npx expo install`) ; MMKV seulement sur besoin mesure, car il exige une build de developpement |
| Cache de donnees | Base locale (SQLite — `expo-sqlite` — ou persistance TanStack Query) |

Aucun secret dans le bundle : un binaire mobile se decompile, et tout ce qui passe par `EXPO_PUBLIC_*` est public. `AsyncStorage` **jamais** pour un jeton.

### Les deux preuves

Le hors ligne et le stockage du jeton se prouvent par deux tests de composant, avec jest-expo et React Native Testing Library, lances par la cle `test-mobile` :

- `hors-ligne.test.tsx` : NetInfo simule hors ligne, l'ecran montre l'etat hors ligne. Porte : `node scripts/gates/gate-run.mjs test-mobile -- hors-ligne`.
- `jeton.test.tsx` : le test de connexion verifie que le jeton passe par `expo-secure-store` et que le contenu entier d'AsyncStorage ne le contient jamais. Porte : `node scripts/gates/gate-run.mjs test-mobile -- jeton`.

Quand une porte rougit, corrige l'ecran ou le stockage, puis relance la porte jusqu'au vert. Le test ne s'affaiblit jamais pour passer. Les commandes, les mocks et le script `test` attendu sont dans le livre de recettes de la skill `implementation-plan`.

### Permissions

Demandees au moment ou elles servent, avec une explication de l'usage. Le refus est un chemin normal a gerer — l'application ne plante pas et propose une alternative ou une explication.

### Differences plateformes a traiter explicitement

- Zone sure (encoche, barre de geste) — `react-native-safe-area-context`.
- Bouton retour materiel Android.
- Comportement du clavier et decalage des champs (`KeyboardAvoidingView`, comportement different par OS).
- Cycle de vie : passage en arriere-plan, reprise, terminaison par le systeme.
- Selecteurs natifs (date, heure) au rendu different.

### Performance

- Listes virtualisees : `FlashList` par defaut pour toute liste de donnees ; `FlatList` seulement pour une courte liste fixe. Jamais une boucle qui rend tous les elements.
- Images redimensionnees a l'affichage, jamais en pleine resolution (`expo-image`).
- Aucune operation longue sur le fil JS ; animations sur le fil natif (Reanimated).
- Surveiller le temps de demarrage a froid.

## Conventions React Native

- TypeScript strict.
- Navigation via React Navigation (ou Expo Router si le projet l'a choisi — pas les deux), types de routes declares.
- Partage avec le web : logique metier, schemas zod et client d'API via `packages/shared` — **jamais des composants d'UI** entre web et natif.
- Code specifique via `Platform.OS` ou extensions `.ios.tsx` / `.android.tsx`, jamais disperse en conditions repetees.
- Expo : rester dans le managed workflow tant qu'aucun module natif ne l'empeche ; le passage en bare/prebuild est une decision d'architecture, pas une commodite — la remonter.
- Verifier les builds des deux plateformes ; signaler explicitement ce qui n'a pas pu etre verifie faute d'environnement.
