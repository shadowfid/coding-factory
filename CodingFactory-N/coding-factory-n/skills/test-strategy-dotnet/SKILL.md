---
name: test-strategy-dotnet
description: "Stratégie de test .NET : xUnit, WebApplicationFactory, Testcontainers, bUnit, Playwright, Appium (MAUI), Maestro, pyramide, données, tests instables. À utiliser pour un plan de test, des tests ou juger une couverture."
---

# Strategie de test .NET

## Pyramide

| Niveau | Perimetre | Outillage | Volume |
|---|---|---|---|
| Unitaire | Regles metier pures, sans base ni reseau | xUnit + AwesomeAssertions | Beaucoup |
| Integration | Endpoint reel, base reelle jetable | `WebApplicationFactory` + Testcontainers | Moyennement |
| Composant | Composant d'interface isole | bUnit / Testing Library | Moyennement |
| E2E | Parcours critiques complets | Playwright (web) ; Appium par defaut pour MAUI, Maestro par defaut pour React Native | Tres peu |

Les tests d'integration sont ceux qui rapportent le plus sur une API .NET : ils attrapent les erreurs de configuration, de mapping, de migration et de serialisation que les tests unitaires ne voient jamais.

## Ordre d'ecriture — le test d'abord

Pour chaque regle metier, ecris d'abord le test qui echoue, puis le code qui le fait passer, puis
nettoie. Le CRUD trivial reste sans test unitaire. Le rapport du developpeur cite, pour chaque
regle, le test vu rouge puis vert. Un test ecrit apres le code n'a jamais ete vu rouge : rien ne
prouve qu'il echouerait si le code etait faux.

## Nommage

Format impose : `Methode_Condition_ResultatAttendu`. Chaque test le suit, et un meme cas garde le meme
nom partout ou il est cite.

```
CreateOrder_WhenCartIsEmpty_ReturnsBadRequest
GetOrders_WhenUserIsNotOwner_ReturnsForbidden
```

## Structure d'un test

Arrange / Act / Assert, separes par une ligne vide. Une seule assertion logique par test.

## Tests d'integration d'API

```csharp
public class OrdersApiTests : IClassFixture<AppFactory>
{
    private readonly HttpClient _client;
    public OrdersApiTests(AppFactory factory) => _client = factory.CreateClient();

    [Fact]
    public async Task CreateOrder_WhenCartIsEmpty_ReturnsBadRequest()
    {
        var response = await _client.PostAsJsonAsync("/orders", new CreateOrderRequest([]));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        problem!.Title.Should().NotBeNullOrEmpty();
    }
}
```

Base de donnees : Testcontainers pour rester fidele au moteur de production. SQLite en memoire est acceptable si le projet n'utilise aucune specificite du moteur — mais alors le dire explicitement, car les differences de comportement existent.

## Donnees de test

- Constructeurs de donnees (builder) ou Bogus. Eviter les fixtures partagees mutables.
- Chaque test cree ce dont il a besoin et n'en depend pas d'un autre.
- Aucune donnee reelle d'utilisateur, jamais.

## Cas limites a couvrir systematiquement

Entree vide, valeur nulle, valeur maximale, caracteres speciaux et unicode, date en limite de fuseau, montant nul ou negatif, acces concurrent au meme enregistrement, utilisateur non authentifie, utilisateur authentifie mais non autorise, ressource inexistante, reseau interrompu (mobile).

## E2E

Uniquement sur les parcours qui font perdre de l'argent ou des utilisateurs s'ils cassent. Selecteurs bases sur les roles et les libelles accessibles, pas sur les classes CSS. Attentes explicites sur des conditions, jamais de temporisation fixe.

## Tests instables

Un test qui echoue par intermittence est un **bug de test**. Il se corrige ou se desactive avec un ticket ouvert. Le relancer jusqu'a ce qu'il passe rend toute la suite inutile.

Causes habituelles : dependance a l'horloge reelle, dependance a l'ordre d'execution, etat partage entre tests, temporisation fixe, dependance reseau.

## Couverture

La couverture est un indicateur, pas un objectif. **Ne jamais annoncer un pourcentage qui n'a pas ete mesure par un outil** — si la mesure n'a pas tourne, le dire.

Ce qui compte : le chemin critique est-il couvert, et les tests echouent-ils vraiment quand on casse le code ? Un test qui passe quel que soit le code ne teste rien.

Une execution sans test est un echec, jamais un succes : chaque porte `dotnet test` passe `--settings tests.runsettings`, qui la fait echouer quand son filtre ne trouve rien ou que le projet n'a aucun test. Le fichier et les commandes sont dans le livre de recettes de la skill `implementation-plan`.
