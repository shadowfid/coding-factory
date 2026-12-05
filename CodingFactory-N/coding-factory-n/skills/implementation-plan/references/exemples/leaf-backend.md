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
