---
name: doc-html
description: "Produire le jumeau HTML d'un document lu par quelqu'un qui ne lit pas de code : règles d'écriture, système de design fourni, page imposée, index racine. À utiliser chaque fois qu'un agent écrit un document durable."
---

# Documents lisibles — la version HTML

Tout document durable existe en **deux exemplaires** : le `.md` et son jumeau `.html`.

**Le `.md` fait foi.** Le HTML est une lecture, jamais une seconde source. En cas d'ecart, c'est le
`.md` qui gagne, et le HTML se refabrique.

**Tu n'ecris pas le HTML, et tu n'ecris pas de programme pour le fabriquer.** Un script livre avec
cette skill le fait : `scripts/fabriquer-page.mjs`. Ton travail est le `.md`, et une ligne dans le
manifeste du site.

## Les trois regles d'ecriture — non negociables

Elles valent pour **le `.md` comme pour le HTML**.

1. **Aucun jargon.** Si un mot de metier est indispensable, il est explique la premiere fois, en
   clair, dans la meme phrase.
2. **Aucune phrase de plus de 20 mots.** Compter, ne pas estimer. Une idee par phrase.
3. **Aucune connaissance technique supposee.** Le lecteur peut etre le porteur du projet, un client,
   un juriste. Il n'a jamais ouvert un fichier de code.

Le script compte les mots a ta place, bloc par bloc, et liste chaque phrase trop longue. Une phrase
signalee se corrige dans le `.md`, puis on refabrique.

Ces regles ne sont pas un style. Ce sont les seules qui rendent un document utile a la personne qui
decide, et cette personne n'est presque jamais celle qui code.

Un document technique garde le droit d'etre precis. Il n'a jamais le droit d'etre opaque : la section
**« Comme si j'avais 5 ans »** est obligatoire dans tout document technique, et elle obeit aux trois
regles sans aucune exception.

## Quels documents ont un jumeau

| Document | Jumeau |
|---|---|
| Decisions d'architecture (`docs/adr/*.md`) | **oui** — une page unique qui les rassemble toutes |
| Registre des decisions produit (`DECISIONS.md`) | **oui** |
| Cadrage ou brief d'une feature (`docs/features/*/scope.md`, `brief.md`) | **oui** |
| Dossier d'architecture technique | **oui** — voir `architecture-dat` |
| Notes de release, changelog | **oui** |
| Suivi des ressources (`docs/ressources/SUIVI.md`) | **oui** — publie sous `01-DOCUMENTATION/ressources/` |
| Journal des recettes (`docs/recettes/journal-des-recettes.md`) | **oui** — publie sous `01-DOCUMENTATION/01-GUIDE-RECETTE/`, voir `cahier-recette` |
| Cahier de recette (`docs/recettes/<aaaa-mm-jj-livraison>/cahier-recette.html`) | **non** — son HTML est la source ; il se publie par copie, voir `cahier-recette` |
| Plans d'implementation, rapports de revue, notes internes | non — ils s'adressent a des agents |

La regle : **un document lu par quelqu'un qui ne lit pas de code a un jumeau.** Les autres n'en ont
pas, et en fabriquer serait du bruit.

## Fabriquer : une commande

Depuis la racine du depot (`04-CODE`) :

```bash
node "<dossier de cette skill>/scripts/fabriquer-page.mjs" tout
```

Le dossier de la skill est donne en tete de ce texte quand tu la charges (« Base directory »).
Node 18 ou plus, aucune installation.

`tout` refabrique **toutes** les pages du manifeste, dans les deux arbres, puis les controle. Ce
n'est pas du zele : le rail est le meme sur toutes les pages, donc un document ajoute change chaque
page. La commande rend `0` quand tout est propre, `1` s'il reste une erreur, `2` quand elle refuse
de fabriquer.

Ce que le script fait, et que tu ne refais donc jamais a la main :

- le prologue, la langue, la feuille de style et ses polices collees dans la page ;
- le lien d'evitement, la bande de tete, le bandeau de statut, le pied ;
- le rail, avec l'entree courante et des liens **calcules dans chaque arbre** ;
- le sommaire de la page, depuis ses titres de niveau 2 et 3 ;
- l'index racine : une tuile par document, « A venir » pour une page annoncee et absente ;
- la publication : chaque page est ecrite une seconde fois dans l'arbre publie, avec ses propres liens ;
- les images : un fichier voisin est encode dans la page ;
- le controle : liens resolus contre le disque, cibles du sommaire, ressources externes, phrases de
  plus de 20 mots.

**Ne lis pas `assets/design-system.css`.** Il pese 110 Ko, dont deux polices encodees. Le script le
colle sans que tu aies a l'ouvrir.

### Le manifeste du site

Un seul fichier par projet : `docs/site.json`. S'il n'existe pas, le creer :

```bash
node "<dossier de cette skill>/scripts/fabriquer-page.mjs" modele > docs/site.json
```

```json
{
  "projet": "NomDuProjet",
  "decideur": "La personne qui decide",
  "racine": "docs",
  "publier": "../00-PRESENTATION/01-DOCUMENTATION",
  "rail": [
    { "groupe": "Vue d'ensemble", "pages": [
      { "titre": "La documentation du projet", "depot": "docs/index.html", "index": true } ] },
    { "groupe": "Architecture", "pages": [
      { "titre": "Les decisions d'architecture", "depot": "docs/adr/INDEX.html",
        "md": ["docs/adr/0001-….md", "docs/adr/0002-….md"],
        "nature": "Decisions d'architecture", "description": "Une phrase pour la tuile de l'index." } ] }
  ]
}
```

| Cle d'une page | Role |
|---|---|
| `titre`, `depot` | obligatoires : le libelle du rail, et le chemin de la page dans le depot |
| `md` | la source. Un chemin, ou une liste : plusieurs `.md` donnent une page a tuiles, un document par section |
| `publie` | la place dans l'arbre publie, quand elle ne se deduit pas de `depot`. Obligatoire hors de `racine` : le journal des modifications, le guide de recette |
| `index` | `true` pour la page d'index. Elle n'a pas de `.md` : elle se fabrique depuis le manifeste |
| `description`, `etat`, `nature`, `chapo` | texte de la tuile, badge d'etat, sur-titre, chapo |
| `corps` | un fragment HTML ecrit a la main, a la place de `md` — voir « Une page hors du commun » |
| `horsRail` | `true` pour une page listee dans l'index mais absente du rail |

Une page sans `md`, sans `corps` et sans `index` n'est pas fabriquee. Si son fichier existe — un
cahier de recette — elle entre au rail et se publie par copie. S'il n'existe pas, elle reste une
tuile « A venir » de l'index, sans lien.

**Un rail qui annonce une page absente ment ; un document absent du rail ne se trouve pas.** Une
entree par document publie, trois a cinq groupes, aucun groupe vide. Le journal des recettes est une
entree du rail ; les cahiers de recette, un par livraison, sont `horsRail`.

Le chemin de publication se lit dans `publier`, sinon dans `coding-factory.json`, cle
`documentation.publier`. S'il manque, le script s'arrete. **Demander le chemin** — ne pas le deviner.
`--sans-publication` existe pour un essai ; une page non publiee se dit dans le rapport.

### Ce que le `.md` porte

Le script lit du Markdown courant : titres, paragraphes, listes imbriquees, tableaux, blocs de code,
citations, liens, images. Cinq conventions donnent les blocs de la charte, sans quitter le `.md` :

| Dans le `.md` | Dans la page |
|---|---|
| L'en-tete YAML (`titre`, `statut`, `date`, `decideurs`, `cout-de-sortie`, `id`) | cartouche, bandeau de statut, badges |
| Un paragraphe qui commence par `**L'essentiel.**` | le bloc `essentiel` |
| Un titre « Comme si j'avais 5 ans » | tout ce qui suit, jusqu'au titre suivant, dans le bloc `eli5` |
| `:::classe` … `:::` sur leurs propres lignes | un bloc de cette classe ; `:::eli5 | Une question` lui donne un titre |
| Un lien vers un autre `.md` du site | un lien vers sa page, recalcule dans chaque arbre |

Les conteneurs s'emboitent. Les deux formes imposees de la charte s'ecrivent ainsi :

```
:::scenars
:::grille
:::scn | Une situation reelle et nommee.
Ce qui se passe, concretement.
:::
:::scn contre | Et si on avait choisi l'autre option ?
Ce que cela aurait coute.
:::
:::
:::

:::deux-cols
:::col-pos | Ce qu'on gagne
- …
:::
:::col-neg | Ce qu'on paie
- …
:::
:::
```

Les scenarios se numerotent seuls. Autres classes utiles : `bandeau`, `bandeau ok`, `arb`, et
`dchips`, dont chaque ligne devient une puce. Un bloc qui commence par `<div`, `<figure`, `<table`
ou `<svg` passe tel quel.

Un lien vers un `.md` qui n'a pas de page devient du texte dans l'arbre publie, et le controle le
signale dans le depot.

## L'organisation d'une page de decisions d'architecture

Elle est imposee. Un lecteur qui a lu une page sait lire les suivantes. Chaque ADR est un `.md` ; la
page les rassemble, avec une tuile par decision.

```
# titre             une PHRASE qui enonce la decision, pas une etiquette
:::dchips           les decisions produit qui la contraignent
**L'essentiel.**    un paragraphe, et un seul
image               une illustration, quand elle aide vraiment
## Comme si j'avais 5 ans
## Exemples & scenarios      trois cas reels, plus UN contre-exemple (:::scn contre)
## Les options pesees        ce qu'on gagne, ce qu'on paie (:::deux-cols)
## La decision, concretement
## Errata & peremption       seulement s'il y a eu un changement depuis l'acceptation
## Consequences & dette assumee
```

Deux exigences sur le fond :

- **Le contre-exemple est obligatoire.** « Et si on avait choisi l'autre option ? » Sans lui, la page
  justifie au lieu d'expliquer, et le lecteur ne peut pas juger.
- **Les errata se montrent, ils ne se cachent pas.** Ce qui a change depuis l'acceptation a sa propre
  section. Une decision qu'on corrige en silence n'est plus une decision.

## L'organisation du registre des decisions produit

Meme charte, organisation differente : le registre est **chronologique**.

Une section par date. Sous chaque date, ce qui a ete decide ce jour-la, et pourquoi. Un tableau
`# / Decision`, ou chaque ligne porte son numero `D-xx`, la decision, ce qu'elle ecarte, et sa
reference.

Regles reprises de `product-decision-record` : numerotation continue et jamais reutilisee ; seules
les decisions **rendues** y entrent — une recommandation d'agent n'est pas une decision.

## La publication — sans elle, personne ne lit ces pages

Les jumeaux sont fabriques dans `04-CODE`, a cote de leur `.md`. Mais `04-CODE` est **exclu de la
synchronisation** (voir `project-structure`). Les personnes a qui ces pages sont destinees ne le
voient donc jamais. Le script ecrit chaque page une seconde fois dans
`00-PRESENTATION/01-DOCUMENTATION/`, hors du depot : le porteur du projet ouvre `index.html` et lit tout.

- Une page publiee est **jetable**. Ne jamais la corriger sur place : la correction serait perdue a
  la fabrication suivante. On corrige le `.md`.
- Rien d'autre que des pages fabriquees n'entre dans `01-DOCUMENTATION/`.
- Les deux exemplaires d'une meme page portent des liens differents, et c'est normal : un document
  n'est pas toujours a la meme profondeur dans les deux arbres.

## Les illustrations

Une illustration bien choisie remplace trois paragraphes. Une illustration decorative les alourdit.

- Elle s'ecrit `![ce que l'image montre](fichier.png)` dans le `.md`. Le script l'encode dans la
  page, qui reste un fichier unique, deplacable et envoyable. Une adresse du reseau est refusee.
- Elle sert a montrer ce qu'un texte explique mal : un enchainement, une comparaison, une forme.
- Les illustrations sont **propres au projet**. Ne jamais reprendre celles d'un autre projet.
- Une page sans illustration vaut mieux qu'une page avec une image qui n'apprend rien.

## Une page hors du commun

Quand le Markdown et ses cinq conventions ne suffisent pas — une feuille de reponses, une planche de
revue — deux voies, dans cet ordre :

1. **Un fragment.** Ecrire le seul contenu de `<main>` dans un fichier, et le declarer par `corps`
   dans le manifeste. Le script pose tout le reste autour.
2. **La bibliotheque.** Le script s'importe : `pageHtml`, `railHtml`, `tocHtml`, `mdVersHtml`,
   `lienRelatif`, `lireFeuille`. Un petit programme qui les appelle reste dans le depot, a cote du
   document, pour que la page soit refabricable.

Dans les deux cas, lire d'abord `references/charpente-et-liens.md` : les six zones de la page, le
calcul des liens, l'accessibilite. Ne jamais reecrire la charpente, le rail ou le sommaire.

## Quand quelque chose manque — ne jamais livrer une page amputee

Le script refuse de fabriquer sans la feuille, sans ses polices, sans une source declaree, ou sans
chemin de publication. **Un refus se rapporte, il ne se contourne pas** : dire ce qui manque, ce que
cela empeche, et s'arreter la. Si Node manque sur le poste, meme consigne.

C'est arrive : une page a ete publiee sans ses deux polices, avec l'excuse ecrite dans un commentaire
du code. Personne ne l'a vu pendant cinq jours. Une page incomplete qui a l'air complete coute plus
cher qu'une page absente.

## Ce qui ne se fait jamais

- Ecrire son propre convertisseur, ou assembler une page a la main, quand le script la fabrique.
- Lire ou recopier `assets/design-system.css`, ou le modifier pour les besoins d'un projet.
- Ecrire du contenu dans le HTML qui n'existe pas dans le `.md`.
- Lier une feuille de style, une police ou une image externe.
- Laisser une phrase de plus de 20 mots dans un document destine a etre lu.
- Produire un jumeau pour un document interne aux agents.
- Rendre un travail alors que la commande ne sort pas en `0`, sans le dire.
- Corriger une page publiee au lieu de corriger son `.md`.
- Recopier le manifeste ou le rail d'un autre projet.
