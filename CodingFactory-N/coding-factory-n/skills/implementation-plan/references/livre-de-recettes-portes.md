# Livre de recettes de portes — stack N (ASP.NET Core, Blazor, Angular, React, MAUI)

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
- **Un marqueur de succès dédié, imprimé seulement quand tout passe.** Jamais un texte d'outil :
  `dotnet build` imprime « Build succeeded » sur un poste anglais et « Génération réussie » sur un
  poste français ; `dotnet test` imprime « Passed! » ou « Réussi ! ». Une porte qui attend l'un de
  ces textes se ferme au changement de langue. Le checker exige de toute façon le code de sortie 0
  **et** le marqueur : le marqueur vient donc de l'enveloppe, pas de l'outil.
- **L'enveloppe `gate-run.mjs`.** Copie une fois `scripts/gate-run.mjs` du plugin dans
  `scripts/gates/` du projet. `node scripts/gates/gate-run.mjs test` exécute `commands.test` de
  `coding-factory.json` et n'imprime `TEST OK` que si la commande sort en 0. La clé devient le
  marqueur : `build` → `BUILD OK`, `scan-secrets` → `SCAN_SECRETS OK`. Pour une commande absente du
  bloc `commands`, ajoute la clé — c'est le seul endroit où une commande de projet s'écrit. Les
  arguments après `--` sont ajoutés à la commande.
  En succès, l'enveloppe recopie la ligne de résumé de l'outil de test (« Tests 89 passed (89) »
  de vitest, « Passed! - … Total: 12 » de `dotnet test`, « 7 passed » de Playwright) juste avant le
  marqueur : deux exécutions qui ne passent pas le même nombre de tests ont deux empreintes dans
  la feuille. Le marqueur reste le seul critère de la porte.
- **Des scripts Node, pas des scripts PowerShell ni shell.** Le checker tourne sous `/bin/sh` sur
  macOS et Linux, sous `cmd.exe` sur Windows. `pwsh` n'est pas installé partout, `grep` et `./x.sh`
  n'existent pas sur un poste Windows. Node est déjà là pour le front.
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

Toutes passent par `gate-run.mjs` et une clé du bloc `commands`. Les clés `build`, `test`, `run`,
`a11y` et `scan-secrets` existent déjà dans `coding-factory.example.json` ; les autres s'ajoutent au
projet quand une porte en a besoin. Les types sont vérifiés par le build : pas de clé `typecheck` côté .NET.

| Résultat à prouver | Clé `commands` | Commande derrière (.NET) | Front Angular / React, si séparé | Marqueur |
|---|---|---|---|---|
| La solution compile, sans avertissement nouveau | `build` | `dotnet build -warnaserror` | `npm run build` (clé `build-web`) | `BUILD OK` |
| Les tests passent | `test` | `dotnet test --settings tests.runsettings` | `npm test -- --watch=false` (clé `test-web`) | `TEST OK` |
| Un sous-ensemble de tests passe | `test` + `-- <projet> --filter …` | `dotnet test --settings tests.runsettings tests/App.Api.Tests --filter FullyQualifiedName~Favorites` | — | `TEST OK` |
| Le format et les analyseurs sont propres | `lint` | `dotnet format --verify-no-changes` | `npx eslint .` (clé `lint-web`) | `LINT OK` |
| Le bout-en-bout passe | `e2e` | `dotnet test tests/App.E2ETests --settings tests.runsettings --filter Category=E2E` ou `npx playwright test` | idem | `E2E OK` |
| Aucune page n'a de violation WCAG 2.x A ou AA (axe) | `a11y` | `dotnet test tests/App.E2ETests --settings tests.runsettings --filter Category=A11y` | `npx playwright test --grep @a11y` | `A11Y OK` |
| Les composants Blazor passent leurs tests | `test-ui` | `dotnet test tests/App.Web.Tests --settings tests.runsettings` (bUnit) | — | `TEST_UI OK` |
| Le contrat d'API est valide | `api-validate` | `npx @redocly/cli lint docs/api/openapi.yaml` | idem | `API_VALIDATE OK` |
| Le client d'API est régénéré sans diff | `api-client-check` | `dotnet kiota generate … && git diff --exit-code src/App.Web/Api` | `npx openapi-typescript … && git diff --exit-code` | `API_CLIENT_CHECK OK` |
| Modèle EF Core et migrations en accord | `migrate-check` | `dotnet ef migrations has-pending-model-changes --project src/App.Infrastructure --startup-project src/App.Api` (EF Core 8 ou plus : sort en 1 s'il manque une migration) | — | `MIGRATE_CHECK OK` |
| Aucun secret dans le dépôt ou les artefacts | `scan-secrets` | `gitleaks dir --config .gitleaks.toml --redact --verbose --no-banner .` | idem | `SCAN_SECRETS OK` |
| Aucune faille bloquante (SAST + dépendances) | `scan-security` | `node scripts/gates/security-scan.mjs` — voir la remarque | idem | `SCAN_SECURITY OK` |
| L'IaC se valide | `iac-validate` | `az bicep build --file infra/main.bicep` ou `terraform validate` | idem | `IAC_VALIDATE OK` |
| La recette répond saine | `health-recette` | `node scripts/gates/health.mjs https://<hote-recette>/health` | idem | `HEALTH_RECETTE OK` |
| L'app mobile se construit | `build-mobile` | `dotnet build src/App.Mobile` (frameworks cibles lus dans le csproj) | `npx expo export` (React Native) | `BUILD_MOBILE OK` |
| Les tests de la logique mobile passent | `test-mobile` | `dotnet test tests/App.Mobile.Core.Tests --settings tests.runsettings` (MAUI) | `npm --prefix src/App.Mobile test` (React Native, Jest, preset `jest-expo`) | `TEST_MOBILE OK` |

Trois remarques :

- `git diff --exit-code` sort en 1 dès qu'un fichier diffère : c'est bien un échec de porte.
- `dotnet list package --vulnerable` **sort en 0 même s'il trouve une faille** : il ne peut pas servir
  de porte tel quel. La clé `scan-security` pointe sur un script du projet, `security-scan.mjs`,
  qui lance `dotnet list package --vulnerable --include-transitive`, lit sa sortie, et sort en 1 dès
  qu'une ligne de gravité haute ou critique apparaît ; puis `dotnet build -warnaserror` avec
  l'analyseur SecurityCodeScan référencé, pour que chaque alerte SAST soit une erreur de build.
- Le script `health.mjs` est à écrire dans le projet : il appelle l'URL, exige un 200 et un corps
  attendu, sort en 1 sinon. Une porte « santé » qui se contente d'un `curl` sans vérifier le code
  ne prouve rien.

### Les portes de l'accessibilité, du mobile et des secrets

**Une porte `dotnet test` ne passe pas à vide.** `dotnet test` sort en 0 quand son filtre ne trouve
aucun test, et aussi quand le projet n'a aucun test (mesuré avec le SDK 10.0.301) : une porte
resterait verte si son test disparaissait. Chaque commande `dotnet test` d'une porte porte donc
`--settings tests.runsettings`, avant tout filtre. Ce fichier vit à la racine du projet ; il fait
sortir en 1 une exécution sans test, et la commande échoue aussi s'il manque. Son contenu, mot pour
mot :

```xml
<?xml version="1.0" encoding="utf-8"?>
<RunSettings>
  <RunConfiguration>
    <TreatNoTestsAsError>true</TreatNoTestsAsError>
  </RunConfiguration>
</RunSettings>
```

La porte ajoute ses filtres après la clé :
`node scripts/gates/gate-run.mjs test-mobile -- --filter Category=HorsLigne`. Sur une solution à
plusieurs projets de tests, le réglage vaut pour chaque projet : un seul projet où le filtre ne
trouve rien fait échouer toute la commande. Une porte filtrée vise donc son projet de tests :
`tests/App.E2ETests` dans les clés `e2e` et `a11y`, `tests/App.Api.Tests` après `--` pour un
sous-ensemble de `test`. Le même réglage posé par `Directory.Build.props` (`RunSettingsFilePath`)
disparaît sans bruit quand le fichier manque : on ne s'en sert pas.

**Accessibilité — `a11y`.** Une seule porte pour toutes les piles web, Blazor compris, qui n'a pas de
lint : axe, joué par Playwright dans la version du projet, sur les règles WCAG 2.x A et AA, zéro
violation. En Blazor, et dès que les tests de bout en bout sont en .NET, le test vit dans
`tests/App.E2ETests`, avec le trait `Category=A11y` : `Microsoft.Playwright` pilote Chromium,
`Deque.AxeCore.Playwright` joue axe (`page.RunAxe`), et `WebApplicationFactory<Program>` sert
l'application sur un vrai Kestrel (`UseKestrel(0)` puis `StartServer()`, depuis .NET 10 ; l'adresse
est dans `ClientOptions.BaseAddress`). Un front Angular ou React séparé prend la colonne de droite :
`@axe-core/playwright`, un test par page étiqueté `@a11y`, la configuration Playwright à la racine du
dépôt. Les règles d'accessibilité du lint restent un complément, sans porte.

```csharp
// ServeurWeb : la fixture qui démarre l'application (UseKestrel(0), StartServer()) et Chromium.
[Trait("Category", "A11y")]
public class AccessibiliteTests(ServeurWeb serveur) : IClassFixture<ServeurWeb>
{
    private static readonly List<string> Wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

    [Theory]
    [InlineData("/")]
    [InlineData("/inscription")]
    public async Task Page_sans_violation_WCAG_A_ou_AA(string url)
    {
        var page = await serveur.Navigateur.NewPageAsync();
        await page.GotoAsync(new Uri(serveur.Adresse, url).ToString());

        var resultat = await page.RunAxe(new AxeRunOptions { RunOnly = new RunOnlyOptions { Type = "tag", Values = Wcag } });

        Assert.Empty(resultat.Violations.Select(v => $"{v.Id} : {string.Join(", ", v.Nodes.Select(n => n.Target))}"));
    }
}
```

```text
- [ ] G4: aucune page n'a de violation WCAG A ou AA relevée par axe
  CHECK: node scripts/gates/gate-run.mjs a11y
  EXPECT: A11Y OK
```

**Mobile — `test-mobile`.** En .NET MAUI, la logique (ViewModel, connectivité, stockage) vit dans
`src/App.Mobile.Core`, une bibliothèque `net10.0` qui ne voit de MAUI que ses interfaces :
`IConnectivity`, `ISecureStorage` et `IPreferences`, du paquet `Microsoft.Maui.Essentials`, sans
workload. L'application MAUI y injecte `Connectivity.Current`, `SecureStorage.Default` et
`Preferences.Default`. Les tests xUnit de `tests/App.Mobile.Core.Tests` remplacent ces interfaces par
des doublures : ils tournent sans appareil ni workload. Deux traits portent les preuves de
`mobile-conventions` :

- `HorsLigne` : avec `NetworkAccess.None`, le ViewModel de l'écran expose l'état hors ligne ;
- `Jeton` : après la connexion, le jeton est dans `ISecureStorage`, et aucune valeur
  d'`IPreferences` ne le contient.

```text
- [ ] G5: l'écran montre l'état hors ligne quand le réseau est coupé
  CHECK: node scripts/gates/gate-run.mjs test-mobile -- --filter Category=HorsLigne
  EXPECT: TEST_MOBILE OK

- [ ] G6: à la connexion, le jeton va dans SecureStorage et jamais dans Preferences
  CHECK: node scripts/gates/gate-run.mjs test-mobile -- --filter Category=Jeton
  EXPECT: TEST_MOBILE OK
```

Le build de l'application MAUI exige le workload `maui` : sans lui, `build-mobile` ne se prouve pas,
et le rapport le dit.

En React Native, l'application a son propre framework de test : Jest, avec le preset `jest-expo` et
React Native Testing Library ; son script `test` est `jest`, sans le `--watchAll` de la page d'Expo.
`hors-ligne.test.tsx` simule NetInfo hors ligne et exige que l'écran montre l'état hors ligne ;
`jeton.test.tsx` joue la connexion et exige que le jeton passe par `expo-secure-store` et que le
contenu entier d'AsyncStorage, remplacé par le mock du paquet, ne le contienne pas. Le motif après
`--` choisit le fichier de test ; s'il n'en trouve aucun, Jest échoue :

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
il sert à la CI, pas à la porte d'une feuille. `gitleaks dir` ne lit pas `.gitignore` : sans
configuration, il lit `bin/`, où Playwright dépose son pilote JavaScript, et y trouve de fausses
alertes. Ses règles par défaut écartent `node_modules`, `.git` et les fichiers de verrouillage ; le
fichier `.gitleaks.toml` à la racine du projet écarte les sorties de build :

```toml
# Règles par défaut de gitleaks, plus les sorties de build : jamais versionnées, et gitleaks dir ne lit pas .gitignore.
[extend]
useDefault = true

[[allowlists]]
description = "Sorties de build .NET, web et mobile"
paths = ['''(?:^|/)(?:bin|obj|TestResults|dist|\.angular|\.expo|coverage|playwright-report|test-results)/''']
```

`--redact` masque le secret, `--verbose` donne le fichier, la ligne et la règle. gitleaks 8.19 ou
plus est installé sur le poste (`gitleaks version`) ; sans lui, ou sans `.gitleaks.toml`, la porte
échoue.

**Quand une porte rougit**, corrige ce que nomme sa sortie, puis relance la même porte jusqu'au vert.
On ne retire ni la page, ni la règle, ni le test pour la faire passer.

## 3. Les portes par rôle

| Agent | Portes typiques | Qui re-vérifie |
|---|---|---|
| **backend-developer** | `test` (ciblé puis complet), `build`, `migrate-check`, `api-validate`, `scan-secrets`, contrôle négatif 401/403 | architecte ou qa-tester |
| **frontend-developer** | `test-ui` (Blazor) ou `test-web` (Angular, React), `build`, `api-client-check`, `lint`, `a11y`, `scan-secrets` ; états vide / erreur / chargement couverts par un test | architecte ou qa-tester |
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

OWNS: src/App.Api/Favorites/**, src/App.Application/Favorites/**, tests/App.Api.Tests/Favorites/**

Scope: créer, lister et retirer un favori, avec validation des entrées et contrôle d'accès par rôle

- [ ] G0: ce fichier de portes énonce des résultats qui peuvent échouer
  CHECK: node <skill-dir>/scripts/gate-lint.mjs .unlazy/favoris/gates/leaf-1.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: les endpoints POST, GET et DELETE /favorites appliquent validation, authentification et accès par rôle
  CHECK: node scripts/gates/gate-run.mjs test -- tests/App.Api.Tests --filter FullyQualifiedName~Favorites
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] G2: la solution compile sans erreur ni avertissement nouveau après la modification
  CHECK: node scripts/gates/gate-run.mjs build
  EXPECT: BUILD OK
  EVIDENCE: pending

- [ ] G3: le modèle EF Core et les migrations sont en accord — aucune modification de modèle sans migration
  CHECK: node scripts/gates/gate-run.mjs migrate-check
  EXPECT: MIGRATE_CHECK OK
  EVIDENCE: pending

- [ ] G4: un appel sans jeton reçoit 401 et un rôle non autorisé reçoit 403 (contrôle négatif rejoué contre un endpoint ouvert exprès)
  CHECK: node scripts/gates/gate-run.mjs test -- tests/App.Api.Tests --filter FullyQualifiedName~Favorites.AccesNegatif
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] G5: le contrat d'API de l'architecte est respecté — les réponses correspondent au schéma publié
  CHECK: node scripts/gates/gate-run.mjs api-validate
  EXPECT: API_VALIDATE OK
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
(G100), qualité et build (G200, G205 ; les types sont couverts par le build), sécurité (G300, G310),
recette (G400, G410), bout-en-bout (G500), décision (G999).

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
- `EXPECT: Build succeeded`, `EXPECT: Passed!` : textes d'outils, dépendants de la langue du poste et
  de la version. Le marqueur vient de l'enveloppe, pas de l'outil.
- `dotnet list package --vulnerable` seul : il sort en 0 quoi qu'il trouve.
- `dotnet test` sans `--settings tests.runsettings` : il sort en 0 quand son filtre ne trouve aucun
  test ou que le projet n'en a aucun. Ni le même réglage passé en ligne après `--` : le fichier est
  la seule source — voir §2.
- `gitleaks detect` : déprécié depuis la 8.19. La porte lance `gitleaks dir` — voir §2.
- Une commande qui déploie, qui pousse, qui crée une ressource cloud, qui ferme un work item.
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
