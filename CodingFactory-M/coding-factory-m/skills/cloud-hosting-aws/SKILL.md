---
name: cloud-hosting-aws
description: "Héberger une application Node/TypeScript sur AWS : ECS Fargate, App Runner, Lambda, RDS et Aurora, Secrets Manager, CloudFront, IAM, coûts. À utiliser pour choisir et configurer l'hébergement AWS."
---

# Hébergement applicatif sur AWS

## Choisir le service de calcul

| Situation | Service | Pourquoi |
|---|---|---|
| Conteneur Node, charge continue | ECS sur Fargate | Pas de serveur à gérer, le défaut raisonnable |
| Conteneur, déploiement le plus simple possible | App Runner | Très peu de configuration, moins de contrôle réseau |
| Événementiel, tâches courtes | Lambda | Facturation à l'usage ; mesurer le démarrage à froid, et maîtriser les connexions base (RDS Proxy dès que Lambda parle à RDS) |
| Reprise d'une application existante sans conteneurisation | Elastic Beanstalk | Chemin de moindre effort, mais service en fin de cycle d'attention |
| Orchestration fine, équipe qui maîtrise Kubernetes | EKS | Coût d'exploitation élevé — à justifier en ADR |

**Le défaut raisonnable est ECS Fargate.** EKS pour une application de taille moyenne coûte surtout en temps humain.

## Données

- **RDS** pour PostgreSQL ou MariaDB/MySQL (les trois sont des moteurs natifs RDS) selon l'ADR du SGBD ; **Aurora** si le besoin de mise à l'échelle en lecture est réel et mesuré.
- **MongoDB** : Atlas sur AWS, ou DocumentDB à compatibilité **partielle** — `À VÉRIFIER` contre les fonctionnalités utilisées. Détail des chemins par stack : `cloud-deploy-aws`.
- Déploiement multi-zone dès la production.
- Sauvegardes automatisées, rétention explicite, et **restauration testée au moins une fois**.
- Base en sous-réseau privé, groupe de sécurité restreint à la tâche applicative. Jamais d'accès public.

## Secrets et identité

- **Secrets Manager** pour les secrets applicatifs, **Parameter Store** pour la configuration non sensible.
- **Rôles IAM par tâche** (task role), jamais de clé d'accès statique dans une variable d'environnement.
- Pour la CI/CD : OIDC depuis GitHub Actions ou Azure DevOps vers un rôle IAM assumable, avec condition sur le dépôt et la branche. Aucune clé de longue durée.
- Principe du moindre privilège : une politique par usage, pas une politique administrateur « en attendant ».

## Exposition

ALB devant les tâches ECS, CloudFront devant l'ALB pour le cache et le TLS global, ACM pour les certificats, WAF attaché à CloudFront. Route 53 pour le DNS si tout reste chez AWS.

## Observabilité

CloudWatch Logs avec une rétention **définie explicitement** — la rétention infinie par défaut est un poste de coût silencieux qui grossit pendant des années. Métriques, alarmes sur erreurs 5xx, latence et saturation. X-Ray pour le traçage distribué si l'application est répartie.

## Coûts

- Estimer avant de déployer, avec le calculateur officiel.
- Les trois postes qui surprennent le plus : transfert de données sortant, NAT Gateway, rétention CloudWatch. Vérifie-les systématiquement.
- Savings Plans uniquement sur une charge stable et mesurée.
- Étiqueter chaque ressource, sans quoi aucune répartition de coût n'est possible.

## Règles

- **Tout en IaC** — Terraform ou CDK. Rien à la main dans la console.
- **Rien n'est appliqué sans confirmation de l'utilisateur.** Montre le `plan`, attends l'accord.
- **Les tarifs, quotas et limites de service évoluent.** Toute estimation est datée, située en région, assortie de ses hypothèses, et renvoie au calculateur officiel. Si tu n'es pas certain qu'un service ou une limite existe, écris `À VÉRIFIER` plutôt que d'affirmer.
