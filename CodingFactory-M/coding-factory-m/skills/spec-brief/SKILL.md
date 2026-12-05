---
name: spec-brief
description: "Écrire le brief d'une tranche depuis une spécification validée : sources citées, existant constaté, défauts justifiés par une règle écrite, hors-périmètre, critères. À utiliser par le project-manager quand la source est une maquette ou un cahier des charges."
---

# Brief depuis une spécification

## Quand l'utiliser

La source est une **spécification validée** : maquettes annotées, wireframes, cahier des charges,
projet de design. Le besoin n'est plus à découvrir, il est à transcrire sans le déformer.

Quand la source est une demande floue, le livrable est un `scope.md` (skill `project-scripts`).
Les deux ne se mélangent pas : un brief n'invente ni persona ni user story, il cite.

Un brief couvre **une tranche livrable** de la spécification : un écran, un exercice, un socle. Le
découpage d'une tranche en lots de développement reste à l'`architect` (skill `work-lots`).

## Ce qu'il te faut avant d'écrire

| Entrée | À quoi elle sert | Si elle manque |
|---|---|---|
| La spécification, en fichiers lisibles | Source de chaque ligne du périmètre | Tu t'arrêtes. Tu ne reconstitues jamais un écran de mémoire. |
| Sa règle de lecture : quelle page l'emporte, quels statuts existent | Régler les contradictions sans choisir toi-même | Tu la demandes. Sans elle, deux pages qui se contredisent sont un arbitrage. |
| Le registre des décisions du projet (D-xx) | Savoir ce que l'utilisateur a déjà tranché | Tu le demandes. Une décision qui n'est écrite nulle part n'existe pas pour toi. |
| Le constat de l'existant : analyse fournie, ou le code | Dire ce qui change et ce qui reste | Tu lis le code concerné, ou tu demandes l'état des lieux à l'`architect`. |
| Le plan des tranches : ce qui est livré, ce qui est reporté à plus tard | Savoir ce que la tranche peut supposer présent | Tu le demandes. Sans lui, tu ne sais pas ce qui est hors périmètre. |
| Les règles permanentes du projet | Les interdits qui valent pour toutes les tranches | Tu écris « aucune règle permanente fournie » dans le brief. |

Une décision qu'on te donne dans le message d'appel, sans fichier, se consigne d'abord au registre
(skill `product-decision-record`). Le brief cite ensuite l'entrée, pas le message.

Une analyse de l'existant se périme. Si d'autres tranches ont été livrées depuis sa date, vérifie
dans le code les points que ton brief reprend. Si tu ne peux pas, écris sa date et ce qui a été
livré depuis, en tête du constat.

## Les statuts d'un point de la spécification

Chaque point que tu rencontres tombe dans un seul de ces cas. Le cas décide de sa place dans le brief.

| Cas | Place dans le brief |
|---|---|
| **Décidé** : la spécification le fixe, ou une décision D-xx | **Périmètre**, avec sa référence |
| **Proposition à valider** | **Hors périmètre**, avec la mention « à valider ». Jamais développée sans accord. |
| **Question ouverte** déclarée par la spécification | **Hors périmètre** et **Questions en attente**. Tu ne la tranches jamais. |
| **Élément qui dépend d'un module reporté** à une tranche ultérieure | **Hors périmètre**. Ce qui s'affiche à sa place est l'existant, si une règle écrite le maintient ; sinon c'est une question. |
| **Contradiction** entre deux pages, réglée par la règle de lecture | **Défauts retenus**, avec la règle citée |
| **Silence ou ambiguïté** qu'une règle écrite règle | **Défauts retenus**, avec la règle citée |
| **Silence ou ambiguïté** qu'aucune règle écrite ne règle | **Questions en attente**. C'est un arbitrage : il part au `product-manager`, et l'utilisateur tranche. |

**Un défaut retenu n'est pas une décision que tu prends.** C'est l'application d'une règle déjà
écrite : la règle de lecture de la spécification, une règle permanente du projet, une décision D-xx,
une autorisation permanente que l'utilisateur a écrite. Si tu ne peux pas citer la règle, ce n'est
pas un défaut, c'est une question.

Deux garde-fous :

- **Un point déclaré ouvert reste ouvert.** Si la spécification, le registre ou le suivi le range
  parmi les questions, il reste une question, même quand une règle semble le régler. Tu peux écrire
  la lecture que la règle suggère, à côté de la question.
- **Une lecture qui concilie plusieurs écrans n'est pas une règle.** Si tu dois raisonner pour
  l'obtenir, écris-la comme une question avec ta proposition.

Mets au périmètre ce qui ne dépend d'aucune question, et dis ce qui en dépend. Quand les questions
bloquent plus que ce que le périmètre livre, tu rends quand même le brief. Tu l'ouvres par les
questions bloquantes et par ce qui reste livrable sans elles. La décision d'attendre ou de lancer
cette partie revient à l'utilisateur.

## Format

Fichier `docs/features/<slug>/brief.md`, à côté du `scope.md` quand il existe. En-tête et nommage :
skill `project-file-conventions`, avec `type: brief`.

L'identifiant est celui du plan des tranches ; sans plan, c'est le slug.

```markdown
# Brief <identifiant> — <titre de la tranche>

## Objectif
Une phrase : ce que l'utilisateur final voit de différent quand la tranche est livrée.

## Sources
| Source | Référence précise | Ce qu'elle fixe |
|---|---|---|
| <page de la spécification> | <écrans, blocs, annotations> | comportement / apparence / règle |
| <registre des décisions> | D-xx | <le point tranché> |
| <analyse de l'existant ou fichiers lus> | <section, chemin> | l'état actuel |

Règle de lecture appliquée : <quelle page l'emporte, en une ligne>.

## Constat de l'existant
Des faits lus, chacun avec son fichier ou sa section. Pas de jugement, pas de solution.

## Périmètre
1. <ce qui est fait> — <page, écran>
2. …

## Défauts retenus
| Point non fixé | Ce que le brief retient | Règle écrite qui le désigne |
|---|---|---|

## Hors périmètre
- <ce qu'un lecteur s'attendrait à trouver ici> — <pourquoi : phase ultérieure, question n°, proposition à valider>

## Ce qui ne change pas
Données, adresses, comportements existants que la tranche doit laisser intacts.

## Règles de la tranche
Les règles permanentes qui s'appliquent ici, et celles propres à cette tranche.

## Critères d'acceptation
1. <résultat observable> — couvre le point <n> du périmètre

## Questions en attente
- [ ] <question> — qui tranche — ce qu'elle bloque

## Écarts à signaler à la spécification
- <décision de l'utilisateur qui contredit une page> — D-xx — page concernée
- <contradiction entre deux pages, et comment le brief l'a traitée> — pages concernées
```

Une section vide s'écrit « Aucun », avec ce que tu as vérifié. Elle ne se supprime pas.

## Règles d'écriture

- **Chaque ligne du périmètre cite sa source.** Une ligne sans référence est une invention : tu la
  retires, ou tu trouves la page.
- **Tu n'inventes rien** : ni écran, ni comportement, ni libellé, ni code, ni destination d'un lien.
  Ce que la spécification ne montre pas ne se devine pas.
- **Un comportement que la spécification suppose sans l'écrire** (une tuile ouvre son écran) se garde,
  marqué `IMPLICITE`, avec la page qui le suppose. Le lecteur doit pouvoir le contester.
- **Chaque critère est observable** par quelqu'un qui n'a pas lu le code, et rattaché à un point du
  périmètre. Un comportement se décrit en Gherkin quand il a un contexte et une action. Un critère
  qui vaut pour plusieurs points (les langues, l'accessibilité) les cite tous.
- **Une citation de la spécification se recopie telle quelle**, entre guillemets, même longue. La
  règle des phrases courtes vaut pour ce que tu écris, pas pour ce que tu cites.
- **Le constat reste un constat.** Tu dis ce qui existe. Comment le changer appartient à l'`architect`.
- **Le hors-périmètre nomme ce qu'on pourrait croire inclus.** C'est lui qui évite qu'un développeur
  construise une question ouverte.
- **Une décision de l'utilisateur qui contredit la spécification se signale** dans la dernière
  section, comme les contradictions entre pages, pour que la spécification soit corrigée à sa source.

## Relecture avant de rendre

Relis le brief contre la spécification, pas contre ta mémoire de la spécification.

1. Chaque ligne du périmètre a une référence, et la page citée dit bien cela.
2. Aucun point « à valider » ni aucune question ouverte ne se trouve dans le périmètre.
3. Chaque défaut retenu cite une règle écrite que tu peux montrer.
4. Chaque point du périmètre a au moins un critère ; aucun critère ne porte sur du hors-périmètre.
5. Les annotations et notes de mise à jour des pages citées ont été lues : elles font partie de la
   spécification.

Rends le brief avec le résultat de cette relecture, et la liste des pages que tu n'as pas pu lire.

## Une série de briefs

Quand plusieurs tranches se suivent sur le même gabarit (dix écrans du même type) :

- le premier brief est relu par l'utilisateur ou par le pilote avant d'écrire les suivants ;
- les sources, le constat et les critères se refont pour chaque tranche. Seules les règles
  permanentes se reprennent telles quelles ;
- une correction faite sur un brief se reporte sur ceux de la série qui ont le même défaut.

## Après le brief

Le brief est montré avant tout développement. Il part ensuite à l'`architect`, qui en tire les
décisions d'architecture et les portes.

Une contradiction ou une question découverte pendant le développement revient au brief : tu
l'amendes, daté, plutôt que de laisser la réponse dans un rapport de fin de lot.
