# Charpente, liens et accessibilité — le détail

Ce fichier ne sert qu'à deux lecteurs : celui qui écrit une page **hors du script**
(`scripts/fabriquer-page.mjs`), et celui qui retouche le script, le gabarit ou la feuille. Pour un
jumeau ordinaire, le script applique déjà tout ce qui suit : ne pas le lire.

Le texte ci-dessous est celui de la skill d'avant le 2026-11-22, déplacé tel quel.

## La charpente : six zones nommees

La feuille declare une grille a **zones nommees** — `tete`, `note`, `rail`, `corps`, `somm`, `pied` —
et chaque enfant direct de `.page` declare la sienne.

```
tete    bande de tete, pleine largeur : sur-titre, titre, chapo, cartouche
note    le bandeau de statut, sur toute la largeur
rail    corps      somm        les trois colonnes
pied    pied de page, pleine largeur
```

**Consequence, et c'est tout l'interet : l'ordre des blocs dans le document n'a aucun effet sur le
rendu.** On peut permuter deux enfants directs de `.page`, la page est la meme au pixel pres.

*Pourquoi cette regle existe.* Jusqu'au 2026-09-08, cette feuille ecrivait
`grid-template-columns:minmax(0,1fr) 248px` **sans zone nommee**. Elle placait donc le **premier
enfant** dans la colonne large. Le gabarit livre avec cette meme skill ecrivait `<aside
class="nav-wrap">` **avant** `<main>`. Les deux fichiers se contredisaient, et toute page engendree
depuis eux sortait avec le menu au centre et le texte ecrase dans 248 px. Le defaut n'etait pas dans
les pages : il etait ici.

**Regle non negociable : tout nouvel enfant direct de `.page` recoit sa zone dans la feuille.** Un
enfant qu'on oublie retombe sur le filet de securite `.page > *{grid-column:1 / -1}` et prend toute
la largeur. Large et laid, jamais etroit et illisible.

**Deux largeurs, pas une.** La prose est bornee a `--l-mesure`, exprimee en caracteres et non en
pixels. Les blocs larges — tableaux, schemas, tuiles, code — s'en affranchissent et prennent toute la
colonne. Borner la colonne entiere ferait defiler chaque tableau horizontalement.

*Un piege, si quelqu'un veut retoucher cette valeur.* L'unite `ch` vaut la largeur du chiffre zero,
**pas** la largeur moyenne d'une lettre. En Quicksand, le zero fait 9,62 px quand la lettre moyenne
d'un texte francais en fait 7,56. Une colonne de `68ch` porte 86 caracteres, pas 68. La valeur
retenue, `58ch`, vient d'un comptage glyphe par glyphe sur la page rendue, pas d'un calcul. Ne pas la
« corriger » de tete.

## Le rail de navigation

Le gabarit (`assets/gabarit.html`) porte un rail. **C'est un emplacement, pas un contenu.** Ses libelles sont des exemples :
les remplacer entierement par les documents que le projet publie. Ne jamais recopier le rail d'un
autre projet.

|  | dit quoi | ou |
|---|---|---|
| **Rail** | quels documents existent, et lequel on lit | colonne de gauche |
| **Sommaire** | ce qu'il y a dans la page qu'on lit | colonne de droite |

Les confondre est l'erreur la plus frequente. Une documentation de cinq documents sans rail oblige le
lecteur a revenir a l'index entre chaque page.

**Le journal des recettes est une entree du rail. Les cahiers de recette n'en sont pas** : ils sont
un par livraison, et c'est le journal qui les recense. Voir `cahier-recette`.

**Comment on le remplit.** Une entree par document publie — ni plus, un rail qui annonce une page
absente ment ; ni moins, un document absent du rail ne se trouve pas. Deux niveaux : un titre de
groupe non cliquable, puis ses entrees. Le rail est le meme sur toutes les pages, aux liens et a
l'entree courante pres. L'entree courante porte `aria-current="page"`, et la feuille lui donne alors
trois signes : un filet vertical, un fond teinte, une graisse plus forte. Jamais la couleur seule.
Aucun `href` du rail ne commence par `#` : un ancrage appartient au sommaire.

**Les liens se calculent, ils ne se recopient pas.** Ils sont relatifs — la page s'ouvre hors ligne
et par courriel, ou un chemin absolu ne mene nulle part.

**La regle : un lien est le chemin relatif du dossier de la page vers la cible, dans l'arbre ou la
page est ecrite.** Quand la page et la cible vivent toutes deux sous la racine de la documentation,
cela revient a un prefixe qui ne depend que de la profondeur de la page :

| Profondeur de la page | Exemple | Prefixe |
|---|---|---|
| 0 | `index.html` | rien |
| 1 | `adr/INDEX.html` | `../` |
| 2 | `features/[feature]/scope.html` | `../../` |

Ce raccourci ne couvre pas tout. Une page qui vit **au-dessus** de la racine — le journal des
modifications, dans le depot — n'a pas de ligne dans cette table : ses propres liens prennent
`docs/`. Seul le calcul du chemin relatif couvre tous les cas. Un generateur le fait depuis le chemin
du fichier qu'il ecrit. Une table de chemins ecrite a la main se desynchronise ; un calcul, non.

**Ou vit chaque document, dans chaque arbre.** Le depot, c'est `04-CODE/` ; l'arbre publie,
`00-PRESENTATION/01-DOCUMENTATION/`.

| Document | Dans le depot | Dans l'arbre publie |
|---|---|---|
| Index | `docs/index.html` | `index.html` |
| Decisions d'architecture | `docs/adr/INDEX.html` | `adr/INDEX.html` |
| Dossier d'architecture | `docs/architecture/DAT.html` | `architecture/DAT.html` |
| Decisions produit | `docs/product/DECISIONS.html` | `product/DECISIONS.html` |
| Cadrage d'une feature | `docs/features/[feature]/scope.html` | `features/[feature]/scope.html` |
| Suivi des ressources | `docs/ressources/SUIVI.html` | `ressources/SUIVI.html` |
| Journal des modifications | `CHANGELOG.html` | `CHANGELOG.html` |
| Journal des recettes | `docs/recettes/journal-des-recettes.html` | `01-GUIDE-RECETTE/journal-des-recettes.html` |
| Cahier d'une recette | `docs/recettes/[aaaa-mm-jj-livraison]/cahier-recette.html` | `01-GUIDE-RECETTE/01-RECETTES/[AAAA-MM-JJ-LIVRAISON]/cahier-recette.html` |

**Le piege, et il a deja coute.** Un meme document peut ne pas etre a la meme profondeur dans l'arbre
du depot et dans l'arbre publie. Cas rencontre : le journal des modifications vit a la racine du
depot, mais a la racine de la documentation publiee. Cote depot il est donc **un niveau au-dessus**
de `docs/`, et son lien y prend un `../` de plus. Un lien relatif ecrit **une seule fois pour les
deux arbres est mort d'un cote**. Il l'etait reellement, depuis la publication, et rien ne le
mesurait : l'oracle de jumelage compare une phrase temoin, pas les liens.

Deux consequences. Les deux exemplaires d'une meme page portent des liens differents, et c'est
normal. Et **les liens du rail se verifient en les resolvant contre le disque, dans chaque arbre,
apres publication**.

*Mesure du 2026-09-28*, sur sept documents fabriques dans les deux arbres, soit 98 liens de rail.
Calcules dans chaque arbre : 98 resolus. Ecrits une fois pour l'arbre publie et recopies dans le
depot : 12 morts — chaque lien vers le journal des modifications, et tout le rail de ce journal.
Le prefixe par profondeur applique au depot : 7 morts, tout le rail du journal des modifications.

## L'accessibilite — ce qui n'est pas negociable

- **Un lien d'evitement**, `<a class="saut" href="#corps">`, premier element focusable de la page,
  avant le rail. Sa cible est l'`id` de `<main>`, et cette cible doit exister.
- **Aucune information portee par la couleur seule**, nulle part. L'entree courante du rail en porte
  trois : filet, fond, graisse.
- **Le focus reste visible**, partout. Ne jamais supprimer le contour.
- **44 x 44 px** de cible sur pointeur grossier. La feuille l'impose par une hauteur minimale, pas
  par des marges seules : mesure du 2026-09-28, avec 13 px de marge un lien du sommaire faisait
  43,55 px, et le titre replie du sommaire 34 px.
- **Le contraste du texte atteint 4,5:1**, et 3:1 pour un element purement graphique. Les liens du
  texte compris : sans regle, ils gardent le bleu du navigateur, a 1,8:1 sur le fond sombre (mesure
  du 2026-09-28). La feuille leur donne `--violet-lisible`.

*Sur ce dernier point.* Quatre couples de la charte tombaient sous le seuil en mode clair : violet
sur fond (3,45), menthe sur `ok-soft` (2,51), sorbet sur `warn-soft` (2,32), ciel sur `ciel-soft`
(2,95). La feuille porte desormais quatre jetons **ajoutes** — `--violet-lisible`, `--menthe-lisible`,
`--sorbet-lisible`, `--ciel-lisible` — qui gardent la teinte et la saturation de la couleur de marque
et n'en deplacent que la clarte. **Aucune couleur de marque n'a ete modifiee** : elles restent celles
des filets, des bordures et des aplats. Seul le texte pose dessus bascule.

Une regle en decoule : **pour du texte, prendre la variante lisible ; pour un trait ou un aplat,
garder la couleur de marque.** La feuille liste en fin de fichier les couples qui restent sous le
seuil et n'ont pas ete arbitres.

## Les pages fabriquees avant le 2026-09-08

Le gabarit et la feuille ont ete corrigees le 2026-09-08. **Une page deja publiee ne se refabrique
pas toute seule** : chaque page porte sa propre copie de la feuille, collee dans son bloc `<style>`.

**Si un projet ne fait rien.** Ses pages ne changent pas d'un pixel. Elles ne deviennent pas fausses,
et rien ne casse. Elles gardent simplement ce qu'elles avaient deja : le rail absent, le lien
d'evitement absent, le prologue absent — donc le mode de compatibilite — les quatre couples de
couleurs sous le seuil, et, sur toute page dont le sommaire etait ecrit avant le contenu, le menu
dans la colonne large et le texte ecrase dans 248 px. C'est tenable pour une page d'archive. Ce ne
l'est pas pour une page que quelqu'un doit encore lire.

**La bonne facon de rattraper : refabriquer depuis le `.md`**, avec le nouveau gabarit et la nouvelle
feuille, puis republier. C'est la voie normale, et la seule qui donne une page entiere. Le `.md` fait
foi : rien n'est perdu.

**Le piege a eviter : la migration a moitie.** Coller la nouvelle feuille dans une page dont le HTML
est reste l'ancien ne donne pas une page corrigee. Mesure sur une page reelle :

- le texte cesse d'etre ecrase — la grille nommee remet `main` au centre et le sommaire a droite ;
- mais la colonne de gauche reste **vide sur 236 px**, puisque la page n'a pas de `<nav class="rail">` ;
- et la bande de tete ne remonte pas, puisque dans l'ancien gabarit `header.doc`, le bandeau de
  statut et `footer.doc` sont ecrits **a l'interieur** de `<main>` : ils ne sont pas enfants directs
  de `.page`, donc aucune zone ne les reclame. Ils restent dans la colonne centrale, bornes a la
  mesure du texte.

Le resultat est a moitie corrige et visiblement de travers. **Si on colle la nouvelle feuille, on
reprend aussi le HTML** : prologue et langue, lien d'evitement, bloc `rail`, et sortie de
`header.doc`, du bandeau et de `footer.doc` hors de `<main>`, en enfants directs de `.page`.
