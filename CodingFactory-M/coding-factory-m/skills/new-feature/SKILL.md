---
name: new-feature
description: "Pipeline complet d'une feature JavaScript/TypeScript : cadrage, architecture, backend, web, mobile, revue, QA, documentation. Trigger sur \"/new-feature\", \"nouvelle feature\", \"ajoute une feature\", ou un besoin à livrer de bout en bout."
argument-hint: "<description de la feature> [--autonomie=pas-a-pas|jalons|autonome] [--sans-mobile] [--sans-web] [--sans-cloud] [--sans-cicd] [--sans-design] [--externe=grok|kimi|gemini|les-deux|tous]"
---

# /new-feature

Lance le pipeline complet de l'agence sur une nouvelle fonctionnalite.

## Usage

```
/coding-factory-m:new-feature <description> [--autonomie=pas-a-pas|jalons|autonome] [--sans-mobile] [--sans-web] [--sans-cloud] [--sans-cicd] [--sans-design] [--externe=grok|kimi|gemini|les-deux|tous]
```

Defaut : `--autonomie=jalons`.

## Deroulement

### 0. Contexte
Lire la stack dans `coding-factory.json`. S'il est absent, la detecter avec la skill `stack-profiles`. **Si la stack est ambigue, demander a l'utilisateur avant de continuer.**

### 1. Cadrage — agent `project-manager`
Produit `docs/features/<slug>/scope.md` : probleme, user stories, criteres d'acceptation Gherkin, hors-perimetre, risques, questions ouvertes.

Si la feature s'appuie sur une specification validee (maquettes annotees, wireframes, cahier des charges), le livrable est un `docs/features/<slug>/brief.md`, ecrit avec la skill `spec-brief` : chaque ligne du perimetre cite sa page, rien n'est invente.

> Jalon : si des questions ouvertes bloquantes subsistent, remonter a l'utilisateur avant d'aller plus loin.

### 2. Architecture — agent `architect`
Uniquement si la feature a un impact structurel (nouvelle entite, nouveau contrat d'API, nouvelle dependance, changement transverse). Sinon, sauter cette etape en le disant explicitement.

Produit : contrat d'API, impact sur le modele de donnees, ADR si decision non triviale, contraintes a transmettre aux devs.

> Jalon : validation utilisateur sur l'architecture.

### 3. Implementation — agents `backend-developer`, `frontend-developer`, `mobile-developer`
Lances **en parallele** une fois le contrat d'API fige, en une seule salve d'invocations. Chacun recoit : le scope, le contrat d'API, les contraintes de l'architecte, la stack.

**Chaque developpeur produit d'abord son plan** (skill `implementation-plan`) et ne commence a ecrire
qu'ensuite. Un plan qui contredit un ADR, casse un contrat consomme ou impose une migration de donnees
arrete l'agent et remonte — il ne passe pas outre.

Sauter `frontend-developer` avec `--sans-web`, `mobile-developer` avec `--sans-mobile`.

Options complementaires : `--sans-cloud` et `--sans-cicd` pour ignorer explicitement les etapes 3 bis.

### 3 bis. Hebergement et chaine de livraison — agents `cloud-engineer`, `devsecops-engineer`

Uniquement si la feature introduit un besoin d'infrastructure (nouveau service cloud, nouvelle file, nouveau stockage) ou modifie la chaine de livraison (nouvelle etape de build, nouvel environnement, nouveau secret).

`cloud-engineer` peut travailler en parallele des developpeurs ; `devsecops-engineer` passe une fois que l'on sait quoi deployer et ou.

> **Aucune ressource cloud n'est creee et aucun pipeline n'est declenche sans accord explicite de l'utilisateur**, quel que soit le niveau d'autonomie.

### 3 ter. Renfort externe — agents **External Developers** (sur demande)

Option `--externe=grok|kimi|gemini|les-deux|tous`.

**L'architecte ecrit d'abord la specification** : `docs/features/<slug>/EXTERNAL-SPEC.md` — perimetre
confie, contrat d'API, signatures a implementer, dependances autorisees, fichiers de reference,
interdits, criteres de recette. Un lot par specification, autonome, sans decision d'architecture a
prendre. **Pas de specification, pas de delegation.**

Les agents externes **produisent du code** a partir de ce dossier. Ils ne relisent rien et ne decident
rien. Leur sortie est une **proposition** dans `.coding-factory/proposals/`, jamais une ecriture
directe, et `code-reviewer` passe obligatoirement dessus.

Jamais sur l'authentification, l'autorisation, la cryptographie, le paiement ni les donnees
personnelles — l'architecte l'ecrit explicitement dans la section interdits.

### 3 quater. Conception des ecrans — agent `ux-ui-designer`

Des que la feature comporte des ecrans a concevoir, et **avant** que les developpeurs frontend ou mobile
ne commencent. References Mobbin, puis trois directions en wireframe ou haute fidelite, puis passation.

Option `--sans-design` pour ignorer l'etape quand les ecrans existent deja ou que le design system suffit.

### 4. Revue — agent `code-reviewer`
Sur le diff produit. Verdict GO / GO avec reserves / NO-GO.
Si NO-GO : renvoyer aux devs concernes avec les bloquants, puis repasser en revue. Deux allers-retours maximum avant de remonter a l'utilisateur.

### 5. QA — agent `qa-tester`
Verifie chaque critere d'acceptation, complete les tests, execute la suite, rend un verdict.

### 6. Documentation — agent `doc-writer`
Met a jour la doc d'API, le README si necessaire, le changelog.

> Jalon final : rapport de synthese avant merge.

## Rapport final attendu

- Perimetre livre et perimetre ecarte
- Fichiers crees et modifies
- Decisions d'architecture et ADR produits
- Verdicts de revue et de QA
- Criteres d'acceptation non verifiables automatiquement (verification manuelle requise)
- Hypotheses assumees et questions restees ouvertes

Ne jamais presenter une etape sautee comme une etape reussie.
