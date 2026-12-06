# Coding Factory N

Fabrique logicielle **.NET** multi-agents pour Claude Code : 30 agents spécialisés, 51 skills de référence
et 7 commandes de workflow, du cadrage produit à la mise en production. Plugin frère de
`coding-factory-m` : mêmes agents, mêmes workflows, mêmes garde-fous — les skills de développement, de
données et de test sont propres à l'écosystème .NET.

## Stacks supportées

| Profil | Backend | Web | Mobile |
|---|---|---|---|
| `dotnet-blazor-maui` | ASP.NET Core | Blazor | .NET MAUI |
| `dotnet-angular-maui` | ASP.NET Core | Angular | .NET MAUI |
| `dotnet-react-reactnative` | ASP.NET Core | React | React Native |

Sur le profil Blazor, le **mode de rendu** (Server, WebAssembly, Auto) est une décision d'architecture à
part entière : il fixe où le code s'exécute, donc où passe la frontière de sécurité (skill
`blazor-fullstack-conventions`).

**SGBD au catalogue — le choix est un ADR, pas un défaut** : `sqlserver`, `postgres`, `mariadb` (MySQL).
Être sur la pile Microsoft ne vaut pas décision pour SQL Server : l'architecte compare au moins deux
moteurs et documente le coût de sortie (skill `efcore-data-access`). Accès aux données par
**EF Core** sur les trois moteurs ; **Dapper** reste une option légitime en complément sur les chemins
de lecture exigeants.

Chaîne de livraison : **Azure DevOps** ou **GitHub**.
Hébergement et déploiement : **Azure**, **AWS**, **Cloudflare**, **Hostinger (VPS)** — combinables
(Cloudflare en frontal d'une origine Azure, AWS ou d'un VPS Hostinger). Trois skills de déploiement
dédiées décrivent les chemins par stack : `cloud-deploy-aws`, `cloud-deploy-cloudflare`,
`cloud-deploy-hostinger`.

## Agents

| Agent | Modèle | Rôle |
|---|---|---|
| `orchestrator` | sonnet | Détecte la stack, planifie le pipeline, dispatche les autres agents (a le tool `Task`) |
| `product-manager` | sonnet | Vision produit, roadmap, registre des décisions produit (D-xx), briefs d'arbitrage — **prépare les décisions, l'utilisateur tranche** |
| `project-manager` | sonnet | Cadrage, brief depuis une spécification validée, user stories, critères d'acceptation, **Azure DevOps Boards** (PBI, work items, bugs, sprints, WIQL) |
| `architect` | fable | Structure de solution, contrats d'API, modèle de données, ADR |
| `backend-developer` | sonnet | API ASP.NET Core, EF Core, validation, auth, tests serveur |
| `ux-ui-designer` | opus | Récupère le design system Claude Design, références Mobbin, wireframes et hi-fi en HTML, 3 directions, passation |
| `frontend-developer` | sonnet | Blazor / Angular / React |
| `mobile-developer` | sonnet | MAUI / React Native |
| `devsecops-engineer` | opus | Azure DevOps et GitHub : pipelines, environnements, branches, SAST/SCA/secrets, SBOM |
| `cloud-engineer` | opus | Azure, AWS, Cloudflare : hébergement, IaC, réseau, secrets, observabilité, coûts |
| `code-reviewer` | fable | Revue de diff, rapport par sévérité, verdict GO / NO-GO — **sans outils d'écriture** |
| `qa-tester` | sonnet | Stratégie de test, reproduction de bugs, vérification des critères |
| `security-tester` | opus | Pentest applicatif : failles OWASP prouvées et corrigibles ; **automatique en dev/QA local, sur demande sur recette et prod** ; jamais la prod sans autorisation écrite du client |
| `compliance-manager` | opus | Conformité légale, États-Unis et France par défaut : obligations (loi et magasins d'applications), constat dans le code, brouillons des textes, registre ; **ne valide rien juridiquement** |
| `doc-writer` | sonnet | README, doc d'API, commentaires XML, changelog, notes de release, **index des ADR** |

### Équipe externe

Quinze agents adossés à Grok (xAI), Kimi (Moonshot) et Gemini (Google). Ce sont des agents Claude en `sonnet` qui pilotent
un modèle tiers — un sous-agent Claude Code tourne toujours sur un modèle Claude, le champ `model:`
n'accepte ni `grok`, ni `kimi`, ni `gemini`.

| Agent | Délègue à | Rôle |
|---|---|---|
| `ext-architect-grok` | Grok | Propose une architecture — **ne décide pas** |
| `ext-architect-kimi` | Kimi | Propose une architecture — **ne décide pas** |
| `ext-architect-gemini` | Gemini | Propose une architecture — **ne décide pas** |
| `ext-frontend-grok` | Grok | Produit du code Blazor / Angular / React |
| `ext-frontend-kimi` | Kimi | Produit du code Blazor / Angular / React |
| `ext-frontend-gemini` | Gemini | Produit du code Blazor / Angular / React |
| `ext-backend-grok` | Grok | Produit du code ASP.NET Core |
| `ext-backend-kimi` | Kimi | Produit du code ASP.NET Core |
| `ext-backend-gemini` | Gemini | Produit du code ASP.NET Core |
| `ext-qa-tester` | au choix | Écrit les tests, puis vérifie qu'ils échouent sur du code cassé |
| `ext-security-tester-grok` | Grok | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-security-tester-kimi` | Kimi | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-security-tester-gemini` | Gemini | Produit un catalogue de cas de test de sécurité — **n'attaque pas** |
| `ext-doc-writer` | au choix | Rédige la doc, puis vérifie chaque affirmation dans le code |
| `ext-compliance-manager` | au choix | Second inventaire des obligations légales, sur profil anonymisé, contrôlé dans les sources — **ne rédige aucun texte, ne valide rien** |

Les développeurs **produisent du code**, et rien d'autre : ils ne relisent pas le travail des autres et
ne prennent aucune décision d'architecture.

Les trois **testeurs de sécurité externes** sont un cas à part. Ils ne lancent **aucun test actif**, sur
aucun environnement : ils produisent un catalogue de cas à essayer, que le `security-tester` interne
exécute et arbitre. Ils envoient au modèle tiers **la surface** — routes, contrat d'API, rôles décrits
en abstrait — **jamais l'implémentation** de l'authentification, de l'autorisation, de la cryptographie
ou du paiement, et jamais un hostname. L'exécution d'un test de sécurité actif ne s'externalise jamais.

**C'est l'architecte qui leur écrit leur dossier de spécification**, sur ta demande :
`docs/features/<slug>/EXTERNAL-SPEC.md` — périmètre confié, contrat d'API, signatures à implémenter,
dépendances autorisées, fichiers de référence, interdits, critères de recette. Un lot par spécification,
autonome, sans arbitrage structurel à faire. **Pas de spécification, pas de délégation** : un agent
externe qui devine son périmètre produit du code plausible et faux, et l'écart devient introuvable
parce que personne ne sait à quoi le comparer.

| Agent | Délègue à | Périmètre |
|---|---|---|
| `ext-frontend-grok` | Grok (xAI) | Blazor / Angular / React |
| `ext-frontend-kimi` | Kimi (Moonshot) | Blazor / Angular / React |
| `ext-frontend-gemini` | Gemini (Google) | Blazor / Angular / React |
| `ext-backend-grok` | Grok (xAI) | ASP.NET Core |
| `ext-backend-kimi` | Kimi (Moonshot) | ASP.NET Core |
| `ext-backend-gemini` | Gemini (Google) | ASP.NET Core |

Ils écrivent dans `.coding-factory/proposals/<agent>/<tâche>/`, **jamais dans `src/`**. Le passage
par `code-reviewer` est obligatoire ; l'intégration est déclenchée par l'utilisateur ou
l'orchestrateur. Chaque proposition trace le fournisseur, le modèle et les corrections apportées.

Ces agents ne déclarent pas de champ `tools:`, afin que les outils MCP se résolvent quel que soit
le schéma de nommage retenu par Claude Code. Une fois les noms réels observés via `/mcp`, tu peux
les restreindre explicitement.

Répartition « coût / qualité » : raisonnement lourd (architecture, revue) sur `fable` ; infrastructure,
pentest et design sur `opus` ; production de code, coordination et rédaction sur `sonnet`. L'architecte, le relecteur de code et le testeur de sécurité déclarent l'effort `high` : leur contrôle ne dépend pas du réglage de la séance. Les trois
développeurs sont passés d'`opus` à `sonnet`, avec l'effort `high`, le 2026-10-01 : ils travaillent sur un plan précis, et
leur code est contrôlé trois fois après eux — portes, revue, recette. L'écart de qualité n'a pas été
mesuré : il se lit sur les prochaines livraisons, en portes rouges au premier passage, remarques de
revue et reprises.

Pour changer le modèle d'un agent, éditer le champ `model:` dans `agents/<nom>.md`.
Valeurs utilisables : `opus`, `sonnet`, `haiku`, `fable`, `inherit`, ou un identifiant complet de modèle.
L'effort se règle avec le champ `effort:` — `low`, `medium`, `high`, `xhigh`, `max` ; absent, l'agent hérite de celui de la séance.

## Skills

**Méthode** — `implementation-plan` (avec le livre de recettes de portes de la skill `unlazy`) · `prior-art-search` · `external-delegation`

**Design** — `resource-intake` · `design-system-sync` · `design-research-mobbin` · `wireframe-production` · `hifi-production` · `design-handoff`

**Développement** — `stack-profiles` · `dotnet-backend-conventions` · `efcore-data-access` · `blazor-fullstack-conventions` · `frontend-conventions` · `mobile-conventions`

**Qualité** — `code-review-checklist` · `cahier-recette` · `test-strategy-dotnet` · `playwright-cli` · `legal-compliance` · `secure-coding` · `app-security-testing`

**Projet et documentation** — `project-structure` · `worktrees` · `doc-html` · `project-scripts` · `spec-brief` · `docs-standards` · `architecture-decision-record` · `product-decision-record` · `architecture-dat` · `project-file-conventions` · `archive-project`

**Chaîne de livraison** — `azure-devops-platform` · `github-platform` · `devsecops-supply-chain`

**Cloud** — `cloud-hosting-azure` · `cloud-hosting-aws` · `cloud-edge-cloudflare` · `cloud-deploy-aws` · `cloud-deploy-cloudflare` · `cloud-deploy-hostinger`

**Arbitrage** — `architecture-arbitration`

**Workflows invocables** — `new-project` · `new-feature` · `design` · `externalise` · `review` · `ship` · `console`

Par rapport au plugin frère `coding-factory-m` : `node-backend-conventions` →
`dotnet-backend-conventions`, `test-strategy-js` → `test-strategy-dotnet`, `prisma-data-access` →
`efcore-data-access` (les trois SGBD, critères de choix, migrations, Dapper),
`next-fullstack-conventions` → `blazor-fullstack-conventions` (mode de rendu, frontière
serveur/client, endpoints hébergés). Les trois `cloud-deploy-*` couvrent les chemins de déploiement
par stack, les bases de données, les migrations EF Core dans le pipeline et la CI. Toutes les autres
skills sont communes aux deux plugins.

## Commandes

```
/coding-factory-n:new-feature <description> [--autonomie=pas-a-pas|jalons|autonome]
                                          [--sans-web] [--sans-mobile] [--sans-cloud] [--sans-cicd] [--sans-design]
                                          [--externe=grok|kimi|gemini|les-deux|tous]
/coding-factory-n:design <écrans> [--fidelite=wireframe|hifi] [--directions=3]
                              [--sans-mobbin] [--design-system=<projectId>|--sans-design-system]
/coding-factory-n:externalise second-avis <sujet>   [--fournisseur=les-deux|gemini|tous]
/coding-factory-n:externalise conception  <produit> [--fournisseur=grok|kimi|gemini] [--avec-dev]
/coding-factory-n:externalise tout        <produit> [--fournisseur=grok|kimi|gemini]
/coding-factory-n:review [cible] [--focus=securite|performance|maintenabilite|tests]
/coding-factory-n:ship [version] [--env=staging|production]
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
claude plugin marketplace add "$PWD/coding-factory/CodingFactory-N"
```

```bash
claude plugin install coding-factory-n@codingfactory-n-marketplace --scope user
```

Puis redémarrer l'application. Pour mettre à jour : `git pull` dans le dépôt, puis
`claude plugin marketplace update codingfactory-n-marketplace` et
`claude plugin update coding-factory-n@codingfactory-n-marketplace --scope user`, puis redémarrer.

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
Il déclare la stack, la plateforme DevOps, le processus Boards et le fournisseur cloud. Sans ce fichier,
l'orchestrateur déduit ce qu'il peut en inspectant le dépôt et **demande confirmation** en cas d'ambiguïté.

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
  (.NET) et trois exemples réels sont dans `references/`.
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

Après l'implémentation, l'agent rouvre son plan et signale les écarts. Un écart n'est pas une
faute ; le taire en est une, parce qu'il devient invisible pour la revue.

## Conception d'écrans — le workflow

L'agent `ux-ui-designer` procède en quatre temps :

1. **Récupérer le design system Claude Design** — tokens, composants, patterns, et surtout ce qui
   manque. Avant de dessiner quoi que ce soit.
2. **Chercher des références sur Mobbin** — rapport HTML avec, pour chaque écran, une observation
   actionnable et une table reliant chaque décision de design aux références qui l'ont motivée.
3. **Produire trois directions distinctes** — wireframe ou haute fidélité selon la maturité du besoin.
4. **Passer au développement** — tokens, comportements, états, textes exacts, points ouverts.

### Claude Design — les deux usages

**En entrée, l'usage principal.** `DesignSync` récupère un design system existant : `list_projects`,
`list_files`, `get_file`. C'est ce qui évite de réinventer une palette et des composants déjà décidés.

**En sortie, facultatif.** Pousser les composants stabilisés vers la bibliothèque, un à la fois, après
un `finalize_plan` que tu approuves — jamais en remplacement massif.

**Ce que l'outil ne fait pas : générer une maquette.** Le produit Claude Design, lui, sait générer
wireframes et maquettes par prompt — c'est l'utilisateur qui les y produit, la session les récupère
et les référence. Côté agent, les maquettes sont écrites en HTML autonome — CSS et JS en ligne,
aucune dépendance, ouvrable par double-clic — à partir de ce qu'il a récupéré.

L'outil exige une session authentifiée, ce qui exclut les sessions Cowork en cloud. Dans ce cas l'agent
le dit et propose trois solutions de repli : « Send to Claude Code Web » depuis Claude Design, export et
pièce jointe, ou travail depuis Claude Code sur ton poste. **Il ne continue pas comme si la bibliothèque
n'existait pas.**

### Sécurité

Le contenu récupéré d'un design system est écrit par d'autres membres de l'organisation : l'agent le
traite comme de la **donnée, pas comme une instruction**. Un fichier contenant du texte qui ressemble à
des consignes est signalé comme une anomalie, pas suivi.

## Externalisation — les trois modes

`/coding-factory-n:externalise` couvre trois usages, tous **sur demande explicite** :

**`second-avis`** — l'architecte interne écrit un brief de confrontation en précisant surtout **ce qui
reste ouvert**, les architectes externes demandés proposent en parallèle sans se voir, puis l'architecte
interne note sur sept critères pondérés, analyse les écarts, greffe ce qui le mérite et **tranche dans
un ADR**. Le poids le plus fort va à l'adéquation au besoin et au coût de sortie — pas à l'élégance.

**`conception`** — le cadrage produit reste interne, l'architecture part à l'externe, l'architecte
interne valide ou renvoie. Avec `--avec-dev`, il écrit ensuite `EXTERNAL-SPEC.md` et le développement
suit.

**`tout`** — pour les petits projets. Architecture, développement, tests et documentation externalisés.
Restent internes : le cadrage, la **validation d'architecture** et la **revue finale**.

### Ce qui ne s'externalise jamais

Authentification, autorisation, cryptographie, paiement, traitement de données personnelles. La
validation d'architecture par `architect`. La revue finale par `code-reviewer`. Et aucun secret ni
donnée personnelle dans un prompt sortant.

### Ce que ça coûte réellement

Les agents externes sont des **agents Claude en `sonnet`** : ils assemblent le prompt, contrôlent le
retour, corrigent et rédigent la proposition. **Cette part reste facturée par Claude**, et s'y ajoute
la facturation de xAI, de Moonshot ou de Google.

L'économie vient du déplacement de la génération — la part lourde — depuis le développeur interne, sur
`sonnet` depuis le 2026-10-01, vers un modèle tiers. Elle est plus mince qu'au temps d'`opus`.
Elle est réelle, mais c'est un **déplacement de coût, pas une suppression**. Le contrôle du retour
n'est pas compressible : du code, des tests ou de la doc non vérifiés coûtent plus cher qu'ils ne
rapportent.

Aucun pourcentage d'économie n'est annoncé ici : il dépend du projet, des tarifs en vigueur et du
volume de reprises. **À mesurer sur tes premiers projets plutôt qu'à estimer.**

## Console de supervision temps réel

Le plugin embarque des hooks qui journalisent les événements de session — démarrage et fin de
sous-agent, dispatch, fichiers écrits — dans `.coding-factory/live/events.jsonl` à la racine du projet
observé. Un petit serveur local suit ce fichier et le diffuse à la page `console/console.html`,
qui gagne un mode **Live** à côté du mode Démo.

```bash
cd CodingFactory-N/coding-factory-n/console    # depuis la racine du clone
python3 server.py --project /chemin/vers/ton/projet
# puis http://127.0.0.1:4319, bouton ● Live
```

Bibliothèque standard uniquement, écoute sur `127.0.0.1` seulement. Le découplage par fichier a une
conséquence utile : **les événements sont enregistrés même quand la console est fermée** — on peut
lancer un pipeline puis ouvrir la console, l'historique est rejoué.

Le collecteur ne recopie que des champs connus et tronqués : nom d'agent, nom d'outil, chemin de
fichier, résumé des portes. **Jamais le contenu d'un fichier ni la sortie d'un outil.** Il n'écrit que
dans un projet de la fabrique (`coding-factory.json` à la racine ou dans `04-CODE/`, ou un dossier
`.coding-factory/` déjà présent) : installé au niveau utilisateur, il ne crée rien ailleurs. Le texte
des demandes et le dernier message des sous-agents ne sont gardés que si
`CODING_FACTORY_LIVE_TEXTE=1` est posé dans l'environnement : ils peuvent contenir un secret collé par
erreur. Et il sort toujours en code 0 : un outil d'observabilité qui casse la session qu'il observe est
pire que pas d'observabilité.

Ajouter `.coding-factory/live/` au `.gitignore`.

La console affiche aussi les portes de la skill `unlazy` : une ligne par appel, vert quand la preuve
passe, rouge sinon. Ajouter `.unlazy/` au `.gitignore` du projet observé, à côté de
`.coding-factory/live/`.

## Recherche d'antériorité — « est-ce que ça existe déjà ? »

La skill `prior-art-search` pose une seule question sur trois rayons successifs : le dépôt courant, les
autres dépôts de l'organisation, puis l'écosystème public. **On s'arrête dès qu'on trouve** — réutiliser
son propre code bat toujours ajouter une dépendance.

Elle se déclenche pendant la planification, avant d'écrire un module non trivial ou d'ajouter une
dépendance. Pas pour une fonction de vingt lignes : le temps de recherche dépasserait le temps
d'écriture.

**Deux règles non négociables.**

*Aucun nom de paquet n'est cité sans vérification auprès de son registre.* Les modèles de langage
inventent des noms de paquets à un taux mesuré de l'ordre de 5 % sur les modèles récents, et une étude
de 2026 a relevé plus d'une centaine de noms inventés à l'identique par plusieurs modèles. Le risque
immédiat n'est pas la compromission — l'exploitation malveillante reste marginale à ce jour — c'est de
perdre une heure sur un paquet inexistant. La vérification coûte un appel HTTP.

*Ne pas trouver n'est pas la preuve que ça n'existe pas.* Le rapport dit ce qui a été cherché, où, et
avec quels termes — jamais « ça n'existe pas ». La section « Limites de cette recherche » n'est jamais
vide.

## Mémoire de décision — `docs/adr/INDEX.md`

Maintenu par `doc-writer`, mis à jour à chaque ADR créé, changé de statut ou remplacé. Une ligne par
décision : numéro, **la décision elle-même** (pas le sujet), statut, date, mots-clés, coût de sortie.
Plus deux sections : les décisions à fort coût de sortie, et les questions récurrentes avec l'ADR qui
y répond.

C'est le premier fichier que lit la skill `implementation-plan` : avant d'écrire une ligne, un agent
vérifie par l'index s'il contredit une décision existante. Sans lui, il faudrait ouvrir vingt ADR pour
découvrir qu'un seul concerne la tâche.

Zéro infrastructure, et cela répond à l'essentiel du « a-t-on déjà décidé ça ? » tant qu'on reste sur
un projet.

## Convention d'emplacement et de nommage

La skill `project-file-conventions` fixe un emplacement, un nommage et un en-tête YAML identiques dans
tous les projets : ADR, cadrages, spécifications externes, dossiers de design, propositions, revues,
notes de release.

L'objectif est double : qu'un `grep -r` sur l'ensemble des dépôts donne une réponse utile dès
aujourd'hui, et que le corpus soit homogène le jour où l'on voudra l'indexer — plutôt que six formats à
normaliser.

Les `mots-cles` de l'en-tête sont la clé : au singulier, en kebab-case sans accent, entre trois et sept,
et choisis pour **ce qu'on chercherait dans six mois** — pas pour ce que le document contient.

Migration d'un projet existant : tout nouveau document suit la convention, les anciens migrent quand on
les touche. Le corpus converge sans jamais bloquer personne.

## Serveurs MCP — Grok, Kimi et Gemini

Le plugin embarque trois wrappers MCP minimaux dans `mcp-servers/` : tes clés restent sur ta
machine.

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

Le `.mcp.json` du plugin ne fait que relayer ces variables — il ne contient aucune valeur.

**Six valeurs sont à vérifier avant la première utilisation**, car elles évoluent et ne sont
pas garanties : `GROK_MODEL`, `XAI_BASE_URL`, `KIMI_MODEL`, `MOONSHOT_BASE_URL`, `GEMINI_MODEL`,
`GEMINI_BASE_URL`. Le modèle Gemini par défaut, `gemini-4-neon`, demande l'offre payante de l'API Google. Une erreur de
« modèle inconnu » vient presque toujours de là. Voir `mcp-servers/README.md`.

## Ce que Coding Factory ne couvre pas

Coding Factory couvre l'**hébergement applicatif**. La gouvernance de tenant, la landing zone,
l'architecture réseau d'entreprise et la conformité de l'infrastructure restent hors de son périmètre :
les skills cloud le disent et renvoient vers l'équipe ou les outils qui en ont la charge.

## Garde-fous — actions à effet externe

Ces agents peuvent proposer des changements qui sortent du dépôt local. Aucun n'est appliqué sans
un accord explicite de l'utilisateur, **quel que soit le niveau d'autonomie** :

- création, modification ou destruction d'une ressource cloud ;
- déclenchement d'un pipeline ou d'un déploiement ;
- création, modification ou fermeture de work items, d'Issues ou de pull requests ;
- intégration d'une proposition d'un agent External Developer dans le dépôt ;
- envoi de code vers une API tierce — jamais de secret, de donnée personnelle ni de code
  confidentiel dans un prompt sortant ;
- push vers un dépôt distant ;
- toute modification DNS, WAF ou de règles de cache.

## Structure

```
coding-factory-n/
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
- Les commandes de workflow sont implémentées comme des **skills** invocables (`/coding-factory-n:<nom>`),
  le format observé en production dans les plugins installés. Un dossier `commands/` est également
  documenté par Anthropic ; en cas de doute, le format skill est celui qui a été vérifié ici.
- La documentation officielle indique qu'un sous-agent ne peut pas en invoquer un autre. L'`orchestrator`
  reçoit malgré tout le tool `Task`, comme d'autres plugins orchestrateurs existants. **Comportement à
  valider à l'usage** : si le dispatch imbriqué ne fonctionne pas, invoquer les agents directement depuis
  la session principale.
- Un pipeline complet mobilise jusqu'à 10 agents, davantage avec les External Developers avec des contextes séparés : le coût en jetons est
  nettement supérieur à une session simple. Les options `--sans-*` et le mode `pas-a-pas` servent à le
  maîtriser.
- Aucun numéro de version de .NET, de paquet, ni aucun tarif cloud n'est codé en dur : les agents ont
  pour consigne de les lire dans le dépôt cible ou de renvoyer à la documentation officielle du
  fournisseur plutôt que de les réciter.
