---
name: console
description: "Ouvrir la console de supervision en temps réel : agents qui démarrent, fichiers écrits, portes qui passent ou échouent. Trigger sur \"/console\", \"ouvre la console\", \"je veux voir les agents travailler\"."
argument-hint: "[--projet=/chemin] [--port=4319]"
---

# /console

Supervision en direct d'une session Coding Factory.

## Ce que ça montre

Les événements réellement émis par la session : quel agent démarre, quel outil il utilise, quels
fichiers il écrit, quand il termine et avec quel résumé. **Ce n'est pas la démonstration** — le mode
Démo de la même page rejoue des scénarios fictifs, le mode Live affiche ce qui se passe vraiment.

## Comment ça marche

```
hooks du plugin  →  .coding-factory/live/events.jsonl  →  server.py  →  SSE  →  console
```

Les hooks écrivent dans un fichier, le serveur suit ce fichier et le diffuse. Ce découplage a une
conséquence utile : **les événements sont enregistrés même quand la console n'est pas ouverte**. Tu
peux lancer un pipeline, ouvrir la console après coup, et l'historique est rejoué.

## Démarrer

```bash
cd "$CLAUDE_PLUGIN_ROOT/console"
python3 server.py --project /chemin/vers/ton/projet
```

Puis ouvrir **http://127.0.0.1:4319** et cliquer sur **● Live**.

Bibliothèque standard Python uniquement, rien à installer. Le serveur n'écoute que sur `127.0.0.1` :
la console n'est pas exposée au réseau.

## Prérequis

- Le plugin doit être **chargé dans la session que tu veux observer** — sans lui, aucun hook, donc
  aucun événement.
- La page doit être **servie par le serveur**. Ouverte directement depuis le disque en `file://`, le
  navigateur interdit l'ouverture du flux : la console te l'explique au lieu de rester vide.

## Événements collectés

| Événement | Ce qu'on en tire |
|---|---|
| `SessionStart`, `SessionEnd` | Bornes de la session ; à `SessionStart`, l'alerte si la skill `unlazy` manque, ou si son chemin garde un `~` sous Windows (voir plus bas) |
| `UserPromptSubmit` | Le prompt affiché dans la barre |
| `SubagentStart` | Le nœud de l'agent s'allume |
| `SubagentStop` | Le nœud passe en terminé, avec le résumé de l'agent |
| `PreToolUse` sur `Agent` | Le dispatch vers un sous-agent |
| `PostToolUse` sur `Write` / `Edit` | Les fichiers touchés |
| `Stop` | Fin du tour |
| `PostToolUse` sur `Bash`, **seulement** pour les commandes de la skill `unlazy` (`gate-check.mjs`, `gate-lint.mjs`, `dispatch-check.mjs`, `lots-check.mjs`) | Un événement `Gate` : chaque porte qui passe (vert) ou échoue (rouge), et le résumé (`ALL MET`, `UNMET`, `HANDOFF REQUIRED`, revendication, lint) |

Les autres outils ne sont pas collectés : un hook par appel d'outil produirait un flux illisible et
ralentirait la session pour rien. L'outil `Bash` est écouté, mais le collecteur ne garde que les
appels à la skill `unlazy` : un `Bash` ordinaire ne produit aucune ligne.

## Les portes en direct

Quand un agent exécute ses portes (skill `unlazy`), la console affiche une ligne `PORTES` par
appel — mode (`reverify`, `status`, `approve`, `lint`, `claim`…), scope, fichier, résumé — puis une
sous-ligne par porte : `✔ leaf-1:G1 — titre` en vert, `✖` en rouge. Le compteur de portes vertes et
rouges apparaît dans l'état de connexion, et le flux de l'agent garde une entrée « porte verte » ou
« porte rouge ». On voit ainsi les agents finir **et** les preuves tomber — ou ne pas tomber.

Ce qui est journalisé : l'identifiant de la porte, son titre tronqué, le verdict. Jamais la sortie
de la commande.

## L'alerte à l'ouverture de séance

À `SessionStart`, le collecteur fait une chose de plus : il vérifie que la skill `unlazy` est bien
sur ce poste. Il lit la clé `unlazy.skillDir` du `coding-factory.json` du projet (racine :
`CLAUDE_PROJECT_DIR`, sinon le `cwd` de l'événement, sinon le dossier courant ; défaut
`~/.claude/skills/unlazy`, le `~` est développé) et teste l'existence de
`<skill-dir>/scripts/gate-check.mjs`. Rien de plus : un seul test d'existence de fichier.

- **Skill présente** : il n'imprime rien — sauf sur Windows quand `skillDir` commence par `~` (voir
  la puce « Sur Windows »).
- **Skill absente** : il imprime sur la sortie standard un message court — où la skill est attendue,
  comment l'installer (`npx skills add Leonxlnx/unlazy -g`, ou copier le dossier dans
  `~/.claude/skills/unlazy`, ou renseigner un autre chemin dans `unlazy.skillDir`) — qui se termine
  par une consigne à Claude : le dire à l'utilisateur dès la première réponse, et le redire tant
  que c'est vrai. Ce qu'un hook imprime à `SessionStart` devient du contexte pour Claude : c'est
  ainsi que l'alerte arrive jusqu'à lui, à chaque ouverture, reprise ou compactage de séance.
- **Sur Windows**, si `skillDir` commence par `~` : `cmd.exe`, sous lequel le checker exécute les
  commandes, ne développe pas le `~`, et il faut un chemin complet dans `coding-factory.json`.
  Skill absente, l'alerte le rappelle en une ligne de plus. Skill présente, le collecteur imprime, à la
  place du silence, un message court — la valeur configurée, le fait que la skill est bien là mais
  que les portes dont la commande cite `<skill-dir>` échoueront sous `cmd.exe`, l'exemple
  `C:\Users\<nom>\.claude\skills\unlazy` — sans commande d'installation, avec la même consigne à
  Claude : le dire dès la première réponse, et le redire tant que le `~` est là.

L'alerte ne va jamais dans le journal, et elle ne sort qu'à `SessionStart` : sur tout autre
événement, le collecteur reste muet. Les trois règles ci-dessous restent vraies : code 0 quoi qu'il
arrive, aucun secret, un seul test de fichier.

## Ce qui n'est jamais écrit dans le journal

Le collecteur ne recopie que des champs connus et tronqués : nom d'agent, nom d'outil, chemin de
fichier, description. **Jamais le contenu d'un fichier, jamais la sortie d'un outil, jamais un
prompt système.** Un fichier d'événements se retrouve facilement dans un commit ou une capture
d'écran — il ne doit rien contenir de sensible.

Ajoute `.coding-factory/live/` et `.unlazy/` à ton `.gitignore`.

## Trois règles de conception du collecteur

1. **Il ne fait jamais échouer la session.** Le script sort toujours en code 0, quelle que soit
   l'erreur. Un outil d'observabilité qui casse la session qu'il observe est pire que pas
   d'observabilité du tout.
2. **Il ne journalise aucun secret** — voir ci-dessus.
3. **Il ne ralentit pas.** Lecture d'entrée plafonnée, écriture en ajout, aucune dépendance.

## Limites connues

- Un agent qui n'existe pas sur le schéma est **journalisé quand même**, avec la mention
  « hors canevas ». Le journal reste complet même si le dessin ne l'est pas.
- En mode `--bare`, les hooks ne sont pas chargés : pas de supervision sur les exécutions CI de ce type.
- Le fichier d'événements grossit indéfiniment. Le supprimer entre deux sessions est sans risque : le
  serveur repart de zéro proprement.
