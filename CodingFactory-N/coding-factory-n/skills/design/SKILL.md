---
name: design
description: "Concevoir les écrans d'une fonctionnalité : références Mobbin, trois directions en wireframe ou haute fidélité, passation. Trigger sur \"/design\", \"il nous faut les écrans\", \"maquette\", \"wireframe\", \"hi-fi\"."
argument-hint: "<écrans à concevoir> [--fidelite=wireframe|hifi] [--directions=1|2|3] [--sans-mobbin] [--design-system=<projectId>]"
---

# /design

Conception d'écrans par l'agent `ux-ui-designer`.

## Usage

```
/coding-factory-n:design <écrans> [--fidelite=wireframe|hifi] [--directions=3]
                              [--sans-mobbin] [--design-system=<projectId>|--sans-design-system]
```

Par défaut : fidélité choisie par l'agent selon la maturité du besoin, 3 directions, recherche Mobbin activée.

## Déroulement

### 1. Cadrage
Quels écrans exactement, pour quel parcours, quels utilisateurs, quelles données réelles, quelle stack,
et **ce qui existe déjà** dans le projet. Si un de ces points manque et change le design, la question est
posée avant de commencer.

### 2. Récupération du design system — Claude Design

Si un projet existe sur claude.ai/design, l'agent le récupère **avant de dessiner** : tokens, composants,
patterns de mise en page — et surtout **ce qui manque**, car un écran a presque toujours besoin d'un
composant qui n'existe pas encore.

Livrable : `docs/design/<slug>/design-system.md`.

`--design-system=<projectId>` cible un projet précis. `--sans-design-system` saute l'étape.

Si l'authentification échoue — c'est le cas en Cowork cloud — l'agent le dit et propose les solutions
de repli : « Send to Claude Code Web » depuis Claude Design, export et pièce jointe, ou travail depuis
Claude Code sur ton poste. **Il ne continue pas comme si la bibliothèque n'existait pas.**

### 3. Recherche de références — MCP Mobbin
Trois à cinq requêtes ciblées, une intention par requête. **Chaque capture est réellement examinée** :
aucun commentaire n'est écrit d'après les seules métadonnées.

Livrable : `docs/design/<slug>/references.html` — les références groupées par famille de problème, une
observation actionnable pour chacune, son lien Mobbin, et **une table reliant chaque décision de design
aux écrans qui l'ont motivée**. Sans cette table, ce n'est qu'une galerie.

`--sans-mobbin` saute cette étape, par exemple quand le design system impose déjà tout.

### 4. Wireframe ou haute fidélité
L'agent choisit et **explique son choix** : wireframe si la structure n'est pas tranchée, haute fidélité
si contenu et parcours sont stabilisés. Il propose l'autre option en une phrase.

### 5. Trois directions distinctes
Trois partis pris réellement différents, chacun avec ce qu'il privilégie et ce qu'il sacrifie. Trois
nuances de la même mise en page ne sont pas trois directions — dans ce cas l'agent en livre deux et le dit.

Chaque direction est un fichier HTML autonome, ouvrable par double-clic.

### 6. Passation
`docs/design/<slug>/HANDOFF.md` — tokens, composants, comportements, états, responsive, accessibilité,
textes exacts, points ouverts.

## Ce que la commande garantit

- Les trois états de vue — chargement, erreur, vide — dessinés, pas décrits. Plus hors ligne sur mobile.
- Les cinq états interactifs sur chaque élément actionnable.
- Contrastes calculés, focus visible, navigation clavier.
- Contenu réaliste, cas extrêmes montrés : libellé très long, liste vide, liste immense.
- Aucune donnée personnelle réelle.

## Ce qu'elle ne fait pas

- **Elle ne génère pas via Claude Design.** `DesignSync` sert à **récupérer** un design system existant
  — c'est son usage principal ici — et éventuellement à repousser des composants stabilisés après
  validation. Il ne produit pas de maquettes ; celles-ci sont écrites par l'agent, à partir de ce qu'il
  a récupéré.
- **Elle ne modifie jamais le design system en passant.** Un push se fait un composant à la fois, après
  un plan que tu approuves, jamais en remplacement massif.
- Elle ne publie rien vers Figma ni vers un dépôt distant sans accord explicite.
