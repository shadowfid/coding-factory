# Gates: release 1.4.0 — module favoris

Scope: livrer la version 1.4.0 sur recette, toutes les portes bloquantes vertes et les preuves archivées

- [ ] G000: ce fichier de portes énonce des résultats qui peuvent échouer
  CHECK: node <skill-dir>/scripts/gate-lint.mjs .unlazy/favoris/GATES.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G001: le contrat d'API est valide et versionné
  CHECK: node scripts/gates/gate-run.mjs api-validate
  EXPECT: API_VALIDATE OK
  EVIDENCE: pending

- [ ] G100: chaque branche est re-vérifiée, et re-vérifie ses propres feuilles
  CHECK: node <skill-dir>/scripts/gate-check.mjs --root . --cwd . --reverify --jobs 1 .unlazy/favoris/gates/node-1.md
  EXPECT: ALL MET
  EVIDENCE: pending

- [ ] G200: le build de production se termine sans erreur
  CHECK: node scripts/gates/gate-run.mjs build
  EXPECT: BUILD OK
  EVIDENCE: pending

- [ ] G205: aucun secret n'apparaît dans les artefacts du build ni dans le diff de la release
  CHECK: node scripts/gates/gate-run.mjs scan-secrets
  EXPECT: SCAN_SECRETS OK
  EVIDENCE: pending

- [ ] G210: les types sont sains sur tout le dépôt
  CHECK: node scripts/gates/gate-run.mjs typecheck
  EXPECT: TYPECHECK OK
  EVIDENCE: pending

- [ ] G300: aucune faille bloquante n'est détectée par l'analyse statique et l'audit des dépendances
  CHECK: node scripts/gates/gate-run.mjs scan-security
  EXPECT: SCAN_SECURITY OK
  EVIDENCE: pending

- [ ] G310: le security-tester a rendu son verdict sur recette, ou l'utilisateur a consigné « test non demandé — risque assumé »
  EVIDENCE: pending

- [ ] G400: le déploiement sur recette, lancé par l'utilisateur, répond sain au contrôle de santé
  CHECK: node scripts/gates/gate-run.mjs health-recette
  EXPECT: HEALTH_RECETTE OK
  EVIDENCE: pending

- [ ] G410: la procédure de retour arrière a été exécutée par l'utilisateur sur recette et l'application est revenue saine
  EVIDENCE: pending

- [ ] G500: le cycle de vie complet fonctionne de bout en bout sur recette
  CHECK: node scripts/gates/gate-run.mjs e2e
  EXPECT: E2E OK
  EVIDENCE: pending

- [ ] G999: la release est autorisée par l'architecte — toutes les portes précédentes de ce fichier sont vertes sur re-vérification, et l'utilisateur a accepté les risques résiduels
  EVIDENCE: pending
