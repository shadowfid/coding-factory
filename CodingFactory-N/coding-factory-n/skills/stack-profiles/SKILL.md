---
name: stack-profiles
description: "Profils des stacks ASP.NET Core + Blazor, Angular ou React, avec MAUI ou React Native, et des SGBD du catalogue : détection de la stack, conventions, outillage. À charger quand la stack n'est pas déclarée dans coding-factory.json, ou qu'elle reste ambiguë."
---

# Profils de stack

## Detection de la stack

Ordre de priorite :

1. **`coding-factory.json` a la racine du depot** — source de verite si present.
2. **Inspection des fichiers** :

| Indice trouve | Conclusion |
|---|---|
| `*.csproj` avec `Microsoft.NET.Sdk.Web` | backend ASP.NET Core |
| `*.razor` + `_Imports.razor` | front Blazor |
| `angular.json` | front Angular |
| `package.json` avec `react` et `react-dom` | front React |
| `*.csproj` avec `UseMaui=true` | mobile MAUI |
| `app.json` ou `metro.config.js` | mobile React Native |
| `Migrations/` + `*DbContext.cs` | EF Core — lire le paquet provider du `csproj` pour le SGBD |

3. **Si le doute persiste : demander a l'utilisateur.** Ne jamais deviner.

## Detection du SGBD

Trois moteurs au catalogue : **SQL Server**, **PostgreSQL**, **MariaDB/MySQL**. A lire dans cet ordre :
`coding-factory.json` (cle `backend.db`), le **paquet provider** reference dans le `csproj`
(`Microsoft.EntityFrameworkCore.SqlServer`, `Npgsql.EntityFrameworkCore.PostgreSQL`,
`Pomelo.EntityFrameworkCore.MySql` — qui couvre MariaDB), l'appel `UseSqlServer` / `UseNpgsql` /
`UseMySql` dans la composition, puis la chaine de connexion. Si aucun indice : **demander**. Le choix
du SGBD est un ADR (voir `efcore-data-access`), pas un defaut implicite de la pile Microsoft.

## Fichier `coding-factory.json`

Gabarit complet : `coding-factory.example.json`, dans le dossier du plugin. La skill `new-project`
le reprend dans le projet, puis le remplit. Ici, seulement les valeurs permises par pile :

Valeurs de `stack` : `dotnet-blazor-maui`, `dotnet-angular-maui`, `dotnet-react-reactnative`.
Valeurs de `backend.db` : `sqlserver`, `postgres`, `mariadb`.
Valeurs de `backend.orm` : `efcore` (defaut, les trois SGBD), `dapper` (en complement d'EF Core sur les chemins de lecture exigeants, jamais seul en ecriture).
Valeurs de `web.renderMode`, profil Blazor uniquement : `server`, `webassembly`, `auto` — c'est un ADR, voir `blazor-fullstack-conventions`.

> Note : `dotnetVersion` est volontairement laisse a renseigner. Ne pas y inscrire une version supposee — la lire depuis les `*.csproj` (`<TargetFramework>`) ou la demander.

## Profil A — ASP.NET Core + Blazor + MAUI

Full .NET, un seul langage, partage de code maximal.

- **Partage** : projet `App.Shared` referencable par l'API, le web et le mobile — DTO, validateurs, constantes. C'est le principal avantage de ce profil, exploite-le.
- **Backend** : ASP.NET Core en Minimal API par defaut, validation par DataAnnotations avec la validation integree (`AddValidation`), acces donnees EF Core. Voir `dotnet-backend-conventions` et `efcore-data-access`.
- **Web** : Blazor. Composants `.razor`, `@code` ou code-behind, `HttpClient` typé injecte. Choisir explicitement le mode de rendu (Server / WebAssembly / Auto) et le documenter en ADR : ce choix conditionne l'authentification, la latence percue et la frontiere de securite. Voir `blazor-fullstack-conventions`.
- **Mobile** : .NET MAUI, XAML + MVVM avec `CommunityToolkit.Mvvm`.
- **Tests** : xUnit, bUnit (composants Blazor), Playwright (E2E).
- **Commandes** : `dotnet build`, `dotnet test --settings tests.runsettings`, `dotnet run --project src/App.Api`.

## Profil B — ASP.NET Core + Angular + MAUI

- **Web** : Angular. Composants standalone ; etat en signals par defaut, RxJS seulement pour les flux d'evenements, relie aux signals par `toSignal` ou `rxResource`. Un projet existant garde son style, sans melanger les deux dans un meme module.
- **Client d'API** : genere depuis l'OpenAPI par NSwag, par defaut. Le document OpenAPI de .NET 10 sort en 3.1, que NSwag ne revendique pas encore : le fixer en 3.0 (`options.OpenApiVersion = OpenApiSpecVersion.OpenApi3_0` dans `AddOpenApi`), et revoir ce choix quand NSwag annoncera la 3.1. Ne jamais retaper les interfaces a la main.
- **Etat** : service Angular injectable pour les cas simples ; NgRx uniquement si la complexite le justifie et apres ADR.
- **Mobile** : .NET MAUI (le mobile reste en .NET, le web en TypeScript — la frontiere de partage est le contrat OpenAPI, pas le code).
- **Tests** : xUnit cote serveur ; Vitest par defaut cote Angular, son outil par defaut depuis la v21 (ni Jasmine/Karma, Karma etant abandonne par son projet, ni Jest, dont le constructeur Angular est retire en v22) ; Playwright en E2E.
- **Commandes** : `dotnet build`, `npm run build`, `npm run lint`, `npm test`.

## Profil C — ASP.NET Core + React + React Native

- **Web** : React + TypeScript. Client d'API genere depuis l'OpenAPI. TanStack Query pour le cache serveur ; l'etat client reste local sauf necessite prouvee.
- **Mobile** : React Native. Partage possible de la logique metier et du client d'API avec le web via un package commun — mais **jamais des composants d'UI** entre web et natif.
- **Tests** : xUnit cote serveur, Vitest/Jest + Testing Library cote React, Playwright (web) et Maestro par defaut (mobile).
- **Commandes** : `dotnet build`, `npm run build`, `npm run lint`, `npm test`.

## Regles communes aux trois profils

- **Avertissements traites en erreurs** (`TreatWarningsAsErrors`) et types nullables actives
  (`Nullable enable`) sur tous les projets. Un avertissement tolere est un avertissement ignore.
- Le **contrat OpenAPI est la frontiere** entre serveur et clients. Web et mobile ne connaissent du
  serveur que ce contrat — jamais un import de code serveur, jamais une reference de projet vers l'API.
- Les clients d'API sont **generes**, jamais ecrits a la main.
- La validation a l'execution est **obligatoire en entree de l'API** : un type C# ne valide ni une
  chaine, ni une plage, ni une regle metier. Le nullable de reference n'est pas une garantie
  d'execution.
- Les erreurs serveur suivent `ProblemDetails` (RFC 9457) — les clients ont donc un seul format d'erreur a gerer.
- Aucun secret cote client, web ou mobile — un assemblage Blazor WebAssembly et un binaire MAUI sont
  lisibles par leur porteur.
- Les versions de frameworks et de paquets se **lisent dans le depot** (`*.csproj`,
  `Directory.Packages.props`, `global.json`, lockfile), ne se recitent pas de memoire.
- **Une seule version par paquet dans toute la solution** — gestion centralisee via
  `Directory.Packages.props`. Deux versions du meme paquet dans deux projets est un incident qui attend
  son heure.
