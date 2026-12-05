---
name: resource-intake
description: "Traiter les ressources déposées par les parties prenantes (illustrations, icônes, logos, polices) : originaux intacts, copies proposées, suivi, planche de revue. À utiliser au début d'une séance de travail, et sur demande."
---

# Traiter les ressources deposees

Les parties prenantes deposent des fichiers dans un espace partage, qui se synchronise en local.
Une partie de ces fichiers doit finir dans l'application. Cette skill decrit ce trajet.

Les emplacements et les categories sont fixes par `project-structure`.

## Trois natures de ressources, a ne pas confondre

**Terminal** — presentations, feuilles de route, videos de demonstration, inspirations. C'est consomme
tel quel. Le dossier de depot est la destination finale. **Rien a faire.**

**En transit** — illustrations, icones, logos, polices. Matiere premiere qui doit etre traitee puis
integree. C'est l'objet de cette skill.

**A lire par les agents** — document livre dont le contenu nourrit le travail : expression de
besoins, reponses aux questions, tableau, diagramme. L'original reste dans son dossier de depot,
jamais modifie, jamais deplace. Sa **conversion** en Markdown — du texte comparable ligne a ligne,
donc cote depot — vit dans `04-CODE`, sous `docs/sources/`, en minuscules-tirets sans accent.
Chaque conversion a sa ligne de suivi, comme une copie d'image.

Pour les images contenues dans un document : une copie allegee a cote de la conversion, seulement
si le texte est incomprehensible sans elle. Toute image destinee a finir dans l'application passe
par le circuit `01-ORIGINE` / `02-PROPOSITIONS` de sa categorie. Jamais de dossier d'images
integral versionne avec la conversion.

Une categorie en transit se reconnait a son decoupage `01-ORIGINE` / `02-PROPOSITIONS`.

## Le principe qui rend le traitement automatique acceptable

**L'original n'est jamais modifie, jamais deplace, jamais supprime.**

La securite ne vient pas d'une question posee avant. Elle vient de l'original intact : une copie
ratee ne coute rien, on la refait. C'est ce qui permet de traiter automatiquement, puis de soumettre,
plutot que de demander trente fois d'affilee.

Consequence a exploiter : la **mise a jour** est automatique elle aussi. Si l'original change, la
copie se refabrique sans que personne n'ait a le surveiller.

## Le trajet, en quatre temps

### 1. Ranger ce qui vient d'arriver

Les parties prenantes deposeront a la racine de la categorie, pas dans `01-ORIGINE`. C'est normal :
elles voient `06-RESSOURCES/01-ILLUSTRATIONS` et deposent la.

**Accepter les deux.** Ce qui se trouve a la racine d'une categorie en transit est deplace dans
`01-ORIGINE`, sans se plaindre et sans rien perdre. Ce deplacement est le seul mouvement autorise sur
un original.

**Filtrer d'abord ce que les outils fabriquent.** Tout ce qui arrive n'est pas une livraison.
Deux classes, deux reponses :

- **Bruit d'outil** — `_gsdata_`, `.DS_Store`, `desktop.ini`, `Icon`, verrous `~$...`, `*.tmp`,
  marqueurs de synchronisation : jamais deplace vers `01-ORIGINE`, jamais traite, jamais integre.
  Le signaler et laisser l'utilisateur decider de son sort — l'agent ne supprime rien.
- **Copie suspecte** — nom en « - Copie », nom de conflit d'un outil de synchronisation : le
  contenu est peut-etre reel, donc jamais supprimee. Mais jamais promue originale non plus : deux
  versions d'un meme fichier existent, une personne doit dire laquelle fait foi. Laisser en place,
  signaler la divergence.

Sans ce filtre, la regle « l'original n'est jamais supprime » sanctuarise des journaux d'outil pour
toujours — quatre cents journaux sedimentes dans un vrai projet en une semaine.

### 2. Fabriquer les copies

Pour chaque original nouveau, ou dont la date est plus recente que celle de sa copie :

- **Redimensionner.** Un original fait souvent plusieurs milliers de points de large — une taille
  faite pour l'impression. Un ecran de telephone en affiche de l'ordre de mille deux cents. Le reste
  est charge puis jete. Viser l'usage reel : une illustration plein ecran n'a pas les memes besoins
  qu'une icone de liste.
- **Produire les densites necessaires.** Les ecrans n'ont pas tous la meme finesse. Un original donne
  donc souvent deux ou trois copies, aux conventions de la stack detectee.
- **Renommer.** Minuscules, tirets, aucun accent, aucun espace. `Une Femme peau noire.jpg` devient
  `femme-peau-noire.jpg`.
- **Choisir le format** selon l'usage, et le dire dans la planche quand ce n'est pas evident.

Les copies sont ecrites dans `02-PROPOSITIONS`. **Jamais directement dans le depot.**

### 3. Soumettre — la planche

Une page HTML autonome, a ouvrir dans le navigateur. Un terminal n'affiche pas une image ; une liste
de noms de fichiers ne permet de juger de rien.

Une ligne par copie :

| Colonne | Contenu |
|---|---|
| A gauche | l'original, affiche |
| A droite | la copie proposee, affichee a sa taille reelle |
| Sous les deux | le poids de chacun, et les dimensions |
| Nom | celui que portera le fichier dans l'application |
| Note | ce que l'agent n'a pas pu faire, s'il y a lieu |

La planche est ecrite dans `02-PROPOSITIONS`, a cote des copies qu'elle presente. Elle est donc
visible par la partie prenante qui a livre les originaux — **c'est voulu** : elle voit ce qui a ete
fait de ses fichiers, et comprend les contraintes.

### 4. Integrer, ou refaire

**Copie validee** : elle est **deplacee** de `02-PROPOSITIONS` vers la destination dans `04-CODE`, et
le suivi est mis a jour.

**Copie refusee** : elle est effacee, puis refabriquee autrement. L'original n'ayant pas bouge, on
recommence sans risque.

Propriete a preserver : `02-PROPOSITIONS` se vide au fur et a mesure. **Un dossier vide signifie qu'il
n'y a rien a examiner.** C'est un etat lisible sans lancer aucune commande — ne pas le casser en y
laissant trainer des fichiers de travail.

## Le suivi des ressources

Un fichier unique, dans `04-CODE`, a cote des copies dont il rend compte. Une ligne par copie.

| Dans l'application | Destination | Vient de | Livree le | Copie faite le |
|---|---|---|---|---|
| `femme-peau-noire.jpg` | mobile | `06-RESSOURCES/01-ILLUSTRATIONS/01-ORIGINE/Une Femme peau noire.jpg` | 2026-08-14 | 2026-08-15 |
| `femme-peau-noire.jpg` | web | `06-RESSOURCES/01-ILLUSTRATIONS/01-ORIGINE/Une Femme peau noire.jpg` | 2026-08-14 | 2026-08-15 |

Une fois la copie redimensionnee et renommee, plus rien ne dit qu'elle vient de cet original. Le suivi
retablit ce lien, et permet exactement trois choses :

1. Savoir d'ou vient une ressource de l'application.
2. Savoir qu'une copie est **perimee** — la date de livraison est plus recente que celle de la copie.
3. Savoir quelles ressources livrees n'ont **jamais servi** — elles ne figurent pas dans le suivi.

Un original peut porter plusieurs lignes : une par densite produite, et une par destination.

Les conversions de documents livres entrent dans le meme tableau : une ligne par conversion — nom,
chemin de l'original, date de livraison, date de conversion. Meme mecanique de peremption : un
original plus recent que sa conversion rend la conversion perimee, et le constat d'ouverture le dit.

**Un projet a souvent plusieurs destinations.** Un projet avec un web et un mobile en a deux, declarees
dans `ressources.destinations`. Une meme illustration peut servir aux deux, avec des tailles
differentes. La destination est donc une propriete **de la copie**, pas du projet : c'est le suivi qui
la porte, ligne par ligne.

Quand l'usage d'une ressource n'est pas evident, **demander pour quelle destination elle est prevue**.
Ne pas la copier partout par precaution : une image inutilisee alourdit une application sans que
personne ne s'en apercoive.

**Le suivi a un jumeau lisible.** Fabrique a cote de son `.md`, publie dans
`00-PRESENTATION/01-DOCUMENTATION/ressources/`, selon les regles de `doc-html`. C'est le seul retour
que la partie prenante puisse voir : ses fichiers recus, ce qui en a ete fait, a quelle date. Sans
lui, elle ne distingue pas « vos fichiers sont integres » de « personne n'y a touche ». Le `.md`
porte aussi une section « Livres mais jamais utilises », tenue a chaque passe — le jumeau ne peut
rien afficher qui n'existe pas dans le `.md`.

### La regle qui fait tenir la boucle

**Le nom de la copie ne change jamais d'une refabrication a l'autre.** C'est ce nom qui permet a la
nouvelle copie de remplacer l'ancienne dans le depot. S'il changeait, le code continuerait d'afficher
l'image periee. Le suivi est ce qui garantit ce nom.

## Les questions posees aux parties prenantes

Quand une page publiee pose une question, la boucle doit se refermer sans que personne n'invente.

- La page porte la mention « en attente de votre reponse ».
- Le `LISEZMOI.md` de `06-RESSOURCES/04-DOCUMENTS` dit qu'une reponse se depose la, et propose un
  nom : « Reponse - <sujet> ». Sans jamais l'imposer — un fichier mal nomme est accepte comme les
  autres.
- Le constat d'ouverture rapproche les fichiers nouveaux de `04-DOCUMENTS` des questions en
  attente, et signale l'appariement.

## Ce qui se traite quand meme, mais avec une etiquette

Certains originaux arrivent dans un format qui ne convient pas a leur usage. Le cas type : un logo
livre en photographie compressee. Il ne peut pas avoir de fond transparent, et il perd en nettete des
qu'on l'agrandit. Redimensionner ne repare rien — le probleme est en amont.

**Fabriquer quand meme la copie**, au mieux de ce qui est possible. Et **le dire dans la planche** :
ce qui manque, et pourquoi. L'utilisateur decide alors s'il faut redemander le fichier a la partie
prenante, dans un format qui s'agrandit sans perdre en nettete.

Ne jamais laisser croire qu'une limite du fichier d'origine est un resultat normal.

## Qui fait quoi

| Moment | Agent | Ce qu'il fait |
|---|---|---|
| Remarquer | `orchestrator` | Constate qu'un fichier est arrive ou a change. Aucun jugement. Declenche le reste. |
| Convertir | `orchestrator` | Tire la conversion Markdown d'un document livre vers `docs/sources/`, et ecrit sa ligne de suivi. La matiere documentaire n'est pas du design. |
| Decider et fabriquer | `ux-ui-designer` | Taille, format, nom, densites. Ecrit les copies, la planche et le suivi. **C'est lui qui tient le suivi.** |
| Integrer | `frontend-developer`, `mobile-developer` | Deplace la copie validee et la branche dans le code. |

Le designer tient le suivi parce que la matiere est de la matiere de design, et parce qu'il produit
deja le document de passation aux developpeurs — le suivi en est le prolongement.

**Limite de son perimetre** : il ne reconnait que la matiere de design. Un contrat, un tableau de
donnees, un texte juridique ne sont pas pour lui. Dans ce cas il ne traite rien, il signale.

## Quand ca se declenche

- **A l'ouverture d'une seance de travail**, par l'orchestrateur : un simple constat de ce qui est
  nouveau ou modifie, sans rien fabriquer si l'utilisateur ne le demande pas.
- **Sur demande**, a tout moment.

Le constat d'ouverture ne se limite pas a ce qui est nouveau. Il enonce aussi, par dossier de depot :

- la date du depot le plus recent — « dernier depot recu le X » ;
- la disparition de marqueurs de l'outil de synchronisation vus a une seance precedente — les
  journaux `_gsdata_` de GoodSync, par exemple. Un fait observe, pas une hypothese ;
- tant que des originaux existent sans synchronisation confirmee vivante —
  `synchronisation.configuree` absente ou `false`, ou marqueurs disparus — la phrase en clair :
  « ces N originaux n'ont aucune copie connue hors de cette machine ».

Sans ces observations, le silence d'une synchronisation morte ne se distingue pas du calme d'un
depot vide. C'est ainsi qu'une synchronisation reelle est morte un 14 aout et n'a ete decouverte
qu'une semaine plus tard, par audit.

## Ce qui se remonte toujours

- Une destination de copie inconnue dans le depot : demander, ne pas deviner.
- Un original supprime alors que sa copie est en service : signaler, ne rien effacer.
- Un fichier depose qu'aucune categorie ne couvre : signaler, laisser en place.
- Des originaux presents sans synchronisation confirmee vivante : le dire a chaque seance, ne rien
  configurer.
- Une conversion plus ancienne que son document d'origine : la refabriquer, et le dire.
- Un fichier fabrique par un outil dans un dossier de depot : signaler, ne pas ranger, ne pas
  integrer.
- Une copie de conflit ou un nom en « - Copie » : alerte de divergence, jamais promue originale
  sans decision humaine.
