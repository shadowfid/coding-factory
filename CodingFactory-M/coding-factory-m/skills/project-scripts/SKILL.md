---
name: project-scripts
description: "Formats de gestion de projet : cadrage, user stories, critères Gherkin, backlog, plan de sprint, suivi, notes de release, changelog. À utiliser pour cadrer un besoin, préparer un sprint ou une livraison."
---

# Gestion de projet

## Cadrage d'une feature

Fichier `docs/features/<slug>/scope.md` :

```markdown
# <Titre>

## Probleme
Une phrase, du point de vue de l'utilisateur. Si elle ne tient pas en une phrase, le perimetre est trop large.

## Personas
| Persona | Besoin | Benefice attendu |

## User stories
- En tant que <persona>, je veux <action> afin de <benefice>

## Criteres d'acceptation
### US-1
Etant donne <contexte initial>
Quand <action>
Alors <resultat observable>

## Hors-perimetre
- <ce que la feature ne couvre pas>

## Priorisation (MoSCoW)
| Element | Niveau | Justification |

## Estimation
| Element | Taille (XS/S/M/L/XL) | Hypothese |

## Risques et dependances
| Risque | Impact | Mitigation |

## Questions ouvertes
- [ ] <question a trancher, avec qui doit trancher>

## Hypotheses
- HYPOTHESE A VALIDER : <ce qu'on a suppose faute d'information>
```

Regles :
- Le **hors-perimetre** est la section la plus utile : c'est elle qui evite les derives.
- Les criteres d'acceptation doivent etre **observables**. « L'interface est intuitive » n'est pas un critere ; « l'utilisateur atteint la page de paiement en trois clics maximum » en est un.
- Ne jamais combler un manque d'information par une supposition silencieuse : l'ecrire dans **Hypotheses**.
- Aucune estimation en jours ou en euros sans donnee d'entree reelle. Les tailles relatives sont volontaires.

## Backlog

```markdown
| ID | Titre | Type | Priorite | Taille | Statut | Depend de |
```

Types : `feature`, `bug`, `dette`, `infra`, `doc`.
Statuts : `a-affiner`, `pret`, `en-cours`, `en-revue`, `en-qa`, `fait`, `abandonne`.

Un element passe en `pret` seulement s'il a des criteres d'acceptation et aucune question ouverte bloquante.

## Plan de sprint

```markdown
# Sprint <n> — <dates>

## Objectif
Une phrase. Si on ne livre qu'une chose, c'est celle-la.

## Capacite
| Personne | Disponibilite | Remarques |

## Engagement
| ID | Titre | Taille | Responsable |

## Optionnel si le temps le permet
## Reporte du sprint precedent, avec la raison
## Risques identifies au demarrage
```

## Suivi

Point d'avancement : ce qui a avance, ce qui est bloque et par quoi, ce qui a change dans le perimetre, ce qui inquiete. Pas de pourcentage d'avancement invente.

## Vers Azure DevOps Boards

Quand le projet est suivi dans Azure DevOps, le `scope.md` n'est pas le livrable final : il est la source qui alimente Boards. Voir la skill `azure-devops-platform` pour la hierarchie exacte selon le processus du projet.

Le fichier reste malgre tout utile pour deux choses que Boards rend mal : le **hors-perimetre** et les **hypotheses a valider**. Ne les dissous pas dans des descriptions de work items, ils s'y perdent.

## Changelog

Format Keep a Changelog, versions SemVer, rubriques : Ajoute, Modifie, Deprecie, Supprime, Corrige, Securite.

## Notes de release

Orientees utilisateur : ce qui change **pour lui**, ce qu'il doit faire (migration, reconnexion), ce qui est corrige. Pas de liste de commits.
