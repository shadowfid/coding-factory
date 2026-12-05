---
name: cahier-recette
description: "Produire le cahier de recette HTML d'une livraison : chaque fonctionnalité et ADR livrés, un signe d'échec par scénario, inscription au journal des recettes. À utiliser par le qa-tester en fin de recette et par ship avant tout verdict."
---

# Le cahier de recette

Chaque livraison fournit un **cahier de recette**. C'est un fichier HTML unique. L'utilisateur
l'ouvre dans son navigateur, fait chaque scénario, et coche. Il n'installe rien, il ne lit pas de code.

Le cahier ne remplace pas les tests automatisés. Les tests prouvent que le code tient ses promesses.
Le cahier prouve, **aux yeux de celui qui a commandé**, que la livraison fait ce qu'il attendait.

## Qui le produit, et quand

- **Le `qa-tester`**, à la fin de sa recette. Pas avant : le cahier décrit ce qui a été vérifié.
- **Portes vertes d'abord.** Le fichier de portes de la recette (skill `unlazy`) imprime `ALL MET`
  en re-vérification. Une porte ouverte ou abandonnée : pas de cahier, la livraison n'est pas prête.
- **`ship` l'exige.** Pas de verdict de livraison sans cahier à jour, publié et inscrit au journal.

## Ce qu'il couvre — la règle de couverture

### L'inventaire, avant d'écrire le premier scénario

Deux listes, écrites d'abord, complètes :

1. **Les fonctionnalités livrées.** Une par critère d'acceptation du `project-manager`, lu dans les
   cadrages (`docs/features/*/scope.md`) de la livraison.
2. **Les ADR implémentés depuis la livraison précédente.** On les trouve de deux façons, et on garde
   l'union des deux :
   - les fichiers de `docs/adr/` créés ou modifiés depuis l'étiquette de la livraison précédente ;
   - les ADR cités par les plans d'implémentation et par les tests de conformité de la livraison.

   Un ADR accepté il y a six mois mais **mis en œuvre** dans cette livraison y entre. Un ADR écrit
   mais pas encore appliqué n'y entre pas : il n'y a rien à observer. Il se signale au rapport.

### Chaque point reçoit ses scénarios

**Un point sans scénario : le cahier n'est pas prêt.** La table de couverture, dans la section
« Point de départ », le montre d'un coup d'œil : une ligne par point, et les numéros de ses scénarios.

**Plusieurs scénarios quand un seul ne suffit pas.** C'est le cas dès que le point a :

- plusieurs critères d'acceptation ;
- un cas normal **et** un cas refusé — un droit manquant, une saisie interdite, une connexion absente ;
- plusieurs surfaces — le web et le téléphone, deux rôles d'utilisateur ;
- un effet qui dure — ce qui doit survivre à un rechargement, à une coupure de réseau.

**Un ADR se vérifie dans le produit, pas dans le document.** Le scénario montre l'effet de la
décision là où l'utilisateur peut le voir. Exemple, sur la fabrique elle-même : l'ADR 0002 (écrire
notre propre skill de code sûr) se vérifie en demandant une fonctionnalité à un agent de
développement, puis en constatant qu'il charge `secure-coding` et pose ses portes de sécurité.
Les exemples propres à la pile sont dans `references/scenarios-par-pile.md`.

### Un scénario qui ne peut pas échouer ne compte pas

C'est la même règle que pour les portes. Chaque scénario porte deux phrases, et les deux sont
obligatoires :

- **Résultat attendu.** Ce que l'on voit, mot pour mot quand c'est un texte à l'écran.
- **Signe d'échec.** Ce que l'on verrait si le point n'était pas livré, ou livré de travers.

Si on ne sait pas écrire le signe d'échec, le scénario ne vérifie rien : on le réécrit.

**La contre-épreuve**, pour chaque scénario : sur la livraison précédente, aurait-il échoué ? Quand
la version précédente tourne encore, le `qa-tester` le constate. Sinon, il le raisonne. Si la
réponse est non, le scénario ne prouve pas la livraison : il va aux préalables, ou il disparaît.

## La structure — cinq sections, dans cet ordre

| # | Section | Contenu |
|---|---|---|
| 1 | **Point de départ** | version livrée, environnement, livraison précédente, **table de couverture** |
| 2 | **Préalables** | ce qu'il faut avoir sous la main : le bon lien, le bon compte, la bonne version |
| 3 | **Un bloc par élément livré** | titré `Travail N · <ce qu'on valide>` ; un ADR : `Travail N · ADR-NNNN · <la décision appliquée>` |
| 4 | **Scénarios ajoutés** | titrés `Scénario ajouté A · …`, apparus en route, hors de tout travail |
| 5 | **Si quelque chose cloche** | quoi faire au premier écart, et à qui le dire |

S'il n'y a aucun scénario ajouté, la section 4 reste, avec une phrase qui le dit : `<section
id="ajouts">`. Une section absente ne dit pas si on l'a oubliée.

**Une page blanche à chaque livraison.** On ne reprend pas les scénarios de la livraison précédente.
Ce qui relie les recettes, c'est le journal.

## Écrire un scénario

Le gabarit en donne la forme exacte. Ce qui compte :

- **Un identifiant stable** : `s-<section>-<n>` — `s-p-1`, `s-t2-3`, `s-a-1`. Il sert de clé à la
  mémoire du navigateur : le changer décoche la case chez l'utilisateur.
- **`data-point`** sur chaque scénario d'un travail : le point de la table de couverture qu'il couvre.
- **`data-bloquant`** sur un préalable qui doit passer avant tout le reste.
- **Où**, puis les **étapes** numérotées, puis **Résultat attendu**, puis **Signe d'échec**.
- **Un scénario tient sur une page imprimée.** S'il déborde, on en fait deux.

Le cahier est lu par quelqu'un qui ne lit pas de code. Les trois règles d'écriture de `doc-html`
s'appliquent : aucun jargon, aucune phrase de plus de 20 mots, aucune connaissance technique supposée.
Seule exception : un texte à retrouver à l'écran se cite tel quel, entre guillemets.

## Le design — il ne se modifie pas

Le cahier reprend le cahier modèle du 2026-09-28. Tout est déjà dans `assets/gabarit-cahier.html`.

**Les dix-huit couleurs de la charte** — neuf rôles, en clair et en sombre :

| Rôle | Clair | Sombre |
|---|---|---|
| `--ground` (fond) | `#faf9f6` | `#15161a` |
| `--ink` (texte) | `#1e1f24` | `#ecebe7` |
| `--border` | `#e6e3db` | `#33343c` |
| `--blue` | `#1f51c4` | `#82a3ef` |
| `--coral` | `#cf4a20` | `#f08b60` |
| `--ok` | `#1d7a4f` | `#5fc492` |
| `--violet` | `#6b3fc0` | `#b49af0` |
| `--warn-soft` | `#fdf3dd` | `#35301f` |
| `--code-bg` | `#eeece6` | `#2b2c33` |

**Trois familles de caractères**, embarquées dans la page, chacune avec un repli système :
`--sans` (Public Sans), `--display` (Archivo), `--mono` (JetBrains Mono).

**Le sombre a deux voies, et les deux doivent marcher** : le réglage du système
(`prefers-color-scheme`), et le choix de l'utilisateur, qui pose `data-theme="dark"` ou
`data-theme="light"` sur `<html>` par le bouton « Thème ».

Le bloc qui porte les couleurs et les polices s'appelle l'**habillage**. Il est délimité par deux
commentaires, `HABILLAGE DU CAHIER — DEBUT` et `— FIN`. Il est **le même, au caractère près**, dans
le gabarit du cahier et dans celui du journal.

## Le comportement

- **Une case par scénario, masquée à l'œil, jamais au clavier.** La case garde la classe `sr` et
  son `aria-labelledby` vers le titre du scénario. Le rond visible n'est qu'une étiquette. On
  l'atteint à la touche Tab, on coche à la barre d'espace, et un lecteur d'écran l'annonce.
- **L'avancement est mémorisé** dans le navigateur. On ferme, on rouvre : les cases restent cochées.
  Le bouton « Tout décocher » efface tout.
- **La clé de mémoire est propre au cahier.** Elle se forme avec `data-projet` et `data-recette`,
  posés sur `<html>`. Toutes les pages ouvertes depuis le disque partagent la même mémoire : deux
  cahiers avec la même clé se cocheraient l'un l'autre.
- **Un compteur** affiche « faits / total », et se met à jour à chaque case.
- **Trois fonctions suffisent** : compter, rafraîchir l'affichage, suivre la section lue. Les numéros
  des scénarios se recalculent à l'ouverture, dans l'ordre du cahier.

## L'impression

Le cahier porte sa feuille d'impression. Sur papier :

- les ronds deviennent des cercles vides, à cocher au stylo, avec leur numéro ;
- les couleurs passent en noir et blanc lisible : aucune information ne reposait sur la couleur seule ;
- boutons, barre d'avancement et compteur disparaissent ;
- **chaque scénario tient d'un seul tenant**, jamais coupé par un saut de page.

## L'accessibilité — ce qui n'est pas négociable

- Un lien d'évitement « Aller au contenu », premier élément focusable, vers `<main id="corps">`.
- Le focus reste visible partout. Sur une case, il se voit sur son rond.
- 44 × 44 px de cible sur pointeur grossier — ronds, boutons, liens du sommaire.
- Une seule zone annoncée au lecteur d'écran à chaque case : la barre d'avancement.

Ce qui se mesure se mesure : arbre d'accessibilité, ordre de tabulation, focus, taille des cibles.
**L'écoute par un vrai lecteur d'écran reste à faire par un humain.** Ne jamais écrire qu'elle a été
faite quand elle ne l'a pas été.

## Autonome — aucune ressource externe

Le cahier s'ouvre hors ligne, en double-clic, et s'envoie par courriel.

- Les trois polices sont **dans** la page. Aucun lien vers une feuille, une police ou un script.
- Une image s'encode dans la page. Un fichier voisin ne voyage pas avec le cahier.
- Aucun appel réseau. Le cahier ne parle pas à l'application qu'il fait tester : c'est l'utilisateur
  qui ouvre l'application, dans un autre onglet.

## Où il vit — deux endroits, deux rôles

| Où | Quoi | Pourquoi |
|---|---|---|
| `04-CODE/docs/recettes/<aaaa-mm-jj-livraison>/cahier-recette.html` | la **source**, versionnée | Elle voyage avec la branche qui livre. Le relecteur voit les scénarios dans le diff, avec le code qu'ils valident. |
| `00-PRESENTATION/01-DOCUMENTATION/01-GUIDE-RECETTE/01-RECETTES/<AAAA-MM-JJ-LIVRAISON>/cahier-recette.html` | la **page publiée** | C'est là que regarde celui qui ne lit pas de code. Il ouvre, il coche. |

La page publiée est **une copie** de la source, jamais retouchée à la main. Sinon les deux
divergent, et on ne sait plus laquelle fait foi. Le cahier n'a pas de jumeau `.md` : son HTML
est la source.

### Le nom du dossier d'une recette

**Date en tête, puis la livraison** : `AAAA-MM-JJ-LIVRAISON`.

- Côté publié, en majuscules : `2026-09-28-V1-4-0`. Les points d'une version deviennent des tirets.
- Sans numéro de version, un titre court : `2026-09-28-SIX-TRAVAUX`.
- Côté dépôt, le même nom en minuscules : `2026-09-28-v1-4-0`.
- Sans accent, sans espace, sans caractère qui a un sens pour le shell.
- Deux recettes le même jour pour la même livraison : `-2`, puis `-3`.

Ce nom est aussi la valeur de `data-recette`, dans sa forme publiée.

## Le journal des recettes

Le point d'entrée unique. Il liste chaque recette, **la plus récente en haut**, avec cinq colonnes :
**date**, **livraison**, **couverture**, **résultat**, et le **lien** qui ouvre le cahier.

- **Couverture** : « 2 fonctionnalités · 2 ADR · 12 scénarios ».
- **Résultat** : « À passer » tant que l'utilisateur n'a pas rendu la recette. Puis « Validée »,
  « Validée avec réserves » ou « Refusée », suivi de la date. Un mot, jamais la couleur seule.

**Le journal est une page de documentation : il suit `doc-html`.** Son `.md` fait foi —
`04-CODE/docs/recettes/journal-des-recettes.md` — et sa page en est le jumeau. Charpente en six
zones, rail, lien d'évitement, sommaire : tout vient du gabarit de `doc-html`. Il porte **en plus**
l'habillage du cahier, pour que les deux se ressemblent.

`assets/gabarit-journal.html` a **un seul trou** : la feuille de `doc-html`, à coller avant
l'habillage. Sans elle, la page n'a ni grille ni rail : ne jamais la livrer ainsi.

La source tient en un en-tête et une table, la plus récente en haut. Le lien s'écrit pour le dépôt,
là où vit le `.md` :

```markdown
---
type: journal-recettes
titre: Journal des recettes
date: 2026-09-28
projet: <projet>
mots-cles: [recette, cahier-de-recette, livraison]
---

| Date | Livraison | Couverture | Résultat | Cahier |
|---|---|---|---|---|
| 2026-09-28 | 1.4.0 | 2 fonctionnalités · 2 ADR · 12 scénarios | À passer | [ouvrir](2026-09-28-v1-4-0/cahier-recette.html) |
```

| Où | Quoi |
|---|---|
| `04-CODE/docs/recettes/journal-des-recettes.md` | la source, qui fait foi |
| `04-CODE/docs/recettes/journal-des-recettes.html` | son jumeau, dans le dépôt |
| `00-PRESENTATION/01-DOCUMENTATION/01-GUIDE-RECETTE/journal-des-recettes.html` | la page publiée |

**L'index de la documentation pointe vers lui.** `index.html` porte une tuile « Journal des
recettes ». Le rail de chaque page porte une entrée vers le journal. Les cahiers, eux, n'entrent pas
au rail : c'est le journal qui les recense.

### Les liens se calculent dans chaque arbre

Le journal n'a pas la même place dans le dépôt et dans la documentation publiée. Ses liens diffèrent
donc d'un arbre à l'autre, et c'est normal.

| Lien | Dans le dépôt | Dans la page publiée |
|---|---|---|
| journal → un cahier | `2026-09-28-v1-4-0/cahier-recette.html` | `01-RECETTES/2026-09-28-V1-4-0/cahier-recette.html` |
| journal → l'index | `../index.html` | `../index.html` |
| journal → le journal des modifications | `../../CHANGELOG.html` | `../CHANGELOG.html` |
| index → le journal | `recettes/journal-des-recettes.html` | `01-GUIDE-RECETTE/journal-des-recettes.html` |

**La règle** : un lien est le chemin relatif du dossier de la page vers la cible, **dans l'arbre où
la page est écrite**. Un lien écrit une seule fois pour les deux arbres est mort d'un côté.

**Après publication, chaque lien se résout contre le disque, dans les deux arbres** : le rail du
journal, sa table, et la tuile de l'index.

## Publier

1. Recopier le cahier dans son dossier publié, sous le nom en majuscules.
2. Ajouter la ligne au `.md` du journal, puis refabriquer son jumeau dans le dépôt.
3. Fabriquer la page publiée du journal, liens calculés pour l'arbre publié.
4. La première fois, ajouter la tuile de l'index et l'entrée du rail : toutes les pages de la
   documentation se refabriquent, selon `doc-html`.
5. Résoudre chaque lien sur le disque, dans les deux arbres.

Le chemin de publication se lit dans `coding-factory.json`, clé `documentation.publier`. S'il manque,
demander : ne pas deviner, ne pas sauter la publication.

## Vérifier avant de rendre le cahier

Chaque point se vérifie sur le fichier, pas de mémoire :

- [ ] l'inventaire est complet : chaque fonctionnalité et chaque ADR ont leur ligne de couverture ;
- [ ] chaque ligne de couverture renvoie à au moins un scénario qui existe ;
- [ ] chaque scénario porte un résultat attendu et un signe d'échec, non vides ;
- [ ] les identifiants de scénario sont uniques ;
- [ ] `data-projet` et `data-recette` sont remplis, et aucun crochet du gabarit ne subsiste ;
- [ ] les dix-huit couleurs et les trois familles sont dans la page ;
- [ ] aucune adresse `http` dans un `src`, un `href` ou un `url(` ;
- [ ] ouvert dans un navigateur : le compteur affiche le bon total, une case cochée survit au
      rechargement, « Tout décocher » remet à zéro ;
- [ ] aperçu d'impression : aucun scénario coupé ;
- [ ] le journal et l'index sont republiés, et leurs liens résolus sur le disque dans les deux arbres.

## Ce qui ne se fait jamais

- Rendre un cahier avant que les portes de la recette soient vertes.
- Laisser un point livré sans scénario, ou un ADR mis en œuvre sans le sien.
- Écrire un scénario sans signe d'échec.
- Reprendre les scénarios de la livraison précédente.
- Lier une police, une feuille, un script ou une image externe.
- Modifier l'habillage pour un projet.
- Retoucher la page publiée au lieu de la source.
- Écrire un lien une seule fois pour les deux arbres.
- Annoncer qu'un lecteur d'écran a été écouté quand il ne l'a pas été.
