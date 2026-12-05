---
name: github-platform
description: "Travailler dans GitHub : Actions, environnements et approbations, rulesets, Issues et Projects, Packages, Dependabot, CodeQL, secret scanning, releases. À utiliser pour écrire un workflow ou régler la gouvernance d'un dépôt."
---

# GitHub

## Actions — workflow de référence

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }

permissions:
  contents: read          # minimum par défaut, on élargit au cas par cas

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { global-json-file: global.json }
      - run: dotnet restore
      - run: dotnet build --configuration Release --no-restore
      - run: dotnet test --configuration Release --no-build --settings tests.runsettings --logger trx
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: test-results, path: '**/*.trx' }

  deploy-staging:
    needs: build
    runs-on: ubuntu-latest
    environment: staging          # approbations portées par l'environnement
    permissions:
      id-token: write             # OIDC — pas de secret cloud stocké
      contents: read
    steps:
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
```

Points d'attention :

- `permissions` en lecture seule par défaut, élargi job par job. Le `GITHUB_TOKEN` par défaut est souvent bien plus permissif que nécessaire.
- `concurrency` évite deux déploiements simultanés sur la même référence.
- Épingler les actions tierces à un SHA de commit, pas à une étiquette mouvante : une étiquette peut être redéplacée vers du code malveillant.
- OIDC vers le cloud plutôt qu'un secret de longue durée.
- `pull_request_target` donne accès aux secrets sur du code non fiable : à éviter, sauf raison écrite et périmètre strictement limité.

## Environments

Un environnement porte ses secrets, ses variables, ses approbateurs requis, sa règle d'attente et ses branches autorisées à s'y déployer. Comme sur Azure DevOps, les protections vivent sur l'environnement — pas dans le workflow, qu'un contributeur pourrait modifier dans sa PR.

## Rulesets et protection de branche

Sur la branche par défaut : revue obligatoire, vérifications de statut obligatoires, pas de force-push, pas de suppression, et — si le contexte le justifie — commits signés obligatoires. Les rulesets se cumulent et s'appliquent par motif de branche, ce qui les rend plus lisibles que les anciennes règles de protection.

## Sécurité

| Outil | Ce qu'il couvre | Positionnement |
|---|---|---|
| Secret scanning + push protection | Secrets dans le code et à la poussée | Bloquant |
| Dependabot alerts / updates | Vulnérabilités et mises à jour de dépendances | Alerte, PR automatiques |
| CodeQL | Analyse statique de sécurité | Bloquant sur les règles de sécurité |
| Dependency review | Nouvelles dépendances vulnérables dans une PR | Bloquant sur critique et haute |

Un secret détecté est **compromis** : il se révoque, il ne se contente pas d'être retiré du code. Réécrire l'historique ne suffit pas — des copies existent déjà.

## Issues et Projects

Les Issues portent le travail, les Projects donnent les vues (tableau, feuille de route, champs personnalisés : itération, effort, statut). L'automatisation intégrée déplace les cartes selon l'état de la PR liée. Lier une PR à une Issue par `Closes #123` ferme l'Issue à la fusion.

## Releases

SemVer, étiquettes signées si possible, notes de release générées puis **relues et réécrites pour l'utilisateur final** — une liste de commits n'est pas une note de release.

## Ce qu'il ne faut pas faire

- Créer, modifier ou fermer des Issues ou des PR sans confirmation explicite de l'utilisateur.
- Pousser sur un dépôt distant sans accord.
- Inventer un nom d'organisation, de dépôt ou un numéro d'Issue : demande-les.
