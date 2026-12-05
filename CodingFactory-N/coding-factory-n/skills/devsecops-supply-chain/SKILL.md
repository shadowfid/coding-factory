---
name: devsecops-supply-chain
description: "Sécuriser la chaîne de livraison : SAST, SCA, secrets, images de conteneur, SBOM, signature, seuils de blocage, identités de pipeline. À utiliser pour intégrer la sécurité dans une CI/CD ou auditer une chaîne."
---

# Sécurité de la chaîne de livraison

## Principe

Chaque contrôle doit avoir **un seuil décidé à l'avance** et **un propriétaire**. Un scanner qui produit 400 alertes que personne ne traite est pire que pas de scanner : il donne l'illusion de la couverture tout en épuisant l'attention de l'équipe.

Avant d'ajouter un contrôle, réponds à trois questions : qu'est-ce qu'il bloque, qui traite les alertes, et que fait-on quand il bloque une livraison urgente.

## Les six contrôles, par ordre de rentabilité

| # | Contrôle | Ce qu'il attrape | Seuil recommandé |
|---|---|---|---|
| 1 | Détection de secrets | Clés, mots de passe, jetons commités | **Bloquant**, sur le diff et à la poussée |
| 2 | Analyse de dépendances (SCA) | Vulnérabilités connues des paquets | Bloquant sur critique et haute |
| 3 | SAST | Injections, désérialisation, crypto faible | Bloquant sur les règles de sécurité |
| 4 | Analyse d'image de conteneur | CVE de l'image de base et des couches | Bloquant avant publication au registre |
| 5 | SBOM | Inventaire de ce qui est réellement livré | Généré à chaque release, archivé |
| 6 | Signature d'artefact | Provenance vérifiable | Recommandé dès qu'on distribue |

Le premier est de loin le plus rentable. Commence par là si tout est à faire.

## Secrets

Un secret détecté est un secret **compromis**. La séquence est toujours :

1. Révoquer immédiatement le secret chez son émetteur.
2. En émettre un nouveau, dans le coffre-fort.
3. Puis seulement retirer le secret du code.

Réécrire l'historique git ne suffit pas : des clones, des caches de CI et des forks en conservent des copies. **Ne rassure jamais quelqu'un en lui disant qu'un secret retiré de l'historique est redevenu sûr.**

Prévention : détection à la poussée côté plateforme, plus un contrôle local (hook pre-commit) pour éviter l'aller-retour.

## Dépendances

- Verrouiller les versions (`packages.lock.json`, `package-lock.json`) et committer le fichier de verrouillage.
- Mises à jour automatisées, groupées, avec la CI comme filet.
- Distinguer une vulnérabilité **exploitable dans le contexte du projet** d'une vulnérabilité théorique. Un CVE critique dans un paquet utilisé uniquement au build ne présente pas le même risque qu'en production — mais l'écart doit être documenté, pas décidé en silence.
- Vérifier les licences en même temps : une licence copyleft dans un produit propriétaire est un problème juridique qui se découvre toujours trop tard.

## Identité des pipelines

**Jamais de secret de longue durée pour accéder au cloud.** Identité fédérée (OIDC / workload identity), portée au strict nécessaire :

- Une identité par environnement, pas une identité unique pour tout.
- Droits minimaux : le pipeline de dev n'a aucun accès à la production.
- Restreindre la connexion de service aux dépôts et pipelines qui en ont besoin.

## Portes et exceptions

Une porte sans procédure d'exception sera contournée — par une désactivation temporaire qui deviendra permanente. Prévois donc explicitement : qui peut accorder une dérogation, pour combien de temps, et où c'est tracé.

## Ce qu'il faut refuser d'écrire

- Un contrôle purement décoratif, qui journalise sans jamais bloquer et sans propriétaire.
- Un `continue-on-error` sur une porte de sécurité.
- Une désactivation de contrôle sans date de fin ni justification écrite.

## Vérification

Ne rapporte jamais un résultat d'analyse que tu n'as pas lu. Si le scanner n'a pas tourné dans cet environnement, écris-le : `analyse non exécutée ici`. Un rapport de sécurité inventé est plus dangereux qu'une absence de rapport.
