---
name: prisma-data-access
description: "Accès aux données avec Prisma (PostgreSQL, MariaDB/MySQL, MongoDB) ou Mongoose : choix du SGBD par ADR, schéma, migrations, transactions, N+1, pagination. À utiliser pour un schéma, une migration ou du code d'accès aux données."
---

# Acces aux donnees — Prisma et les trois SGBD

## Le choix du SGBD est un ADR, pas un reflexe

Le « M » de MERN/MEVN ne vaut pas decision. L'`architect` compare **au moins deux moteurs** et engage
le choix dans un ADR, sur ces criteres :

| Critere | Penche vers PostgreSQL / MariaDB | Penche vers MongoDB |
|---|---|---|
| Forme des donnees | Relations nombreuses, jointures, integrite referentielle | Documents naturellement imbriques, lus tels quels |
| Transactions | Transactions multi-tables au coeur du metier | Ecritures majoritairement mono-document |
| Schema | Stable, migre explicitement | Evolutif — mais un schema implicite reste un schema, valide par l'application |
| Requetage | Agregations SQL, rapports, `GROUP BY` | Recherches par document, pipelines d'agregation cibles |
| Equipe et hebergement | SQL managed disponible partout | Atlas ou equivalent deja maitrise |

PostgreSQL est le defaut raisonnable quand rien ne discrimine. MariaDB/MySQL se retient quand
l'hebergement, l'existant ou l'equipe le favorisent — a capacites proches, l'ADR le dit et assume.
**Cout de sortie** : changer de moteur relationnel via Prisma est un cout moyen (schema et requetes
brutes a revoir) ; passer du relationnel au documentaire ou l'inverse est une refonte du modele — cout
eleve, a ecrire dans l'ADR.

## Prisma — socle commun aux trois moteurs

- Un seul `PrismaClient` par processus, instancie dans un module dedie. En developpement avec
  rechargement a chaud (Next notamment), le proteger par un singleton global pour ne pas epuiser les
  connexions.
- Le `provider` du `datasource` (`postgresql`, `mysql`, `mongodb`) est **la** source de verite du
  moteur ; `mysql` couvre MariaDB.
- `DATABASE_URL` en variable d'environnement validee au demarrage — jamais d'URL en dur.
- La projection en DTO avant toute reponse d'API est une regle de `node-backend-conventions`, section Acces aux donnees.
- Journal de requetes actif en developpement (`log: ["query"]`) : c'est ainsi qu'on voit les N+1.

### N+1 et projections

- `include`/`select` explicites ; jamais une boucle de `findUnique` la ou un `findMany({ where: { id: { in } } })` ou un `include` suffit.
- `select` restreint aux champs necessaires sur les endpoints de liste.
- Pagination par curseur (`cursor` + `take`) sur les collections non bornees ; `skip` reste acceptable sur de petits volumes, et l'ADR du module le dit.

### Transactions

- `$transaction` (interactive ou tableau) pour toute invariante multi-ecritures.
- **MongoDB** : les transactions multi-documents exigent un replica set (Atlas en fournit un par defaut ; un `mongod` local nu n'en a pas). Concevoir d'abord pour l'ecriture mono-document ; si le metier exige des transactions multi-documents frequentes, c'est un signal a remonter dans l'ADR du SGBD.

### Migrations

| Moteur | Outil | Regles |
|---|---|---|
| PostgreSQL, MariaDB/MySQL | `prisma migrate dev` / `migrate deploy` | Migrations versionnees et **relues** — le SQL genere s'inspecte avant application. Une migration destructive (suppression de colonne, changement de type) exige une validation explicite de l'utilisateur |
| MongoDB | `prisma db push` | Pas de fichiers de migration : la validation du schema vit dans l'application (zod) et dans le schema Prisma. Les changements de forme de documents existants exigent un script de migration de donnees ecrit, teste et valide |

L'ordre de deploiement reste compatible avec la retrocompatibilite : l'ancienne version de
l'application doit fonctionner pendant la migration (ajouter puis basculer puis retirer, jamais
renommer en une etape).

## Mongoose — l'option MongoDB assumee

Legitime quand le projet l'utilise deja ou que l'equipe le maitrise. Regles :

- Schemas Mongoose **stricts** (`strict: true`, defaut a conserver) et valides — le « sans schema » de MongoDB n'exonere pas d'un schema applicatif.
- `lean()` sur les lectures sans mutation : on ne paie pas l'hydratation de documents pour de l'affichage.
- Jamais d'objet issu de l'entree utilisateur passe tel quel dans un filtre — injection d'operateurs `$`. Valider par zod avant, ou assainir.
- Index declares dans le schema et **verifies en base** ; `autoIndex` desactive en production, creation d'index par script de deploiement.
- Ne pas melanger Prisma et Mongoose sur la meme base dans un meme service.

## Donnees de test

- **Testcontainers** pour les tests d'integration : le vrai moteur (postgres, mariadb, mongo) dans un conteneur jetable, fidele a la production. SQLite en memoire n'est acceptable que si le projet n'utilise aucune specificite du moteur — et alors on le dit explicitement.
- Seed reproductible (`prisma db seed` ou script dedie), aucune donnee reelle d'utilisateur, jamais.

## Ce qui se remonte toujours

- Toute migration destructive → validation explicite de l'utilisateur.
- Tout changement de moteur ou d'ORM → `architect`, nouvel ADR.
- Toute requete brute non parametree trouvee en relecture → bloquant.
