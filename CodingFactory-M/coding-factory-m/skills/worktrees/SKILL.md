---
name: worktrees
description: "Ouvrir et clore les worktrees git d'un chantier : emplacement, nommage, puis, branche intégrée, archivage des preuves de portes (.unlazy) et retrait sur accord de l'utilisateur. À utiliser avant d'ouvrir un worktree et dès qu'une branche est fusionnée."
---

# Worktrees de chantier : ouvrir, clore

Un worktree isole un chantier. Il ne sert plus dès que sa branche est intégrée, mais personne ne le
retire tout seul. Et `git worktree remove` efface avec lui tout ce que git ignore, dont `.unlazy/`,
seule trace des portes passées. Cette skill dit où ouvrir, et comment clore sans rien perdre.

Elle s'adresse au **driver** : la séance qui pilote, ou l'orchestrateur. Un agent de développement
n'ouvre ni ne clôt un worktree de chantier.

## Réglages

Bloc `worktrees` de `coding-factory.json`. Tout est facultatif.

| Clé | Défaut | Rôle |
|---|---|---|
| `dossier` | `../<nom du dossier du dépôt>-wt` | où vivent les worktrees de chantier (`../04-CODE-wt` dans un projet à dossiers numérotés) |
| `integration` | `main` | la référence qui fait foi pour dire « c'est intégré » : une branche locale, ou distante (`origin/main`) |
| `archives` | `<dossier>/_archives-unlazy` | où vont les preuves de portes |
| `jetables` | `[]` | dossiers ignorés à jeter sans demander, en plus de la liste du script |

Les chemins relatifs partent de la racine du dépôt. Le dossier des worktrees est hors du dépôt : il
s'exclut de la synchronisation du projet, comme `04-CODE` (skill `project-structure`).

## Ouvrir

- Un worktree par chantier : `<dossier>/<chantier>`, sur une branche neuve (`feat/…`, `fix/…`,
  `docs/…`, `chore/…`) tirée de la référence d'intégration.
- Le nom du dossier est le nom court du chantier, en minuscules et tirets.
- Une copie jetable de vérification (essai d'une fusion, re-vérification en isolation) n'est pas un
  worktree de chantier. Elle va dans le dossier temporaire de la séance, en HEAD détaché, et celui
  qui l'ouvre la retire dans la même tâche.
- Le rapport qui annonce un chantier lancé cite le chemin du worktree et sa branche.

## Clore

### Quand

Dès que tu annonces qu'une branche est fusionnée, et dans tout rapport de fin de chantier ou de
livraison. Commence par l'état des lieux. Il ne modifie rien :

    node <dossier de cette skill>/scripts/clore-worktrees.mjs etat

Il classe chaque worktree du dossier :

| État | Sens | Suite |
|---|---|---|
| `INTEGRE` | sa tête est dans la référence d'intégration | à proposer |
| `INTEGRE-AUTREMENT` | squash ou reprise de commits : fusionner la branche n'apporterait plus rien | à proposer, en le disant |
| `EN-COURS` | la branche porte du travail non intégré | jamais retiré |
| `NON-PROUVE` | rien ne se démontre : la référence a modifié les mêmes lignes depuis | jamais retiré par cette règle ; l'utilisateur tranche |
| `OCCUPE` | un processus y travaille | jamais retiré |
| `VERROUILLE` | git le verrouille : il est gardé, la raison est citée | jamais retiré |
| `SALE` | des fichiers suivis modifiés ou des fichiers non suivis attendent | jamais retiré |
| `NEUF` | ouvert, aucun commit : sa tête n'a jamais bougé | rien à clore |
| `OCCUPATION-INCONNUE` | `lsof` manque ou ne répond pas : impossible de dire si on y travaille | jamais retiré ; à dire à l'utilisateur |

Le checkout principal, un worktree situé hors du dossier et celui où tu travailles ne sont jamais
candidats. Un worktree en HEAD détaché n'est `INTEGRE` que si son commit est dans la référence : il
n'a pas de branche pour garder son travail. Le script ne contacte aucun serveur : si la référence
est distante, mets-la à jour avant.

### L'accord

Rien ne se copie et rien ne se retire sans un oui de l'utilisateur **pour ces chemins-là**, dans
cette conversation, quel que soit le niveau d'autonomie. Tu lui présentes, par worktree : le chemin,
la branche, l'état, ce qui sera archivé, ce qui sera jeté, ce qui demande une décision. Un oui donné
pour une clôture ne vaut pas pour la suivante.

Un orchestrateur lancé en arrière-plan ne clôt rien : il liste les worktrees « à clore » dans son
rapport, et la séance qui pilote pose la question.

Un worktree que l'utilisateur veut garder se verrouille, avec sa raison :
`git worktree lock --reason "<raison donnée par l'utilisateur>" <chemin>`.

### Les étapes, par worktree

    node <dossier de cette skill>/scripts/clore-worktrees.mjs archiver <chemin>

Le script ne retire jamais rien. Il fait ceci, dans l'ordre, et s'arrête au premier refus :

1. **Re-contrôle** : toujours `INTEGRE` ou `INTEGRE-AUTREMENT`, libre, propre.
2. **Inventaire de ce que git ignore**, trié en trois. Les preuves : `.unlazy/`. Le jetable : `bin`,
   `obj`, `TestResults`, `node_modules`, `dist`, `.next`, `coverage`, `__pycache__`, `.DS_Store`, et la
   clé `jetables`. Le reste : `.env`, réglages locaux, `.playwright-cli/`, `.coding-factory/live/`,
   bases locales. Le reste n'est ni archivé ni jeté d'office : le script s'arrête et liste les
   chemins. Tu les montres à l'utilisateur. Selon sa réponse, tu relances avec
   `--garder <chemin>` (archivé aussi) ou `--jeter <chemin>` (il part avec le worktree).
3. **Secrets** : `gitleaks dir --no-banner --redact` sur chaque dossier à archiver. Au moindre
   signalement, ou si gitleaks manque : rien n'est copié. Tu donnes les chemins à l'utilisateur,
   jamais les valeurs.
4. **Copie** vers `<archives>/<AAAA-MM-JJ>-<nom du worktree>/`, sans `__pycache__`, les liens
   symboliques copiés comme liens. Une destination qui existe déjà est un refus, jamais un
   écrasement. Droits réservés au propriétaire.
5. **Vérification** : même liste de fichiers, mêmes empreintes. Sinon le worktree reste, et la copie
   reste sous le nom `….incomplet` : montre-la à l'utilisateur, le script ne la supprime pas.
6. **Index** : une ligne dans `<archives>/INDEX.md` — date, worktree, branche, commit de tête,
   référence d'intégration et son commit, état, nombre de fichiers.
7. Il imprime `ARCHIVE OK`, puis **la commande de retrait** :

       git worktree remove <chemin>

Un worktree sans rien à archiver saute les étapes 3 à 6 : le script imprime `RIEN A ARCHIVER` et la
commande de retrait.

Tu lances cette commande toi-même, telle quelle, une par chemin, sans boucle. Jamais `--force`,
jamais `rm -rf`. Si git ou le contrôle des permissions refuse, tu t'arrêtes et tu rapportes le
message : un refus n'est pas un obstacle à contourner. `git worktree prune` est inutile après un
retrait réussi : ne le lance pas.

### Ce que cette règle ne fait jamais

- supprimer une branche, locale ou distante ;
- retirer un worktree qui n'est ni `INTEGRE` ni `INTEGRE-AUTREMENT` ;
- vider, faire tourner ou réécrire une archive : l'état des lieux en donne le poids, l'utilisateur
  la vide quand il veut ;
- écrire qu'un accord a été donné : le rapport cite la phrase de l'utilisateur, ou dit « pas demandé ».

## Dans le rapport

Tout rapport de fin de chantier ou de livraison porte une ligne par worktree du dossier :
`archivé et retiré`, `retiré (rien à archiver)`, `gardé — <raison>`, ou
`à clore — accord à demander`.

## Le script

`scripts/clore-worktrees.mjs` (Node 18 ou plus, sans dépendance) sort en 0 quand c'est fait, en 2 sur
un refus, en 1 sur une erreur. Il n'appelle ni `git worktree remove`, ni `prune`, ni `rm`, ni
`fetch`, et n'écrit que dans le dossier d'archives. Ses essais : `node scripts/clore-worktrees.essai.mjs`
imprime `ESSAIS OK (n)` ; ils bâtissent un dépôt jetable et vérifient après chaque cas qu'aucun
worktree n'a disparu.
