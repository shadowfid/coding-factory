---
name: efcore-data-access
description: "Accès aux données avec EF Core (SQL Server, PostgreSQL, MariaDB/MySQL), Dapper en option : choix du SGBD par ADR, modèle, migrations, transactions, N+1, pagination. À utiliser pour un modèle, une migration ou du code d'accès aux données."
---

# Acces aux donnees — EF Core et les trois SGBD

Cette skill traite le **choix du moteur** et la **couche de persistance**. Les regles de code EF Core
au fil de l'eau (`AsNoTracking`, projections, portee du `DbContext`) vivent dans
`dotnet-backend-conventions` — les deux skills se completent, elles ne se recopient pas.

## Le choix du SGBD est un ADR, pas un reflexe

Etre sur la pile Microsoft ne vaut pas decision pour SQL Server. L'`architect` compare **au moins deux
moteurs** et engage le choix dans un ADR, sur ces criteres :

| Critere | Penche vers SQL Server | Penche vers PostgreSQL | Penche vers MariaDB/MySQL |
|---|---|---|---|
| Licence et cout | Deja couvert par un accord existant, ou edition gratuite suffisante | Aucun cout de licence, quelle que soit l'echelle | Aucun cout de licence |
| Hebergement vise | Azure SQL — le chemin le plus court sur Azure | Managed disponible chez tous les fournisseurs | Managed disponible partout, y compris mutualise |
| Fonctionnalites du moteur | Colonnes temporelles, `MERGE`, Always On, integration Microsoft | Types riches (JSONB, tableaux, geometrie), extensions | Suffisant pour un modele relationnel classique |
| Competences d'exploitation | Equipe deja outillee SQL Server (SSMS, plans d'execution) | Equipe deja outillee PostgreSQL | Equipe deja outillee LAMP |
| Maturite du provider EF Core | Provider de premiere partie, le plus complet | Npgsql — tres mature, largement equivalent | Pomelo — mature, quelques ecarts a verifier |

PostgreSQL et SQL Server sont les deux defauts raisonnables ; lequel des deux depend de l'hebergement
et des competences, pas d'une preference. MariaDB/MySQL se retient quand l'hebergement, l'existant ou
l'equipe le favorisent — a capacites proches, l'ADR le dit et assume.

**Cout de sortie** : changer de moteur relationnel sous EF Core est un cout **moyen** — migrations a
regenerer, SQL brut et fonctions specifiques au moteur a reecrire, types de colonnes a revoir. Ce cout
s'ecrit dans l'ADR. Il devient **eleve** des que le projet utilise des specificites du moteur
(JSONB PostgreSQL, colonnes temporelles SQL Server, procedures stockees).

## Provider et chaine de connexion

- Un provider par `DbContext`, choisi explicitement : `Microsoft.EntityFrameworkCore.SqlServer`,
  `Npgsql.EntityFrameworkCore.PostgreSQL`, ou `Pomelo.EntityFrameworkCore.MySql` (qui couvre MariaDB).
  Le paquet reference dans le `csproj` est **la** source de verite du moteur.
- La chaine de connexion vient de la configuration, validee au demarrage (`IOptions<T>` +
  `ValidateOnStart`) — jamais en dur, jamais dans `appsettings.json` versionne.
- En production, preferer une **identite managee** a un mot de passe dans la chaine, quand le
  fournisseur le permet (Azure SQL, Azure Database for PostgreSQL).
- Resilience de connexion activee (`EnableRetryOnFailure`) sur une base managee : les coupures brefs
  sont normales en cloud. Attention : elle est incompatible avec les transactions ouvertes a la main —
  passer par une strategie d'execution.

## Modele

- Configuration par `IEntityTypeConfiguration<T>` dans des classes dediees, pas des attributs disperses
  ni un `OnModelCreating` de trois cents lignes.
- Types de colonnes explicites la ou l'ecart entre moteurs compte : decimaux monetaires
  (`decimal(18,2)`), dates avec ou sans fuseau, chaines de longueur bornee. Un `string` sans longueur
  devient `nvarchar(max)` ou `text` selon le moteur — rarement ce qu'on voulait.
- Index declares dans la configuration et **verifies en base** apres migration. Un index absent en
  production est un incident de performance qui ne se voit pas en revue de code.
- Concurrence optimiste sur les entites modifiables en concurrence : jeton de version
  (`rowversion` SQL Server, `xmin` PostgreSQL) declare dans la configuration.

## N+1 et projections

- `Select` vers un DTO plutot que charger l'entite complete : c'est a la fois la protection contre le
  N+1 et contre la fuite d'entite en reponse d'API.
- `Include` explicite quand le graphe est reellement necessaire ; jamais une boucle de `FindAsync` la
  ou un `Where(x => ids.Contains(x.Id))` suffit.
- `AsSplitQuery()` quand plusieurs `Include` de collections produisent une explosion cartesienne —
  mesurer avant de l'ajouter partout.
- **Inspecter le SQL genere** sur tout endpoint de liste. Journalisation des requetes active en
  developpement : c'est ainsi qu'on voit les N+1.
- Pagination par curseur (`Where(x => x.Id > cursor).Take(n)`) sur les collections non bornees ;
  `Skip` reste acceptable sur de petits volumes, et l'ADR du module le dit.

## Transactions

- Une operation `SaveChangesAsync` est deja transactionnelle : ne pas ouvrir une transaction pour
  l'entourer.
- Transaction explicite (`BeginTransactionAsync`) uniquement pour une invariante qui couvre
  **plusieurs** `SaveChangesAsync` ou plusieurs commandes.
- Avec la resilience de connexion active, passer par
  `Database.CreateExecutionStrategy().ExecuteAsync(...)` — sinon un reessai reexecute une transaction
  partiellement appliquee.
- Pas de transaction distribuee entre services. Une invariante qui traverse deux services est un
  probleme de conception a remonter a l'`architect`, pas un `TransactionScope` a poser.

## Migrations

| Moteur | Regles |
|---|---|
| SQL Server, PostgreSQL, MariaDB/MySQL | `dotnet ef migrations add` puis **relecture du fichier genere** avant application. Le SQL s'inspecte via `dotnet ef migrations script`. Une migration destructive (suppression de colonne, changement de type, renommage) exige une validation explicite de l'utilisateur |

- En production, **jamais** `Database.Migrate()` au demarrage de l'application : plusieurs instances
  demarrent en parallele et se marchent dessus. Les migrations s'appliquent comme **etape de pipeline
  dediee**, avant la bascule du trafic — script SQL idempotent ou bundle de migration.
- L'ordre de deploiement reste compatible avec la retrocompatibilite : l'ancienne version de
  l'application doit fonctionner pendant la migration (ajouter, puis basculer, puis retirer — jamais
  renommer en une etape).
- Une migration relue en revue et non appliquee en environnement de test n'est pas verifiee.

## Dapper — l'option assumee sur les chemins exigeants

Legitime pour un rapport, une agregation lourde ou un chemin de lecture dont le plan doit etre
maitrise au SQL pres. Regles :

- Dapper **complete** EF Core, il ne le remplace pas : les ecritures et le modele restent sous EF Core.
  Deux couches d'ecriture concurrentes sur la meme base dans un meme service, c'est non.
- **Toujours** des requetes parametrees. Une chaine SQL concatenee avec une entree utilisateur est un
  bloquant de revue, sans discussion.
- Le SQL brut est specifique au moteur : chaque requete Dapper alourdit le cout de sortie de l'ADR du
  SGBD. Les recenser dans l'ADR.
- Meme discipline de sortie qu'ailleurs : projection vers un DTO, pagination obligatoire.

## Donnees de test

- **Testcontainers** pour les tests d'integration : le vrai moteur (`mssql`, `postgres`, `mariadb`)
  dans un conteneur jetable, fidele a la production. Voir `test-strategy-dotnet`.
- Le provider **InMemory** n'est pas une base relationnelle : il n'applique ni contrainte, ni
  transaction, ni traduction SQL. Il ne prouve rien sur une couche de persistance. SQLite en memoire
  n'est acceptable que si le projet n'utilise aucune specificite du moteur — et alors on le dit
  explicitement.
- Seed reproductible par script dedie, aucune donnee reelle d'utilisateur, jamais.

## Ce qui se remonte toujours

- Toute migration destructive → validation explicite de l'utilisateur.
- Tout changement de moteur ou de couche d'acces → `architect`, nouvel ADR.
- Toute requete brute non parametree trouvee en relecture → bloquant.
- Tout `Database.Migrate()` au demarrage trouve dans un chemin de production → bloquant.
