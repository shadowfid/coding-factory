---
name: hifi-production
description: "Produire des maquettes haute fidélité en HTML autonome : tokens, typographie, couleur et contraste, composants, états, données réalistes, responsive. À utiliser quand la structure d'un écran est tranchée."
---

# Haute fidélité

## Prérequis

La structure est tranchée. Si elle ne l'est pas, faire un wireframe d'abord — peaufiner des pixels sur
une organisation qui va changer est du travail perdu deux fois.

## Tokens avant composants

Toujours commencer par le système, jamais par l'écran. Un écran dessiné sans tokens produit trente
valeurs de gris et huit tailles de texte qu'aucun développeur ne saura reproduire.

```css
:root{
  /* couleur — rôles, pas noms de teinte */
  --bg:#…; --surface:#…; --ink:#…; --ink-2:#…; --ink-3:#…;
  --line:#…; --accent:#…; --accent-soft:#…;
  --ok:#…; --warn:#…; --danger:#…;

  /* espacement — échelle géométrique, pas valeurs arbitraires */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:64px;

  /* typographie — 4 à 6 tailles maximum */
  --t-xs:12px; --t-sm:13.5px; --t-md:15.5px; --t-lg:19px; --t-xl:25px; --t-2xl:39px;

  /* rayons et élévation */
  --r-sm:6px; --r-md:10px; --r-lg:15px;
  --sh:0 1px 2px rgba(0,0,0,.05), 0 8px 24px -12px rgba(0,0,0,.14);
}
```

Nommer les couleurs par **rôle** (`--ink-2`) et non par teinte (`--gris-clair`) : le jour où le thème
change, les noms restent vrais.

## Contraste — vérifié, pas supposé

| Élément | Ratio minimum |
|---|---|
| Texte courant | 4,5:1 |
| Texte ≥ 24 px ou ≥ 19 px gras | 3:1 |
| Bordures et icônes porteuses de sens | 3:1 |
| Anneau de focus contre son fond | 3:1 |

Un texte gris clair sur fond blanc est le défaut le plus fréquent des maquettes qui « font propres ».
Si le ratio n'a pas été calculé, ne pas affirmer qu'il passe : le dire.

**L'information n'est jamais portée par la seule couleur.** Un statut se lit aussi par son libellé, sa
forme ou son icône.

## États interactifs — les cinq

Chaque élément actionnable se décline en : **repos**, **survol**, **focus visible**, **actif**,
**désactivé**. Un bouton dessiné dans un seul état sera implémenté dans un seul état.

Le focus visible n'est pas négociable : il n'est pas décoratif, il est la seule façon de se repérer au
clavier.

## Les états de vue

Chargement, erreur, vide — et sur mobile, hors ligne. Montrés, pas décrits.

L'état vide mérite un vrai soin : c'est le premier écran que voit un nouvel utilisateur. Un tableau vide
avec juste « Aucune donnée » rate l'occasion d'expliquer quoi faire.

## Données

Réalistes, en volume réaliste. Une maquette de tableau avec quatre lignes ment sur la densité de
l'interface.

**Aucune donnée personnelle réelle**, aucun nom de client existant, aucun montant réel. Si le contenu
est fictif, l'écrire dans le fichier.

## Responsive

Trois largeurs : **1440**, **768**, **390**. Montrer les recompositions, pas les affirmer.

## Accessibilité

- HTML sémantique : `button` pour agir, `a` pour naviguer. Un `div` cliquable est un bug qu'on livre.
- Chaque champ a un `label` relié — un placeholder n'est pas un label, il disparaît à la saisie.
- Ordre de tabulation logique, cibles tactiles d'au moins 44 px sur mobile.
- Contenu dynamique annoncé (`aria-live`) quand il porte une information importante.
- Mouvement respectant `prefers-reduced-motion`.

## Trois directions

Chaque direction porte un **parti pris explicite** : ce qu'elle privilégie, ce qu'elle sacrifie.

Trois nuances de la même mise en page ne sont pas trois directions. Un exemple de trois vrais partis
pris pour un même contenu : documentation dense et navigable · console d'exploitation temps réel ·
vitrine éditoriale. Elles ne se comparent pas sur le goût mais sur l'usage.

## Format

Un fichier HTML autonome par direction. CSS et JS en ligne, images en `data:`, aucune dépendance externe.
Ouvrable par double-clic, partageable par simple envoi de fichier.

**Jamais de `localStorage` ni de `sessionStorage`** : ces API ne fonctionnent pas dans l'environnement
d'aperçu de Claude et font échouer la maquette. Variables JavaScript en mémoire.

## Vérification avant livraison

- [ ] Ouvert dans un navigateur, rendu contrôlé — pas seulement écrit
- [ ] Aucun débordement horizontal aux trois largeurs
- [ ] Aucune erreur JavaScript en console
- [ ] Les cinq états interactifs existent
- [ ] Les états chargement / erreur / vide existent
- [ ] Navigation clavier complète, focus visible partout
- [ ] Contrastes calculés, pas supposés
