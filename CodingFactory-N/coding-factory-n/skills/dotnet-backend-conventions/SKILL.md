---
name: dotnet-backend-conventions
description: "Conventions backend ASP.NET Core : structure, endpoints, EF Core, validation, erreurs, authentification, configuration, journalisation, performance. À utiliser dès qu'on écrit ou relit du code serveur .NET."
---

# Conventions backend ASP.NET Core

## Structure

Deux options legitimes selon la complexite :

**Verticale par feature** (defaut pour un projet simple ou moyen) :
```
src/App.Api/Features/Orders/{CreateOrder.cs, GetOrders.cs, OrderDtos.cs}
```
Tout ce qui concerne une feature au meme endroit. Facile a supprimer, facile a lire.

**En couches** (Clean Architecture, pour un domaine metier riche) :
```
App.Domain -> App.Application -> App.Infrastructure / App.Api
```
Regle de dependance : les fleches pointent vers l'interieur. `Domain` ne reference rien.

Ne pas adopter la seconde par reflexe. Le cout de Clean Architecture sur un CRUD est reel et rarement rembourse.

## Endpoints

Minimal API par defaut pour un projet neuf : c'est la recommandation de Microsoft. Un projet existant en Controllers les garde. **Ne pas melanger les deux styles** dans un meme projet.

```csharp
app.MapPost("/orders", async (CreateOrderRequest req, IOrderService svc, CancellationToken ct) =>
{
    var result = await svc.CreateAsync(req, ct);
    return result.IsSuccess
        ? Results.Created($"/orders/{result.Value.Id}", result.Value)
        : Results.Problem(title: result.Error, statusCode: StatusCodes.Status422UnprocessableEntity);
})
.WithName("CreateOrder")
.Produces<OrderDto>(StatusCodes.Status201Created)
.ProducesProblem(StatusCodes.Status400BadRequest)
.ProducesProblem(StatusCodes.Status422UnprocessableEntity)
.RequireAuthorization();
```

- Un endpoint = une responsabilite. Pas de logique metier dans le delegate.
- Toujours declarer les reponses produites : c'est ce qui alimente l'OpenAPI, donc les clients generes.
- `CancellationToken` en parametre et propage jusqu'a la base.

## Gestion d'erreur

- Un middleware global d'exception traduit toute exception non geree en `ProblemDetails`. Aucune stack trace ne sort de l'API.
- Les erreurs metier attendues ne passent pas par des exceptions : utiliser un type `Result`.
- Codes : `400` entree invalide, `401` non authentifie, `403` non autorise, `404` absent, `409` conflit d'etat, `422` regle metier violee, `500` uniquement pour l'inattendu.

## EF Core

- `AsNoTracking()` sur toute lecture non suivie de modification.
- Projeter directement en DTO (`Select`) plutot que charger l'entite complete.
- `Include` explicite pour eviter les N+1 ; verifier le SQL genere sur les endpoints de liste.
- Pagination obligatoire sur toute collection potentiellement non bornee. Preferer la pagination par curseur aux gros `Skip`.
- Migrations relues avant application. Une migration destructive (suppression de colonne, changement de type) exige une validation explicite.
- Ne jamais exposer une entite EF dans une reponse d'API.
- Le `DbContext` est `scoped`. Ne jamais le capturer dans un singleton ni le partager entre threads.

## Validation

DataAnnotations par defaut pour un projet neuf, avec la validation integree des Minimal APIs : `builder.Services.AddValidation()` (.NET 10). Un test d'integration prouve qu'une entree invalide recoit 400 : sans les metadonnees generees, la validation ne tourne pas, et rien ne le signale. FluentValidation seulement pour une regle complexe, appele a la main dans le cas d'usage ; jamais `FluentValidation.AspNetCore`, que son auteur ne maintient plus. Un projet existant garde l'outil qu'il utilise deja. Toute entree externe est validee avant d'atteindre la logique metier. La validation client ne remplace jamais la validation serveur.

## Configuration et secrets

- `IOptions<T>` avec validation au demarrage (`ValidateOnStart`) : un mauvais parametrage doit faire echouer le demarrage, pas produire une erreur en production trois jours plus tard.
- Secrets : user-secrets en developpement, coffre-fort de la plateforme en production. **Jamais** dans `appsettings.json`, jamais dans le depot.

## Journalisation

```csharp
logger.LogInformation("Commande {OrderId} creee pour {CustomerId}", orderId, customerId);
```

Parametres nommes, jamais d'interpolation de chaine. Aucune donnee personnelle, aucun jeton, aucun mot de passe dans les logs.

## Asynchrone

`async/await` de bout en bout. Interdits : `async void` (hors gestionnaires d'evenements), `.Result`, `.Wait()`, `GetAwaiter().GetResult()`.

## HTTP sortant

`IHttpClientFactory`, jamais `new HttpClient()`. Politique de reessai et disjoncteur via Polly sur les appels externes.

## Securite

- En-tetes de securite (HSTS, `X-Content-Type-Options`, politique de securite du contenu) poses par middleware ; `UseHsts` et `UseHttpsRedirection` actifs en production.
- CORS explicitement configure : liste d'origines nommees, jamais `AllowAnyOrigin` combine avec `AllowCredentials` — la combinaison est refusee par le framework, et la contourner est une faute.
- Limitation de debit (`AddRateLimiter`) sur les routes d'authentification et sur tout endpoint couteux.
- Cookies de session : `HttpOnly`, `Secure`, `SameSite`. Jetons jamais en stockage local du navigateur.
- Mots de passe : le `PasswordHasher` d'ASP.NET Core Identity par defaut (PBKDF2-HMAC-SHA512), avec `PasswordHasherOptions.IterationCount` releve a 220 000 au moins, le minimum de l'OWASP pour SHA-512 : le defaut du framework, 100 000, est en dessous. Jamais bcrypt pour un projet neuf, jamais un hachage maison, jamais un `SHA` nu.
- Cles de protection des donnees **persistees hors du processus** (volume, base, coffre-fort) des qu'il y a plus d'une instance ou un redeploiement : sinon cookies et jetons antiforgery sont invalides a chaque demarrage.
- Autorisation par politique nommee (`RequireAuthorization("...")`), pas par test de role disperse dans les endpoints.
