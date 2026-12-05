---
name: cloud-deploy-aws
description: "Déployer ASP.NET Core (Blazor, Angular, React) sur AWS : S3 + CloudFront, API sur ECS, App Runner ou Lambda, RDS, migrations EF Core, secrets et OIDC. À utiliser par cloud-engineer et devsecops-engineer pour un déploiement AWS."
---

# Deployer sur AWS — ASP.NET Core, Blazor, Angular, React

Complement de `cloud-hosting-aws` (services, reseau, couts) : cette skill decrit **les chemins de
deploiement par stack**. Le choix du chemin est un ADR — il engage le mode d'exploitation, le cout
et la reversibilite.

## Front web statique (Blazor WebAssembly, Angular, React)

Build (`dotnet publish` pour Blazor WebAssembly, `npm run build` pour Angular ou React) ->
**S3 (bucket prive) + CloudFront** avec Origin Access Control, ACM pour le TLS.

- Le bucket n'est jamais public : CloudFront est la seule origine autorisee.
- Application monopage : renvoyer `index.html` sur les 403/404 d'origine (reponses d'erreur
  personnalisees), sinon les routes profondes cassent au rechargement.
- Invalidation CloudFront (ou noms de fichiers empreints) a chaque deploiement.
- **Blazor WebAssembly, specificite** : servir `.wasm`, `.dll` et `.dat` avec les bons types MIME et la
  compression Brotli precompilee, sinon le premier chargement est plusieurs fois plus lourd que
  necessaire. Verifier que CloudFront ne recompresse pas par-dessus, et que `_framework/` est bien
  servi. Le fichier de manifeste d'intégrité impose une invalidation complete a chaque publication.
- La configuration du front est figee **au build** ou chargee a l'execution depuis un fichier de
  configuration — a trancher, pas a subir. Un artefact par environnement, ou un artefact unique plus un
  fichier de configuration par environnement.

## API ASP.NET Core

| Situation | Chemin | Points d'attention |
|---|---|---|
| Charge continue, defaut raisonnable | Image Docker -> **ECS Fargate** derriere ALB | Image `mcr.microsoft.com/dotnet/aspnet:<version>` multi-stage, `ASPNETCORE_ENVIRONMENT=Production`, arret propre sur SIGTERM (`IHostApplicationLifetime`), sonde de sante `/health` cablée sur l'ALB |
| Deploiement le plus simple, controle reseau moindre | **App Runner** depuis l'image | Verifier l'acces reseau prive vers RDS (connecteur VPC) |
| Trafic intermittent, endpoints courts | **Lambda** via `Amazon.Lambda.AspNetCoreServer.Hosting` derriere API Gateway | Demarrage a froid a mesurer — le ReadyToRun et le Native AOT le reduisent nettement, au prix de contraintes (pas de reflexion dynamique, EF Core partiellement compatible : `À VÉRIFIER`). Connexions base a maitriser : RDS Proxy des que Lambda parle a RDS |

**SignalR et temps reel** : l'ALB le supporte, Lambda ne s'y prete pas. Des que le temps reel est au
coeur du produit, le conteneur est le defaut — et il faut alors un **backplane** (Redis via
ElastiCache) pour que plusieurs instances se parlent, sinon les messages ne sortent pas de l'instance
qui les a recus.

## Blazor Web App — le mode de rendu commande le chemin

| Mode de rendu | Chemin AWS | Ce que le mode impose |
|---|---|---|
| **WebAssembly** pur | S3 + CloudFront, plus une API separee | Deploiement statique, aucun etat serveur — le chemin le plus simple |
| **Server** ou **Auto** | Conteneur sur ECS Fargate derriere ALB | Circuit SignalR persistant : **sessions collantes obligatoires** sur l'ALB, WebSockets actives, delai d'inactivite de l'ALB superieur au delai du circuit. La montee en charge se dimensionne en memoire par utilisateur connecte, pas en requetes par seconde |

Un Blazor Web App en mode `Server` ou `Auto` **ne se met pas derriere CloudFront comme un site
statique** : c'est une application a etat. Le confondre avec le cas WebAssembly est l'erreur la plus
courante de ce profil.

## Bases de donnees — selon l'ADR du SGBD

- **SQL Server** : RDS for SQL Server. **Attention licence** : l'edition (Express, Web, Standard,
  Enterprise) conditionne le prix et les fonctionnalites, et certaines options RDS ne sont pas
  disponibles sur toutes les editions — `À VÉRIFIER` avant de s'engager.
- **PostgreSQL** : RDS for PostgreSQL (Aurora seulement si le besoin de lecture est mesure).
- **MariaDB/MySQL** : RDS propose **MariaDB et MySQL en moteurs natifs** — prendre celui de l'ADR.
- Toujours : sous-reseau prive, groupe de securite restreint a la tache applicative, sauvegardes avec
  restauration testee.
- Authentification IAM vers RDS quand le moteur le permet, plutot qu'un mot de passe — `À VÉRIFIER`
  selon le moteur retenu.

## Migrations EF Core dans le pipeline

Les migrations s'appliquent comme **etape de pipeline dediee** (ou tache ECS ponctuelle) entre la
publication de l'artefact et la bascule de trafic — **jamais par `Database.Migrate()` au demarrage de
chaque conteneur** : plusieurs instances qui migrent en concurrence est un incident previsible.

Deux formes acceptables : un **bundle de migration** (`dotnet ef migrations bundle`, executable
autonome — pas besoin du SDK dans l'image de deploiement), ou un **script SQL idempotent**
(`dotnet ef migrations script --idempotent`) relu et applique par l'etape de pipeline. Migration
destructive = validation explicite de l'utilisateur, comme partout dans ce plugin. Voir
`efcore-data-access`.

## CI/CD et secrets

- OIDC depuis GitHub Actions ou Azure DevOps vers un role IAM assumable, condition sur depot et
  branche — aucune cle d'acces statique (voir `cloud-hosting-aws` et `github-platform`).
- Secrets applicatifs dans Secrets Manager, injectes dans la definition de tache et lus par le
  fournisseur de configuration — jamais dans l'image, jamais dans `appsettings.json`, jamais dans le
  YAML.
- On construit une fois (image ou artefact), on promeut d'environnement en environnement. La
  configuration change, l'artefact non.

## Regles

- Tout en IaC (Terraform ou CDK), rien a la main dans la console.
- **Rien n'est cree, modifie ou detruit sans confirmation explicite de l'utilisateur.**
- Tarifs, quotas, couverture des services manages et compatibilite des versions de .NET evoluent :
  toute affirmation non verifiee porte `À VÉRIFIER`, toute estimation est datee et renvoie au
  calculateur officiel.
