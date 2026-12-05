---
name: archive-project
description: "Archiver un projet sans rien perdre : étiquette d'archive poussée et vérifiée, sort des dossiers hors dépôt, pointeurs dans coding-factory.json. À utiliser avant de vider un projet, de changer de stack ou de le fermer."
---

# Archiver un projet

Vider un projet sans archive verifiee, c'est parier que le disque ne tombera jamais. Cette skill
decrit l'ordre strict qui rend le vidage sans danger. Aucune etape ne se saute.

## Pourquoi l'ordre est strict

`04-CODE` est exclu de la synchronisation — c'est la regle de `project-structure`. Un commit
d'archive local n'existe donc que sur ce disque. Tant qu'il n'est pas pousse ET verifie, le vidage
detruit la seule copie.

C'est arrive : un projet archive par un commit jamais pousse, vers une adresse distante qui
n'existait pas. L'archive entiere ne tenait qu'a un disque.

## Les cinq etapes, dans l'ordre

### 1. Le commit d'archive

Un commit qui capture l'etat complet du depot, et dont le message nomme ce qui est transferable :
ou vit le cadrage, ou vivent les ressources, ce qui merite d'etre repris ailleurs.

### 2. L'etiquette

Poser un tag annote `archive/<AAAA-MM-JJ>-<motif>` sur ce commit. C'est l'etiquette, pas le hash,
qui sera referencee partout. Un hash brut dans un commentaire est illisible, et fragile.

### 3. Pousser, puis verifier

Pousser la branche ET l'etiquette. Puis verifier que l'etiquette repond depuis le distant, avec
`git ls-remote`. Si le distant est absent, injoignable ou inexistant, **le vidage est interdit**
tant qu'aucune copie hors machine n'existe. Ce point ne se negocie pas.

### 4. Le vidage

Seulement alors, le commit de vidage. Il CONSERVE `coding-factory.json` — ou un manifeste minimal —
qui reference l'etiquette d'archive et le lieu de la matiere restante. Jamais dans un message de
commit : un pointeur qui n'existe que dans l'historique local disparait avec lui.

### 5. Le sort du dehors

Les sept dossiers hors depot ne sont pas couverts par git. Ils sont conserves tels quels, ou verses
dans un espace d'archive nomme. Les originaux des parties prenantes ne sont jamais modifies, jamais
supprimes — la regle survit a l'archivage. Le lieu retenu est inscrit dans `coding-factory.json`.

## Ce qui se remonte toujours

- Un commit d'archive sans etiquette poussee : signaler avant de continuer.
- Un vidage demande alors que le distant ne repond pas : refuser, expliquer, et proposer de
  reparer la copie distante d'abord.
- Une matiere hors depot sans lieu d'archive consigne : demander, ne pas deviner.
