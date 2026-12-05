---
name: architecture-arbitration
description: "Arbitrer des propositions d'architecture externes : même problème, grille de sept critères pondérés, écarts, greffes, puis ADR. À utiliser par l'architecte interne quand les architectes externes ont rendu."
---

# Arbitrage d'architecture

## Qui arbitre

**L'architecte interne (`architect`).** Les architectes externes proposent, il tranche et il
engage. Une décision d'architecture sans responsable identifié n'est pas une décision : c'est un
document que personne ne défendra dans six mois.

## Liste à cocher

Copie-la dans ta réponse et coche au fil de l'arbitrage. Une case qui ne se coche pas renvoie à son
étape : corrige, puis reprends la liste depuis cette case.

- [ ] Les propositions répondent au même problème ; sinon, chacune repart avec le brief corrigé.
- [ ] Les services, SDK et chiffres cités existent, ou portent `À VÉRIFIER`.
- [ ] Chaque note de la grille a sa justification d'une ligne.
- [ ] Chaque écart dit ce qui est en jeu, pourquoi les propositions divergent, et ce qui trancherait.
- [ ] Chaque greffe dit ce qu'elle apporte et ce qu'elle coûte en cohérence.
- [ ] La décision est engagée dans un ADR, avec la provenance de chaque idée retenue.

## Avant de noter

Vérifier que les propositions répondent **au même problème**. Une proposition conçue sur un périmètre
mal compris n'est pas mauvaise : elle est hors sujet, et la comparer fausserait le résultat. Dans ce cas,
la renvoyer avec le brief corrigé plutôt que de la noter.

Vérifier aussi que chaque proposition a passé ses propres contrôles — en particulier que **les services,
SDK et chiffres cités existent**. Une architecture élégante bâtie sur un service qui n'existe pas n'est
pas une architecture.

## La grille

Sept critères, notés de 1 à 5, avec **une justification d'une ligne par note**. Une note sans
justification ne compte pas.

| Critère | Ce qu'on regarde | Poids |
|---|---|---|
| Adéquation au besoin | Répond au périmètre réel, pas à un périmètre voisin plus intéressant | ×3 |
| Coût de sortie | Ce qu'il en coûte de revenir en arrière dans six mois | ×3 |
| Complexité assumable | Tenable par l'équipe réelle, pas par une équipe idéale | ×2 |
| Risques identifiés | Les risques sont nommés, pas éludés | ×2 |
| Respect des contraintes | ADR existants, stack, budget, délais | ×2 |
| Exploitabilité | Observabilité, sauvegarde, restauration, diagnostic | ×1 |
| Évolutivité | Tient quand la charge ou le périmètre double | ×1 |

Le poids le plus fort va à l'adéquation et au coût de sortie — pas à l'élégance. Une architecture
élégante dont on ne peut pas sortir est un piège.

## Le tableau comparatif

```markdown
| Critère | Poids | interne (fable) | ext-grok | ext-kimi |   <!-- une colonne par proposition reçue : ext-gemini s'y ajoute quand il est demandé -->
|---|---|---|---|---|
| Adéquation au besoin | ×3 | 4 — couvre les 3 cas | 5 — couvre aussi le cas différé | 3 — rate le hors ligne |
| Coût de sortie | ×3 | 4 | 2 — verrouille sur un service managé | 4 |
| …
| **Total pondéré** | | **48** | **44** | **41** |
```

Le total n'est **pas** la décision. C'est un révélateur : il montre où les propositions divergent, et
c'est la divergence qui est intéressante.

## Les écarts — la partie qui compte

Pour chaque désaccord réel entre propositions, écrire :

- **ce qui est en jeu** — le désaccord porte sur quoi exactement ;
- **pourquoi elles divergent** — hypothèse différente sur la charge ? sur les compétences ? sur la
  durée de vie du produit ? ;
- **ce qui trancherait** — quelle information manquante permettrait de décider objectivement.

Un désaccord dont on ne sait pas dire ce qui le trancherait est un désaccord de goût : le dire, et
choisir sans prétendre que c'est démontré.

## La greffe

L'arbitrage n'est pas une élection. Il est presque toujours possible de **retenir une proposition comme
base et d'y greffer les bonnes idées des autres**. Chaque greffe doit être justifiée : ce qu'elle
apporte, ce qu'elle coûte en cohérence.

Attention à la greffe qui casse : deux bonnes idées issues de deux modèles mentaux différents produisent
souvent un ensemble incohérent. Si la greffe demande d'y réfléchir plus longtemps que la décision
initiale, ne pas greffer.

## Le livrable

`docs/adr/NNNN-<slug>.md` au format de la skill `architecture-decision-record`, en structure exacte,
enrichi de ces sections, elles aussi en structure exacte :

```markdown
## Propositions évaluées
| Source | Modèle | Total pondéré | Retenue |

## Grille de notation
<le tableau complet, avec les justifications>

## Écarts significatifs
<un bloc par désaccord : en jeu / pourquoi / ce qui trancherait>

## Greffes retenues
| Idée | Origine | Apport | Coût |

## Décision
Ce qui est retenu, par qui, et pourquoi cette option plutôt que les autres.

## Ce que l'arbitrage n'a pas tranché
Les points restés ouverts, et qui doit les trancher.
```

## Règles

- **Ne jamais présenter une note comme objective.** C'est un jugement structuré, pas une mesure.
- **Ne jamais reprendre un chiffre de performance ou de coût** issu d'une proposition externe sans
  l'avoir vérifié ou marqué `À VÉRIFIER`. C'est le mode d'échec caractéristique des modèles génératifs
  sur l'architecture : des chiffres très assurés et entièrement inventés.
- **Tracer la provenance** de chaque idée retenue. Personne ne doit découvrir plus tard qu'une décision
  structurante vient d'un modèle tiers sans que ce soit écrit.
- Si toutes les propositions convergent, c'est une information — mais **pas une preuve** : plusieurs
  modèles peuvent partager le même biais. Le dire plutôt que d'en tirer une fausse assurance.
