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

- [ ] G2: le serveur compile sans erreur de type après la modification
  CHECK: node scripts/gates/gate-run.mjs typecheck
  EXPECT: TYPECHECK OK
  EVIDENCE: pending

- [ ] G3: la migration des favoris s'applique sur une base vide et le schéma Prisma est valide
  CHECK: node scripts/gates/gate-run.mjs migrate-check
  EXPECT: MIGRATE_CHECK OK
  EVIDENCE: pending

- [ ] G4: un appel sans jeton reçoit 401 et un rôle non autorisé reçoit 403 (contrôle négatif rejoué contre une route ouverte exprès)
  CHECK: node scripts/gates/gate-run.mjs test -- tests/api/favorites/acces.negatif.test.ts
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] G5: le contrat d'API de l'architecte est respecté — les réponses correspondent au schéma publié
  CHECK: node scripts/gates/gate-run.mjs api-validate
  EXPECT: API_VALIDATE OK
  EVIDENCE: pending

- [ ] G6: le plan d'implémentation a été rouvert et les écarts consignés
  EVIDENCE: pending
