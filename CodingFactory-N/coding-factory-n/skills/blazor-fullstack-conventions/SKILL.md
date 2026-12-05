---
name: blazor-fullstack-conventions
description: "Conventions Blazor Web App : mode de rendu Server, WebAssembly ou Auto, frontière serveur/client, composants interactifs, prérendu, authentification. À utiliser dès que la stack est dotnet-blazor-maui."
---

# Conventions Blazor full-stack

Une seule application ASP.NET Core porte le front **et** l'API : il n'y a pas de service separe. La
discipline centrale de ce profil est la **frontiere serveur/client** — c'est elle qui remplace la
frontiere reseau d'une solution a deux services, et c'est elle qu'on casse le plus facilement.

## Le mode de rendu est un ADR, pas un defaut

Trois modes, trois modeles d'execution differents. Le choix conditionne l'authentification, la latence
percue, la tenue en charge et ce que le navigateur peut voir. Il s'ecrit dans un ADR **avant** le
premier composant.

| Mode | Ou tourne le code | Retenir quand | Le piege |
|---|---|---|---|
| **Server** | Sur le serveur, DOM pilote par circuit SignalR | Reseau maitrise, demarrage rapide exige, acces direct aux donnees souhaite | Une connexion persistante par utilisateur : la montee en charge est en memoire serveur, et une coupure reseau casse l'interface |
| **WebAssembly** | Dans le navigateur | Fonctionnement hors ligne, deploiement statique, decharge du serveur | Tout le code expedie est **public** ; premier chargement lourd ; aucun acces direct a la base |
| **Auto** | Server au premier acces, WebAssembly ensuite | Compromis par defaut d'un Blazor Web App | Un composant `Auto` doit fonctionner **dans les deux modes** — c'est la contrainte la plus souvent oubliee |

**Regle qui decoule du tableau** : des qu'un composant peut s'executer en WebAssembly (mode
`WebAssembly` ou `Auto`), il ne doit contenir ni secret, ni chaine de connexion, ni `DbContext`, ni
regle d'autorisation dont on depend. Il passe par un contrat HTTP, comme n'importe quel client externe.

## Structure

```
src/
  App.Web/                   # Blazor Web App : hote serveur, composants, endpoints
    Program.cs               # composition, modes de rendu, mappage des endpoints
    Components/
      App.razor, Routes.razor
      Layout/                # layouts
      Pages/                 # pages routables
    Endpoints/               # endpoints Minimal API — le contrat HTTP consomme par MAUI et les tiers
    Server/                  # cas d'usage, acces donnees (EF Core), services — jamais reference par le client
  App.Web.Client/            # projet WebAssembly : composants interactifs cote navigateur UNIQUEMENT
  App.Shared/                # DTO, validateurs, constantes — reference par App.Web ET App.Web.Client
```

- **La frontiere est materialisee par la reference de projet.** `App.Web.Client` ne reference **que**
  `App.Shared`. Il ne reference jamais `App.Web`. Un import accidentel de code serveur devient alors une
  **erreur de compilation**, pas une fuite silencieuse vers le navigateur.
- `App.Shared` ne contient que du pur partageable : DTO, validateurs, constantes, enumerations. Au
  premier secret ou acces base, le type part dans `App.Web/Server`.
- Un composant interactif client vit dans `App.Web.Client`. Un composant statique ou serveur vit dans
  `App.Web`. Ne pas melanger les deux dans un meme dossier : le mode de rendu deviendrait illisible.

## Frontiere serveur/client

- **Rendu statique par defaut.** L'interactivite (`@rendermode InteractiveServer`,
  `InteractiveWebAssembly`, `InteractiveAuto`) se demande explicitement, et **le plus bas possible dans
  l'arbre de composants** — sur le composant qui a reellement besoin d'un etat, pas sur la page.
- Aucun secret, aucune chaine de connexion, aucun `DbContext` dans un composant susceptible de tourner
  cote client. La configuration de `App.Web.Client` est **publique par construction** : tout ce qui y
  atterrit est lisible dans le navigateur.
- Les parametres passes a un composant interactif sont **serialises** : DTO uniquement. Pas de delegue,
  pas d'entite EF Core, pas de type portant un comportement.
- Un composant qui cesse de compiler quand on le deplace vers `App.Web.Client` signale une fuite de
  frontiere. Le corriger, pas le rapatrier cote serveur pour « faire marcher ».

## Lecture de donnees

- En mode **Server**, un composant lit directement via les cas d'usage de `App.Web/Server`. Ne pas
  faire un appel HTTP vers sa propre API pour se parler a soi-meme.
- En mode **WebAssembly** ou **Auto**, la lecture passe par `HttpClient` typé et le contrat HTTP. Un
  composant `Auto` a donc besoin des **deux** chemins : abstraire l'acces derriere une interface
  declaree dans `App.Shared`, implementee une fois cote serveur et une fois cote client.
- Le **prerendu** execute le composant deux fois : une fois cote serveur, une fois apres
  hydratation. Toute lecture doit etre idempotente, et l'etat necessaire doit etre transporte
  (`PersistentComponentState`) plutot que recharge — sinon l'utilisateur voit un scintillement et le
  serveur paie la requete deux fois.
- Etats de chargement et d'erreur explicites dans chaque composant qui charge des donnees : rien ne
  garantit que la reponse arrive.

## Endpoints — le contrat pour les clients externes

- `Endpoints/` porte le contrat consomme par MAUI et les integrations tierces. Memes regles que
  `dotnet-backend-conventions` : validation en entree, erreurs `ProblemDetails`, pagination, DTO en
  sortie, reponses declarees pour alimenter l'OpenAPI.
- Les endpoints et les composants serveur **reutilisent les memes cas d'usage**. La logique metier
  n'est jamais dupliquee entre un endpoint et un composant.
- Le client MAUI et le client WebAssembly consomment le meme contrat, avec un client **genere** depuis
  l'OpenAPI ou un client typé partage dans `App.Shared`. Jamais deux clients ecrits a la main.

## Mutations

- **Toute mutation valide son entree et reverifie l'autorisation cote serveur.** Un formulaire
  interactif rendu a un utilisateur authentifie ne protege rien : le composant client est du code
  public, et l'endpoint qu'il appelle est joignable directement.
- Apres mutation, rafraichir de maniere ciblee l'etat concerne. Pas de rechargement complet de page par
  facilite.
- Retourner des erreurs exploitables par le formulaire (`EditContext`, messages de validation), pas des
  exceptions brutes.

## Authentification

- Cookie de session `HttpOnly`, `Secure`, `SameSite` — jamais un jeton en stockage local du navigateur.
- La verification d'acces vit **cote serveur**. `AuthorizeView` et `[Authorize]` sur un composant
  masquent l'interface ; ils ne protegent pas la donnee. La barriere est sur l'endpoint et dans le cas
  d'usage.
- En mode **Server**, l'etat d'authentification suit le circuit ; en **WebAssembly**, il est fourni par
  le serveur et **ne doit pas etre la source de verite** des decisions d'autorisation.
- La strategie (bibliotheque, fournisseurs d'identite, duree de session) est un ADR de l'`architect`.

## Ce qui se remonte toujours

- Un besoin qui pousse hors de l'application unique (traitement long, tache planifiee lourde,
  consommateur de file) : c'est un choix d'architecture — service de fond heberge, worker dedie, file
  de messages — pas un contournement a improviser dans un composant.
- Un changement de mode de rendu en cours de projet : il touche l'authentification, la performance et
  la frontiere de securite. Nouvel ADR, jamais une modification de `@rendermode` en passant.
- Un composant rapatrie cote serveur pour resoudre une erreur de compilation : symptome d'une fuite de
  frontiere, pas une solution.
