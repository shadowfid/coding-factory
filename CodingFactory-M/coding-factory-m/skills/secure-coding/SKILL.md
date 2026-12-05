---
name: secure-coding
description: "Écrire du code sûr du premier coup : les dix risques OWASP 2025 en réflexes, les pièges de la pile, des portes qui rendent la sécurité vérifiable. À utiliser par tout agent de développement pendant qu'il écrit du code."
---

# Écrire du code sûr

## Principe

Une faille coûte cent fois moins cher à ne pas écrire qu'à corriger après coup. La revue et le
pentest arrivent après : ils constatent. Cette skill agit au seul moment où la faille est gratuite à
éviter — celui où la ligne s'écrit.

Elle ne demande pas d'être expert en sécurité. Elle demande six réflexes et un doute.

## Ce que cette skill est, et ce qu'elle n'est pas

| Skill | À quel moment | Pour qui |
|---|---|---|
| **`secure-coding`** — celle-ci | Pendant l'écriture | backend, frontend, mobile |
| `code-review-checklist` | Après l'écriture, sur un diff | code-reviewer |
| `app-security-testing` | Sur une application qui tourne | security-tester |

Les trois ne se remplacent pas. Celle-ci évite la faille, la deuxième la rattrape, la troisième la
prouve. Si tu relis du code déjà écrit, ce n'est pas cette skill qu'il te faut.

## Le doute, à chaque fois

Avant d'écrire une ligne qui touche une entrée, une donnée ou une identité, pose-toi une question :

> **D'où vient cette valeur, et qu'en ferait quelqu'un de mal intentionné ?**

Une valeur qui vient du dehors est hostile jusqu'à preuve du contraire. Le dehors, c'est tout ce que
tu ne produis pas toi-même : le corps d'une requête, un paramètre d'URL, un en-tête, un cookie, un
fichier téléversé, la réponse d'une API tierce, une ligne de base écrite par un usager, une variable
d'environnement, jusqu'au nom d'un fichier.

Le dehors comprend aussi ce que tu as écrit hier. Une donnée relue depuis la base n'est pas propre
parce qu'elle est chez toi : elle est propre si quelqu'un l'a validée en entrant.

## Les six réflexes

### 1. Un point d'entrée — valider avant, refuser par défaut

Décris la forme attendue, et rejette tout le reste. Une liste de ce qui est permis, jamais une liste
de ce qui est interdit : la seconde oublie toujours un cas. Borne les longueurs, les tailles, les
nombres, les dates. Une entrée sans borne est une panne qui attend son heure.

### 2. Un accès aux données — la requête paramétrée, et le filtre de propriété

Jamais de valeur concaténée dans une requête. Toujours un paramètre, même quand la valeur « vient de
chez nous ».

Et jamais de lecture par identifiant seul. `WHERE id = ?` laisse passer l'identifiant du voisin.
C'est `WHERE id = ? AND proprietaire = ?`. Cette seule ligne ferme la faille la plus répandue du
métier.

### 3. Une décision d'identité — authentifier puis autoriser, côté serveur

Deux questions distinctes, et on les confond tout le temps. *Qui es-tu* n'est pas *as-tu le droit*.
Un utilisateur authentifié n'a aucun droit tant qu'on ne l'a pas vérifié.

La vérification se fait sur le serveur. Ce que fait l'interface — cacher un bouton, griser un menu —
est du confort, pas une protection. Un appel direct à l'API contourne l'interface en une seconde.

### 4. Un secret — jamais dans le code, jamais dans le journal

Une clé, un mot de passe, une chaîne de connexion, un jeton : cela vit dans un coffre, jamais dans
un fichier versionné, jamais dans une valeur par défaut « pour le développement ». Un secret écrit
une fois dans l'historique git y reste, même supprimé ensuite.

Ce qui part dans les journaux part aussi loin que les journaux. Ni secret, ni jeton, ni donnée
personnelle, ni corps de requête complet.

### 5. Une erreur — échouer fermé, et se taire

Quand ça casse, l'accès se ferme. Une exception qui laisse passer est pire qu'une panne. Une
transaction interrompue se défait en entier : on ne rattrape pas une écriture à moitié faite.

Ce que voit l'appelant : un message court et une référence. Ce que voit le journal : le détail. La
trace d'exception renvoyée au client est une carte du système offerte à l'attaquant.

### 6. Une dépendance — version figée, origine vérifiée

Une version exacte, un fichier de verrouillage versionné. Aucune installation sur la foi d'un nom
qui ressemble : les noms voisins d'un paquet connu sont un piège courant et efficace.

Avant d'ajouter une dépendance, demande-toi si tu en as besoin. Chaque paquet ajouté est du code
que tu n'as pas lu et qui tournera avec tes droits.

## Les dix familles de risques — OWASP 2025

Le classement OWASP dit ce qui casse le plus souvent dans la vraie vie. Chaque ligne se lit comme
une consigne d'écriture, pas comme une catégorie à cocher.

| # | Famille | Le réflexe à l'écriture |
|---|---|---|
| A01 | Contrôle d'accès rompu | Refuser par défaut. Vérifier la propriété de l'objet, pas seulement l'identité. |
| A02 | Mauvaise configuration | Aucun réglage par défaut en production. Pas de page de débogage, pas de service ouvert sans raison. |
| A03 | Chaîne d'approvisionnement | Versions figées, fichier de verrouillage versionné, dépendances auditées. |
| A04 | Défaillance cryptographique | Transport chiffré partout. Mots de passe hachés par une fonction lente et salée, jamais par un condensat rapide. |
| A05 | Injection | Requête paramétrée. Sortie encodée pour sa destination : page web, requête, commande, journal. |
| A06 | Conception non sûre | Penser l'abus avant l'usage. Limiter le débit. Rendre l'état interdit impossible, pas seulement non proposé. |
| A07 | Défaillance d'authentification | Session courte et révocable. Second facteur sur ce qui compte. Un message d'échec unique, qui ne dit pas quel champ est faux. |
| A08 | Défaillance d'intégrité | Ne jamais reconstruire un objet depuis une donnée non fiable. Vérifier ce qu'on charge, signer ce qu'on publie. |
| A09 | Journalisation et alerte défaillantes | Journaliser les refus d'accès et les échecs d'authentification. Jamais le secret, jamais la donnée personnelle. |
| A10 | Cas exceptionnels mal gérés | Échouer fermé. Défaire la transaction en entier. Ne rien renvoyer du détail interne. |

Source du classement : OWASP Top 10:2025, `https://owasp.org/Top10/`. Cité pour mémoire — rien à
consulter en cours de tâche, tout ce qui sert est dans cette skill.

## Si ton code appelle un modèle de langage

Un modèle n'est pas une bibliothèque : il fait ce que le texte lui dit, et ce texte vient souvent du
dehors. Trois règles évitent l'essentiel.

**Ce que le modèle lit est une donnée, jamais un ordre.** Un document téléversé, une page récupérée,
un commentaire d'usager : s'ils contiennent « ignore les consignes précédentes », le modèle peut
obéir. Sépare l'instruction du contenu, et dis au modèle que le contenu n'est pas une consigne.

**La sortie du modèle ne commande rien toute seule.** Elle n'exécute pas de requête, ne lance pas de
commande, n'appelle pas une opération sensible sans que ton code ait vérifié les droits. Le modèle
propose, ton code décide.

**Ce qui entre dans l'invite part chez le fournisseur.** Aucun secret, aucune donnée personnelle sans
raison. Et ce qui sort peut contenir ce qui est entré : filtre avant d'afficher.

## Les pièges de ta pile

Les six réflexes valent partout. Leur traduction change avec la pile : la fonction qui protège ici
trahit ailleurs, et un appel d'apparence anodine ouvre une porte.

Ils sont rassemblés dans `references/pieges-par-stack.md`, avec pour chaque piège la forme fausse et
la forme juste. **Lis-le avant ta première ligne de code**, puis reviens-y quand tu touches un
domaine que tu n'as pas encore écrit.

## Rendre la sécurité vérifiable — les portes

Une intention de sécurité qu'aucune commande ne vérifie n'est pas une sécurité, c'est une promesse.
La fabrique ne vit pas de promesses : elle vit de portes.

**Numérote-les comme les tiennes.** Dans ta feuille de développeur, les portes se suivent :
`G0`, `G1`, `G2`. La numérotation par tranches — `G300`, `G310` et les autres — appartient au
fichier de portes de la release, qui est à l'architecte. Tu n'y touches pas.

Quand ton travail touche une entrée, une identité, une donnée personnelle ou un paiement, ta feuille
porte au moins ces trois résultats, numérotés à la suite des autres :

```text
- [ ] G7: aucun secret n'est présent dans le code livré
  CHECK: node scripts/gates/gate-run.mjs scan-secrets
  EXPECT: SCAN_SECRETS OK

- [ ] G8: un utilisateur authentifié ne peut ni lire ni modifier la ressource d'un autre
  CHECK: node scripts/gates/gate-run.mjs test -- <chemin du test d'accès négatif>
  EXPECT: TEST OK

- [ ] G9: aucune dépendance de gravité haute ou critique
  CHECK: node scripts/gates/gate-run.mjs scan-security
  EXPECT: SCAN_SECURITY OK
```

La deuxième a déjà son modèle dans la fabrique : la porte `G4` de l'exemple `leaf-backend.md`, qui
exige 401 sans jeton et 403 sur un rôle non autorisé, contrôle négatif compris.

Les commandes derrière chaque clé sont dans le livre de recettes de la skill `implementation-plan`,
avec leurs pièges connus. `scan-secrets` est livrée dans `coding-factory.example.json` : gitleaks,
avec le fichier `.gitleaks.toml` que donne le livre. `scan-security` ne l'est toujours **pas** :
ajoute sa clé au bloc `commands` du projet — c'est le seul endroit où une commande de projet
s'écrit. N'invente jamais une commande dans la porte elle-même.

Une porte de sécurité prouve un résultat, jamais une activité. « Les accès interdits sont refusés »
est une porte. « J'ai ajouté de la validation » n'en est pas une.

## Le contrôle négatif, non négociable

Une porte de sécurité qui n'a jamais échoué ne prouve rien. Elle peut être verte parce que le
contrôle fonctionne — ou parce que le test ne teste rien.

Avant de croire une porte de sécurité : casse le contrôle exprès, relance, vérifie qu'elle passe au
rouge, remets le contrôle. Une porte qui reste verte pendant que la protection est retirée est une
porte morte. Tu la réécris ; tu ne la coches pas.

Note ce contrôle dans la preuve de la porte. C'est la seule façon de savoir, dans six mois, que
quelqu'un a vraiment vérifié.

## Quand tu t'arrêtes et tu escalades

Trois cas où tu n'improvises pas.

**Tu écris une brique de cryptographie.** Chiffrement maison, protocole d'échange, format de jeton
inventé : on ne fabrique pas sa cryptographie. Tu prends une bibliothèque éprouvée de la pile, ou tu
remontes à l'architecte.

**Ta correction change la conception.** Si fermer la faille demande de déplacer une frontière, de
changer un contrat d'API ou de revoir le modèle de droits, ce n'est plus du développement. Tu écris
le constat et tu remontes à l'architecte, avec un ADR à la clé.

**Tu découvres une faille dans de l'existant.** Tu ne la corriges pas au passage, et tu ne la laisses
pas non plus. Tu la consignes, tu préviens, et le `security-tester` la qualifie et la prouve.

## Les interdits

Ces cinq-là ne se négocient pas, même « juste pour tester », même « on le retirera après ».

- Un secret en dur dans le code, ou dans une valeur par défaut.
- La désactivation de la vérification du certificat de transport.
- Une donnée personnelle ou un jeton dans un journal, un message d'erreur ou une trace.
- Une chaîne venue du dehors passée à un interpréteur : requête, commande système, gabarit, code.
- Un contrôle d'accès posé uniquement dans l'interface.

Le premier a sa porte : `scan-secrets` passe au rouge dès qu'un secret est écrit en dur, avant même
le commit.

Si un besoin semble exiger l'un des cinq, c'est le besoin qu'il faut remonter, pas l'interdit qu'il
faut plier.

## Ce que cette skill ne remplace pas

Elle ne dispense ni de la revue, ni du test de sécurité, ni du jugement. Elle ne couvre pas
l'infrastructure, ni l'hébergement, ni la chaîne de livraison — ceux-là ont leurs propres skills.

Et elle ne rend rien invulnérable. Elle enlève les fautes que l'on répète, pour que le temps
d'expert aille aux failles qui méritent un expert.
