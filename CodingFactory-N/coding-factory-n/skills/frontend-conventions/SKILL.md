---
name: frontend-conventions
description: "Conventions frontend Blazor, Angular et React : composants, état, API, formulaires, erreurs, accessibilité, performance. À utiliser avant d'écrire ou de relire du code d'interface web."
---

# Conventions frontend web

La stack se lit dans `coding-factory.json` ou dans le prompt recu ; `stack-profiles` ne sert que si elle reste ambigue. Les sections ci-dessous ne se melangent pas.

## Regles communes aux trois stacks

### Les trois etats obligatoires

Toute vue qui charge des donnees traite **chargement**, **erreur** et **vide**. Une vue qui n'implemente que le cas nominal est incomplete et sera refusee en revue.

### Consommation d'API

- Client genere depuis l'OpenAPI. Ne jamais retaper les DTO a la main : ils divergeront.
- Une seule couche d'acces aux donnees. Les composants ne font pas de `fetch` directement.
- Annuler les requetes devenues obsoletes, sinon les reponses arrivent dans le desordre.

### Formulaires

- Validation cote client pour le confort de saisie ; le serveur revalide toujours.
- Les messages d'erreur du serveur s'affichent au niveau du champ concerne, pas dans une alerte generique.
- Etat de soumission visible, et double soumission empechee.

### Accessibilite (non negociable)

- HTML semantique : `button` pour une action, `a` pour une navigation. Un `div` cliquable est un bug.
- Chaque champ a un `label` relie.
- Navigation clavier complete, focus visible, ordre de tabulation logique.
- Contraste suffisant, information jamais portee par la couleur seule.
- `aria-live` pour les changements dynamiques importants.
- La preuve est la porte `a11y` (marqueur `A11Y OK`) : axe, joue par Playwright, sur chaque page, regles WCAG 2.x A et AA, zero violation. Blazor, ou tout projet dont les tests de bout en bout sont en .NET : `Deque.AxeCore.Playwright` dans `tests/App.E2ETests` ; front Angular ou React separe : `@axe-core/playwright`. Blazor n'a pas de lint : cette porte est sa seule preuve. La commande et le test type sont dans le livre de recettes de la skill `implementation-plan` ; les regles d'accessibilite du lint sont un complement, pas une preuve.
- Quand la porte rougit, corrige l'element que nomme axe, puis relance la porte jusqu'au vert. Une violation ne s'efface jamais en retirant sa page du test ou sa regle d'axe.

### Securite

- Aucun secret dans le code client.
- Aucune donnee sensible en `localStorage`.
- Tout HTML injecte est assaini. `@((MarkupString)...)`, `innerHTML` et `dangerouslySetInnerHTML` exigent une justification ecrite.

## Blazor

- Un composant par fichier `.razor`. Code-behind (`.razor.cs`) des que la logique depasse quelques lignes.
- Parametres `[Parameter]` immuables ; remonter les changements par `EventCallback`.
- `@key` sur les listes rendues dynamiquement.
- `IDisposable` / `IAsyncDisposable` implemente des qu'on s'abonne a quelque chose.
- Attention au mode de rendu : en WebAssembly, tout le code descend dans le navigateur — aucune logique confidentielle ne doit s'y trouver.
- `StateHasChanged` uniquement quand c'est necessaire ; hors du fil UI, passer par `InvokeAsync`.

## Angular

- Composants standalone. `ChangeDetectionStrategy.OnPush` par defaut.
- Etat en signals par defaut. RxJS seulement pour les flux d'evenements (saisie, WebSocket, minuteries), relie aux signals par `toSignal` ou `rxResource`. Un projet existant garde son style dans un meme domaine fonctionnel.
- Desabonnement systematique : `takeUntilDestroyed` ou pipe `async`. Un abonnement non libere est une fuite.
- `switchMap` pour les recherches et requetes annulables ; `concatMap` quand l'ordre compte.
- Etat dans un service injectable ; NgRx seulement apres ADR justifiant la complexite.
- Pas de logique dans les templates : deporter dans le composant ou un pipe pur.

## React

- Composants fonctionnels, TypeScript strict, aucun `any`.
- TanStack Query pour l'etat serveur ; `useState` local pour l'etat d'interface. Ne pas stocker les donnees serveur dans un store global.
- Dependances de `useEffect` exactes ; nettoyage retourne quand un abonnement ou une requete est en cours.
- `key` stable sur les listes — jamais l'index quand la liste peut etre reordonnee.
- Memoisation (`memo`, `useMemo`, `useCallback`) uniquement apres constat d'un probleme reel, pas par precaution.

## Performance

- Chargement paresseux des routes et des gros composants.
- Listes longues virtualisees.
- Images dimensionnees et en format moderne.
- Mesurer avant d'optimiser. Ne jamais annoncer un gain de performance qui n'a pas ete mesure.
