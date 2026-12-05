---
name: cloud-hosting-azure
description: "Héberger une application Node.js ou Next.js sur Azure : App Service, Container Apps, Functions, PostgreSQL, Key Vault, Front Door, Application Insights, coûts. À utiliser pour choisir et configurer l'hébergement Azure."
---

# Hébergement applicatif sur Azure

## Périmètre

Cette skill couvre **l'hébergement d'une application** : où tourne le code, où vivent les données, comment ça s'expose, s'observe et se paie.

Elle ne couvre **pas** la landing zone, la hiérarchie de groupes d'administration, la stratégie réseau d'entreprise ni la conformité. Ces sujets sont traités par les skills du plugin MSInfraAndCyber : `azure-landing-zone`, `azure-network-design`, `azure-iac`, `azure-waf-review`, `ms-compliance-review`. **Quand la demande bascule dans ce périmètre, dis-le et renvoie — ne produis pas une version dégradée de ce qui existe déjà.**

## Choisir le service de calcul

| Situation | Service | Pourquoi |
|---|---|---|
| API Node classique, équipe sans culture conteneur | App Service | Le plus simple à exploiter, déploiement direct, slots inclus |
| Conteneurs, mise à l'échelle jusqu'à zéro, microservices | Container Apps | Kubernetes sans exploiter Kubernetes |
| Événementiel, traitement par lots, tâches courtes | Functions | Facturation à l'usage, démarrage à froid à mesurer |
| Besoin réel d'orchestration fine, équipe qui maîtrise | AKS | Puissant et coûteux en exploitation — à justifier en ADR |
| Front statique (React, Vue, export statique Next) | Static Web Apps | CDN et certificat inclus |

**Le défaut raisonnable est App Service ou Container Apps.** AKS pour une application de taille moyenne est presque toujours une erreur de dimensionnement humain, pas technique — dis-le si on te le demande.

## Données

- **Azure Database for PostgreSQL flexible server** ou **Azure Database for MySQL flexible server** selon l'ADR du SGBD (les clients MariaDB parlent le protocole MySQL — compatibilité de version `À VÉRIFIER` selon les fonctionnalités utilisées).
- **MongoDB** : pas de service MongoDB natif chez Azure — MongoDB Atlas (déployable sur l'infrastructure Azure) ou Cosmos DB avec l'API MongoDB, dont la compatibilité est **partielle** : `À VÉRIFIER` contre les fonctionnalités réellement utilisées (transactions, index) avant de retenir cette voie.
- Sauvegardes : vérifier la rétention réelle et **tester une restauration** — une sauvegarde jamais restaurée n'est pas une sauvegarde.
- Accès par point de terminaison privé. Une base de données joignable depuis Internet est un incident en attente.

## Secrets, identité, certificats

- **Key Vault** pour tous les secrets, référencés depuis App Configuration ou l'application.
- **Identité managée** pour tout accès entre services Azure. Aucune chaîne de connexion avec mot de passe.
- Certificats TLS gérés par la plateforme, renouvellement automatique.

## Exposition

Front Door pour le point d'entrée global (WAF, cache, TLS, routage). Application Gateway si le besoin est régional. **Ne cumule pas les deux sans raison précise** — c'est une source classique de surcoût et de complexité de diagnostic.

## Observabilité

Application Insights connecté dès le premier déploiement, pas après le premier incident. Au minimum : traces distribuées, dépendances, exceptions, et trois alertes — taux d'erreur, latence, disponibilité.

## Coûts

- Estimer **avant** de déployer, avec le calculateur officiel.
- Réservations ou plans d'économie uniquement sur une charge stable et connue.
- Arrêter les environnements hors production la nuit et le week-end : c'est le levier le plus simple et le plus rentable.
- Étiqueter chaque ressource (projet, environnement, responsable) — sans étiquettes, aucune analyse de coût n'est possible.

## Règles

- **Tout en IaC** — Bicep ou Terraform. Ce qui est créé à la main dans le portail sera perdu et ne sera pas reproductible.
- **Rien n'est appliqué sans confirmation de l'utilisateur.** Montre le `what-if` ou le `plan`, attends l'accord.
- **Les tarifs et les limites de service changent.** N'annonce jamais un prix ou un quota de mémoire comme vérifié : donne l'estimation, sa date, ses hypothèses, et renvoie au calculateur et à la documentation officielle.
