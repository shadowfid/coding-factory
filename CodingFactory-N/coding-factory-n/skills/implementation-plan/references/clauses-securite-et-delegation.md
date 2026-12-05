# Politique commune — clauses propres au test de sécurité et à la délégation externe

Ces deux clauses font partie de la politique commune d'exécution (skill `implementation-plan`).
Elles ne concernent que le `security-tester`, les agents externes, et l'agent interne qui reçoit
une proposition externe.

```text
Clause sécurité (security-tester) — deux axes distincts, à ne jamais confondre :
- « Quand je pars » : automatique (dev, qa, en local) ou sur-demande de l'utilisateur
  (recette, production).
- « Faut-il l'accord du client final » : libre, ou autorisation-requise.
- Aucun test actif ne démarre de lui-même sur recette : là, on part seulement sur
  demande de l'utilisateur, même si le régime est libre.
- La barrière de production est une porte BLOQUANTE. Aucun test actif sur la production
  sans autorisation écrite du client final, confirmée dans la séance et consignée dans
  coding-factory.json (security.autorisationProduction). Une porte qui passe n'est
  JAMAIS une autorisation de tester la production.

Clause délégation externe (ext-*-grok / ext-*-kimi / ext-*-gemini) :
- Une proposition n'est déposée qu'avec un fichier de portes qui passe.
- L'agent interne re-vérifie ces portes (--reverify) avant d'accepter la proposition.
- Cette re-vérification s'exécute EN ISOLATION (conteneur ou copie de travail jetable),
  jamais dans le dépôt principal : le fichier vient d'un modèle tiers, et lire la
  commande ne protège pas des scripts qu'elle appelle.
```
