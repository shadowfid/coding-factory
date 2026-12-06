---
name: product-decision-record
description: "Formaliser les décisions produit (registre D-xx) et les briefs d'arbitrage : format, numérotation, amendements, lien avec les ADR. À utiliser par le product-manager et le project-manager avant d'écrire une entrée D-xx."
---

# Registre des décisions produit (D-xx)

## Pourquoi un registre

Les décisions techniques ont leur mémoire — les ADR, leur index, leur propriétaire (l'architect).
Les décisions produit — « on assume cette dette », « une seule exception emoji », « le mobile
d'abord » — pèsent autant, et sans registre elles se dispersent dans des conversations, se
contredisent, et se re-débattent tous les deux mois. Le registre D-xx leur donne le même statut :
écrites, numérotées, datées, attribuées.

**Le décideur est toujours l'utilisateur.** Le registre ne contient que des décisions qu'il a
effectivement rendues. Une recommandation d'agent, même excellente, n'y entre pas.

## Où vit le registre

**L'existant prime, toujours.** Dans l'ordre :

1. Si le projet tient déjà ses décisions quelque part — par exemple une section « Décisions actées »
   d'un document de cadrage, table `| Dn | énoncé |` groupée par date —
   le registre, c'est là. On continue dedans, même format, même numérotation.
2. Sinon, créer `docs/product/DECISIONS.md` sur ce même modèle.

Un projet, un registre. Deux registres qui coexistent finissent par se contredire, et personne ne
sait lequel fait foi.

## Format d'une entrée

La forme courante est la ligne de table, comme l'existant :

```markdown
| D15 | **Énoncé de la décision en gras si structurante**, puis le détail en une à trois
phrases. Référence : ADR-NNNN / arbitrage du AAAA-MM-JJ *(amendée le AAAA-MM-JJ si applicable)* |
```

Règles de rédaction d'un énoncé :

- **Autoporteur** : lisible sans ouvrir le brief d'arbitrage. Le brief donne le raisonnement,
  l'entrée donne la décision.
- **La dette assumée est dans l'énoncé**, pas seulement dans le brief. « Écart W10b accepté pour
  cette version » sans mention de ce qui devra être fait plus tard est une dette invisible.
- **Ce qui a été écarté** se mentionne quand l'écarter a un coût — c'est ce qui évite de rouvrir
  le débat dans six semaines.

Pour une décision à fort coût de sortie (irréversible, ou coûteuse à défaire), une ligne ne suffit
pas : la ligne renvoie alors vers une fiche `docs/product/decisions/D-NN-<slug>.md` sur le modèle
des ADR (Contexte / Options / Décision / Conséquences et dette assumée / Conditions de réexamen).

## Numérotation

- **Continue et jamais réutilisée.** Avant d'écrire, lire le registre et prendre le max + 1.
- On ne renumérote jamais, on ne supprime jamais une entrée. Une décision qui ne tient plus est
  marquée *dépréciée* ou *remplacée par D-NN* — elle reste lisible, c'est sa fonction.

## Amendements et exceptions

- **Amender** une décision (fait nouveau, périmètre qui bouge) : l'entrée d'origine reste, annotée
  *(amendée le AAAA-MM-JJ)*, et l'amendement est soit une nouvelle entrée qui la référence, soit la
  reformulation en place avec l'annotation de date — suivre l'usage déjà en place dans le registre
  du projet (par exemple, reformulation en place avec l'annotation de date).
- **Une exception à une décision est elle-même une décision.** « D14 n'admet qu'une exception
  emoji ; en admettre une seconde » ne se glisse pas dans un coin de document : c'est une entrée
  (ou un amendement de D14), passée par un brief d'arbitrage et rendue par l'utilisateur.

## Articulation avec les ADR

Une décision produit qui contraint la technique référence l'ADR correspondant, et réciproquement —
par exemple, un D9 qui référence l'ADR-0003, et l'ADR-0003 qui cite le D9. La frontière : le D dit
**ce que le produit veut et assume**, l'ADR dit **comment le système le réalise et ce que ça
coûte**. Si l'un des deux manque, la décision est à moitié prise.

## Ce qui n'est PAS une décision produit

- Un choix technique — SGBD, auth, hébergement : c'est un ADR, propriété de l'architect.
- Une disposition mineure de revue qui ne fait que constater ou corriger un détail (chapô non
  nettoyé, formulation antérieure à une décision déjà actée) : c'est une note de suivi dans le
  cadrage, consignée par le project-manager, pas une entrée du registre.
- Une préférence d'agent, une recommandation non validée, une hypothèse : statut `Proposé` au
  mieux, jamais une entrée actée.

Le test : si la question « qui a décidé ça, et quand ? » mérite une réponse traçable dans six mois,
c'est une entrée du registre. Sinon, c'est une note.
