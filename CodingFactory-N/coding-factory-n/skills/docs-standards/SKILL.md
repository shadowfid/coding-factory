---
name: docs-standards
description: "Standards de documentation .NET : README, démarrage, OpenAPI, commentaires XML, runbooks, changelog, vérification factuelle. À utiliser pour rédiger ou réviser toute documentation."
---

# Standards de documentation

> **Regle qui prime sur tout ce qui suit.** Tout document destine a etre lu par quelqu'un qui ne lit
> pas de code obeit aux trois regles de `doc-html` : aucun jargon, aucune phrase de plus de 20 mots,
> aucune connaissance technique supposee. Et il a un jumeau HTML.

## Regle premiere

**Ne jamais documenter un comportement non verifie dans le code.** Ouvrir le fichier, lire, confirmer. Une documentation fausse coute plus cher qu'une documentation absente : elle est crue.

Corollaires :
- Toute commande figurant dans un guide a ete executee, ou porte la mention `non verifiee dans cet environnement`.
- Aucun lien vers une page dont l'existence n'est pas certaine.
- Aucune reference bibliographique, aucun numero de version, aucun chiffre de performance sans source dans le depot.
- Ce qui n'a pas pu etre documente faute d'information est signale, pas comble par une supposition.

## README

```markdown
# <Nom du projet>
Une a trois phrases : a quoi ca sert, pour qui.

## Prerequis
Versions exactes, lues dans le depot.

## Demarrage rapide
Commandes copiables, dans l'ordre. Objectif : application lancee en moins de dix minutes.

## Structure du depot
Arborescence commentee, uniquement les dossiers qui comptent.

## Commandes utiles
| Commande | Effet |

## Configuration
| Variable | Obligatoire | Description | Valeur par defaut |

## Tests
## Deploiement
## Documentation complementaire
```

## Documentation d'API

Base sur l'OpenAPI genere, enrichie a la main de ce que le schema ne dit pas : a quoi sert l'endpoint, quand l'utiliser, exemples reels de requete et de reponse, liste des erreurs possibles et de leur signification metier, limites de debit, regles de pagination.

## Commentaires XML .NET

Sur les API publiques uniquement.

```csharp
/// <summary>
/// Cree une commande a partir du panier courant et reserve le stock.
/// </summary>
/// <remarks>
/// La reservation de stock expire au bout de 15 minutes si le paiement
/// n'est pas confirme. Voir ADR-0007.
/// </remarks>
/// <exception cref="InsufficientStockException">Stock insuffisant sur au moins une ligne.</exception>
```

Expliquer le **pourquoi**, les contrats implicites, les effets de bord, les exceptions. Ne pas paraphraser le nom de la methode.

## Runbook operationnel

Pour chaque incident previsible : symptome observable, diagnostic pas a pas, action corrective, verification que c'est resolu, escalade si ce n'est pas resolu.

## ADR et leur index

Format : skill `architecture-decision-record`. Emplacement et en-tête : `project-file-conventions`.

`docs/adr/INDEX.md` est maintenu par `doc-writer` et mis à jour à chaque ADR créé, changé de statut ou
remplacé. Sa colonne « Décision » contient la décision elle-même, pas le sujet — sinon l'index n'évite
pas d'ouvrir le fichier, et il ne sert à rien.

## Style

Present, voix active, phrases courtes. Le lecteur cherche a agir, pas a lire. Un exemple concret vaut mieux qu'un paragraphe d'explication.
