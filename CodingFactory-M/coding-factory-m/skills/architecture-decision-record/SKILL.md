---
name: architecture-decision-record
description: "Format et méthode des ADR : quand en écrire un, structure, options comparées, coût de sortie, cycle de vie. À utiliser dès qu'une décision technique structurante est prise ou remise en cause."
---

# Architecture Decision Record

## Quand ecrire un ADR

Ecrire un ADR quand la decision est **couteuse a annuler** ou **surprenante pour un nouvel arrivant**.

Oui : choix de base de donnees, strategie d'authentification, frontiere client/serveur Next, decoupage en services, format d'API, strategie de cache, choix d'un ORM, abandon d'une bibliotheque.

Non : nommage d'une variable, choix d'une methode d'extension, structure d'un dossier de tests.

## Emplacement

`docs/adr/NNNN-titre-en-kebab-case.md`, numerotation continue, jamais reutilisee.

## Format

Structure exacte : ces titres, dans cet ordre. L'index des ADR tenu par `doc-writer` et la relecture
s'y fient ; seul le contenu de chaque partie s'adapte a la decision.

```markdown
# NNNN — <Titre : la decision, pas le probleme>

- Statut : Propose | Accepte | Deprecie | Remplace par ADR-NNNN
- Date : AAAA-MM-JJ
- Decideurs : <qui>

## Contexte
Quel probleme, quelles contraintes (techniques, calendaires, competences, budget),
qu'est-ce qui a change pour qu'on doive trancher maintenant.

## Options envisagees
| Option | Avantages | Inconvenients | Cout de sortie |
|---|---|---|---|
| A | | | Faible / Moyen / Eleve |

Une seule option envisagee signifie qu'il n'y a pas eu de decision : chercher au moins une alternative credible, y compris « ne rien faire ».

## Decision
Ce qui est retenu, et **pourquoi cette option plutot que les autres**.

## Consequences
### Positives
### Negatives et dette assumee
Ce qu'on accepte de payer. Cette section vide est un signal d'alerte : toute decision a un cout.

## Reversibilite
Que faut-il faire pour revenir en arriere dans six mois, et combien cela coute.

## Verification
Comment saura-t-on que la decision etait bonne : quelle mesure, a quelle echeance.
```

## Relecture avant acceptation

Un ADR se rend au statut `Propose`. Il ne passe a `Accepte` qu'apres la relecture d'un agent qui ne
l'a pas ecrit : `doc-writer` par defaut, qui tient aussi l'index. L'auteur relit ce qu'il voulait
ecrire ; un autre lit ce qui est ecrit. La relecture verifie :

- au moins deux options credibles, chacune avec son cout de sortie ;
- des consequences negatives non vides ;
- une verification mesurable, avec son echeance ;
- aucun chiffre sans source, aucune version inventee ;
- un titre qui dit la decision.

Chaque remarque se corrige, puis l'ADR repasse en relecture, jusqu'a ce qu'il n'en reste aucune.

## Regles

- Un ADR n'est **jamais modifie** apres acceptation. On en ecrit un nouveau qui remplace le precedent, et on met a jour le statut de l'ancien. Raison : l'ADR garde ce qu'on savait au moment de decider ; le reecrire efface cette trace.
- Pas de chiffre de performance ni de benchmark sans source verifiable. En l'absence de source, formuler comme une attente a mesurer, pas comme un fait.
- Pas de numero de version invente : le lire dans le depot ou le marquer `À VÉRIFIER`. Raison : une version inventee se recopie dans le code et dans les ADR suivants, et plus personne ne sait d'ou elle vient.
- Le titre exprime la decision (« Utiliser PostgreSQL pour le stockage principal »), pas le probleme (« Choix de base de donnees »).
