---
name: node-backend-conventions
description: "Conventions backend Node/TypeScript : Express, cas d'usage, validation zod, erreurs problem+json, authentification, configuration, logs pino, asynchrone. À utiliser dès qu'on écrit ou relit du code serveur Node."
---

# Conventions backend Node/TypeScript

## Structure

Deux options legitimes selon la complexite :

**Verticale par feature** (defaut pour un projet simple ou moyen) :
```
apps/api/src/features/orders/{orders.router.ts, create-order.ts, get-orders.ts, orders.schemas.ts}
```
Tout ce qui concerne une feature au meme endroit. Facile a supprimer, facile a lire.

**En couches** (pour un domaine metier riche) :
```
domain -> application -> infrastructure / http
```
Regle de dependance : les fleches pointent vers l'interieur. `domain` n'importe rien d'externe.

Ne pas adopter la seconde par reflexe. Le cout d'une architecture en couches sur un CRUD est reel et rarement rembourse.

## Routes

```ts
const CreateOrderSchema = z.object({ items: z.array(OrderItemSchema).min(1) });

// Express 4 : asyncHandler achemine le rejet au middleware d'erreur ; Express 5 le fait seul.
router.post("/orders", asyncHandler(async (req, res) => {
  const input = CreateOrderSchema.parse(req.body);        // 400 automatique via le middleware d'erreur
  const result = await orderService.create(input);
  if (!result.ok) throw problem(422, result.error);
  res.status(201).location(`/orders/${result.value.id}`).json(result.value);
}));
```

- Une route = une responsabilite. Pas de logique metier dans le handler : elle vit dans le cas d'usage, testable sans HTTP.
- **Sous Express 4, toute route async passe par un wrapper** (`asyncHandler`) qui achemine le rejet au middleware d'erreur : sans lui, un rejet non capture ne produit qu'un timeout silencieux. Express 5 transmet seul une promesse rejetee au middleware d'erreur : le wrapper n'y sert plus.
- Valider **corps, query, params et en-tetes** avec zod avant la logique metier. `req.body` type `any` : le type ne protege rien.
- Les schemas zod vivent dans `packages/shared` quand le client les reutilise.

## Gestion d'erreur

- Un middleware d'erreur central traduit toute erreur en `application/problem+json` (RFC 9457). Aucune stack trace ne sort de l'API.
- Les erreurs metier attendues ne passent pas par des exceptions : utiliser un type `Result` ou des erreurs typees dediees.
- Codes : `400` entree invalide, `401` non authentifie, `403` non autorise, `404` absent, `409` conflit d'etat, `422` regle metier violee, `500` uniquement pour l'inattendu.
- `unhandledRejection` et `uncaughtException` : journaliser puis arreter proprement le processus — un processus Node dans un etat inconnu ne se rattrape pas.

## Acces aux donnees

Voir la skill `prisma-data-access` pour les conventions Prisma/Mongoose et les specificites par SGBD
(PostgreSQL, MariaDB/MySQL, MongoDB). Regles minimales cote API :

- Ne jamais exposer une entite Prisma ou un document Mongoose dans une reponse : projeter en DTO valide.
- Pagination obligatoire sur toute collection potentiellement non bornee. Preferer la pagination par curseur aux gros `skip`.
- Requetes brutes uniquement parametrees ; sur MongoDB, jamais d'objet utilisateur injecte tel quel dans un filtre (injection d'operateurs `$`).

## Validation

zod par defaut — un seul outil de validation par projet. Toute entree externe est validee avant d'atteindre la logique metier. La validation client ne remplace jamais la validation serveur.

## Configuration et secrets

- Variables d'environnement **validees au demarrage** par un schema zod (`env.ts` exporte un objet type). Un parametrage manquant fait echouer le demarrage, pas produire une erreur en production trois jours plus tard.
- Secrets : `.env` local **jamais commite** (`.env.example` documente les cles sans valeur), coffre-fort de la plateforme en production.

## Journalisation

```ts
logger.info({ orderId, customerId }, "commande creee");
```

pino, champs nommes, jamais d'interpolation dans le message. Aucune donnee personnelle, aucun jeton, aucun mot de passe dans les logs. En production, sortie JSON ; le joli rendu (`pino-pretty`) reste en developpement.

## Asynchrone

`async/await` de bout en bout. Interdits : promesse flottante (ni attendue ni geree), `catch` vide,
melange callbacks/promesses dans un meme module. Paralleliser les appels independants avec
`Promise.all`, sequencer uniquement quand l'ordre compte. Aucune operation CPU longue sur la boucle
d'evenements : `worker_threads` ou file de jobs.

## HTTP sortant

`fetch` avec `AbortSignal.timeout(...)` systematique — un appel externe sans delai d'attente finit par bloquer une requete entrante. Reessai avec recul exponentiel sur les appels idempotents uniquement. Encapsuler chaque service externe derriere une interface, pas d'appels disperses.

## Securite

- `helmet` (en-tetes), CORS explicitement configure (liste d'origines, pas `*` avec identifiants), limitation de debit sur les routes d'authentification.
- Cookies de session : `httpOnly`, `secure`, `sameSite`. Jetons jamais en `localStorage` cote client.
- Mots de passe : Argon2id par defaut, avec le paquet `argon2` (c'est son type par defaut) ; bcrypt jamais pour un projet neuf, un projet qui l'utilise deja le garde. Jamais un hachage maison.
