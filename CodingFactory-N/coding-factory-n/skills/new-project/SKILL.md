---
name: new-project
description: "Initialiser un projet : huit dossiers numérotés, dépôt dans 04-CODE, copie distante exigée, coding-factory.json et note de synchronisation. Trigger sur \"/new-project\", \"nouveau projet\", \"démarre un projet\", \"initialise le projet\"."
argument-hint: "<nom du projet> [--dans=<chemin>] [--stack=dotnet-blazor-maui|dotnet-angular-maui|dotnet-react-reactnative] [--sans-copie-ailleurs]"
---

# /new-project

Pose la structure d'un projet neuf, avant toute ligne de code.

## Usage

```
/coding-factory-n:new-project <nom> [--dans=<chemin>] [--stack=dotnet-blazor-maui|dotnet-angular-maui|dotnet-react-reactnative] [--sans-copie-ailleurs]
```

Sans `--dans`, demander ou creer le projet. Ne jamais le supposer.

## Deroulement

### 0. Verifier avant d'ecrire

- Si le dossier cible existe **et n'est pas vide**, s'arreter et le dire. Ne jamais ecrire par-dessus
  un projet existant. Pour ranger un projet deja commence, voir la fin de cette skill.
- **Une exception, et une seule** : un dossier qui ne contient qu'un `.git`. C'est le cas d'un projet
  archive puis vide, dont on garde l'historique. Le depot se deplace alors dans `04-CODE` — verifier
  d'abord que les chemins qu'il contient appartiennent bien au depot, et le dire avant de deplacer.
  Toute autre presence dans le dossier arrete la commande.
  Avant de readopter un depot archive, verifier qu'une etiquette `archive/` existe et repond depuis
  la copie distante — sinon proposer la procedure de `archive-project` avant tout deplacement.
- Si la stack n'est pas donnee, la demander. Ne pas deviner — voir `stack-profiles`.

### 1. Creer les huit dossiers

Conformement a `project-structure`. **Les huit sont crees**, meme si le projet parait petit.

```
<nom>/
├── 00-PRESENTATION/     01-DOCUMENTATION/  ← pages publiees, fabriquees, jamais editees a la main
├── 01-PLANIFICATION
├── 02-UX-UI/            01-ICONES  02-WIREFRAMES  03-RECHERCHE  04-INSPIRATION
├── 03-ARCHITECTURE
├── 04-CODE
├── 05-RELEASES
├── 06-RESSOURCES/       01-ILLUSTRATIONS  02-POLICES  03-LOGOS  04-DOCUMENTS  05-DONNEES
└── 07-DEMO
```

Les categories en transit — `01-ICONES`, `02-WIREFRAMES`, `01-ILLUSTRATIONS`, `02-POLICES`,
`03-LOGOS` — recoivent leurs deux sous-dossiers `01-ORIGINE` et `02-PROPOSITIONS`.

Deposer dans chaque dossier un `LISEZMOI.md` qui dit ce qu'il accueille.

**Ces fichiers sont lus par les parties prenantes**, puisque le dossier projet leur est synchronise.
Les ecrire dans une langue simple, sans vocabulaire de metier, et sans supposer de connaissance
technique. Dans les categories en transit, dire explicitement que l'original ne sera jamais modifie —
c'est ce qui met en confiance, et ce qui evite qu'on depose des copies « au cas ou ».

Dans `06-RESSOURCES/04-DOCUMENTS`, la promesse ecrite est precise : « vos fichiers ne sont jamais
modifies, jamais supprimes ». Pas « jamais transformes » : une copie de travail lisible par les
agents peut en etre tiree, l'original restant intact. Sans texte fixe, chaque agent improvise sa
promesse — et une promesse trop large finit trahie. Dire aussi qu'une reponse a une question posee
par l'equipe se depose la, sous le nom que la question propose — voir `resource-intake`.

Ajouter un `LISEZMOI.md` **a la racine du projet** — le seul fichier visible avant d'avoir choisi
un dossier. Son contenu est impose :

- un tableau « Vous avez ceci → deposez-le la » : illustrations, logos, polices, documents et
  reponses, donnees, inspirations — avec le dossier de chacun ;
- une ligne « Pour lire ou en est le projet : ouvrez `00-PRESENTATION/01-DOCUMENTATION/index.html` » ;
- une phrase disant que les autres dossiers sont tenus par l'equipe, et n'attendent aucun depot.

### 2. Creer le depot

`git init` **dans `04-CODE`**, qui est la racine du depot — pas un sous-dossier.

Y poser la structure de travail de la stack detectee, un `.gitignore` adapte, et
`docs/adr/INDEX.md` vide. Voir `project-file-conventions`.

Le `.gitignore` pose contient, en plus des motifs de la stack, la ligne `.coding-factory/live/` :
les journaux de seance ne se versionnent pas. Il contient aussi une section « artefacts
d'outils » : `_gsdata_/`, `.DS_Store`, `desktop.ini`, `Icon`, `~$*`, `*.tmp`. Defense en
profondeur : si une synchronisation mal reglee couvre un jour le depot, ses journaux n'y entreront
pas.

> Cette etape n'est pas optionnelle et ne se remet pas a plus tard. Sans elle, un fichier ecrase est
> perdu, et la seule facon de ne pas perdre devient la copie manuelle — d'ou les `v2`, `v2.1`, `v2.2`
> et les dossiers `old` qu'on retrouve dans tous les projets qui ont commence sans depot.

### 3. Exiger une copie ailleurs

**Demander l'adresse du depot distant** — Azure DevOps, GitHub, autre — et la configurer.

C'est le point le plus facile a negliger, et le plus couteux. L'expliquer une fois, clairement :

> L'historique du projet vit dans `04-CODE`, sur ce disque. Si le disque tombe, il tombe avec.
> La synchronisation vers l'espace partage **ne le sauvegarde pas** : `04-CODE` en est exclu, c'est
> precisement la regle qu'on vient de poser. Le depot distant est donc le seul exemplaire du code
> hors de cette machine.

Si l'utilisateur n'en veut pas, ou n'en a pas encore : creer le projet quand meme, inscrire
`"remote": null` dans `coding-factory.json`, et **le redire a chaque ouverture de seance** tant que
c'est vrai. `--sans-copie-ailleurs` saute la question, pas l'avertissement.

### 4. Ecrire `coding-factory.json`

A la racine de `04-CODE`. Reprendre le modele de `coding-factory.example.json`, en ajoutant :

```json
{
  "projet": { "nom": "<nom>", "racine": "<chemin du dossier projet>" },
  "ressources": {
    "depots": ["00-PRESENTATION", "01-PLANIFICATION", "02-UX-UI", "06-RESSOURCES"],
    "destinations": { "mobile": "src/App.Mobile/Resources/Images", "web": "src/App.Web/wwwroot/img" },
    "suivi": "docs/ressources/SUIVI.md"
  },
  "documentation": { "publier": "00-PRESENTATION/01-DOCUMENTATION" },
  "synchronisation": {
    "exclure": ["04-CODE", "04-CODE-wt"],
    "configuree": false,
    "espace": null,
    "espacesHistoriques": [],
    "audience": null
  }
}
```

`ressources.destinations` est un **ensemble**, pas une valeur unique : un projet qui a un web et un
mobile a deux destinations, et une meme illustration peut servir aux deux. Les chemins dependent de la
stack — `Resources/Images` en MAUI, `wwwroot` en Blazor et en ASP.NET Core, le dossier d'actifs du
projet front en Angular ou en React. **Les demander s'ils ne sont pas evidents.**

En MAUI, une image posee dans `Resources/Images` est **redimensionnee a la compilation** pour chaque
densite d'ecran. Ne pas produire les densites a la main sur cette destination : fournir une seule
source nette, et laisser la compilation faire le reste. Sur les autres destinations, les densites se
produisent normalement.

`documentation.publier` est le dossier ou les pages HTML sont recopiees apres fabrication. Il est
**hors du depot**, donc synchronise, donc lisible par les parties prenantes. Sans lui, les documents
ecrits pour elles restent invisibles. Voir `doc-html`.

`synchronisation.exclure` est **une note, pas un reglage**. Le plugin ne configure aucun outil de
synchronisation. Il ecrit ce que la personne qui la configurera doit exclure.

`configuree` dit si cette synchronisation existe reellement. Tant qu'elle vaut `false`, **le redire
a chaque ouverture de seance**, au meme titre que `remote: null` : les dossiers de depot — dont les
originaux des parties prenantes — n'ont aucune copie connue hors de cette machine. Quand
l'utilisateur confirme le reglage, inscrire `true`. La confirmation ne clot pas la surveillance :
une synchronisation confirmee peut mourir ensuite, en silence. C'est le constat d'ouverture de
`resource-intake` qui continue de l'observer.

`espace` est le nom exact de la bibliotheque partagee vers laquelle la coquille se synchronise.
Cette synchronisation est la seule copie hors machine de tout ce qui n'est pas `04-CODE` : son
adresse se consigne, comme celle du depot distant. Une adresse qui ne vit que dans le reglage d'un
outil se perd avec lui. `espacesHistoriques` recense les espaces partages ou vit encore de la
matiere du projet, au fur et a mesure qu'on les decouvre. `audience` dit en une phrase qui a acces
a l'espace cible.

Si `external.neverExternalise` contient `personal-data` ou `health-data`, demander que l'espace
cible soit une bibliotheque restreinte, et consigner ses membres dans `audience`. Audience inconnue,
ou bibliotheque largement partagee : avertir a chaque seance. Le plugin consigne et avertit. Il ne
configure rien, et ne verifie rien lui-meme.

### 4 bis. N'activer que la boite de la stack

Les deux boites de la fabrique sont souvent activees pour tout le poste. Chaque agent qui a l'outil
`Skill` recoit alors le catalogue des skills des deux boites, et la seance principale la liste de
leurs agents : environ 5 000 jetons de trop a chaque demarrage d'agent, relus a chaque tour (voir
l'audit `Document/audit-amorce-l4.md` du depot de la fabrique).

Ecrire, dans le dossier du projet **et** dans `04-CODE`, un `.claude/settings.json` qui desactive
l'autre boite :

```json
{ "enabledPlugins": { "coding-factory-m@codingfactory-m-marketplace": false } }
```

- Le reglage d'un projet l'emporte sur celui du poste. Claude Code lit le `.claude/settings.json` du
  dossier ou la seance demarre : d'ou les deux exemplaires, pour une seance ouverte sur le dossier du
  projet comme sur `04-CODE`.
- Si le fichier existe deja, **fusionner** la cle `enabledPlugins` : ne rien ecraser d'autre.
- Le reglage prend effet a la seance suivante, ou apres `/reload-plugins`.
- Ne jamais desactiver la boite du projet elle-meme.

### 5. Amorcer le suivi des ressources

Creer `docs/ressources/SUIVI.md` avec son en-tete de tableau et aucune ligne. Voir `resource-intake`.

### 6. Premier enregistrement

Un commit qui contient la structure et rien d'autre. Message : ce qui a ete pose, et l'adresse de la
copie distante — ou son absence, dite explicitement.

### 7. Rendre compte

Lister ce qui a ete cree. Nommer les trois choses qui restent a la charge de l'utilisateur :

1. configurer la synchronisation, en excluant `04-CODE` et `04-CODE-wt` (les worktrees de chantier) ;
2. creer le depot distant, s'il ne l'a pas fait ;
3. dire aux parties prenantes ou deposer leurs fichiers ;
4. confirmer l'espace partage cible — et, pour un projet sensible, verifier que l'acces y est
   restreint aux personnes nommees dans `audience`.

Puis indiquer la suite : `/coding-factory-n:new-feature` pour le premier lot fonctionnel.

## Ce que cette commande ne fait jamais

- Ecrire dans un dossier deja occupe.
- Configurer un outil de synchronisation, ou toucher a un espace partage distant.
- Creer un depot distant sans accord explicite sur l'hebergeur et le nom.
- Pousser quoi que ce soit vers un depot distant.
- Deviner la stack, la destination des ressources, ou l'emplacement du projet.

## Ranger un projet deja commence

Cette commande ne s'applique pas a un projet existant : le risque d'ecraser du travail est reel, et
chaque projet a deja des habitudes.

La demarche est alors manuelle et se valide etape par etape avec l'utilisateur : verifier d'abord que
le depot existe et qu'il a une copie ailleurs, puis creer les huit dossiers autour du code existant,
puis deplacer les ressources hors du depot **par categorie et une categorie a la fois**, en
enregistrant chaque deplacement.

Deux prealables avant tout deplacement :

1. **Source dans le nuage : faire descendre avant de copier.** Un fichier jamais telecharge occupe
   zero octet sur le disque, alors que sa taille affichee parait normale. Il se copie comme du
   vide, sans erreur. Forcer le telechargement complet de la categorie, puis comparer nombre de
   fichiers et total d'octets entre source et destination. Un fichier absent, vide ou plus petit a
   l'arrivee est une perte a signaler — jamais une copie reussie.
2. **Copier d'abord, deplacer ensuite.** La copie distante du depot ne protege que ce que git suit :
   un fichier inconnu de git est en exemplaire unique. Tant que la coquille n'a pas de
   synchronisation constatee vivante, ou de copie datee et consignee, ces fichiers se COPIENT vers
   leur destination — l'exemplaire d'origine reste en place. Le deplacement, c'est-a-dire la
   suppression de l'origine, n'intervient qu'apres confirmation que la deuxieme copie existe.
   La suppression d'un ancien espace revient a l'utilisateur, jamais a l'agent.

**L'etat final est celui d'un projet neuf.** Le rangement n'est termine que lorsque plus rien ne
distingue le projet d'un projet cree par cette commande. Verifier point par point :

- les huit dossiers portent chacun leur `LISEZMOI.md`, et la racine du projet porte le sien
  (etape 1) ;
- `coding-factory.json` contient toutes les cles du modele de l'etape 4 — sans elles,
  `resource-intake` et `doc-html` ne peuvent pas tourner ;
- `docs/ressources/SUIVI.md` existe avec son en-tete (etape 5) ;
- `00-PRESENTATION/01-DOCUMENTATION/` existe, et chaque jumeau HTML deja present dans le depot y est
  publie, index compris, en copie integrale. Les jumeaux fabriques avant le rangement n'echappent
  pas a la regle de `doc-html` : un jumeau non publie est interdit. Un ancien
  `00-PRESENTATION/documentation/` se renomme en `01-DOCUMENTATION/`, et `documentation.publier`
  suit — jamais les deux dossiers cote a cote ;
- le compte rendu de l'etape 7 est fait.

**Le cote parties prenantes.** Un projet deja commence a deja des espaces partages, et des gens qui
y deposent. Ranger le disque sans s'en occuper casse leur canal sans les prevenir :

- inventorier avec l'utilisateur les espaces ou le projet a vecu, et les consigner dans
  `synchronisation.espacesHistoriques` ;
- en designer UN comme cible, consigne dans `synchronisation.espace` ;
- rediger pour chaque ancien espace une note de demenagement en langue simple — « ce dossier a
  demenage, deposez desormais ici » — que **l'utilisateur depose lui-meme** : le plugin n'ecrit
  jamais dans un espace partage distant ;
- lui demander de retirer des noms d'anciens espaces ce qui les fait passer pour actifs, comme
  « CURRENT » ;
- tant que l'ancien espace n'est pas declare ferme, le constat d'ouverture de seance signale ce
  qui y apparait — lecture des noms seulement, sans forcer le telechargement.
