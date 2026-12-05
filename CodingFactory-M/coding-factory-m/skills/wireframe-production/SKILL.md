---
name: wireframe-production
description: "Produire des wireframes en HTML autonome : basse fidélité, hiérarchie, contenu réaliste, états chargement, erreur et vide, annotations, responsive. À utiliser quand la structure d'un écran n'est pas tranchée."
---

# Wireframes

## Ce qu'un wireframe doit trancher

La **structure** : quoi est présent, dans quel ordre d'importance, groupé comment, et ce qui se passe
quand ça se remplit ou quand ça échoue.

Ce qu'il ne doit **pas** trancher : couleurs de marque, typographie, iconographie, micro-animations.
Si une discussion sur la couleur démarre devant un wireframe, c'est que le wireframe est trop léché.

## Conventions visuelles

Un système volontairement pauvre, pour que l'attention aille à la structure :

```css
:root{
  --wf-ink:#1a1a1a; --wf-ink-2:#6b6b6b; --wf-ink-3:#9e9e9e;
  --wf-line:#d4d4d4; --wf-fill:#f0f0f0; --wf-accent:#3b3b3b;
  --wf-note:#c25e00;                     /* annotations uniquement */
}
```

- **Niveaux de gris uniquement.** Une seule couleur d'accent, réservée aux annotations.
- **Une seule police**, deux à trois tailles maximum.
- **Blocs d'image** : rectangle gris avec une diagonale, jamais une vraie photo.
- **Boutons** : rectangle bordé avec le libellé réel. Le libellé compte — « Enregistrer » et
  « Enregistrer et continuer » n'occupent pas la même place et n'engagent pas la même chose.
- **Aucune ombre, aucun dégradé, aucun arrondi marqué.**

## Contenu

**Du contenu réaliste, pas du lorem ipsum.** Un tableau de bord avec « Titre » et « Sous-titre » ne
révèle rien ; avec « Commandes en attente de validation fournisseur » on découvre immédiatement que le
libellé ne tient pas sur une ligne.

Montrer les cas qui cassent :

| Cas | Pourquoi |
|---|---|
| Libellé le plus long réellement possible | La troncature se décide en design, pas en développement |
| Liste vide | L'état vide est un écran à part entière, pas un oubli |
| Liste très longue | Pagination, virtualisation, ancrage du filtre |
| Nombre à sept chiffres | Alignement et largeur de colonne |
| Nom sur deux lignes | Hauteur de ligne de carte |

## Les trois états obligatoires

Chaque vue asynchrone se décline en **chargement**, **erreur**, **vide** — dans le wireframe, pas
« plus tard ». Trois blocs côte à côte suffisent. C'est ce qui empêche un développeur d'inventer un
message d'erreur au dernier moment.

Sur mobile, ajouter **hors ligne** : ce n'est pas une exception, c'est un mode de fonctionnement normal.

## Annotations

Numérotées, dans la marge ou sous l'écran, en couleur d'accent. Elles portent ce que le dessin ne dit pas :
comportement au clic, règle de tri, source de la donnée, condition d'affichage, cas d'erreur.

Un wireframe non annoté oblige à redemander. Une annotation par zone d'incertitude, pas une par élément.

## Responsive

Au minimum deux largeurs : **1280 px** et **390 px**. Montrer ce qui change — colonnes qui s'empilent,
navigation qui se replie, tableau qui devient liste de cartes. Ne pas se contenter d'affirmer
« s'adapte » : le montrer, ou dire explicitement que ce n'est pas encore tranché.

## Format de livraison

Un fichier HTML autonome par direction, CSS en ligne, aucune dépendance externe. En tête de fichier :
le nom de la direction, son **parti pris en une phrase**, et ce qu'elle sacrifie pour l'obtenir.

Un wireframe sans parti pris explicite ne se compare pas aux autres.
