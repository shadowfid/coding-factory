# Les pièges de la pile — .NET

Compagnon de la skill `secure-coding`. Couvre les piles de la boîte N : ASP.NET Core, EF Core,
Blazor, et .NET MAUI côté mobile.

Chaque piège donne la forme fausse et la forme juste. La forme fausse n'est pas un épouvantail :
c'est ce qui s'écrit tout seul quand on va vite.

## Sommaire

1. Entrée — valider avant
2. Accès aux données — EF Core
3. Identité — ASP.NET Core, Blazor
4. Secret
5. Erreur
6. Dépendance
- Intégrité — la sérialisation
- Web — Blazor, Razor
- Mobile — .NET MAUI
- Le serveur lui-même

## 1. Entrée — valider avant

**L'entité liée directement au corps de requête.** Le modèle de données n'est pas un contrat
d'entrée. Lier l'entité, c'est laisser l'appelant écrire tous ses champs.

```csharp
// Faux — l'appelant se nomme administrateur lui-même
public async Task<IActionResult> Modifier(Utilisateur utilisateur) { ... }

// Juste — un objet de transfert qui ne porte que ce qui est modifiable
public record ModifierUtilisateur(string Nom, string Email);
```

**La validation qu'on croit automatique.** En Minimal API, le défaut, `AddValidation` renvoie bien 400
quand le modèle est invalide ; `[ApiController]` fait de même chez les contrôleurs. Mais seulement pour
les règles déclarées : sans annotation, tout passe. Borne explicitement par DataAnnotations, le
défaut : `[StringLength]`, `[Range]`, `[Required]`. Un validateur FluentValidation, appelé à la main,
seulement pour une règle complexe.

**La taille non bornée.** Un téléversement sans limite est une panne offerte. `RequestSizeLimit`,
et une limite sur le formulaire multipartie.

## 2. Accès aux données — EF Core

**Les deux méthodes qui se ressemblent.** C'est le piège le plus coûteux de la pile, parce que les
deux lignes se lisent pareil.

```csharp
// Faux — FromSqlRaw colle la valeur dans la requête : injection
context.Utilisateurs.FromSqlRaw($"SELECT * FROM Utilisateurs WHERE Email = '{email}'")

// Juste — FromSqlInterpolated transforme chaque trou en paramètre
context.Utilisateurs.FromSqlInterpolated($"SELECT * FROM Utilisateurs WHERE Email = {email}")
```

Retiens la règle : avec une chaîne interpolée, `FromSqlRaw` est toujours faux. Le LINQ ordinaire,
lui, paramètre seul — c'est le chemin par défaut.

**La lecture par identifiant seul.**

```csharp
// Faux — l'identifiant du voisin marche aussi
await context.Factures.FindAsync(id);

// Juste — la propriété fait partie de la condition
await context.Factures.FirstOrDefaultAsync(f => f.Id == id && f.ProprietaireId == userId);
```

Un filtre global de requête (`HasQueryFilter`) pose cette condition une fois pour toutes. C'est une
ceinture utile, pas une dispense de bretelles.

## 3. Identité — ASP.NET Core, Blazor

**`[Authorize]` ne dit pas « a le droit ».** Il dit « est connu ». La propriété d'une ressource se
vérifie à la main, sur la ressource.

```csharp
// Faux — l'attribut dit qui parle, pas qui a le droit sur CETTE facture
[Authorize] public async Task<IActionResult> Voir(int id) => Ok(await _db.Factures.FindAsync(id));

// Juste — autorisation par ressource, sur l'objet lui-même
var resultat = await _autorisation.AuthorizeAsync(User, facture, "EstProprietaire");
if (!resultat.Succeeded) return Forbid();
```

**L'endpoint oublié.** Avec les API minimales, chaque endpoint porte son `RequireAuthorization()`.
Un groupe protégé et un endpoint ajouté à côté, et la porte reste ouverte. Pose la politique par
défaut au niveau global, et fais de `[AllowAnonymous]` l'exception visible.

**Blazor WebAssembly tourne chez le client.** Tout son code est livré au navigateur. `AuthorizeView`
cache un bouton, il ne protège rien. La seule barrière est l'API, côté serveur. Écris la
vérification là, toujours.

**Le jeton anti-contrefaçon.** Les formulaires Razor l'ont par défaut ; une API appelée par un
navigateur avec cookie ne l'a pas. Sur une écriture par cookie, il faut le jeton.

## 4. Secret

**`appsettings.json` versionné.** Une chaîne de connexion écrite là part dans l'historique git. En
développement, les secrets d'utilisateur (`dotnet user-secrets`). En production, le coffre de la
plateforme ou l'environnement.

**Le projet Blazor WebAssembly.** Tout ce qu'il contient est public. Aucune clé, aucun jeton, aucune
adresse interne.

## 5. Erreur

**La page de développement laissée en production.** `UseDeveloperExceptionPage` affiche la trace, la
configuration et le code source. Elle vit dans la branche `IsDevelopment()`, et nulle part ailleurs.

**La trace renvoyée à l'appelant.**

```csharp
// Faux — la trace part chez le client
catch (Exception ex) { return StatusCode(500, ex.ToString()); }

// Juste — détail au journal, référence au client
catch (Exception ex) { _logger.LogError(ex, "echec creation commande"); return Problem(title: "Erreur interne", detail: null); }
```

Un `IExceptionHandler` global pose cette règle une fois pour l'application entière.

**Le `catch` muet.** `catch { }` continue comme si de rien n'était, dans un état inconnu. On échoue
fermé : on annule, on journalise, on remonte.

**La transaction à moitié faite.** Plusieurs `SaveChangesAsync` sans transaction laissent la base
dans un état intermédiaire quand le second échoue. Une transaction explicite, et un retour en
arrière complet.

## 6. Dépendance

**L'audit qui ment par son code de sortie.** `dotnet list package --vulnerable` sort en 0 même quand
il trouve une faille. Il ne peut donc pas servir de porte tel quel. Le livre de recettes de
`implementation-plan` donne le script d'enveloppe qui lit sa sortie et échoue vraiment.

**Le fichier de verrouillage.** `RestorePackagesWithLockFile` produit `packages.lock.json`, qui se
versionne. Sans lui, deux restaurations ne donnent pas les mêmes paquets.

**Les sources NuGet.** Un `NuGet.config` explicite, avec les sources voulues et elles seules.

## Intégrité — la sérialisation

`BinaryFormatter` reconstruit des objets arbitraires depuis des octets : c'est une exécution de code
déguisée. Il est retiré des versions récentes, et il ne revient pas.

Avec Newtonsoft, `TypeNameHandling` autre que `None` sur une entrée non fiable ouvre la même porte.
Avec `System.Text.Json`, le polymorphisme se déclare explicitement, jamais deviné depuis la donnée.

## Web — Blazor, Razor

**Le HTML brut.** `@Html.Raw` et `(MarkupString)` posent du HTML sans échappement. Seulement sur du
contenu assaini, jamais sur une saisie d'usager. Par défaut, Razor et Blazor échappent : ne sors de
ce chemin que sciemment.

**Le lien dont l'adresse vient du dehors.** Vérifie le schéma avant de la poser dans un `href` : une
adresse en `javascript:` exécute du code au clic.

## Mobile — .NET MAUI

**`Preferences` n'est pas un coffre.** Il stocke en clair. Un jeton, un identifiant, une donnée
sensible vont dans `SecureStorage`, adossé au Keychain et au Keystore.

**Le paquet livré est lisible.** Une application se décompresse et se décompile. Aucun secret ne
voyage dedans.

## Le serveur lui-même

**La commande système construite en chaîne.**

```csharp
// Faux — un caractère spécial dans le nom, et la commande change
Process.Start("cmd.exe", $"/c convert {fichier} sortie.png");

// Juste — arguments séparés, aucun interpréteur entre les deux
var psi = new ProcessStartInfo("convert"); psi.ArgumentList.Add(fichier); psi.ArgumentList.Add("sortie.png");
```

**Le chemin de fichier venu du dehors.** `..\..\windows\win.ini` est un nom valide. `Path.Combine`
ne protège pas : calcule le chemin complet, puis vérifie qu'il reste sous la racine autorisée.

**L'adresse fournie par l'usager, appelée par le serveur.** C'est la porte vers le réseau interne.
Liste blanche d'hôtes, et refus des adresses privées.
