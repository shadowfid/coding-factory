---
name: ship
description: "Préparer une livraison : re-vérification des portes de release, changelog, notes de release, checklist de déploiement et de retour arrière. À charger avant toute mise en production. Trigger sur \"/ship\", \"on livre\", \"déploie en production\", \"on peut merger ?\"."
argument-hint: "[version] [--env=staging|production]"
---

# /ship

Verification complete avant livraison.

## Usage

```
/coding-factory-m:ship [version] [--env=staging|production]
```

## Verifications executees reellement

Chaque point est **execute**, pas suppose. Un point qui n'a pas pu etre execute est rapporte comme `NON VERIFIE`, jamais comme reussi. Les points qui ont une commande vivent dans le fichier de portes de release, re-verifie en premier ; la checklist ci-dessous en est la lecture humaine.

### Porte de release — fichier `GATES.md` du scope (skill `unlazy`)

La release a un fichier de portes, `.unlazy/<scope>/GATES.md`, propriete de l'`architect`, ecrit
d'apres le livre de recettes (`implementation-plan/references/livre-de-recettes-portes.md`, section 6).
Chaque point de cette checklist qui a une commande y figure comme porte ; `/ship` ne coche rien a la
main : il **re-verifie** le fichier, et c'est le resultat qui remplit le rapport.

```text
node <skill-dir>/scripts/gate-check.mjs --root . --cwd . --reverify .unlazy/<scope>/GATES.md
```

`<skill-dir>` est lu dans `coding-factory.json` (`unlazy.skillDir`). `--status` ne re-verifie rien :
il lit l'ancienne preuve. Seul `--reverify` relance chaque commande, y compris celles deja vertes.

- [ ] Le fichier de portes de release existe et passe le lint (`gate-lint.mjs --strict`)
- [ ] La re-verification imprime `ALL MET` — une porte ouverte est un point `ECHEC`, une porte
      abandonnee (`HANDOFF REQUIRED`) rend le verdict NON PRET sans arbitrage a ce niveau
- [ ] G100 a re-verifie chaque branche, qui a re-verifie ses feuilles : une somme de feuilles vertes
      n'est pas une release verte
- [ ] G310 — verdict du `security-tester` — est une porte **manuelle et bloquante** : sa preuve est
      le verdict rendu sur recette, ou la mention « test de securite non demande — risque assume par
      l'utilisateur » consignee. Une faille critique non corrigee la laisse fermee. Une porte qui
      passe n'est **jamais** une autorisation de tester la production
- [ ] G400 et G410 **observent** un deploiement et un retour arriere lances par l'utilisateur ; aucune
      porte ne deploie, ne rollbacke, ne pousse — ce sont des actions a effet externe
- [ ] G999 — decision de cloture — est prise par l'`architect` sur ce resultat, et l'utilisateur garde
      le dernier mot sur les risques residuels

### Build et tests
- [ ] `npx tsc --noEmit` sans erreur
- [ ] `npm run build` sans erreur ni avertissement nouveau, `npm run lint` propre
- [ ] `npm test` : tous verts, resultats reels rapportes
- [ ] Build mobile pour les cibles configurees, ou mention explicite de ce qui n'a pas pu etre construit

### Qualite
- [ ] Verdict du `code-reviewer` : GO ou GO avec reserves documentees
- [ ] Verdict du `qa-tester` : criteres d'acceptation verifies
- [ ] Aucun `TODO` bloquant, aucun code commente laisse dans le diff

### Cahier de recette — agent `qa-tester`

Ce point se verifie **avant tout verdict**. Sans cahier de recette a jour, `/ship`
s'arrete la : le point est `ECHEC`, et le seul verdict possible est NON PRET. Voir `cahier-recette`.

- [ ] Le cahier de cette livraison existe : `docs/recettes/<aaaa-mm-jj-livraison>/cahier-recette.html`,
      produit par le `qa-tester`, portes vertes
- [ ] Sa table de couverture porte chaque fonctionnalite livree et chaque ADR mis en oeuvre depuis la
      livraison precedente, chacun avec au moins un scenario
- [ ] Chaque scenario porte un resultat attendu et un signe d'echec
- [ ] Il est publie sous `01-DOCUMENTATION/01-GUIDE-RECETTE/01-RECETTES/`, inscrit au journal des
      recettes, et l'index pointe vers le journal — liens resolus sur le disque, dans les deux arbres
- [ ] Les controles de la skill `cahier-recette` passent (« Verifier avant de rendre le cahier ») ; ceux qui ont une
      commande entrent au fichier de portes de release

### Securite et configuration
- [ ] Aucun secret dans le diff (verifier egalement `.env*`, `next.config.*` et la configuration front — rappel : `NEXT_PUBLIC_*` et `EXPO_PUBLIC_*` partent au client)
- [ ] Nouvelles variables d'environnement documentees dans `.env.example` et presentes dans l'environnement cible
- [ ] Dependances ajoutees : licence et vulnerabilites connues verifiees (`npm audit` execute, resultat reel rapporte)

### Donnees
- [ ] Migrations Prisma relues, SQL genere inspecte (PostgreSQL/MariaDB) ; scripts de migration de donnees MongoDB relus et testes
- [ ] Migration destructive identifiee et validee explicitement par l'utilisateur
- [ ] Ordre de deploiement compatible avec la retrocompatibilite (l'ancienne version doit continuer a fonctionner pendant le deploiement)

### Compatibilite
- [ ] Aucune rupture de contrat d'API non versionnee
- [ ] Clients web et mobile compatibles avec la version d'API livree — le mobile en particulier, dont les anciennes versions restent installees chez les utilisateurs

### Chaine de livraison — agent `devsecops-engineer`
- [ ] Pipeline vert sur la reference a livrer, resultat reel constate
- [ ] Artefact promu depuis la construction initiale, **jamais reconstruit** pour la production
- [ ] Detection de secrets, analyse de dependances et SAST passees sans bloquant
- [ ] Approbations de l'environnement de production configurees et satisfaites


### Securite applicative — agent `security-tester`

Ce test **n'est pas une porte automatique**. Avant une **mise en production majeure**, `/ship`
**recommande** un test de securite sur l'environnement de **recette** — copie fidele de la production
— et le **propose** a l'utilisateur. C'est lui qui decide. Recette est en declenchement
« sur-demande » : rien ne part sans sa demande. Voir `security-tester`.

**S'il le demande** : le `security-tester` passe l'application sur recette, et son verdict conditionne
la livraison. La **confirmation d'identite des hotes cibles** reste requise avant le premier test
actif — la demande de l'utilisateur ne saute pas ce controle.

**S'il ne le demande pas** : le rapport porte la mention « test de securite non demande — risque
assume par l'utilisateur ». Ce n'est pas un `NON VERIFIE` : c'est un choix, et il se consigne comme tel.

- [ ] Test de securite sur recette **propose** a l'utilisateur avant la mise en production majeure
- [ ] Hote de recette renseigne dans `security.environnements` — si `A_RENSEIGNER`, la proposition
      le dit et demande l'adresse avant toute chose ; un environnement `existe: false` se signale
      comme tel, et le test ne se propose pas
- [ ] Si demande — le `security-tester` a passe l'application sur recette, identite des hotes confirmee
- [ ] Si demande — verdict du `security-tester` : GO ou GO avec reserves documentees
- [ ] Si demande — aucune faille **critique** ou **haute** non corrigee ; une critique rend le verdict
      NON PRET, sans arbitrage a ce niveau
- [ ] Si non demande — mention « test de securite non demande — risque assume par l'utilisateur »
      portee au rapport de verification
- [ ] La production n'a ete testee en actif **que si** l'utilisateur l'a demande **et** que le client
      final l'a autorise par ecrit, cette autorisation etant confirmee par l'utilisateur et consignee
      dans `security.autorisationProduction`

### Conformite legale — agent `compliance-manager`

Ce controle **n'est pas une porte automatique**. Avant une **ouverture au public**, une publication sur
un magasin d'applications, ou une livraison qui change ce que l'application collecte ou vend, `/ship`
le **propose** a l'utilisateur. C'est lui qui decide. Voir `compliance-manager` et `legal-compliance`.

- [ ] Controle de conformite **propose** a l'utilisateur quand la livraison ouvre au public ou change le profil
- [ ] Si demande — `docs/conformite/registre-conformite.md` existe et date de cette livraison
- [ ] Si demande — les deux reponses du `compliance-manager` : dossier PRET A FAIRE RELIRE ou INCOMPLET ;
      ouverture BLOQUEE ou AUCUN POINT BLOQUANT RELEVE
- [ ] Si demande — ouverture non bloquee ; sinon la decision de l'utilisateur de livrer quand meme est
      consignee au registre, avec sa phrase et la date
- [ ] Les textes legaux en ligne sont ceux qu'un juriste a relus — un brouillon ne se publie pas
- [ ] Si non demande — mention « conformite legale non verifiee — risque assume par l'utilisateur »
      portee au rapport de verification
- [ ] Le rapport n'emploie jamais le mot « conforme » : il dit ce qui a ete verifie

### Cloud — agent `cloud-engineer`
- [ ] Aucune derive entre l'IaC et l'etat reel (`what-if` ou `plan` sans difference inattendue)
- [ ] Nouvelles ressources etiquetees (projet, environnement, responsable)
- [ ] Impact sur le cout mensuel estime et annonce comme une estimation
- [ ] Sauvegardes actives sur les nouvelles ressources de donnees, restauration deja testee au moins une fois

### Documentation
- [ ] Changelog a jour (Keep a Changelog / SemVer)
- [ ] Documentation d'API a jour
- [ ] Notes de release redigees pour l'utilisateur final

## Livrables

1. **Rapport de verification** : chaque point en `OK`, `ECHEC` ou `NON VERIFIE`, avec le detail des echecs, et le resultat de la re-verification du fichier de portes (portes vertes, ouvertes, abandonnees, par identifiant).
2. **Changelog et notes de release** (agent `doc-writer`).
3. **Plan de deploiement** : ordre des operations, duree estimee, indisponibilite eventuelle.
4. **Criteres de retour arriere** : quels signaux declenchent un rollback, et comment on rollback — y compris cote base de donnees.
5. **Cahier de recette** : le chemin de la page publiee, et sa ligne au journal des recettes.
6. **Worktrees** : l'etat de cloture de chaque worktree du chantier — archive et retire, garde avec
   sa raison, ou a clore (skill `worktrees`). `/ship` ne retire rien : il rapporte.
7. **Verdict final** : PRET A LIVRER / PRET AVEC RESERVES / NON PRET.

> Cette commande **ne deploie pas**. Elle verifie et prepare. Le declenchement du deploiement reste une action de l'utilisateur.

## Regle

Ne jamais rendre un verdict PRET A LIVRER si un point est en `NON VERIFIE`. L'incertitude se declare, elle ne s'arrondit pas. Ne jamais rendre PRET A LIVRER avec une faille de securite critique non corrigee : c'est un NON PRET, meme si tout le reste est vert. Ne jamais rendre PRET A LIVRER tant que le fichier de portes de release n'imprime pas `ALL MET` sur re-verification : « c'est fait » ne remplace pas la preuve. Ne jamais rendre PRET, ni PRET AVEC RESERVES, sans cahier de recette a jour : il se verifie avant tout verdict.
