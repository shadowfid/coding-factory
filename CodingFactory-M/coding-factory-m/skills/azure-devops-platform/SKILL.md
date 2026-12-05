---
name: azure-devops-platform
description: "Travailler dans Azure DevOps : Boards et WIQL, Repos et branches, Pipelines YAML, environnements et approbations, Test Plans, Artifacts. À utiliser pour planifier dans Boards ou écrire un pipeline Azure DevOps."
---

# Azure DevOps

## Boards — planification

### Hiérarchie des work items

Selon le processus du projet (Agile, Scrum ou CMMI), la hiérarchie diffère. **Vérifie le processus avant d'écrire quoi que ce soit** — proposer des « User Stories » dans un projet Scrum, qui utilise des « Product Backlog Items », crée de la confusion.

| Processus | Niveau 1 | Niveau 2 | Niveau 3 | Bug |
|---|---|---|---|---|
| Scrum | Epic | Feature | Product Backlog Item (PBI) | Bug (au niveau du PBI) |
| Agile | Epic | Feature | User Story | Bug |
| CMMI | Epic | Feature | Requirement | Bug |

Une **Task** se rattache au niveau 3 et représente le découpage d'exécution, généralement en heures.

### Champs à renseigner systématiquement

| Champ | Pourquoi |
|---|---|
| Title | Formulé du point de vue de l'utilisateur, pas de l'implémentation |
| Description | Contexte et problème |
| Acceptance Criteria | En Gherkin — c'est ce que la recette vérifiera |
| Area Path | Composant fonctionnel concerné |
| Iteration Path | Sprint cible, ou backlog si non planifié |
| Effort / Story Points | Taille relative, jamais des jours |
| Priority | 1 à 4 |
| Tags | Pour les vues transverses (dette, sécurité, RGPD…) |

Un PBI sans critères d'acceptation ne passe pas en « Ready ». C'est la règle qui évite le plus de reprises.

### États

Scrum : `New → Approved → Committed → Done`, plus `Removed`.
Agile : `New → Active → Resolved → Closed`, plus `Removed`.

Un item ne passe pas à l'état terminal sans que ses critères d'acceptation aient été vérifiés.

### Bugs

Un bug utile porte : étapes de reproduction **minimales**, comportement attendu, comportement observé, environnement, gravité, fréquence, et le lien vers le PBI d'origine s'il en a un. Un bug sans reproduction n'est pas exploitable et doit repartir vers son émetteur.

### Requêtes WIQL

```sql
SELECT [System.Id], [System.Title], [System.State], [Microsoft.VSTS.Scheduling.Effort]
FROM WorkItems
WHERE [System.TeamProject] = @project
  AND [System.WorkItemType] = 'Product Backlog Item'
  AND [System.State] IN ('New', 'Approved')
  AND [System.IterationPath] UNDER 'MonProjet\Sprint 12'
ORDER BY [Microsoft.VSTS.Common.BacklogPriority]
```

Utile pour : backlog prêt à embarquer, bugs ouverts par gravité, items sans critères d'acceptation, items non assignés à un sprint.

### Liaison avec le code

Référencer `AB#1234` dans un message de commit ou une pull request lie automatiquement le work item. **Systématise-le** : c'est ce qui permet de répondre plus tard à « pourquoi ce code existe-t-il ».

## Repos et stratégies de branche

Sur la branche principale : pas de push direct, revue obligatoire, builds de validation obligatoires, et liaison à un work item exigée si l'équipe le souhaite. Les stratégies se configurent par branche, pas globalement.

## Pipelines

Pipelines YAML uniquement — les pipelines classiques ne sont pas versionnés et ne se relisent pas.

```yaml
trigger:
  branches: { include: [main] }

variables:
  buildConfiguration: 'Release'

stages:
- stage: Build
  jobs:
  - job: build
    pool: { vmImage: 'ubuntu-latest' }
    steps:
    - task: UseNode@1
      inputs: { versionSource: 'fromFile', versionFilePath: '.nvmrc' }   # version lue dans le depot
    - script: npm ci
    - script: npm run lint && npx tsc --noEmit
    - script: npm test -- --reporter=junit --outputFile=$(Common.TestResultsDirectory)/junit.xml
    - task: PublishTestResults@2
      condition: succeededOrFailed()
      inputs: { testResultsFormat: 'JUnit', testResultsFiles: '$(Common.TestResultsDirectory)/junit.xml' }
    - script: npm run build
    - publish: $(Build.ArtifactStagingDirectory)
      artifact: app

- stage: DeployStaging
  dependsOn: Build
  jobs:
  - deployment: staging
    environment: 'staging'      # approbations et contrôles portés par l'environnement
    strategy: { runOnce: { deploy: { steps: [ ... ] } } }
```

Points d'attention :

- La version de Node se lit dans `.nvmrc` ou le champ `engines` du `package.json`, elle ne se code pas en dur dans le pipeline. Le nom exact de la tache Node (`UseNode`/`NodeTool`) est `À VÉRIFIER` dans la documentation de la version d'Azure DevOps utilisee.
- Les templates (`extends`, `template:`) évitent de dupliquer le même pipeline dans dix dépôts.
- Les variable groups reliés à Key Vault évitent les secrets dans le YAML.
- Les approbations et contrôles se posent sur l'**Environment**, pas dans le pipeline — ainsi une modification du YAML ne peut pas les contourner.

## Connexions de service

Privilégier la fédération d'identité (workload identity) au secret de service principal : pas d'expiration à gérer, pas de secret à faire fuiter. Restreindre chaque connexion aux pipelines qui en ont besoin.

## Ce qu'il ne faut pas faire

- Modifier ou fermer des work items sans confirmation explicite de l'utilisateur.
- Déclencher un déploiement en production depuis un agent.
- Inventer un identifiant de work item, un nom de projet ou une URL d'organisation : demande-les.
