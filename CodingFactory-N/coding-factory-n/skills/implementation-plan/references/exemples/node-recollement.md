# Gates: recollement du scope favoris (branche node-1)

Scope: intégrer les feuilles leaf-0 (fondations), leaf-1 (back-end), leaf-2 (web) et leaf-3 (mobile) en un résultat vérifié

- [ ] N1: chaque feuille nommée est re-vérifiée depuis son propre fichier de portes
  CHECK: node <skill-dir>/scripts/gate-check.mjs --root . --cwd . --reverify --jobs 1 .unlazy/favoris/gates/leaf-0.md .unlazy/favoris/gates/leaf-1.md .unlazy/favoris/gates/leaf-2.md .unlazy/favoris/gates/leaf-3.md
  EXPECT: ALL MET
  EVIDENCE: pending

- [ ] N2: le client d'API du web et du mobile est régénéré depuis le contrat, sans diff résiduel
  CHECK: node scripts/gates/gate-run.mjs api-client-check
  EXPECT: API_CLIENT_CHECK OK
  EVIDENCE: pending

- [ ] N3: le cycle de vie d'un favori fonctionne de bout en bout — ajout, liste, retrait, pour un rôle autorisé
  CHECK: node scripts/gates/gate-run.mjs test -- tests/App.E2ETests --filter FullyQualifiedName~Favorites
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] N4: les écrans voisins n'ont pas régressé — la suite complète passe après intégration
  CHECK: node scripts/gates/gate-run.mjs test
  EXPECT: TEST OK
  EVIDENCE: pending

- [ ] N5: la revendication de chaque feuille a été libérée après sa re-vérification
  EVIDENCE: pending

- [ ] N6: les portes manuelles des feuilles ont été relues au niveau de la branche, avec le fait qui les prouve
  EVIDENCE: pending
