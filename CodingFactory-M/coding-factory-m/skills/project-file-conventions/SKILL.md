---
name: project-file-conventions
description: "Emplacement, nommage et en-tête de tous les documents durables d'un projet : ADR, DAT, cadrages, design, propositions, revues, notes de release. À utiliser dès qu'un agent crée un document destiné à durer."
---

# Convention d'emplacement et de nommage

## Pourquoi une convention unique

Un même document rangé à six endroits différents selon le projet n'est trouvable nulle part. La
convention ci-dessous a un objectif simple : **que `grep -r` sur l'ensemble de tes dépôts donne une
réponse utile**, et que le jour où tu voudras indexer ce corpus, tu aies un format homogène à indexer
plutôt que six formats à normaliser.

Elle s'applique **à l'identique dans tous les projets et tous les plugins**. Un projet qui s'en écarte
sort du corpus interrogeable.

## Arborescence

```
docs/
├── adr/
│   ├── INDEX.md                          # index maintenu, voir plus bas
│   └── NNNN-titre-en-kebab-case.md       # NNNN sur 4 chiffres, jamais réutilisé
├── architecture/
│   ├── DAT.md                            # dossier d'architecture technique, fichier maître
│   └── DAT.html                          # rendu autonome, régénéré à chaque version
├── features/
│   └── <slug>/
│       ├── scope.md                      # cadrage produit
│       ├── brief.md                      # brief depuis une spécification validée, voir spec-brief
│       ├── EXTERNAL-SPEC.md              # spécification pour les agents externes
│       └── review-YYYY-MM-DD.md          # rapport de revue daté
├── design/
│   └── <slug>/
│       ├── design-system.md              # ce qui a été récupéré, ce qui manque
│       ├── references.html               # rapport Mobbin
│       ├── direction-1.html … -3.html
│       └── HANDOFF.md
├── sources/
│   └── <slug>.md                         # conversion Markdown d'un document livré ; l'original vit hors dépôt
├── ressources/
│   └── SUIVI.md                          # suivi des ressources et des conversions, voir resource-intake
├── recettes/
│   ├── journal-des-recettes.md           # journal des recettes, fait foi ; jumeau .html, voir cahier-recette
│   └── <aaaa-mm-jj-livraison>/
│       └── cahier-recette.html           # cahier de recette de la livraison ; le HTML est la source
├── conformite/
│   ├── registre-conformite.md            # une ligne par obligation, voir legal-compliance
│   ├── registre-traitements.md           # traitements de données personnelles
│   ├── sous-traitants.md
│   └── textes/<document>.md              # brouillons des textes publics, jamais publiés sans relecture d'un juriste
├── runbooks/
│   └── <sujet>.md
└── releases/
    └── vX.Y.Z.md

.coding-factory/
└── proposals/
    └── <agent>/<slug>/                   # propositions non intégrées
```

## Règles de nommage

| Élément | Règle |
|---|---|
| Slug de feature | kebab-case, en anglais ou en français mais **une seule langue par projet** |
| Numéro d'ADR | 4 chiffres, incrémental, **jamais réutilisé** même après abandon |
| Dates | `YYYY-MM-DD`, jamais de format local |
| Versions | SemVer, préfixe `v` dans les noms de fichiers |
| Casse | Fichiers de contenu en kebab-case ; `INDEX.md`, `HANDOFF.md`, `EXTERNAL-SPEC.md`, `DAT.md` en capitales, parce que ce sont des points d'entrée |

## En-tête de métadonnées

Tout document destiné à durer commence par un bloc YAML. C'est ce qui rend le corpus exploitable par
un outil plus tard — et lisible par un humain tout de suite.

```yaml
---
type: adr | dat | scope | brief | external-spec | handoff | review | runbook | release | journal-recettes | conformite
id: 0012                    # ADR uniquement
titre: Stockage des pièces jointes en blob avec métadonnées en base
statut: propose | accepte | deprecie | remplace-par-NNNN
date: 2026-07-27
projet: coding-factory
mots-cles: [stockage, blob, pieces-jointes, cout-de-sortie-eleve]
cout-de-sortie: faible | moyen | eleve      # ADR uniquement
decideurs: [Camille Martin]
---
```

Les `mots-cles` sont la clé de la recherche. Trois règles :

- **au singulier, en kebab-case**, sans accent — pour que `grep` fonctionne sans se soucier de la casse
  ni des variantes ;
- **entre trois et sept** : moins, on ne retrouve rien ; plus, tout matche et l'index perd son pouvoir
  discriminant ;
- **ce qu'on chercherait dans six mois**, pas ce que le document contient. « stockage » et « cout-eleve »
  sont utiles ; « architecture » ne l'est pas, tous les ADR en parlent.

## Ce qui ne se range pas ici

- Le code, évidemment.
- Les artefacts jetables : brouillons, sorties intermédiaires, journaux d'exécution.
- Tout ce qui contient un secret ou une donnée personnelle. Ce corpus a vocation à être partagé,
  parcouru, et un jour peut-être indexé : ce qui y entre en ressort difficilement.

## Migration d'un projet existant

Ne pas tout renommer d'un coup — c'est du churn sans valeur immédiate. La règle pragmatique :
**tout nouveau document suit la convention ; les anciens migrent quand on les touche.** Le corpus
converge en quelques mois sans jamais bloquer personne.
