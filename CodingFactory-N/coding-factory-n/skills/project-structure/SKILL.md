---
name: project-structure
description: "Structure d'un projet en huit dossiers numérotés, dont 04-CODE qui est le dépôt : frontière dépôt / hors dépôt, nommage, dossiers de dépôt des parties prenantes. À utiliser au démarrage d'un projet ou pour savoir où ranger un fichier."
---

# Structure de dossiers d'un projet

Un projet occupe **un dossier local**, decoupe en huit dossiers numerotes. Ce dossier est
synchronise vers un espace partage (OneDrive ou equivalent), pour que les parties prenantes y
deposent des ressources. **Le plugin ne configure jamais cette synchronisation** — il se contente de
poser une structure qui la rend simple a regler.

## Les huit dossiers

```
<NomDuProjet>/
├── 00-PRESENTATION      expression de besoins, presentations, supports client
│   └── 01-DOCUMENTATION  pages HTML publiees depuis 04-CODE — fabriquees, jamais editees
├── 01-PLANIFICATION     feuilles de route, dossiers de sprint, plannings
├── 02-UX-UI             icones, wireframes, recherche, inspiration
├── 03-ARCHITECTURE      schemas exportes, fichiers de diagramme, supports techniques
├── 04-CODE              LE DEPOT — voir plus bas
├── 05-RELEASES          binaires livres, paquets, versions publiees
├── 06-RESSOURCES        illustrations, polices, logos, documents, donnees
└── 07-DEMO             videos et supports de demonstration
```

**Les huit sont crees systematiquement**, meme sur un petit projet interne. Un dossier vide coute
moins cher qu'une hesitation sur l'endroit ou ranger un fichier.

## Conventions de nommage — non negociables

- **Deux chiffres, un tiret, le titre** : `06-RESSOURCES`, jamais `6 RESSOURCES`.
- **Aucun espace**, a aucun niveau. Un chemin avec espace exige des guillemets partout : en ligne de
  commande, dans les scripts de build, dans les fichiers de configuration.
- **Aucun caractere qui a un sens pour le shell** — pas de `&`, `(`, `)`, `'`, `!`.
- **Aucun accent** dans un nom de dossier ou de fichier destine au depot.
- **Majuscules pour la coquille projet, minuscules dans le depot.** `04-CODE/` contient `src/`,
  `docs/`, `tests/`. Le contraste de casse dit d'un coup d'oeil de quel cote de la frontiere on est.
- Les sous-dossiers suivent la meme regle : `01-ICONES`, `02-WIREFRAMES`, `01-DOCUMENTATION`.

Une casse unique par niveau evite la collision silencieuse. `05-INFORMATION` et `05-INSPIRATION` se
distinguent ; `05 INformation` et `05 Inspiration` se confondent sur macOS mais pas dans git.

## `01-DOCUMENTATION`, ce qu'on publie

```
00-PRESENTATION/
└── 01-DOCUMENTATION/
    ├── index.html                    pointe vers tout ce qui est publie
    ├── adr/, ressources/, …          copies du depot, fabriquees — voir doc-html
    └── 01-GUIDE-RECETTE/
        ├── journal-des-recettes.html le point d'entree des recettes
        └── 01-RECETTES/
            └── 2026-09-28-V1-4-0/    une livraison, un dossier — voir cahier-recette
```

Deux regles de nom, a l'interieur :

- **Les copies du depot gardent leurs noms**, en minuscules : `adr/`, `ressources/`, `features/`.
  Elles sont fabriquees, pas rangees : un nom different de celui du depot casserait leurs liens.
- **Ce qui est propre a la publication suit la convention de la coquille** : `01-GUIDE-RECETTE/`,
  `01-RECETTES/`. Aucun nom de copie ne commence par deux chiffres : pas de collision possible.

**Le dossier d'une recette** : date en tete, puis la livraison, en majuscules —
`2026-09-28-V1-4-0`. Les points d'une version deviennent des tirets. Sans numero de version, un titre
court : `2026-09-28-SIX-TRAVAUX`. Dans le depot, le meme nom en minuscules.

**Les projets crees avant le 2026-09-28** publient dans `00-PRESENTATION/documentation/`. Ils le
disent dans `coding-factory.json`, cle `documentation.publier`, et les agents lisent cette cle : rien
ne casse. La migration se fait dans la seance du projet : renommer le dossier, mettre a jour la cle,
republier. Ne jamais garder les deux dossiers cote a cote.

## `04-CODE` est le depot lui-meme

Pas `04-CODE/<projet>/`. Le nom du projet est deja porte par le dossier parent, et un niveau de plus
rallonge tous les chemins affiches en build, en trace d'erreur et en import.

A l'interieur, la structure habituelle s'applique sans changement : `src/`, `docs/adr/`,
`docs/design/`, `docs/features/`, `tests/`. Voir `project-file-conventions`.

## Le dossier de travail `.coding-factory`

Les agents produisent des fichiers de travail : journaux de seance, propositions des agents
externes. Tout cela vit a **un seul endroit : `04-CODE/.coding-factory/`**. Jamais a la racine du
projet, jamais dans un autre des huit dossiers.

La raison est simple : place dans `04-CODE`, ce dossier est exclu de la synchronisation par
construction. Les journaux d'agents — qui contiennent les echanges de travail — ne partent jamais
vers l'espace partage, ou les parties prenantes les liraient.

Ce qui s'y versionne :

- `live/` — jamais. Il figure dans le `.gitignore` pose a la creation du depot.
- Le dossier `.unlazy/` — les fichiers de portes de la skill `unlazy` — vit a la racine de `04-CODE`,
  a cote de `.coding-factory/`, et ne se versionne jamais non plus : meme `.gitignore`.
- Les worktrees de chantier vivent hors du depot, dans `04-CODE-wt/`, a cote de `04-CODE` (skill
  `worktrees`). Chacun porte son propre `.unlazy/` et son propre `.coding-factory/` : ce dossier
  s'exclut de la synchronisation au meme titre que `04-CODE`.
- `proposals/` — toujours : c'est la trace de provenance des agents externes.
- Les conversions de documents livres n'y vivent pas : elles vont dans `docs/sources/`,
  avec leur suivi. Voir `resource-intake`.

## La regle de frontiere

> **Ce qui se compare ligne a ligne vit dans `04-CODE`. Ce qui se regarde vit dehors.**

| Vit dans `04-CODE` | Vit dehors |
|---|---|
| ADR, cadrages, specifications, contrats d'API | Expressions de besoins en traitement de texte |
| Code, tests, pipelines | Feuilles de route en presentation |
| Maquettes HTML — c'est du texte, ca se relit en revue | Fichiers de diagramme, exports d'image |
| Copies d'images **validees**, allegees | Illustrations d'origine, en pleine definition |
| Les pages HTML **fabriquees**, a cote de leur `.md` | Leur **copie publiee**, lisible par les parties prenantes |
| Le suivi des ressources | Binaires livres, videos de demonstration |
| Conversions Markdown des documents livres | Les documents livres eux-memes, intacts |

Cette regle repond seule a la question « ou je range ca ». Elle evite les deux derives observees :
des dizaines de megaoctets d'images sources dans `docs/`, et des fichiers bureautiques versionnes
dans le depot.

## Consequence sur la synchronisation

Le depot etant **entierement contenu dans un seul dossier**, l'exclusion de synchronisation tient en
deux lignes : `04-CODE` et `04-CODE-wt`. Rien d'autre a configurer, rien a maintenir.

Le plugin ne fait pas ce reglage. Il l'ecrit dans le fichier de demarrage, et rappelle sa
consequence : **la synchronisation ne sauvegarde pas le code**. Voir `new-project`.

## Les dossiers de depot

Les parties prenantes deposent dans plusieurs endroits, pas un seul. Aujourd'hui : `00-PRESENTATION`,
`01-PLANIFICATION`, `02-UX-UI`, `06-RESSOURCES`.

Chacun se decoupe en categories, et **la categorie n'est pas decorative : elle dit quel traitement
appliquer**. Une illustration se redimensionne, une police s'installe autrement, un contrat ne se
traite pas du tout.

```
02-UX-UI/
  01-ICONES/
  02-WIREFRAMES/
  03-RECHERCHE/
  04-INSPIRATION/

06-RESSOURCES/
  01-ILLUSTRATIONS/
  02-POLICES/
  03-LOGOS/
  04-DOCUMENTS/
  05-DONNEES/
```

Deux regles : on cree un sous-dossier des qu'une categorie depasse quelques fichiers ; ce qui n'entre
dans aucune categorie reste a la racine du dossier de depot **et se signale**.

Chaque dossier porte un `LISEZMOI.md` qui dit ce qu'il accueille. Ces fichiers sont **lus par les
parties prenantes** : langue simple, aucun vocabulaire de metier, aucune connaissance technique
supposee.

La racine du projet porte elle aussi un `LISEZMOI.md` — le seul fichier visible avant d'avoir
choisi un dossier. Il oriente : quoi deposer ou, et ou lire l'avancement. Son contenu est fixe par
`new-project`.

### Categories a transformer : `01-ORIGINE` et `02-PROPOSITIONS`

Toute categorie dont le contenu doit finir dans l'application se decoupe en deux :

```
06-RESSOURCES/01-ILLUSTRATIONS/
  01-ORIGINE/          ce que la partie prenante depose — personne d'autre n'y touche
  02-PROPOSITIONS/     ce que l'agent fabrique — il y ecrit, l'utilisateur y juge
```

Trois emplacements, trois proprietaires : `01-ORIGINE` a la partie prenante, `02-PROPOSITIONS` a
l'agent, la destination dans `04-CODE` au code. Le detail du mecanisme est dans `resource-intake`.

Les categories purement documentaires (`04-INSPIRATION`, `04-DOCUMENTS`) n'ont pas ce decoupage :
rien n'en sort pour aller dans l'application. Une conversion en Markdown peut en etre tiree vers
`docs/sources/` du depot, avec sa ligne de suivi — voir `resource-intake`.

## Ce qui se remonte toujours

- Un fichier qu'on ne sait pas ou ranger : c'est le signe qu'il manque une categorie, pas une raison
  de le poser a la racine du projet.
- Un dossier de depot cree hors de cette convention : le signaler avant de s'en servir.
- Une ressource d'origine qu'on serait tente de mettre dans `04-CODE` pour « ne pas la perdre » :
  c'est un probleme de sauvegarde, pas un probleme de rangement. Voir `new-project`.
- Un deplacement qui laisserait un fichier en exemplaire unique dans un dossier que rien ne
  sauvegarde : signaler avant de deplacer. Copier d'abord, deplacer apres confirmation de la
  deuxieme copie. Voir `new-project`.
- Un commit d'archive sans etiquette poussee et verifiee : signaler. Voir `archive-project`.
- Un `.coding-factory` trouve hors de `04-CODE` : le signaler immediatement, sans le deplacer
  soi-meme. Il vit dans la zone synchronisee, et ses journaux deviennent lisibles par les parties
  prenantes.
- De la matiere du projet decouverte dans un espace partage absent de `coding-factory.json` : la
  consigner dans `synchronisation.espacesHistoriques` a l'instant ou on la decouvre, et le
  signaler. Un projet eparpille sans que ce soit ecrit ne se retrouve que de memoire.
