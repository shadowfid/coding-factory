# Coding Factory M

Fabrique logicielle **JavaScript/TypeScript** multi-agents pour Claude Code : la déclinaison MERN/MEVN/Next
du plugin Coding Factory. 30 agents spécialisés et 51 skills de référence, du cadrage produit à la mise
en production. Plugin frère de `coding-factory-n` : mêmes agents, mêmes workflows, mêmes garde-fous —
les skills de développement, de données et de test sont propres à l'écosystème Node.

## Stacks supportées

| Profil | Backend | Web | Mobile |
|---|---|---|---|
| `mern` | Node + Express | React (Vite) | React Native / Expo |
| `mevn` | Node + Express | Vue 3 (Vite) | React Native / Expo |
| `next-fullstack` | Next.js (route handlers, server actions) | Next.js (App Router) | React Native / Expo |

**SGBD au catalogue — le choix est un ADR, pas un défaut** : `postgres`, `mariadb` (MySQL), `mongodb`.
Le « M » de MERN ne vaut pas décision : l'architecte compare au moins deux moteurs et documente le coût
de sortie (skill `prisma-data-access`). Accès aux données par **Prisma** sur les trois moteurs ;
**Mongoose** reste une option légitime sur MongoDB.

Chaîne de livraison : **Azure DevOps** ou **GitHub**.
Hébergement et déploiement : **Azure**, **AWS**, **Cloudflare**, **Hostinger (VPS)** — combinables
(Cloudflare en frontal d'une origine AWS, Azure ou d'un VPS Hostinger). Trois skills de déploiement
dédiées décrivent les chemins par stack : `cloud-deploy-aws`, `cloud-deploy-cloudflare`,
`cloud-deploy-hostinger`.

## Agents

| Agent | Modèle | Rôle |
|---|---|---|
| `orchestrator` | sonnet | Détecte la stack et le SGBD, planifie le pipeline, dispatche les autres agents (a le tool `Task`) |
| `project-manager` | sonnet | Cadrage, brief depuis une spécification validée, user stories, critères d'acceptation, **Azure DevOps Boards** (PBI, work items, bugs, sprints, WIQL) |
| `product-manager` | sonnet | Vision produit, roadmap, registre des décisions produit (D-xx), briefs d'arbitrage — **prépare les décisions, l'utilisateur tranche** |
| `architect` | fable | Structure du monorepo, contrats d'API, modèle de données **et choix du SGBD**, ADR |
| `backend-developer` | sonnet | Express ou couche serveur Next, Prisma/Mongoose, zod, auth, tests serveur |
| `ux-ui-designer` | opus | Récupère le design system Claude Design, références Mobbin, wireframes et hi-fi en HTML, 3 directions, passation |
| `frontend-developer` | sonnet | React / Vue / Next |
| `mobile-developer` | sonnet | React Native / Expo |
| `devsecops-engineer` | opus | Azure DevOps et GitHub : pipelines, environnements, branches, SAST/SCA/secrets, SBOM |
| `cloud-engineer` | opus | Azure, AWS, Cloudflare : hébergement, IaC, réseau, secrets, observabilité, coûts |
| `code-reviewer` | fable | Revue de diff JS/TS, rapport par sévérité, verdict GO / NO-GO — **sans outils d'écriture** |
| `qa-tester` | sonnet | Stratégie de test, reproduction de bugs, vérification des critères |
| `security-tester` | opus | Pentest applicatif : failles OWASP prouvées et corrigibles ; **automatique en dev/QA local, sur demande sur recette et prod** ; jamais la prod sans autorisation écrite du client |
| `compliance-manager` | opus | Conformité légale, États-Unis et France par défaut : obligations (loi et magasins d'applications), constat dans le code, brouillons des textes, registre ; **ne valide rien juridiquement** |
| `doc-writer` | sonnet | README, doc d'API, commentaires TSDoc/JSDoc, changelog, notes de release, **index des ADR** |

### Équipe externe

Quinze agents adossés à Grok (xAI), Kimi (Moonshot) et Gemini (Google). Ce sont des agents Claude en `sonnet` qui pilotent
un modèle tiers — un sous-agent Claude Code tourne toujours sur un modèle Claude, le champ `model:`
n'accepte ni `grok`, ni `kimi`, ni `gemini`.

| Agent | Délègue à | Rôle |
|---|---|---|
| `ext-architect-grok` | Grok | Propose une architecture — **ne décide pas** |
| `ext-architect-kimi` | Kimi | Propose une architecture — **ne décide pas** |
| `ext-architect-gemini` | Gemini | Propose une architecture — **ne décide pas** |
| `ext-frontend-grok` | Grok | Produit du code React / Vue / Next |
| `ext-frontend-kimi` | Kimi | Produit du code React / Vue / Next |
| `ext-frontend-gemini` | Gemini | Produit du code React / Vue / Next |
| `ext-backend-grok` | Grok | Produit du code Node/TypeScript |
| `ext-backend-kimi` | Kimi | Produit du code Node/TypeScript |
| `ext-backend-gemini` | Gemini | Produit du code Node/TypeScript |
| `ext-qa-tester` | au choix | Écrit les tests, puis vérifie qu'ils échouent sur du code cassé |
| `ext-security-tester-grok` | Grok | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-security-tester-kimi` | Kimi | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-security-tester-gemini` | Gemini | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-doc-writer` | au choix | Rédige la doc, puis vérifie chaque affirmation dans le code |
| `ext-compliance-manager` | au choix | Second inventaire des obligations légales, sur profil anonymisé, contrôlé dans les sources — **ne rédige aucun texte, ne valide rien** |

Les développeurs **produisent du code**, et rien d'autre : ils ne relisent pas le travail des autres et
ne prennent aucune décision d'architecture. **C'est l'architecte qui leur écrit leur dossier de
spécification** (`docs/features/<slug>/EXTERNAL-SPEC.md`) — pas de spécification, pas de délégation.
Ils écrivent dans `.coding-factory/proposals/<agent>/<tâche>/`, **jamais dans `src/` ou `app/`**.
Le passage par `code-reviewer` est obligatoire ; l'intégration est déclenchée par l'utilisateur ou
l'orchestrateur.

Les trois **testeurs de sécurité externes** sont un cas à part. Ils ne lancent **aucun test actif**,
sur aucun environnement : ils produisent un catalogue de cas à essayer, que le `security-tester`
interne exécute et arbitre. Ils envoient au modèle tiers **la surface** — routes, contrat d'API, rôles
décrits en abstrait — **jamais l'implémentation** de l'authentification, de l'autorisation, de la
cryptographie ou du paiement, et jamais un hostname.

Ne s'externalisent jamais : authentification, autorisation, cryptographie, paiement, données
personnelles, la validation d'architecture par `architect`, la revue finale par `code-reviewer`, et
**l'exécution de tout test de sécurité actif**, qui reste au `security-tester` interne.

Répartition « coût / qualité » : raisonnement lourd (architecture, revue) sur `fable` ; infrastructure,
pentest et design sur `opus` ; production de code, coordination et rédaction sur `sonnet`. L'architecte, le relecteur de code et le testeur de sécurité déclarent l'effort `high` : leur contrôle ne dépend pas du réglage de la séance. Les trois
développeurs sont passés d'`opus` à `sonnet`, avec l'effort `high`, le 2026-10-01 : ils travaillent sur un plan précis, et
leur code est contrôlé trois fois après eux — portes, revue, recette. L'écart de qualité n'a pas été
mesuré : il se lit sur les prochaines livraisons, en portes rouges au premier passage, remarques de
revue et reprises. Pour changer le modèle d'un agent, éditer le champ `model:` dans `agents/<nom>.md`.
L'effort se règle avec le champ `effort:` — `low`, `medium`, `high`, `xhigh`, `max` ; absent, l'agent hérite de celui de la séance.

## Skills

**Méthode** — `implementation-plan` (avec le livre de recettes de portes de la skill `unlazy`) · `prior-art-search` · `external-delegation`

**Design** — `resource-intake` · `design-system-sync` · `design-research-mobbin` · `wireframe-production` · `hifi-production` · `design-handoff`

**Développement** — `stack-profiles` · `node-backend-conventions` · `prisma-data-access` · `next-fullstack-conventions` · `frontend-conventions` · `mobile-conventions`

**Qualité** — `code-review-checklist` · `cahier-recette` · `test-strategy-js` · `playwright-cli` · `legal-compliance` · `secure-coding` · `app-security-testing`

**Projet et documentation** — `project-structure` · `worktrees` · `doc-html` · `project-scripts` · `spec-brief` · `docs-standards` · `architecture-decision-record` · `product-decision-record` · `architecture-dat` · `project-file-conventions` · `archive-project`

**Chaîne de livraison** — `azure-devops-platform` · `github-platform` · `devsecops-supply-chain`

**Cloud** — `cloud-hosting-azure` · `cloud-hosting-aws` · `cloud-edge-cloudflare` · `cloud-deploy-aws` · `cloud-deploy-cloudflare` · `cloud-deploy-hostinger`

**Arbitrage** — `architecture-arbitration`

**Workflows invocables** — `new-project` · `new-feature` · `design` · `externalise` · `review` · `ship` · `console`

Par rapport au plugin d'origine : `dotnet-backend-conventions` → `node-backend-conventions`,
`test-strategy-dotnet` → `test-strategy-js`, et cinq skills nouvelles — `prisma-data-access`
(les trois SGBD, critères de choix, migrations, Mongoose), `next-fullstack-conventions`
(frontière client/serveur, server actions, route handlers), et les trois `cloud-deploy-*`
(AWS, Cloudflare, Hostinger : chemins de déploiement par stack, bases de données, migrations
Prisma dans le pipeline, CI).

## Commandes

```
/coding-factory-m:new-feature <description> [--autonomie=pas-a-pas|jalons|autonome]
                                            [--sans-web] [--sans-mobile] [--sans-cloud] [--sans-cicd] [--sans-design]
                                            [--externe=grok|kimi|gemini|les-deux|tous]
/coding-factory-m:design <écrans> [--fidelite=wireframe|hifi] [--directions=3]
                                  [--sans-mobbin] [--design-system=<projectId>|--sans-design-system]
/coding-factory-m:externalise second-avis <sujet>   [--fournisseur=les-deux|gemini|tous]
/coding-factory-m:externalise conception  <produit> [--fournisseur=grok|kimi|gemini] [--avec-dev]
/coding-factory-m:externalise tout        <produit> [--fournisseur=grok|kimi|gemini]
/coding-factory-m:review [cible] [--focus=securite|performance|maintenabilite|tests]
/coding-factory-m:ship [version] [--env=staging|production]
```

## Où vit ce code

Les deux boîtes à outils, M (JavaScript/TypeScript) et N (.NET), vivent dans un seul dépôt public :
`https://github.com/shadowfid/coding-factory`. Licence MIT (fichier `LICENSE` à la racine du dépôt).

## Installation

Depuis le dossier qui doit recevoir le dépôt (Mac, Linux ou Windows) :

```bash
git clone https://github.com/shadowfid/coding-factory.git
```

```bash
claude plugin marketplace add "$PWD/coding-factory/CodingFactory-M"
```

```bash
claude plugin install coding-factory-m@codingfactory-m-marketplace --scope user
```

Puis redémarrer l'application. Pour mettre à jour : `git pull` dans le dépôt, puis
`claude plugin marketplace update codingfactory-m-marketplace` et
`claude plugin update coding-factory-m@codingfactory-m-marketplace --scope user`, puis redémarrer.

### Ce qui ne vient pas avec le dépôt

| À installer sur le poste | Sert à |
|---|---|
| Git, Node 18 ou plus, Python 3.10 ou plus | tout ; Node lance aussi les serveurs externes |
| Skill `unlazy` : `npx skills add Leonxlnx/unlazy -g` | les portes de vérification. Code tiers, sans version figée : lire son dépôt avant de l'installer. |
| gitleaks | le contrôle des secrets, dont la clôture des worktrees |
| L'environnement Python et les clés (voir « Serveurs MCP ») | les agents externes Grok, Kimi, Gemini |
| Docker, si les projets en ont besoin | les tests d'intégration |

Limites connues hors macOS : les clés se lisent dans des variables d'environnement et non dans un
trousseau ; les crochets du plugin appellent `python3` ; sous Windows, faute de `lsof`, la clôture
d'un worktree n'est pas proposée. Ce plugin n'a été essayé que sur Mac.

## Configuration d'un projet

Déposer un `coding-factory.json` à la racine du dépôt cible (voir `coding-factory.example.json`).
Il déclare la stack (`mern` | `mevn` | `next-fullstack`), le SGBD (`postgres` | `mariadb` | `mongodb`),
l'ORM (`prisma` par défaut, `mongoose` en option sur MongoDB), la plateforme DevOps, le processus Boards
et le fournisseur cloud. Sans ce fichier, l'orchestrateur déduit ce qu'il peut en inspectant le dépôt
(`package.json`, `next.config.*`, `prisma/schema.prisma`, lockfile) et **demande confirmation** en cas
d'ambiguïté.

Un seul plugin Coding Factory par projet : ce fichier est partagé avec le plugin .NET d'origine, la clé
`stack` détermine lequel des deux est pertinent.

## Planification obligatoire avant tout développement

**Aucun agent de développement n'écrit une ligne avant d'avoir produit son plan.** La skill
`implementation-plan` impose de lire le cadrage, les ADR, le contrat d'API et le code existant qui
traite déjà un problème comparable, puis d'écrire : fichiers touchés, points d'ancrage dans
l'existant, cohérence avec l'architecture, impacts hors périmètre, tests prévus, hors-périmètre,
risques.

Le plan s'arrête et remonte, sans commencer, dans cinq cas : contradiction avec un ADR, rupture
d'un contrat consommé ailleurs, migration de données nécessaire, ambiguïté fonctionnelle, sortie
du périmètre de rôle. **Arrêt signifie arrêt** — pas « je signale et je continue ».

## Discipline d'achèvement — skill `unlazy`

Un agent qui dit « c'est fait » ne suffit plus : il doit le **prouver**. La skill `unlazy`
(installée une fois au niveau utilisateur, `~/.claude/skills/unlazy` ; chemin réglable par la clé
`unlazy.skillDir` de `coding-factory.json`) apporte le **fichier de portes** : une phrase de résultat
plus une commande qui le prouve, par résultat attendu. La commande n'imprime son marqueur que si tout
passe, et un autre agent la relance avant d'accepter le travail.

La skill n'est pas un outil de plus à côté : elle est tissée dans l'existant.

- `implementation-plan` — écrire ses portes **avant** d'implémenter (étape 2 bis), puis la politique
  commune d'exécution, valable pour tous les agents. Le livre de recettes de portes par stack
  (Node) et trois exemples réels sont dans `references/`.
- `work-lots` — chaque lot du manifeste correspond à une feuille de portes ; la vérification de la
  partition devient une commande (`scripts/lots-check.mjs`).
- `orchestrator` — la boucle du driver : revendiquer, lancer la salve, **re-vérifier** chaque retour,
  intégrer de bas en haut, présenter. La clôture reste à l'architecte.
- `ship` — re-vérifie le fichier de portes de la release ; le verdict du `security-tester` y est une
  porte manuelle bloquante ; aucune porte ne déploie.
- `review` — lint des fichiers de portes et audit d'honnêteté : une porte qui ne peut pas échouer est
  un constat majeur.
- `external-delegation` — une proposition externe n'est déposée qu'avec un fichier de portes qui
  passe, re-vérifié en isolation par l'agent interne.
- La console affiche chaque porte qui passe ou échoue, en direct.

Deux scripts d'appoint, à copier dans `scripts/gates/` du projet : `scripts/gate-run.mjs` (exécute une
commande du bloc `commands` et n'imprime `<CLE> OK` qu'en cas de succès, quelle que soit la langue de
l'outil, précédé du résumé des tests quand il y en a un, pour que deux exécutions aient deux empreintes) et `scripts/lots-check.mjs` (partition des lots). Le dossier `.unlazy/` d'un projet n'est
jamais versionné.

À l'ouverture de chaque séance, le collecteur des hooks vérifie que la skill est bien sur le poste :
si elle manque, Claude reçoit une alerte avec la commande d'installation et doit la répéter à
l'utilisateur tant que c'est vrai (détail dans `/console`).

Le même collecteur compte les worktrees de chantier dont la branche est déjà intégrée. À partir de
trois, Claude reçoit une ligne qui le dit et renvoie à la skill `worktrees` : elle archive les preuves
de portes (`.unlazy/`) avant tout retrait, et ne retire rien sans l'accord de l'utilisateur.

## Données — ce qui change par rapport au plugin .NET

Les stacks JavaScript arrivent historiquement avec une base documentaire « sans schéma ». Ce plugin
assume la position inverse : **un schéma implicite reste un schéma**, et le choix du moteur se décide.

- Trois moteurs open source au catalogue : **PostgreSQL**, **MariaDB/MySQL**, **MongoDB**.
- Le choix est un **ADR obligatoire** de l'`architect`, avec comparatif et coût de sortie (`prisma-data-access`).
- **Prisma** est la couche d'accès par défaut sur les trois moteurs — migrations versionnées et relues
  sur les moteurs SQL, `db push` + validation applicative zod sur MongoDB.
- **Mongoose** reste une option sur MongoDB (schémas stricts, `lean()`, index vérifiés).
- La validation d'entrée à l'exécution (zod) est obligatoire quel que soit le moteur : un type
  TypeScript ne valide rien à l'exécution.

## Console de supervision temps réel

Identique au plugin d'origine : les hooks journalisent les événements de session dans
`.coding-factory/live/events.jsonl` à la racine du projet observé, et la console les rejoue.

```bash
cd CodingFactory-M/coding-factory-m/console    # depuis la racine du clone
python3 server.py --project /chemin/vers/ton/projet
# puis http://127.0.0.1:4319, bouton ● Live
```

Le collecteur ne recopie que des champs connus et tronqués : nom d'agent, nom d'outil, chemin de
fichier, résumé des portes. **Jamais le contenu d'un fichier ni la sortie d'un outil.** Il n'écrit que
dans un projet de la fabrique (`coding-factory.json` à la racine ou dans `04-CODE/`, ou un dossier
`.coding-factory/` déjà présent) : installé au niveau utilisateur, il ne crée rien ailleurs. Le texte
des demandes et le dernier message des sous-agents ne sont gardés que si
`CODING_FACTORY_LIVE_TEXTE=1` est posé dans l'environnement : ils peuvent contenir un secret collé par
erreur. Et il sort toujours en code 0 : un outil d'observabilité qui casse la session qu'il observe est
pire que pas d'observabilité.

Ajouter `.coding-factory/live/` et `.unlazy/` au `.gitignore` du projet observé. La console affiche aussi
les portes de la skill `unlazy` : une ligne par appel, vert quand la preuve passe, rouge sinon.

## Serveurs MCP — Grok, Kimi et Gemini

Identiques au plugin d'origine (`mcp-servers/`, `.mcp.json` relaye les variables d'environnement,
aucune valeur stockée) :

Les serveurs demandent Python 3.10 ou plus, avec `mcp` 2 ou plus et `openai`. Une fois par poste,
sur Mac ou Linux :

```bash
python3 -m venv ~/.coding-factory/venv
```

```bash
~/.coding-factory/venv/bin/pip install "mcp>=2" openai
```

Sous Windows (PowerShell) :

```bash
py -3 -m venv "$HOME\.coding-factory\venv"
```

```bash
& "$HOME\.coding-factory\venv\Scripts\pip.exe" install "mcp>=2" openai
```

Aucun chemin n'est écrit dans `.mcp.json` : `mcp-servers/lancer.mjs` trouve le Python.

Les clés se rangent dans le trousseau du Mac, une fois, depuis un terminal qui les connaît :

```bash
security add-generic-password -U -s coding-factory -a XAI_API_KEY -w "$XAI_API_KEY"
```

```bash
security add-generic-password -U -s coding-factory -a MOONSHOT_API_KEY -w "$MOONSHOT_API_KEY"
```

```bash
security add-generic-password -U -s coding-factory -a GEMINI_API_KEY -w "$GEMINI_API_KEY"
```

L'application de bureau ne lit pas `~/.zshrc` : sans le trousseau, les serveurs y reçoivent une clé vide.

**Six valeurs à vérifier avant la première utilisation** : `GROK_MODEL`, `XAI_BASE_URL`,
`KIMI_MODEL`, `MOONSHOT_BASE_URL`, `GEMINI_MODEL`, `GEMINI_BASE_URL`. Le modèle Gemini par défaut,
`gemini-4-neon`, demande l'offre payante de l'API Google. Voir `mcp-servers/README.md`.

## Garde-fous — actions à effet externe

Aucune de ces actions n'est appliquée sans accord explicite de l'utilisateur, **quel que soit le
niveau d'autonomie** : création/modification/destruction d'une ressource cloud ; déclenchement d'un
pipeline ou d'un déploiement ; création/modification/fermeture de work items, d'Issues ou de PR ;
intégration d'une proposition d'un External Developer ; envoi de code vers une API tierce (jamais de
secret ni de donnée personnelle dans un prompt sortant) ; push vers un dépôt distant ; toute
modification DNS, WAF ou de règles de cache. S'y ajoute, propre à ce plugin : **toute migration de
données destructive**, quel que soit le moteur.

## Structure

```
coding-factory-m/
├── .claude-plugin/plugin.json
├── .mcp.json               # déclare les serveurs grok-code, kimi-code et gemini-code
├── agents/                 # 30 agents, un fichier .md par agent
├── skills/                 # 51 dossiers, un SKILL.md par skill
├── hooks/hooks.json        # collecte des événements de session
├── scripts/emit_event.py   # collecteur, sans dépendance
├── console/server.py       # serveur local SSE + console.html
├── mcp-servers/            # wrappers Grok, Kimi et Gemini + leur README
├── coding-factory.example.json
└── README.md
```

## Notes et limites connues

- **Outils des agents.** Chaque agent déclare la liste de ses outils, sauf `ux-ui-designer`. Les
  agents externes n'ont que ce dont ils ont besoin et le seul serveur MCP de leur fournisseur : ils lisent
  des réponses de modèles tiers, ils n'ont donc accès à aucun autre serveur MCP installé sur le poste.
  `ux-ui-designer` hérite de tous les outils de la séance, parce que les serveurs Mobbin et Claude Design
  dont il a besoin ne portent pas le même nom d'un poste à l'autre.
- Dérivé du plugin Coding Factory (.NET) : les skills de méthode, design, cloud, chaîne de livraison et
  arbitrage sont partagées à l'identique ; les agents et les skills de développement, de données et de
  test sont propres à l'écosystème JS/TS.
- Les commandes de workflow sont implémentées comme des **skills** invocables (`/coding-factory-m:<nom>`).
- La documentation officielle indique qu'un sous-agent ne peut pas en invoquer un autre. L'`orchestrator`
  reçoit malgré tout le tool `Task`, comme dans le plugin d'origine. **Comportement à valider à
  l'usage** : si le dispatch imbriqué ne fonctionne pas, invoquer les agents directement depuis la
  session principale.
- Un pipeline complet mobilise jusqu'à 10 agents, davantage avec les External Developers : le coût en
  jetons est nettement supérieur à une session simple. Les options `--sans-*` et le mode `pas-a-pas`
  servent à le maîtriser.
- Aucun numéro de version de Node, de paquet npm, ni aucun tarif cloud n'est codé en dur : les agents
  ont pour consigne de les lire dans le dépôt cible (`package.json`, `.nvmrc`, lockfile) ou de renvoyer
  à la documentation officielle plutôt que de les réciter.
