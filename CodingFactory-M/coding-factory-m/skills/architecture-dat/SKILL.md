---
name: architecture-dat
description: "Produire et réviser le Dossier d'Architecture Technique (DAT) : exigences, architecture, données, choix adossés aux ADR, design ; Markdown + Mermaid et rendu HTML. À utiliser une fois le cadrage stabilisé, puis à chaque décision structurante."
---

# Dossier d'Architecture Technique

## Ce qu'est un DAT — et ce qu'il n'est pas

Le DAT est la **photographie d'ensemble** du système à une version donnée : ce que le produit couvre,
ce qu'il exige, comment il est structuré, sur quoi il repose. C'est un document **vivant et
versionné** — il se révise, là où un ADR ne se modifie jamais.

| | DAT | ADR |
|---|---|---|
| Objet | L'état du système, en entier | Une décision, une seule |
| Justification | Aucune — il énonce des résultats | Options comparées, coût de sortie, réversibilité |
| Cycle de vie | Révisé à chaque version | Immuable après acceptation ; remplacé, jamais modifié |
| Source du « pourquoi » | Renvoie aux ADR | Est la source |

**Le DAT référence et résume les ADR ; il ne les remplace jamais.** Chaque décision structurante
citée porte son renvoi `ADR-NNNN`, un résumé d'une ligne pris tel quel dans l'ADR, et son coût de
sortie. Une décision sans ADR ne s'écrit pas dans le DAT : elle se décide d'abord
(`architecture-decision-record`), elle se photographie ensuite.

## Qui écrit, qui relit

- **`architect` rédige** : structure, contenu, décisions référencées.
- **`doc-writer` relit chaque version** : style, liens, unicité des identifiants, cohérence avec
  `docs/adr/INDEX.md`. Il ne modifie pas le fond.

## Emplacement, en-tête, versionnement

Fichier maître : `docs/architecture/DAT.md` — capitales parce que c'est un point d'entrée, même
règle que `INDEX.md` et `HANDOFF.md`. Rendu de diffusion : `docs/architecture/DAT.html`.
En-tête conforme à `project-file-conventions` :

```yaml
---
type: dat
titre: Dossier d'Architecture Technique — <produit>
statut: en-redaction | valide
version: "1.2"
date: 2026-07-29
projet: <slug>
mots-cles: [dat, architecture, <trois-a-sept-au-singulier>]
decideurs: [<responsable>]
wireframes: sans | references | a-produire   # mode de la partie 7, voir plus bas
design-projet: <projectId Claude Design>     # si references ou a-produire, sinon absent
---
```

Le DAT se révise, il ne se réécrit pas : chaque version incrémente `version` et ajoute une ligne au
journal des révisions du cartouche. Une section non achevée porte le marqueur `NACH` — un DAT peut
être livré incomplet, jamais faussement complet.

## Structure normalisée

Les huit parties, dans cet ordre : le cartouche et ses conventions de lecture, puis les sept parties
numérotées. Une à trois phrases de prose précèdent chaque table ou diagramme — une table orpheline
est une table que le lecteur interprète seul.

```markdown
# Dossier d'Architecture Technique — <produit>

## Cartouche
Table : responsable, rédacteurs, code document, version, dates, objet, mots-clés.
Journal des révisions : | Version | Date | Auteur | Modifications |

## Conventions de lecture
Table des marqueurs employés dans le document : Important, Question ouverte, Attention,
Interdit, NACH (section non achevée), Nouveau, Référence (impact hors document),
Exemple, Contrainte technique, Contrainte de gestion.

## 1. Aperçu du projet
Objet du document et lectorat visé. Présentation du produit.
Contexte et problématique : les besoins exprimés, pas la solution.
Objectifs fonctionnels (table Objectif | Description) et objectifs stratégiques.
Périmètre : applications cibles et leur phase, modules prioritaires, fonctionnalités différées.

## 2. Exigences fonctionnelles
Vue d'ensemble : modules répartis en couches, avec un diagramme Mermaid.
Priorités définies ici, une fois : P0 fondations, P1 métier principal, P2 complémentaire.
Un bloc par module : description courte, « Responsabilité : » en une ligne,
table | ID | Cas d'utilisation | Description | Priorité |, groupée par sous-domaine.
ID au format UC-M<module>-<numéro>, unique et définitif.

## 3. Exigences non fonctionnelles
Tables chiffrées : performance (| Opération | Objectif | Maximum |), capacité,
disponibilité (RTO, RPO, backups, fenêtre de maintenance), tolérance aux pannes,
sécurité (authentification, autorisation, protection des données, attaques, audit et rétention).

## 4. Architecture fonctionnelle
Les principes fondateurs, chacun avec son renvoi ADR et son coût de sortie.
Table | Couche | Modules | Responsabilités | Caractéristiques |.
Diagramme de dépendances entre modules (Mermaid) : qui dépend de qui, par couche.

## 5. Modèles de données
Par module : un paragraphe qui explique le fonctionnement du modèle,
la liste des entités principales, un diagramme de classes (Mermaid classDiagram).
Le modèle logique seulement — le schéma physique vit dans le code (migrations Prisma ;
sur MongoDB, la validation applicative zod complète le schéma).

## 6. Choix d'implémentation
Uniquement des décisions déjà actées en ADR — jamais l'inverse.
Le choix du SGBD est un ADR obligatoire (PostgreSQL, MariaDB/MySQL, MongoDB) — voir prisma-data-access.
| Décision | Résumé (une ligne, pris dans l'ADR) | ADR | Coût de sortie |
| Stack | Next full-stack (App Router) | ADR-0002 | élevé |
| SGBD | PostgreSQL, accès par Prisma | ADR-0003 | élevé |
| Temps réel | Socket.IO | ADR-0008 | moyen |
Stack retenue, SGBD, authentification, hébergement cible, mécanismes transverses.

## 7. Design UX/UI
Dans tous les modes : inventaire des écrans en texte, une ligne par écran,
table | Écran | Objectif | Zones principales | États | Navigue vers |,
puis flux de navigation en Mermaid : quel écran mène à quel écran, sous quelle condition.
Selon le mode (en-tête wireframes) : renvoi vers les wireframes de docs/design/<slug>/
et du projet Claude Design design-projet — pas de captures recopiées dans le DAT.
```

Les lignes de la table du 6 sont un exemple de forme, pas des choix par défaut : chaque projet y met
ses propres ADR.

## Partie 7 — avec ou sans wireframes

Le mode se choisit à la production du DAT et s'enregistre dans l'en-tête (`wireframes`,
`design-projet`). S'il n'est pas exprimé par l'utilisateur, l'architecte **demande** — il ne devine pas.

| Mode | Contenu de la partie 7 | Quand |
|---|---|---|
| `sans` | Inventaire des écrans en texte + flux de navigation Mermaid, rien d'autre | Défaut : le DAT reste autoportant |
| `references` | Inventaire + flux, plus renvoi aux wireframes existants — fichiers de `docs/design/<slug>/` et projet Claude Design `design-projet` | Les wireframes existent déjà : fournis en amont dans Claude Design, ou issus d'un cycle design précédent |
| `a-produire` | Inventaire + flux servent de brief ; les wireframes sont produits par le `ux-ui-designer` (`wireframe-production`) ou par Claude Design dans le projet `design-projet` ; le DAT repasse ensuite en `references` | Les wireframes restent à faire |

Le flux de navigation, dans le vocabulaire des écrans du projet :

```mermaid
flowchart LR
  Connexion --> Accueil
  Accueil --> Portefeuille[Portefeuille de projets]
  Portefeuille --> Projet[Fiche projet]
```

- L'inventaire texte et le flux sont produits **dans tous les modes** : c'est la base commune ; les
  wireframes s'y ajoutent, ils ne la remplacent pas.
- Un projet peut **démarrer par les wireframes** : quand l'utilisateur les a réalisés en amont dans
  Claude Design, ils sont la source — l'architecte les lit (`list_files`, `get_file`, voir
  `design-system-sync`) et en **dérive** l'inventaire des écrans et les flux de navigation, il ne les
  réinvente pas. Tout écart entre les wireframes fournis et le périmètre du DAT est signalé, pas
  arbitré en silence.
- `design-projet` est un `projectId` lu via `list_projects` (`design-system-sync`) — jamais inventé,
  jamais recopié de mémoire.
- Deux producteurs possibles en `a-produire`, au choix de l'utilisateur : le `ux-ui-designer`
  (`wireframe-production`, HTML autonome dans `docs/design/<slug>/`) ou **Claude Design**, qui peut
  produire les wireframes directement dans le projet `design-projet`. Depuis la session, l'outil
  `DesignSync` sert à lister et lire le résultat — voir `design-system-sync`.
- Sans session Claude Design authentifiée (Cowork en cloud), appliquer les replis de
  `design-system-sync` et le dire — ne pas continuer comme si la bibliothèque n'existait pas.
- La production des wireframes ne bloque pas le DAT : livrer en `sans` avec la partie 7 marquée
  `NACH`, passer en `references` quand les wireframes existent.

## Diagrammes — Mermaid, jamais d'images sans source

- Les diagrammes vivent dans le Markdown, en blocs Mermaid : versionnables, diffables, corrigeables.
- Une image incrustée sans source est interdite : elle rend le DAT impossible à réviser.
- **Diagrammes attendus, par partie.** Ce tableau est un plancher, pas un plafond.

| Partie | Diagramme | Type Mermaid |
|---|---|---|
| 1 — Aperçu du projet | Contexte : acteurs, systèmes externes, frontière du système | `flowchart` |
| 2 — Exigences fonctionnelles | Parcours principal, un par cas d'usage structurant | `flowchart` |
| 4 — Architecture fonctionnelle | Dépendances entre modules | `flowchart TB` |
| 4 — Architecture fonctionnelle | Architecture technique : unités d'exécution, hébergement, flux réseau | `flowchart` |
| 5 — Modèles de données | **Modèle entité-association** — entités, cardinalités, clés, index qui portent une décision | `erDiagram` |
| 5 — Modèles de données | Classes par module | `classDiagram` |
| 6 — Choix d'implémentation | **Séquence de chaque échange critique** — tout ce qui met en jeu plusieurs acteurs, un ordre qui compte ou un cas d'erreur non trivial | `sequenceDiagram` |
| 6 — Choix d'implémentation | **Cycle de vie** de tout objet dont les états ne sont pas évidents | `stateDiagram-v2` |

  Un diagramme de classes ne remplace pas un modèle entité-association : le premier décrit des
  objets, le second décrit un schéma — cardinalités, clés, contraintes. Sur un projet dont le cœur
  est un modèle de données, l'absence d'`erDiagram` est un défaut de livraison.

- **Deux garde-fous, pour que le tableau ne produise pas l'excès inverse :**
  - Un diagramme qui ne dit rien de plus que le texte à côté ne mérite pas d'exister — supprime-le.
  - Chaque diagramme porte une **légende d'une ligne** disant ce qu'il faut y voir. Si tu ne sais
    pas l'écrire, c'est que le diagramme n'a pas d'objet.

```mermaid
graph TB
  subgraph Couche métier
    M2[Gestion des projets] --> M4[Suivi-évaluation]
  end
  subgraph Couche infrastructure
    M1[Core et sécurité]
    M7[Historisation]
  end
  M2 --> M1
  M4 --> M7
```

## Le rendu HTML autonome

- `DAT.html` est un **rendu, jamais une source** : toute modification passe par `DAT.md`.
- Autonome : CSS en ligne, aucune dépendance réseau, ouvrable par double-clic — même règle que les
  livrables design.
- Les diagrammes y sont inclus en SVG inline, rendus depuis les blocs Mermaid.
- Si l'outillage de rendu n'est pas disponible dans la session : livrer le HTML avec le source
  Mermaid visible et le signaler — pas de CDN silencieux pour compenser.
- Régénéré à chaque version : un `DAT.html` plus vieux que son `DAT.md` est un défaut de livraison.

## Quand produire, quand réviser

| Moment | Action |
|---|---|
| Cadrage stabilisé, premières décisions actées | Produire la v1.0 |
| ADR accepté, remplacé ou déprécié | Réviser la partie concernée + journal des révisions |
| Changement de périmètre | Réviser les parties 1 et 2 + journal des révisions |
| Jalon ou livraison au client | Passer `statut: valide`, régénérer le HTML |

## Avant de livrer une version

Coche chaque case avant de rendre une version. Une case qui ne se coche pas renvoie à sa partie :
corrige-la, puis reprends la liste depuis cette case.

- [ ] Les huit parties sont présentes, dans l'ordre ; une partie inachevée porte `NACH`.
- [ ] Chaque table et chaque diagramme est précédé d'une à trois phrases de prose.
- [ ] Chaque identifiant d'exigence est unique : chaque table relue ligne à ligne.
- [ ] Chaque décision structurante citée porte son renvoi ADR et son coût de sortie.
- [ ] Aucune version, aucun chiffre ni aucune URL non vérifiés : lus, ou marqués `À VÉRIFIER`.
- [ ] Le journal des révisions du cartouche a sa ligne pour cette version.
- [ ] `DAT.html` est régénéré depuis cette version de `DAT.md`.
- [ ] `doc-writer` a relu cette version ; ses remarques de forme sont traitées, celles de fond
      reviennent à l'architecte.

## Règles

- Un identifiant d'exigence est **unique et définitif** : jamais réutilisé, jamais recopié d'un
  module à l'autre. Les blocs de table dupliqués par copier-coller sont le défaut n°1 des DAT
  réels — relire chaque table ligne à ligne avant livraison.
- Aucun numéro de version (Node, paquet npm, framework) récité de mémoire : les versions se lisent
  dans le dépôt. Si une version doit figurer, la lire ou la marquer `À VÉRIFIER` en précisant ce qui
  bascule si elle est fausse.
- Aucun chiffre de performance ou de capacité non validé : un objectif chiffré est un engagement
  accepté par le client, ou il porte `À VÉRIFIER` en précisant ce qui bascule s'il est intenable.
- Aucun tarif. Aucune URL dont l'existence n'a pas été vérifiée.
- Chaque décision structurante citée porte son renvoi ADR et son coût de sortie.
- Le DAT n'argumente pas : le comparatif d'options vit dans l'ADR, pas dans le DAT.
- Le vocabulaire métier du client s'emploie tel quel, défini à sa première occurrence.
- Ce qui n'a pas pu être renseigné est marqué `NACH` ou `À VÉRIFIER`, jamais comblé par une
  supposition — même discipline que `docs-standards`.
