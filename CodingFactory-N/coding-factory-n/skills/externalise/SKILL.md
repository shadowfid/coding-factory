---
name: externalise
description: "Confier un travail aux agents externes Grok, Kimi et Gemini : second avis d'architecture, conception externalisée ou projet complet. Trigger sur \"/externalise\", \"fais challenger cette architecture\", \"confie ce projet à Grok\"."
argument-hint: "<mode> <périmètre> [--fournisseur=grok|kimi|gemini|les-deux|tous]"
---

# /externalise

Confier du travail aux agents externes, dans un cadre défini.

## Usage

```
/coding-factory-n:externalise second-avis  <sujet>   [--fournisseur=les-deux|gemini|tous]
/coding-factory-n:externalise conception   <produit> [--fournisseur=grok|kimi|gemini|les-deux|tous] [--avec-dev]
/coding-factory-n:externalise tout         <produit> [--fournisseur=grok|kimi|gemini]
```

`les-deux` vaut Grok et Kimi, comme avant l'arrivée de Gemini. `tous` lance les trois fournisseurs :
c'est le plus cher, à réserver aux décisions qui le méritent.

---

## Mode `second-avis` — challenger une architecture

L'architecte interne a produit une architecture ; on veut un point de vue différent.

1. **`architect`** prépare le brief de confrontation : le périmètre, les contraintes non négociables,
   et **ce qui reste ouvert**. Sans cette dernière partie, les externes reproposent ce qui est déjà tranché.
2. **Les architectes externes demandés** — `ext-architect-grok` et `ext-architect-kimi` par défaut,
   `ext-architect-gemini` avec `--fournisseur=gemini` ou `tous` — produisent chacun une proposition concurrente,
   en parallèle, sans voir celle de l'autre.
3. **`architect`** applique la skill `architecture-arbitration` : vérification que les propositions
   répondent au même problème, grille de notation sur 7 critères pondérés, analyse des écarts, greffes
   éventuelles, puis **décision écrite en ADR**.

L'arbitrage appartient à l'architecte interne. Les externes contribuent, ils ne votent pas.

> Si toutes les propositions convergent, c'est une information — **pas une preuve**. Plusieurs modèles
> peuvent partager le même biais.

---

## Mode `conception` — externaliser la conception

Pour une partie de produit, ou un produit entier de taille modeste.

1. **`project-manager`** cadre : périmètre, user stories, critères d'acceptation. Cette étape reste
   interne — un périmètre mal cadré rend tout le reste inutile.
2. **`ext-architect-<fournisseur>`** conçoit l'architecture.
3. **`architect`** note, arbitre et **valide ou renvoie**. Rien ne part en développement sans ce passage.
4. Avec `--avec-dev` : **`architect`** écrit ensuite `EXTERNAL-SPEC.md`, puis les agents
   `ext-backend-*` et `ext-frontend-*` produisent le code.
5. **`code-reviewer`** (fable) relit tout, obligatoirement.

---

## Mode `tout` — projet entièrement externalisé

Pensé pour les petits projets où l'on veut limiter la consommation Claude.

| Étape | Agent | Côté |
|---|---|---|
| Cadrage | `project-manager` | interne, sonnet |
| Architecture | `ext-architect-<f>` | externe |
| Validation d'architecture | `architect` | **interne, fable — non négociable** |
| Spécification externe | `architect` | interne, fable |
| Développement | `ext-backend-*`, `ext-frontend-*` | externe |
| Tests | `ext-qa-tester` | externe |
| Cas de test de sécurité | `ext-security-tester-<f>` | externe — **catalogue seulement, aucun test actif** |
| Exécution du pentest et verdict | `security-tester` | **interne, opus — non négociable** |
| Documentation | `ext-doc-writer` | externe |
| Revue finale | `code-reviewer` | **interne, fable — non négociable** |

### Ce qui ne s'externalise jamais, quel que soit le mode

- **Authentification, autorisation, cryptographie, paiement, traitement de données personnelles.**
  Ces parties restent aux agents internes. Une faille dans ce périmètre coûte infiniment plus que
  l'économie réalisée.
- **La revue finale par `code-reviewer`.**
- **La validation d'architecture par `architect`.**
- **Aucun secret, aucune donnée personnelle, aucun code confidentiel dans un prompt sortant.** Ce qui
  part vers une API tierce ne revient pas.

---

## Ce que ça coûte réellement

À dire honnêtement à l'utilisateur, parce que l'économie est souvent surestimée :

- Les agents externes sont des **agents Claude en `sonnet`**. Ils assemblent le prompt, contrôlent le
  retour, corrigent et rédigent la proposition. **Cette part reste facturée par Claude.**
- S'y ajoute la facturation de xAI, de Moonshot ou de Google.
- L'économie vient du déplacement de la **génération** — la part lourde — depuis le développeur
  interne, sur `sonnet` depuis le 2026-10-01, vers un modèle tiers. Elle est réelle, mais plus mince
  qu'au temps d'`opus`, et c'est un **déplacement de coût, pas une suppression**.
- Le contrôle du retour n'est pas compressible. Un code externe non vérifié coûte plus cher qu'il ne
  rapporte, et c'est vrai aussi des tests et de la documentation.

Ne jamais annoncer un pourcentage d'économie chiffré : il dépend du projet, des tarifs en vigueur et du
volume de reprises. **Le mesurer sur les premiers projets plutôt que de l'estimer.**

## Livrable

Un rapport final indiquant, pour chaque étape : quel agent, quel modèle, ce qui a été produit, ce qui a
dû être corrigé côté Claude, et ce qui n'a pas pu être vérifié.
