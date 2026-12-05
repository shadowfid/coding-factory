---
name: cloud-deploy-aws
description: "Déployer MERN, MEVN ou Next sur AWS : S3 + CloudFront, Express sur ECS, App Runner ou Lambda, RDS et MongoDB, migrations Prisma, secrets et OIDC. À utiliser par cloud-engineer et devsecops-engineer pour un déploiement AWS."
---

# Deployer sur AWS — MERN, MEVN, Next

Complement de `cloud-hosting-aws` (services, reseau, couts) : cette skill decrit **les chemins de
deploiement par stack**. Le choix du chemin est un ADR — il engage le mode d'exploitation, le cout
et la reversibilite.

## Front web statique (React ou Vue, MERN/MEVN)

Build Vite -> **S3 (bucket prive) + CloudFront** avec Origin Access Control, ACM pour le TLS.

- Le bucket n'est jamais public : CloudFront est la seule origine autorisee.
- Application monopage : renvoyer `index.html` sur les 403/404 d'origine (reponses d'erreur
  personnalisees), sinon les routes profondes cassent au rechargement.
- Invalidation CloudFront (ou noms de fichiers empreints, ce que Vite fait par defaut) a chaque
  deploiement.
- Les variables `VITE_*` sont figees **au build** : un artefact par environnement, ou une
  configuration chargee a l'execution — a trancher, pas a subir.

## API Express (MERN/MEVN)

| Situation | Chemin | Points d'attention |
|---|---|---|
| Charge continue, defaut raisonnable | Image Docker -> **ECS Fargate** derriere ALB | Image `node:<version>-slim` multi-stage, `NODE_ENV=production`, arret propre sur SIGTERM |
| Deploiement le plus simple, controle reseau moindre | **App Runner** depuis l'image | Verifier l'acces reseau prive vers RDS (connecteur VPC) |
| Trafic intermittent, endpoints courts | **Lambda** derriere API Gateway (adaptateur type `serverless-http`) | Demarrage a froid a mesurer ; connexions base a maitriser — RDS Proxy des que Lambda parle a RDS |

WebSockets/temps reel (Socket.IO) : ALB les supporte, Lambda ne s'y prete pas — si le temps reel est
au coeur du produit, le conteneur est le defaut.

## Next full-stack

Trois chemins, du plus previsible au plus specialise :

1. **Conteneur `next start` sur ECS Fargate ou App Runner** — le plus proche du comportement local,
   aucune dependance a un adaptateur. Defaut recommande quand l'equipe sait exploiter un conteneur.
2. **Amplify Hosting** — chemin manage d'AWS pour Next (SSR/ISR pris en charge selon la version de
   Next : **la matrice exacte de compatibilite est `À VÉRIFIER` dans la doc Amplify** avant de
   s'engager).
3. **Adaptateur serverless OpenNext / SST** — decoupe l'application sur Lambda + CloudFront.
   Communaute active, mais une dependance de plus entre ton framework et ta plateforme :
   fonctionnalites Next couvertes **`À VÉRIFIER` version par version**, et a documenter en ADR.

Quel que soit le chemin : les variables serveur restent cote serveur, seules les `NEXT_PUBLIC_*`
atteignent le navigateur ; `output: "standalone"` reduit l'image conteneur.

## Bases de donnees — selon l'ADR du SGBD

- **PostgreSQL** : RDS for PostgreSQL (Aurora seulement si le besoin de lecture est mesure).
- **MariaDB/MySQL** : RDS propose **MariaDB et MySQL en moteurs natifs** — prendre celui de l'ADR.
- **MongoDB** : **MongoDB Atlas sur AWS** (peering ou private endpoint vers le VPC), ou
  **DocumentDB**, compatible MongoDB **partiellement** — `À VÉRIFIER` contre les fonctionnalites
  reellement utilisees (transactions, index, operateurs d'agregation) avant de le retenir.
- Toujours : sous-reseau prive, groupe de securite restreint a la tache applicative, sauvegardes avec
  restauration testee.

## Migrations Prisma dans le pipeline

`prisma migrate deploy` s'execute comme **etape de pipeline dediee** (ou tache ECS ponctuelle) entre
la publication de l'artefact et la bascule de trafic — **jamais au demarrage de chaque conteneur** :
plusieurs instances qui migrent en concurrence est un incident previsible. Migration destructive =
validation explicite de l'utilisateur, comme partout dans ce plugin.

## CI/CD et secrets

- OIDC depuis GitHub Actions ou Azure DevOps vers un role IAM assumable, condition sur depot et
  branche — aucune cle d'acces statique (voir `cloud-hosting-aws` et `github-platform`).
- Secrets applicatifs dans Secrets Manager, injectes dans la definition de tache — jamais dans
  l'image ni dans le YAML.
- On construit une fois (image ou artefact), on promeut d'environnement en environnement.

## Regles

- Tout en IaC (Terraform ou CDK), rien a la main dans la console.
- **Rien n'est cree, modifie ou detruit sans confirmation explicite de l'utilisateur.**
- Tarifs, quotas et couverture des services managés evoluent : toute affirmation non verifiee porte
  `À VÉRIFIER`, toute estimation est datee et renvoie au calculateur officiel.
