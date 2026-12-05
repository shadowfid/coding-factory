---
name: test-strategy-js
description: "Stratégie de test JavaScript/TypeScript : Vitest/Jest, Supertest, Testcontainers, Testing Library, Playwright, Maestro, pyramide, données, tests instables. À utiliser pour un plan de test, des tests ou juger une couverture."
---

# Strategie de test JavaScript/TypeScript

## Pyramide

| Niveau | Perimetre | Outillage | Volume |
|---|---|---|---|
| Unitaire | Regles metier pures, sans base ni reseau | Vitest (ou Jest si le projet l'utilise deja) | Beaucoup |
| Integration | Endpoint reel, base reelle jetable | Supertest sur l'app Express, ou appel direct des route handlers Next + Testcontainers | Moyennement |
| Composant | Composant d'interface isole | Testing Library (React) / Vue Testing Library / React Native Testing Library (mobile) | Moyennement |
| E2E | Parcours critiques complets | Playwright (web), Maestro par defaut (mobile) | Tres peu |

Les tests d'integration sont ceux qui rapportent le plus sur une API Node : ils attrapent les erreurs
de validation, de mapping, de migration et de serialisation que les tests unitaires ne voient jamais.
Un seul framework de test par application — Jest, avec le preset `jest-expo`, pour l'application Expo,
le seul que documente Expo ; Vitest partout ailleurs. Jamais les deux dans une meme application.

## Ordre d'ecriture — le test d'abord

Pour chaque regle metier, ecris d'abord le test qui echoue, puis le code qui le fait passer, puis
nettoie. Le CRUD trivial reste sans test unitaire. Le rapport du developpeur cite, pour chaque
regle, le test vu rouge puis vert. Un test ecrit apres le code n'a jamais ete vu rouge : rien ne
prouve qu'il echouerait si le code etait faux.

## Nommage

```
describe("createOrder")
it("renvoie une erreur de validation quand le panier est vide")
it("refuse l'acces quand l'utilisateur n'est pas proprietaire")
```

Le libelle decrit le comportement attendu, lisible comme une spec — pas le nom de la fonction testee.

## Structure d'un test

Arrange / Act / Assert, separes par une ligne vide. Une seule assertion logique par test.

## Tests d'integration d'API

```ts
describe("POST /orders", () => {
  it("renvoie 400 quand le panier est vide", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ items: [] });

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toContain("application/problem+json");
    expect(res.body.title).toBeTruthy();
  });
});
```

Base de donnees : **Testcontainers** pour rester fidele au moteur de production (postgres, mariadb ou
mongo — le meme que l'ADR du SGBD). Une base en memoire ou SQLite n'est acceptable que si le projet
n'utilise aucune specificite du moteur — mais alors le dire explicitement, car les differences de
comportement existent. En Next, tester les route handlers en les appelant directement avec une
`Request` construite, ou par Playwright sur un serveur de test.

## Donnees de test

- Constructeurs de donnees (builder) ou Faker avec **graine fixee**. Eviter les fixtures partagees mutables.
- Chaque test cree ce dont il a besoin et n'en depend pas d'un autre.
- Aucune donnee reelle d'utilisateur, jamais.

## Cas limites a couvrir systematiquement

Entree vide, valeur nulle ou `undefined`, valeur maximale, caracteres speciaux et unicode, date en
limite de fuseau, montant nul ou negatif, acces concurrent au meme enregistrement, utilisateur non
authentifie, utilisateur authentifie mais non autorise, ressource inexistante, corps JSON malforme,
reseau interrompu (mobile).

## E2E

Uniquement sur les parcours qui font perdre de l'argent ou des utilisateurs s'ils cassent. Selecteurs
bases sur les roles et les libelles accessibles (`getByRole`), pas sur les classes CSS. Attentes
explicites sur des conditions (les assertions auto-attendues de Playwright), jamais de temporisation
fixe.

## Tests instables

Un test qui echoue par intermittence est un **bug de test**. Il se corrige ou se desactive avec un
ticket ouvert. Le relancer jusqu'a ce qu'il passe rend toute la suite inutile.

Causes habituelles : dependance a l'horloge reelle (utiliser les fake timers), dependance a l'ordre
d'execution, etat partage entre tests, temporisation fixe, dependance reseau non simulee (MSW pour le
front), promesse non attendue qui s'acheve apres la fin du test.

## Couverture

La couverture est un indicateur, pas un objectif. **Ne jamais annoncer un pourcentage qui n'a pas ete
mesure par un outil** (`vitest run --coverage`) — si la mesure n'a pas tourne, le dire.

Ce qui compte : le chemin critique est-il couvert, et les tests echouent-ils vraiment quand on casse le
code ? Un test qui passe quel que soit le code ne teste rien.
