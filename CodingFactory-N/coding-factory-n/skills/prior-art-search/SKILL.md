---
name: prior-art-search
description: "Vérifier qu'un module ou une fonctionnalité n'existe pas déjà : dépôt courant, autres dépôts, puis NuGet, npm et GitHub, chaque paquet vérifié à son registre. À utiliser avant d'écrire un module non trivial ou d'ajouter une dépendance."
---

# Recherche d'antériorité

## La question, et son rayon

Une seule question — **« est-ce que ça existe déjà ? »** — posée sur trois rayons successifs :

| Rayon | Portée | Ce qu'on y trouve |
|---|---|---|
| 1 | Le dépôt courant | Le cas le plus fréquent, et le plus coûteux à rater |
| 2 | Les autres dépôts de l'organisation | Le code qu'on a écrit ailleurs et oublié |
| 3 | L'écosystème public | Ce qu'on n'a pas à écrire du tout |

**On s'arrête dès qu'on trouve.** Chercher le rayon 3 alors que la réponse était au rayon 1 fait perdre
du temps et donne une réponse moins bonne : réutiliser son propre code bat toujours ajouter une
dépendance.

## Quand faire cette recherche

- Avant d'écrire un module ou un composant non trivial — plus d'une centaine de lignes, ou une
  fonctionnalité nommable.
- Avant d'ajouter une dépendance.
- Quand une tâche « sent le déjà-vu ».

**Quand ne pas la faire** : pour une fonction utilitaire de vingt lignes. Le temps de recherche
dépasserait le temps d'écriture, et une dépendance externe pour vingt lignes est une mauvaise affaire.

## Liste à cocher

Copie-la dans ta réponse et coche au fil de la recherche. Une case qui ne se coche pas renvoie à son
rayon : reprends la liste depuis cette case.

- [ ] Rayon 1 — le dépôt courant — cherché. Si la réponse y est, les rayons suivants se cochent
      « sans objet » et on passe au rapport.
- [ ] Rayon 2 — les autres dépôts de l'organisation — cherché, ou noté inaccessible avec la raison.
      Même règle d'arrêt.
- [ ] Rayon 3 — chaque paquet candidat vérifié auprès de son registre, commande à l'appui.
- [ ] Le rapport dit où et avec quels mots on a cherché, et sa partie « Limites de cette recherche »
      n'est pas vide.

## Rayon 1 — le dépôt courant

C'est déjà l'une des cinq questions de `implementation-plan`. Concrètement :

- chercher par **nom du concept métier**, pas par nom de classe supposé ;
- chercher les **verbes** du domaine (`Export`, `Notify`, `Reconcile`) autant que les noms ;
- regarder les dossiers `Common`, `Shared`, `Infrastructure`, `Helpers`, `Extensions` — c'est là que
  s'accumule ce que personne ne retrouve ;
- lire `docs/adr/INDEX.md` : une décision peut déjà avoir tranché la question.

Si tu trouves quelque chose de proche mais pas identique, **la bonne réponse est presque toujours
d'étendre l'existant**, pas d'écrire un second mécanisme. Deux façons de faire la même chose dans un
même dépôt créent une divergence permanente que personne ne résorbe.

## Rayon 2 — les autres dépôts de l'organisation

Trois accès possibles, par ordre de fiabilité :

**Dossiers connectés localement** — le plus direct quand les dépôts sont sur le disque :

```bash
grep -rIl --include="*.cs" --include="*.ts" "MotClé" /chemin/vers/Projets/
```

**GitHub** — recherche de code sur l'organisation :

```bash
gh search code "PdfExporter" --owner <org> --language csharp
gh search repos "facturation" --owner <org>
```

**Azure DevOps** — la recherche de code du portail, ou l'API Search si l'extension Code Search est
installée sur l'organisation. **Vérifier qu'elle l'est avant de conclure quoi que ce soit** : sans
elle, la recherche de code renvoie vide, ce qui n'a rien à voir avec « le code n'existe pas ».

Voir les skills `github-platform` et `azure-devops-platform` pour l'authentification.

> Ce rayon est le plus rentable quand on entretient plusieurs projets ou plusieurs plugins en
> parallèle : c'est exactement là que les doublons naissent, parce que chaque projet a l'air neuf de
> l'intérieur.

## Rayon 3 — l'écosystème public

### La règle absolue : vérifier chaque paquet auprès de son registre

**Aucun nom de paquet n'est cité sans avoir été vérifié.** Un modèle de langage invente parfois un
nom de paquet plausible, et plusieurs modèles peuvent inventer le même : quelqu'un peut alors
l'enregistrer pour piéger ceux qui l'installent. Le risque le plus courant reste plus simple :
**perdre une heure sur un paquet qui n'existe pas**. La vérification coûte un appel HTTP, et elle
couvre les deux cas.

### Comment vérifier

**npm** — le registre répond 404 si le paquet n'existe pas :

```bash
npm view <paquet> name version time.modified license
```

**NuGet** — vérifier l'existence et les versions publiées :

```bash
dotnet package search <terme>          # à confirmer selon la version du SDK installée
```

À défaut, interroger le registre : le point d'entrée documenté est le service index
`https://api.nuget.org/v3/index.json`, à partir duquel se résout le service de recherche.
**Vérifier l'URL effective plutôt que de la citer de mémoire.**

**GitHub** — pour les projets non empaquetés :

```bash
gh search repos "<sujet>" --language csharp --sort stars
```

### Grille d'évaluation d'un candidat

Un paquet qui existe n'est pas pour autant un bon choix.

| Critère | Signal d'alerte |
|---|---|
| Dernière publication | Plus de 18 mois sans release sur une dépendance active |
| Adoption | Très peu de téléchargements pour une brique censée être courante |
| Licence | Copyleft dans un produit propriétaire — **problème juridique, pas technique** |
| Vulnérabilités connues | CVE ouvertes non corrigées |
| Mainteneurs | Un seul mainteneur sur une dépendance critique |
| Surface | Un paquet qui fait dix fois plus que ton besoin |
| Coût de sortie | Une API qui s'infiltre partout est difficile à retirer |

La licence est le point le plus souvent négligé, et celui qui se découvre le plus tard — généralement
au moment d'un audit.

### Construire ou dépendre

Dépendre est le bon choix quand le domaine est **complexe et normalisé** : cryptographie, parsing de
dates, PDF, formats de fichiers, protocoles. Personne ne devrait réécrire ça.

Écrire est le bon choix quand le besoin est **petit, spécifique à ton métier, ou stable** : une
dépendance pour cinquante lignes de logique propre à ton domaine coûte plus qu'elle ne rapporte, et
elle survivra à l'utilité qu'elle avait.

## Le rapport — et la règle qui compte le plus

**Ne pas trouver n'est pas la preuve que ça n'existe pas.**

Formule interdite : *« ça n'existe pas »*, *« il n'y a rien de tel »*.
Formule attendue :

```markdown
## Recherche d'antériorité — <sujet>

### Rayon 1 — dépôt courant
Termes cherchés : export, pdf, rapport, ReportGenerator
Résultat : rien de proche · ou : `src/App.Infrastructure/Reporting/` traite un cas voisin

### Rayon 2 — autres dépôts
Sources interrogées : dossiers locaux (3 dépôts), GitHub org <nom>
Azure DevOps : Code Search non installée — **non interrogé**
Termes cherchés : …
Résultat : …

### Rayon 3 — écosystème
Registres interrogés : NuGet, npm
| Candidat | Vérifié | Dernière publication | Licence | Verdict |
|---|---|---|---|---|
| QuestPDF | oui — registre NuGet | … | … | retenu |
| PdfSharpCore | oui — registre NuGet | … | … | écarté : maintenance |

### Recommandation
Étendre l'existant · utiliser <paquet vérifié> · écrire — avec la raison.

### Limites de cette recherche
Ce qui n'a pas été interrogé, et pourquoi. Les termes qui auraient pu manquer.
```

La section **Limites** n'est jamais vide. Un faux négatif présenté comme une certitude produit
exactement ce qu'on cherchait à éviter : réécrire quelque chose qu'on possédait déjà.

## Ce qu'il ne faut jamais faire

- Citer un nom de paquet non vérifié auprès de son registre.
- Citer un nombre de téléchargements, une date de publication ou une licence de mémoire.
- Conclure « rien n'existe » après une seule requête, sur un seul terme.
- Recommander un paquet sans en avoir vérifié la licence quand le projet est propriétaire.
- Installer quoi que ce soit. Cette skill **cherche et recommande** ; l'ajout d'une dépendance est une
  décision qui revient à l'utilisateur ou à l'architecte.
