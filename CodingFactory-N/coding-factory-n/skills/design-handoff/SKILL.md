---
name: design-handoff
description: "Passer une maquette au développement : document de passation, tokens, états et comportements, responsive, accessibilité, points ouverts. À utiliser une fois une direction de design retenue, avant le frontend et le mobile."
---

# Passation au développement

## Ce qui se perd sans document

Une maquette montre un instant. Le développement a besoin des **règles** : ce qui se passe quand la donnée
manque, quand le libellé est trop long, quand l'utilisateur n'a pas le droit, quand le réseau tombe.

Sans passation écrite, chaque développeur invente sa réponse — et les trois plateformes divergent.

## Le document

`docs/design/<slug>/HANDOFF.md` :

```markdown
# Passation — <écran>

## Direction retenue
Laquelle, et pourquoi. Ce qui a été écarté et pour quelle raison — cela évite de rouvrir le débat
dans six semaines.

## Tokens
| Token | Valeur | Usage |
Prêts à coller dans le projet, aux noms des conventions de la stack.

## Composants
| Composant | Existant / nouveau | Variantes | États |
Ce qui se réutilise doit être identifié comme tel : un composant recréé en double est une divergence
permanente.

## Comportements
| Élément | Action | Résultat | Cas d'erreur |

## États de vue
Chargement · erreur · vide · hors ligne (mobile) — description précise de chacun, avec le texte exact
affiché. Le texte fait partie du design.

## Responsive
| Largeur | Recomposition |

## Accessibilité
Rôles, labels, ordre de tabulation, annonces dynamiques, cibles tactiles.

## Contenu
Textes exacts, formats de date et de nombre, règles de troncature, pluriels.

## Points ouverts
Ce qui n'est pas tranché, et qui doit trancher.
```

## Règles

- **Le texte fait partie du design.** Livrer les libellés exacts, y compris les messages d'erreur. Un
  développeur qui invente un message d'erreur produit une phrase que personne n'a relue.
- **Les formats sont explicites** : date, heure, fuseau, séparateur de milliers, devise, arrondi. Ce sont
  des décisions produit, pas des détails d'implémentation.
- **La troncature se décide en design** : où couper, avec quoi, et si l'intégralité reste accessible.
- **Identifier ce qui existe déjà** dans le projet plutôt que de tout redéclarer neuf.
- **Les points ouverts sont listés**, jamais laissés implicites. Un point ouvert non écrit sera tranché
  par défaut, au hasard, par le premier développeur qui le rencontre.

## Boucle de retour

Après implémentation, comparer le rendu réel à la maquette et **signaler les écarts** — dans les deux
sens. Un écart peut révéler une contrainte technique légitime que le design ignorait : il se documente,
il ne se corrige pas nécessairement.

## Synchronisation vers un design system

Si le projet dispose d'un design system sur claude.ai/design, les composants **stabilisés** peuvent y
être poussés via `DesignSync`, un composant à la fois, jamais en remplacement massif.

Deux limites à connaître : cet outil **ne génère pas de maquettes**, il synchronise une bibliothèque
existante ; et il exige une session authentifiée, ce qui exclut les sessions Cowork en cloud. Le dire
plutôt que de laisser croire que l'étape est automatique.
