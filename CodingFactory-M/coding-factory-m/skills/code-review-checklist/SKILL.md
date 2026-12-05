---
name: code-review-checklist
description: "Checklist de revue JavaScript et TypeScript : correction, sécurité, performance, maintenabilité, tests, classement par sévérité. À utiliser pour toute relecture de diff, de PR ou de fichiers."
---

# Checklist de revue de code

## Principe

Un constat non verifie est un faux positif en puissance. **Ouvrir le fichier, lire le contexte, confirmer** avant d'ecrire quoi que ce soit. Un rapport contenant un faux positif perd sa credibilite en entier.

Chaque constat doit fournir un **scenario concret de declenchement** : quelle entree, quel etat, quel enchainement produit le probleme. Sans scenario, le constat descend en simple remarque, avec la mention que la confirmation n'a pas pu etre faite.

## Severites

| Niveau | Definition |
|---|---|
| Bloquant | Faille de securite, perte de donnees, bug avere, secret expose |
| Majeur | Performance degradee mesurable, erreur non geree, dette couteuse a court terme |
| Mineur | Lisibilite, nommage, duplication, test manquant secondaire |
| Remarque | Suggestion sans obligation |

## Securite

- [ ] Aucun secret, cle, mot de passe, chaine de connexion en dur.
- [ ] Toute entree externe validee et bornée.
- [ ] Pas de concatenation de chaines dans une requete SQL.
- [ ] Autorisation verifiee sur chaque endpoint sensible — pas seulement l'authentification.
- [ ] Pas de reference directe a un objet sans controle de propriete (IDOR).
- [ ] Donnees personnelles absentes des logs et des messages d'erreur.
- [ ] Pas de deserialisation d'une entree non fiable vers un type arbitraire.
- [ ] Cote client : contenu HTML injecte assaini.

## Correction

- [ ] Cas limites : null, collection vide, valeur maximale, caracteres speciaux, fuseau horaire.
- [ ] Comparaisons de chaines : culture et casse explicites quand cela compte.
- [ ] Monnaie en entiers (centimes) ou via un type decimal dedie, jamais en flottant.
- [ ] Dates stockees en UTC, converties a l'affichage.
- [ ] Acces concurrent : etat partage protege, operations idempotentes la ou necessaire.
- [ ] Exceptions non avalees dans un `catch` vide.

## Asynchrone (JS/TS)

- [ ] Pas de promesse flottante : attendue, retournee, ou explicitement marquee `void`.
- [ ] Pas d'`await` sequentiel dans une boucle quand `Promise.all` convient.
- [ ] Tout rejet de promesse a un gestionnaire — aucun `unhandledRejection` possible.
- [ ] `AbortSignal` accepte et propage pour les operations annulables.

## Performance et donnees

- [ ] Pas de N+1 : `include`/`select` Prisma ou projection (`populate` maitrise sur Mongoose).
- [ ] Filtrage et pagination cote base — pas de `findMany()` non borne materialise en memoire.
- [ ] Pagination sur toute collection non bornee.
- [ ] Client de base de donnees instancie une fois et reutilise — pas de client par requete.
- [ ] Ressources liberees : connexions, streams, watchers, timers.
- [ ] Index presents sur les colonnes utilisees en filtre et en tri.

## API

- [ ] Modeles Prisma/Mongoose non exposes directement — DTO valides par schema (zod).
- [ ] Codes de statut coherents.
- [ ] Erreurs en `application/problem+json` (RFC 9457).
- [ ] Reponses conformes au contrat partage (schemas zod ou OpenAPI genere).
- [ ] Aucune rupture de contrat sur une API deja publiee — sinon versionner.

## TypeScript / front

- [ ] Pas d'`any`.
- [ ] Promesses attendues ou explicitement ignorees.
- [ ] Abonnements liberes, effets nettoyes.
- [ ] Dependances d'effet exactes.
- [ ] Etats chargement / erreur / vide presents.
- [ ] Accessibilite : semantique, labels, clavier.

## Tests

- [ ] Les regles metier ajoutees sont couvertes.
- [ ] Les tests portent sur le comportement, pas sur l'implementation.
- [ ] Aucun test dependant de l'horloge reelle, du reseau, ou de l'ordre d'execution.
- [ ] La correction d'un bug s'accompagne du test qui echouait avant.

## Dependances ajoutees

- [ ] Le paquet **existe reellement** — verifie aupres de son registre, pas de memoire
- [ ] Licence compatible avec le projet (point le plus souvent neglige sur un produit proprietaire)
- [ ] Derniere publication recente, mainteneurs multiples, adoption reelle
- [ ] Aucune vulnerabilite connue non corrigee
- [ ] Le depot ne contenait pas deja une brique equivalente

## Maintenabilite

- [ ] Nommage explicite ; pas d'abreviation obscure.
- [ ] Fonctions courtes, une responsabilite.
- [ ] Pas de duplication non justifiee — mais pas d'abstraction prematuree non plus.
- [ ] Commentaires expliquant le **pourquoi** ; aucun code mort ni commente.
- [ ] Conventions du projet respectees (`.editorconfig`, ADR) — elles priment sur les preferences personnelles.

## Proposition issue d'un modele externe

Quand la revue porte sur un dossier de `.coding-factory/proposals/`, ajouter ces controles —
les modeles generatifs echouent de facon caracteristique :

- [ ] **Chaque dependance citee existe reellement** dans `package.json`. C'est le
      mode d'echec numero un : un paquet plausible qui n'existe pas.
- [ ] Chaque methode ou propriete utilisee existe **dans la version du framework du projet**.
- [ ] Aucune URL, aucun identifiant, aucune valeur de configuration inventes.
- [ ] Le code suit les conventions du projet, pas celles du modele.
- [ ] `PROPOSAL.md` est present et indique le fournisseur, le modele et ce qui a ete corrige.
- [ ] Le perimetre correspond au `PLAN.md` — rien n'a ete ajoute en passant.
- [ ] Aucun secret ni donnee reelle n'a fuite dans le prompt consigne.

## Verdict

**GO** / **GO avec reserves** / **NO-GO**. S'il n'y a aucun bloquant, le dire clairement plutot que d'inventer un probleme pour justifier la revue.
