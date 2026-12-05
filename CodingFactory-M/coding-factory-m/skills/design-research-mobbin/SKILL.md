---
name: design-research-mobbin
description: "Constituer un rapport de références de design depuis le MCP Mobbin : requêtes, captures examinées, sélection, rapport HTML relié aux décisions. À utiliser avant de concevoir un écran."
---

# Recherche de références sur Mobbin

## Pourquoi

On ne conçoit pas un écran de zéro. Le problème qu'on traite a déjà été résolu vingt fois — parfois mal,
parfois très bien. Une heure de références évite trois jours de mauvaise idée défendue par fierté.

## Formuler les requêtes

Les outils : `mcp__Mobbin__search_screens` (écrans d'app, plateforme `web` ou `ios`),
`mcp__Mobbin__search_sections` (sections de site : pricing, hero, footer),
`mcp__Mobbin__search_flows` (parcours multi-écrans).

Une requête décrit **un seul écran, en langage naturel, avec ses éléments concrets** :

| Bonne requête | Mauvaise requête | Pourquoi |
|---|---|---|
| « settings page with left sidebar navigation and toggle rows » | « belle page de paramètres moderne » | Les mots de style ne décrivent rien de cherchable |
| « checkout page with promo code field and payment method selector » | « checkout sans étapes inutiles » | La négation n'est pas interprétable |
| « dashboard with KPI cards and a time-range filter » | « dashboard, graphiques, filtres, export » | Une liste de mots-clés déconnectés dilue la recherche |

Nommer une app filtre sur elle : « Linear issue detail screen ».
Ne jamais mettre la plateforme dans le texte — c'est un paramètre dédié.

## Combien de requêtes

**Trois à cinq**, chacune couvrant un angle différent du besoin. Pour un tableau de bord :
la vue d'ensemble, la carte de métrique, le filtre temporel, l'état vide, la version mobile.

Limiter à 5-6 résultats par requête. Chaque résultat renvoie une image qu'il faut réellement regarder :
au-delà, on survole et le rapport perd sa valeur.

## Examiner, vraiment

**Regarde chaque capture avant d'en écrire un mot.** Les métadonnées donnent le nom de l'app et une URL,
rien de plus. Un commentaire rédigé d'après le seul nom de l'app est une invention.

Pour chaque référence retenue, note **une observation actionnable** — pas une appréciation :

- ✗ « Design épuré et moderne, très réussi. »
- ✓ « Le rôle est en pastille sous le nom, et une bande de chiffres clés coiffe la grille. Transposable :
  “9 agents · 12 skills · 3 stacks” en bandeau, puis les cartes. »

Le test : **est-ce que quelqu'un peut agir à partir de cette phrase ?**

## Sélectionner

Garder ce qui résout un problème qu'on a réellement. Écarter ce qui est simplement joli. Grouper par
famille de problème, pas par app — trois écrans de documentation ensemble valent mieux que trois écrans
d'une même app.

Signaler aussi les **contre-exemples** utiles : une référence qui montre ce qu'il ne faut pas faire est
souvent la plus instructive.

## Le rapport

Fichier `docs/design/<slug>/references.html`, HTML autonome. Structure :

1. **En-tête** — le besoin, le nombre de requêtes, le nombre de références, la date.
2. **Une section par famille de problème**, avec une phrase qui dit ce que cette famille apporte.
3. **Une carte par référence** : vignette, nom de l'app, étiquette de catégorie, l'observation
   actionnable, et le lien `mobbin_url`.
4. **Table de synthèse** — la partie qui compte :

```
| Décision retenue | Application dans notre écran | Références |
|---|---|---|
| Rôle en pastille sous le nom | Badge de modèle sur chaque carte d'agent | Contra, Notion |
```

Sans cette table, le rapport est une galerie d'images. Avec elle, il devient la justification traçable
de chaque choix de la maquette.

5. **Réserves méthodologiques** — combien de requêtes, ce qui n'a pas été exploré, ce dont on n'est pas sûr.

## Vignettes

Utiliser l'`image_url` renvoyé par l'outil, avec un **repli textuel propre** si l'image ne charge pas :
ces URL peuvent expirer ou exiger une session Mobbin active. Une vignette cassée dans un rapport livré
au client fait mauvais effet ; un cadre gris portant « Aperçu — voir sur Mobbin » ne choque personne.

Le lien `mobbin_url` accompagne **toujours** la carte : c'est lui qui reste valable.

## Ce qu'il ne faut jamais faire

- Décrire une capture sans l'avoir regardée.
- Inventer un nom d'app, une URL Mobbin ou un identifiant d'écran.
- Présenter cinq références d'une même app comme un panorama du marché.
- Conclure « c'est la tendance actuelle » à partir de six écrans. Six écrans ne sont pas une tendance.
