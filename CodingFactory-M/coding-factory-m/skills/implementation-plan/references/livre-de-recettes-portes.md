# Livre de recettes de portes — stack M (MERN, MEVN, Next full-stack)

Des portes toutes prêtes, justes pour la stack. L'agent n'invente pas ses commandes : il pioche
ici. Une porte bancale — une commande qui rend toujours « ok », un motif qui matche aussi l'échec —
ne prouve rien ; ce livre en évite la plupart.

Vocabulaire : une **porte** est une phrase de résultat plus une commande qui le prouve ; un **fichier
de portes** en regroupe plusieurs ; `<skill-dir>` est le dossier de la skill `unlazy`, lu dans
`coding-factory.json` à la clé `unlazy.skillDir` (par défaut `~/.claude/skills/unlazy`). Le format
complet est décrit dans `<skill-dir>/references/gates.md`.

## Sommaire

1. Les conventions, une fois pour toutes
2. Les commandes de preuve, par stack
3. Les portes par rôle
4. Fichier de portes d'une feuille — exemple complet
5. Fichier de portes d'une branche (recollement)
6. Fichier de portes de la release — `GATES.md`
7. Ce qu'on ne met pas dans une porte
8. Les commandes de la skill qu'on utilise vraiment

## 1. Les conventions, une fois pour toutes

- **Où vivent les fichiers.** Travail isolé : `GATES.md` à la racine du dépôt. Travail orchestré :
  `.unlazy/<scope>/` avec `PLAN.md`, `GATES.md` (la release), `gates/leaf-<n>.md` (une feuille par
  lot) et `gates/node-<n>.md` (une branche par étape de recollement). `.unlazy/` n'est **jamais
  versionné** : ajoute-le au `.gitignore`, à côté de `.coding-factory/live/`.
- **Un marqueur de succès dédié, imprimé seulement quand tout passe.** Jamais un motif vague :
  « 0 critical » se retrouve dans « 10 critical », « healthy » dans « unhealthy ». Le checker exige
  de toute façon le code de sortie 0 **et** le marqueur.
- **L'enveloppe `gate-run.mjs`.** Copie une fois `scripts/gate-run.mjs` du plugin dans
  `scripts/gates/` du projet. `node scripts/gates/gate-run.mjs test` exécute `commands.test` de
  `coding-factory.json` et n'imprime `TEST OK` que si la commande sort en 0. La clé devient le
  marqueur : `typecheck` → `TYPECHECK OK`, `scan-secrets` → `SCAN_SECRETS OK`. Pour une commande
  absente du bloc `commands`, ajoute la clé — c'est le seul endroit où une commande de projet
  s'écrit. Les arguments après `--` sont ajoutés à la commande.
  En succès, l'enveloppe recopie la ligne de résumé de l'outil de test (« Tests 89 passed (89) »
  de vitest, « Passed! - … Total: 12 » de `dotnet test`, « 7 passed » de Playwright) juste avant le
  marqueur : deux exécutions qui ne passent pas le même nombre de tests ont deux empreintes dans
  la feuille. Le marqueur reste le seul critère de la porte.
- **Des scripts Node, pas des scripts shell.** Le checker tourne sous `/bin/sh` sur macOS et Linux,
  sous `cmd.exe` sur Windows. `grep`, `tail`, `./script.sh` n'existent pas sur un poste Windows.
- **Les chemins sont relatifs au dépôt.** Un fichier de portes nommé explicitement depuis `.unlazy/`
  se lance avec `--root . --cwd .` pour que les commandes gardent la racine du dépôt.
- **Le lint d'abord.** `node <skill-dir>/scripts/gate-lint.mjs <fichier>` avant de travailler, et
  en première porte du fichier (`G0`), pour qu'il se re-vérifie avec le reste.
- **Le premier lancement demande une approbation.** `gate-check.mjs` n'exécute une commande qu'après
  `--approve`, donné après lecture de chaque `CHECK:`. C'est l'auteur de la feuille qui
  approuve et exécute ses propres portes avant de rendre ; le parent re-vérifie ensuite avec
  `--reverify`. L'approbation vit hors du dépôt
  (`~/.unlazy/approved`) et tombe dès que la commande, le dossier ou le shell change.
- **La skill n'est pas là ?** `npx skills add Leonxlnx/unlazy -g` l'installe au niveau utilisateur,
  ou copie le dossier dans `~/.claude/skills/unlazy`. Un poste
  où il manque est prévenu dès l'ouverture de séance : le collecteur des hooks (`SessionStart`)
  imprime l'alerte et la commande tant que `<skill-dir>/scripts/gate-check.mjs` est introuvable.
- **Sur Windows, un chemin complet.** `cmd.exe`, sous lequel le checker exécute les commandes, ne
  développe pas le `~` : `unlazy.skillDir` doit y être un chemin complet, par exemple
  `C:/Users/<nom>/.claude/skills/unlazy`, sinon toute commande qui cite `<skill-dir>` — la porte
  `G0` la première — échoue. L'ouverture de séance le rappelle tant que le `~` est là, skill
  présente ou non. Les approbations de commandes (`~/.unlazy/approved`) sont propres à chaque poste
  et à chaque plateforme : elles se refont sur une nouvelle machine. Le dossier `.unlazy/` et le
  hook d'arrêt ne se partagent pas non plus. Seuls `gate-run.mjs` et `lots-check.mjs`, copiés dans
  `scripts/gates/`, voyagent avec le projet.

## 2. Les commandes de preuve, par stack

Toutes passent par `gate-run.mjs` et une clé du bloc `commands`. Les clés `build`, `test`, `lint`,
`typecheck`, `run`, `a11y` et `scan-secrets` existent déjà dans `coding-factory.example.json` ; les
autres s'ajoutent au projet quand une porte en a besoin.

| Résultat à prouver | Clé `commands` | Commande derrière (MERN / MEVN) | Commande derrière (Next) | Marqueur |
|---|---|---|---|---|
| Le build de production passe | `build` | `npm run build` | `next build` | `BUILD OK` |
| Les tests passent | `test` | `vitest run` ou `jest` | idem | `TEST OK` |
| Un sous-ensemble de tests passe | `test` + `-- <chemin>` | `vitest run tests/api/favorites` | idem | `TEST OK` |
| Les types sont sains | `typecheck` | `tsc --noEmit` | `tsc --noEmit` | `TYPECHECK OK` |
| Le lint est propre | `lint` | `eslint .` | `next lint` | `LINT OK` |
| Le bout-en-bout passe | `e2e` | `playwright test` | `playwright test` | `E2E OK` |
| Aucune page n'a de violation WCAG 2.x A ou AA (axe) | `a11y` | `npx playwright test --grep @a11y` | idem | `A11Y OK` |
| Les tests de composants passent | `test-web` | `vitest run --project web` | idem | `TEST_WEB OK` |
| Le contrat d'API est valide | `api-validate` | `redocly lint openapi.yaml` ou `swagger-cli validate` | idem | `API_VALIDATE OK` |
| Le client d'API est régénéré sans diff | `api-client-check` | `npm run api:client && git diff --exit-code src/web/api` | idem | `API_CLIENT_CHECK OK` |
| La migration s'applique sur une base vide | `migrate-check` | `prisma validate && prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --exit-code` | idem | `MIGRATE_CHECK OK` |
| Aucun secret dans le dépôt ou les artefacts | `scan-secrets` | `gitleaks dir --config .gitleaks.toml --redact --verbose --no-banner .` | idem | `SCAN_SECRETS OK` |
| Aucune faille bloquante (SAST + dépendances) | `scan-security` | `semgrep --config auto --error && npm audit --audit-level=high` | idem | `SCAN_SECURITY OK` |
| L'IaC se valide | `iac-validate` | `az bicep build --file infra/main.bicep` ou `terraform validate` | idem | `IAC_VALIDATE OK` |
| La recette répond saine | `health-recette` | `node scripts/gates/health.mjs https://<hote-recette>/health` | idem | `HEALTH_RECETTE OK` |
| L'app mobile se construit | `build-mobile` | `eas build --platform all --local --non-interactive` ou `npx expo export` | — | `BUILD_MOBILE OK` |
| Les tests de l'application mobile passent | `test-mobile` | `npm --prefix apps/mobile test` (Jest, preset `jest-expo`) | — | `TEST_MOBILE OK` |

Trois remarques :

- `git diff --exit-code` sort en 1 dès qu'un fichier diffère : c'est bien un échec de porte.
- `npm audit --audit-level=high` sort en 1 s'il trouve une faille haute ou critique. En dessous, la
  porte passe : c'est le seuil choisi, il se lit dans la commande, pas dans le marqueur.
- Le script `health.mjs` est à écrire dans le projet : il appelle l'URL, exige un 200 et un corps
  attendu, sort en 1 sinon. Une porte « santé » qui se contente d'un `curl` sans vérifier le code
  ne prouve rien.

### Les portes de l'accessibilité, du mobile et des secrets

**Accessibilité — `a11y`.** Un test Playwright par page, étiqueté `@a11y`, joue axe
(`@axe-core/playwright`, dans la version de Playwright du projet) sur les règles WCAG 2.x A et AA, et
exige zéro violation. La configuration Playwright vit à la racine du dépôt, avec le serveur web à
lancer (`webServer`). Si aucun test ne porte l'étiquette, Playwright échoue (« No tests found ») : la
porte ne passe pas à vide. Les règles d'accessibilité du lint restent un complément, sans porte.

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/inscription']; // les pages du projet
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const url of PAGES) {
  test(`${url} : aucune violation WCAG A ou AA`, { tag: '@a11y' }, async ({ page }) => {
    await page.goto(url);
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}
```

```text
- [ ] G4: aucune page n'a de violation WCAG A ou AA relevée par axe
  CHECK: node scripts/gates/gate-run.mjs a11y
  EXPECT: A11Y OK
```

**Mobile — `test-mobile`.** L'application Expo a son propre framework de test : Jest, avec le preset
`jest-expo` (`"jest": { "preset": "jest-expo" }` dans son `package.json`) et React Native Testing
Library, installés par `npx expo install jest-expo jest @types/jest @testing-library/react-native --dev`.
Son script `test` est `jest`, sans le `--watchAll` de la page d'Expo : une porte doit se terminer.
Deux tests de composant prouvent les règles de `mobile-conventions` :

- `hors-ligne.test.tsx` simule NetInfo hors ligne (`jest.mock` de `useNetInfo`, qui rend
  `isConnected: false`) et exige que l'écran montre l'état hors ligne ;
- `jeton.test.tsx` joue la connexion, avec `expo-secure-store` et AsyncStorage remplacés par des
  mocks (celui d'AsyncStorage est fourni par le paquet), puis exige que `setItemAsync` ait reçu le
  jeton et que le contenu entier d'AsyncStorage ne le contienne pas.

Le motif après `--` choisit le fichier de test ; s'il n'en trouve aucun, Jest échoue :

```text
- [ ] G5: l'écran montre l'état hors ligne quand le réseau est coupé
  CHECK: node scripts/gates/gate-run.mjs test-mobile -- hors-ligne
  EXPECT: TEST_MOBILE OK

- [ ] G6: à la connexion, le jeton va dans expo-secure-store et jamais dans AsyncStorage
  CHECK: node scripts/gates/gate-run.mjs test-mobile -- jeton
  EXPECT: TEST_MOBILE OK
```

**Secrets — `scan-secrets`.** `gitleaks detect` est déprécié depuis la 8.19. La porte lance
`gitleaks dir`, qui lit les fichiers tels qu'ils sont sur le disque : un fichier modifié ou créé, pas
encore commité, est vu avant le commit, ce qui est le moment de la porte. `gitleaks git` ne lit que
l'historique, et son mode `--pre-commit` ne voit pas un fichier nouveau qui n'est pas encore ajouté :
il sert à la CI, pas à la porte d'une feuille. `gitleaks dir` ne lit pas `.gitignore` ; ses règles
par défaut écartent déjà `node_modules`, `.git` et les fichiers de verrouillage, et le fichier
`.gitleaks.toml` à la racine du projet écarte les sorties de build :

```toml
# Règles par défaut de gitleaks, plus les sorties de build : jamais versionnées, et gitleaks dir ne lit pas .gitignore.
[extend]
useDefault = true

[[allowlists]]
description = "Sorties de build web et mobile"
paths = ['''(?:^|/)(?:dist|\.next|\.expo|coverage|playwright-report|test-results)/''']
```

`--redact` masque le secret, `--verbose` donne le fichier, la ligne et la règle. gitleaks 8.19 ou
plus est installé sur le poste (`gitleaks version`) ; sans lui, ou sans `.gitleaks.toml`, la porte
échoue.

**Quand une porte rougit**, corrige ce que nomme sa sortie, puis relance la même porte jusqu'au vert.
On ne retire ni la page, ni la règle, ni le test pour la faire passer.

## 3. Les portes par rôle

| Agent | Portes typiques | Qui re-vérifie |
|---|---|---|
| **backend-developer** | `test` (ciblé puis complet), `typecheck`, `migrate-check`, `api-validate`, `scan-secrets`, contrôle négatif 401/403 | architecte ou qa-tester |
| **frontend-developer** | `test-web`, `build`, `api-client-check`, `lint`, `a11y`, `scan-secrets` ; états vide / erreur / chargement couverts par un test | architecte ou qa-tester |
| **mobile-developer** | `build-mobile`, `test-mobile` (le test hors ligne et le test du jeton), `scan-secrets` ; le cas hors-ligne et l'erreur réseau sont des portes, pas des intentions | architecte ou qa-tester |
| **qa-tester** | `e2e`, non-régression (`test` complet après intégration), contrôles négatifs — propriétaire des portes de recollement (`node-*.md`) | architecte |
| **security-tester** | `scan-security`, `scan-secrets` ; **la barrière de production est une porte manuelle bloquante** (G310 de la release) | architecte, revue manuelle |
| **devsecops-engineer** | `health-recette` **après** un déploiement lancé par l'utilisateur ; le retour arrière est une porte manuelle — voir §6 | architecte |
| **cloud-engineer** | `iac-validate`, `scan-secrets` sur les artefacts d'infrastructure | devsecops, architecte |
| **doc-writer** | chaque affirmation de la doc vérifiée contre le code : une commande par affirmation vérifiable (`node scripts/gates/doc-check.mjs`), le reste en porte manuelle citant le fichier et la ligne | architecte |
| **code-reviewer** | aucune porte à lui : il **lint** les fichiers de portes des autres (`gate-lint.mjs --strict`) et audite leur honnêteté — voir la skill `review` | rend un rapport |
| **product-manager**, **project-manager**, **ux-ui-designer** | portes manuelles : critère couvert, périmètre tenu, maquette conforme — chacune avec le fait qui la prouve | revue |
| **ext-\*-grok / ext-\*-kimi / ext-\*-gemini** | mêmes portes que l'agent interne correspondant ; la proposition n'est déposée **qu'avec un fichier de portes qui passe**, et l'agent interne le re-vérifie **en isolation** | l'agent interne |

## 4. Fichier de portes d'une feuille — exemple complet

Fichier réel : `exemples/leaf-backend.md`. Il passe le lint et le contrôle de forme. Le voici :

```markdown
# Gates: endpoints favoris (feuille leaf-1 du scope favoris)

OWNS: src/api/favorites/**, tests/api/favorites/**

Scope: créer, lister et retirer un favori, avec validation des entrées et contrôle d'accès par rôle

- [ ] G0: ce fichier de portes énonce des résultats qui peuvent échouer
  CHECK: node <skill-dir>/scripts/gate-lint.mjs .unlazy/favoris/gates/leaf-1.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: les routes POST, GET et DELETE /favorites appliquent validation, authentification et accès par rôle
  CHECK: node scripts/gates/gate-run.mjs test -- tests/api/favorites
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] G4: un appel sans jeton reçoit 401 et un rôle non autorisé reçoit 403
  CHECK: node scripts/gates/gate-run.mjs test -- tests/api/favorites/acces.negatif.test.ts
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] G6: le plan d'implémentation a été rouvert et les écarts consignés
  EVIDENCE: pending
```

Quatre règles pour une porte honnête :

- Le titre décrit un **résultat**, pas une activité.
- La commande **peut échouer**, et n'imprime son marqueur que si tout passe.
- La commande **n'imprime jamais de secret**. La sortie d'échec reste visible dans le terminal ;
  on relit donc les fichiers de portes et le journal avant de les partager.
- `EVIDENCE:` reste `pending` tant que la commande n'a pas tourné et réussi pour de vrai. Une
  feuille rendue avec une preuve `pending` est refusée et revient en reprise.

## 5. Fichier de portes d'une branche (recollement)

Fichier réel : `exemples/node-recollement.md`. Une branche prouve ce qu'une somme de feuilles vertes
ne prouve pas : que l'ensemble tient. Sa première porte re-vérifie **chaque feuille nommée** avec
`--reverify` (jamais `--status`) ; les suivantes testent les interfaces, le bout-en-bout et la
non-régression une seule fois, sur le résultat composé. Une porte de bout-en-bout dupliquée dans
chaque feuille est plus lente et prouve moins.

## 6. Fichier de portes de la release — `GATES.md`

Fichier réel : `exemples/GATES-release.md`. Propriétaire : l'architecte. La skill `ship` le
re-vérifie avant tout verdict. Ses sections, dans l'ordre : contrat (G001), branches re-vérifiées
(G100), qualité et build (G200, G205, G210), sécurité (G300, G310), recette (G400, G410),
bout-en-bout (G500), décision (G999).

Deux portes y sont **manuelles par nature**, et ce n'est pas une faiblesse :

- **G310** — le verdict du security-tester. Bloquant : une faille critique non corrigée rend NON PRET
  sans arbitrage. Si l'utilisateur n'a pas demandé le test sur recette, la preuve est la mention
  « test de sécurité non demandé — risque assumé par l'utilisateur », consignée.
- **G410** — le retour arrière. **Une porte ne déploie jamais et ne rollbacke jamais** : ce sont des
  actions à effet externe, qui exigent l'accord explicite de l'utilisateur (garde-fous du plugin).
  La porte **observe** : G400 vérifie la santé d'un déploiement que l'utilisateur a lancé ; G410
  consigne qu'un retour arrière a été exécuté et que la santé est revenue.
- **G999** — décision humaine assistée : l'architecte ferme, l'utilisateur garde le dernier mot sur
  les risques résiduels.

## 7. Ce qu'on ne met pas dans une porte

- `echo ok`, `true`, `node -e "console.log('ok')"` : syntaxiquement valides, inutiles.
- Un chiffre recopié du brief dans `EXPECT:` : fais-le calculer par la commande.
- `EXPECT: /^$/` sur une commande dont la sortie « vide » peut recevoir un avertissement npm : prends
  le marqueur de `gate-run.mjs`.
- `EXPECT: Build succeeded` ou `Passed!` : ce sont des textes d'outils, dépendants de la langue du
  poste et de la version. Le marqueur vient de l'enveloppe, pas de l'outil.
- Une commande qui déploie, qui pousse, qui crée une ressource cloud, qui ferme un work item.
- `gitleaks detect` : déprécié depuis la 8.19. La porte lance `gitleaks dir` — voir §2.
- Une commande héritée qu'on n'a pas lue — ni ses scripts appelés. Un fichier de portes venu d'un
  agent externe se re-vérifie dans une copie de travail jetable.
- Le hook d'arrêt de la skill installé sans l'accord de l'utilisateur.

## 8. Les commandes de la skill qu'on utilise vraiment

```text
node <skill-dir>/scripts/gate-lint.mjs <fichier>                       lint (jamais d'exécution)
node <skill-dir>/scripts/gate-check.mjs --status <fichier>             lire l'état, sans exécuter
node <skill-dir>/scripts/gate-check.mjs --approve <fichier>            approuver puis exécuter (l'auteur, avant de rendre)
node <skill-dir>/scripts/gate-check.mjs --root . --cwd . --reverify <fichier>   re-vérifier (parent)
node <skill-dir>/scripts/gate-check.mjs --scope <s> --leaf leaf-1 --claim       revendiquer OWNS
node <skill-dir>/scripts/gate-check.mjs --scope <s> --leaf leaf-1 --release     libérer
node <skill-dir>/scripts/gate-check.mjs --scope <s> --log "leaf-1 verified"     journaliser
node scripts/gates/lots-check.mjs --scope <s>                          partition des lots (work-lots)
```

Codes de sortie de `gate-check.mjs` : 0 tout est vert ; 1 une porte est ouverte ou abandonnée
(`HANDOFF REQUIRED`) ; 2 fichier malformé ou usage ; 3 conflit de revendication.
