---
name: work-lots
description: "Découper un périmètre validé en lots parallélisables, avec un manifeste que l'orchestrateur lance en une salve : partition disjointe, fondations d'abord, taille des lots, portes par lot. À utiliser par l'architecte avant un gros volume de développement."
---

# Découpage en lots parallélisables

## Règle

Le parallélisme par rôle — un backend, un frontend, un mobile lancés dans la même salve — ne suffit
plus dès qu'un seul rôle porte un gros volume. Trente écrans confiés à un unique `mobile-developer`
sortent en file indienne, et la durée totale est la somme des durées unitaires.

Ce document définit comment couper ce volume en lots que l'orchestrateur peut lancer simultanément,
et à quelles conditions ce parallélisme produit du code intégrable plutôt qu'un champ de ruines.

**Le découpage est produit par l'architecte, le dispatch est exécuté par l'orchestrateur.** Cette
séparation est volontaire : la partition des fichiers est une décision de structure, et la salve
d'invocations doit rester traçable en un point unique.

Trois conditions. Aucune n'est optionnelle, et l'ordre compte.

## Condition 1 — La partition des fichiers est disjointe

Les sous-agents n'ont **aucun mécanisme de coordination des écritures**. Deux agents parallèles qui
modifient le même fichier appliquent la règle du dernier écrivain, sans avertissement et sans trace
dans le journal. La partition ne se négocie donc pas : **un fichier appartient à exactement un lot.**

Ce qui en découle :

- Un écran, un composant, un fichier : c'est le découpage naturel, et le plus sûr.
- Un fichier partagé par plusieurs lots — barre de navigation, thème, client d'API, store, types
  partagés, table de routes — n'appartient à **aucun** lot. Il va aux fondations (condition 2).
- Les **fichiers d'enregistrement** sont le piège principal : index de routes, barrel `index.ts`,
  catalogue de composants, fichier de traductions. Chaque lot voudra y ajouter sa ligne, et ils se
  la disputeront en silence. Trois issues acceptables, à choisir explicitement : les écrire d'avance
  aux fondations avec toutes les entrées des lots à venir ; adopter une convention d'auto-découverte
  qui supprime le fichier d'enregistrement ; ou en faire une étape séquentielle **après** les lots.
  Ne jamais les laisser à *n* agents.
- Les fichiers de dépendances (`package.json`, `pnpm-lock.yaml`) et les migrations de schéma ne sont
  jamais dans un lot. Toute dépendance nouvelle et toute migration sont posées aux fondations.

Écris la partition, ne la suppose pas. Un lot dont la liste de fichiers est « les écrans du
portefeuille » n'est pas une partition : c'est une intention.

## Condition 2 — Les fondations sont posées avant, en séquentiel

Tout ce que plusieurs lots consomment sans le produire est une fondation : contrats et schémas
partagés, client d'API, thème et jetons de design, navigation, store, types, couche d'accès aux
données, fichiers d'enregistrement, dépendances, migrations.

Les fondations sont produites par **un seul agent, avant la salve**. Ce n'est pas une précaution
bureaucratique : un lot qui invente sa propre version d'une fondation manquante produit du code qui
compile seul et se contredit à l'intégration. C'est le mode d'échec le plus coûteux du parallélisme,
parce qu'il ne se voit qu'au moment de recoller.

Le manifeste nomme donc explicitement l'étape de fondations, et l'orchestrateur ne lance **aucun**
lot avant qu'elle soit terminée et relue.

## Condition 3 — Un lot est assez gros pour amortir son démarrage à froid

Chaque sous-agent démarre avec une fenêtre de contexte vide et relit le projet avant d'écrire sa
première ligne. Ce coût est fixe, et il se paie autant de fois qu'il y a de lots. **Découper à
l'excès est plus lent que ne pas découper du tout.**

Ordre de grandeur pour commencer : des lots de 4 à 8 unités livrables, et pas plus de 4 à 6 lots en
parallèle.

**Mais un lot trop long coûte plus cher qu'un lot de trop.** Chaque tour d'un agent relit tout son
contexte : le coût d'un lot croît à peu près comme le carré de sa longueur, alors que le démarrage
à froid ne se paie qu'une fois. Mesuré sur un projet de la fabrique en octobre 2026 : 97 % du coût
était du contexte relu, et un `backend-developer` faisait 74 tours en médiane, 163 au neuvième
décile. Un lot vise donc **60 tours au plus**. Le plafond inscrit dans la fiche de l'agent
(`maxTurns`, 120 pour l'instant, à abaisser après mesure) n'est qu'un filet. Un lot qui revient
**partiel** parce qu'il a atteint ce plafond est trop gros : on le découpe, on ne le relance pas tel
quel.

Puis mesure au lieu d'estimer. Le délai entre `SubagentStart` et la première écriture d'un agent est
lisible dans `.coding-factory/live/events.jsonl` et affiché par la console. Si ce délai dépasse le
tiers de la durée totale d'un lot, les lots sont trop petits : regroupe. S'il est négligeable devant
la durée du lot, tu peux découper plus fin.

Réduis aussi ce coût à la source : la liste de lecture donnée à un lot doit contenir ce dont il a
besoin et rien d'autre. Un lot qui doit relire 300 Ko de maquettes pour produire six écrans passe
plus de temps à lire qu'à écrire.

## Le manifeste

Un fichier, `docs/features/<slug>/LOTS.md`, produit par l'architecte. Structure exacte : l'en-tête,
les titres, les colonnes des tables et les trois cases P1 à P3 se recopient tels quels ; seules les
valeurs entre chevrons et les lignes des tables s'adaptent. La colonne « Fichiers possedes » et le
`OWNS:` de chaque feuille sont le même texte (voir plus bas). Le voici :

```markdown
---
type: mission
titre: Lots de travail — <perimetre>
statut: propose
date: AAAA-MM-JJ
projet: <slug-projet>
---

# Lots de travail — <perimetre>

Perimetre decoupe : <version, epique ou ensemble d'ecrans, et sa source>
Agent cible : <un seul role, ex. mobile-developer>

## Fondations — sequentiel, avant toute salve

| Fichier | Pourquoi c'est une fondation |
|---|---|
| ... | consomme par les lots 1, 2 et 4 |

Agent : <role>. Critere de fin : <verifiable>. Fichier de portes : .unlazy/<slug>/gates/leaf-0.md

## Lots — a lancer en une seule salve apres les fondations

| Lot | Contenu | Fichiers possedes (= OWNS de la feuille) | Ne touche pas | Fichier de portes |
|---|---|---|---|---|
| L1 | ... | liste explicite ou glob sans recouvrement | ... | .unlazy/<slug>/gates/leaf-1.md |

## Etape de recollement — apres les lots

<ce qui doit etre fait en sequentiel apres la salve : remplissage des index,
verification d'integration, passage de code-reviewer>
Fichier de portes de la branche : .unlazy/<slug>/gates/node-1.md

## Verification de la partition — executable

- [ ] P1 : aucun fichier n'apparait dans deux lots, aucun lot ne porte une dependance ni une
      migration, chaque feuille a une porte executable et passe le lint.
      Preuve : `node scripts/gates/lots-check.mjs --scope <slug>` imprime `PARTITION OK`.
- [ ] P2 : chaque fondation consommee par un lot figure a l'etape fondations, et chaque feuille
      declare `leaf-0` dans ses dependances (colonne Needs du PLAN.md).
- [ ] P3 : chaque lot a un critere de recette verifiable sans les autres lots — sa feuille a au
      moins une porte executable qui ne lit que ses propres fichiers.
```

La case à cocher n'est pas décorative : si une seule reste vide, le manifeste n'est pas prêt et
l'orchestrateur ne doit pas lancer la salve. La première n'est plus une lecture humaine : c'est une
commande, et son résultat se relance avant chaque salve.

## Le lien avec les portes — skill `unlazy`

Le manifeste est l'arbre de découpage d'Unlazy, écrit en prose. On ne le double pas d'un second
découpage : on le **relie** aux fichiers de portes, une fois pour toutes.

| Dans le manifeste | Dans `.unlazy/<slug>/` | Qui l'écrit |
|---|---|---|
| L'étape fondations | `.unlazy/<slug>/gates/leaf-0.md` | l'agent des fondations, avant la salve |
| Le lot `Ln` | `.unlazy/<slug>/gates/leaf-n.md` — son `OWNS:` est la colonne « Fichiers possedes », mot pour mot | l'agent du lot, avant d'écrire (skill `implementation-plan`, étape 2 bis) |
| L'étape de recollement | `.unlazy/<slug>/gates/node-1.md` — sa première porte re-vérifie chaque feuille | l'architecte (squelette), le qa-tester (portes de bout-en-bout) |
| Le périmètre entier | `.unlazy/<slug>/GATES.md` — la release, propriété de l'architecte (skill `ship`) | l'architecte |
| Les colonnes du manifeste | `.unlazy/<slug>/PLAN.md` — la table de dispatch (Owns, Needs, Tier, Planned wave, State), une ligne par lot | l'architecte, depuis `<skill-dir>/templates/PLAN.md` |

Règles qui en découlent :

- **Le `OWNS:` d'une feuille et la colonne « Fichiers possedes » du lot sont le même texte.** Si l'un
  change, l'autre change. La skill refuse de revendiquer une feuille dont le périmètre recouvre une
  feuille déjà revendiquée : c'est la partition disjointe, rendue exécutable.
- **Chaque lot déclare `leaf-0` dans ses dépendances.** L'orchestrateur ne dispatche un lot que quand
  `leaf-0` est `VERIFIED` : les fondations d'abord, en séquentiel, ne se discute plus.
- **La revendication précède la salve.** L'orchestrateur lance
  `node scripts/gates/lots-check.mjs --scope <slug> --garder` juste avant la salve ; une revendication
  refusée remonte le manifeste à l'architecte, elle ne se force pas.
- **Un lot est fini quand sa feuille passe la re-vérification du parent** (`--reverify`), pas quand
  l'agent dit « terminé ». Le recollement ne commence qu'après.
- `<slug>` est l'identifiant du scope : lettres, chiffres, `.`, `_`, `-`, sans séparateur de chemin.
  `.unlazy/` n'est jamais versionné ; `docs/features/<slug>/LOTS.md` l'est.

Le squelette de chaque feuille et de la branche se prend dans le livre de recettes de portes
(`implementation-plan/references/livre-de-recettes-portes.md`) et ses exemples.

## Ce qui ne se parallélise pas

Le dire est aussi utile que découper. Ne mets pas en lots :

- **Une chaîne dont chaque étape consomme la sortie de la précédente** — écrire un script,
  l'exécuter, corriger, recommencer. Le parallélisme n'y gagne rien et la contention sur les
  fichiers y est maximale.
- **Un travail dont le découpage n'est connu qu'après l'avoir commencé.** Si tu ne sais pas nommer
  les fichiers de chaque lot, tu n'as pas de partition. Confie une passe exploratoire à un seul
  agent, puis découpe à partir de ce qu'il a produit.
- **Les décisions.** Un arbitrage d'architecture, un ADR, un verdict de revue ne se répartissent
  pas : ils se prennent en un point.
- **Ce qui doit rester cohérent de bout en bout par nature** : un schéma de données, un contrat
  d'API, un système de types. Deux agents produisent deux dialectes.

## Ce qui rend un manifeste inutile

- Des lots qui se recouvrent sur un fichier. C'est un conflit d'écritures programmé, pas un
  découpage.
- Des fondations implicites, « évidentes », non listées. Chaque lot en réinventera une variante.
- Un lot par unité livrable, trente lots pour trente écrans. Le démarrage à froid mangera tout le
  gain, et davantage.
- Des lots dont le critère de recette dépend d'un autre lot : aucun ne peut être validé seul, donc
  aucun ne peut être considéré comme terminé.
- Un manifeste écrit après le début du développement. Il ne sert alors qu'à décrire ce qui a déjà
  divergé.
- Un manifeste sans feuilles de portes : la partition reste une intention, et « terminé » reste une
  parole. Un lot dont le `OWNS:` ne correspond pas à sa colonne « Fichiers possedes » est un lot dont
  on ne sait plus qui possède quoi.
