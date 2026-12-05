---
name: cloud-deploy-cloudflare
description: "Déployer MERN, MEVN ou Next sur Cloudflare : Pages, Next sur Workers (OpenNext), limites face à Express, Hyperdrive, Wrangler, secrets et CI. À utiliser par cloud-engineer et devsecops-engineer pour un déploiement Cloudflare."
---

# Deployer sur Cloudflare — MERN, MEVN, Next

Complement de `cloud-edge-cloudflare` (DNS, cache, WAF, Tunnel — Cloudflare **devant** une origine) :
cette skill traite Cloudflare **comme plateforme de deploiement**. La premiere decision est la — et
c'est un ADR : **Cloudflare en frontal d'une origine AWS/autre** (cas le plus frequent, zero
contrainte de runtime) ou **Cloudflare comme plateforme d'execution** (Workers/Pages, contraintes
reelles ci-dessous).

## Front web statique (React ou Vue, MERN/MEVN)

Build Vite -> **Cloudflare Pages** : previsualisation par branche, domaine et TLS inclus, atomicite
des deploiements. Chemin le plus simple du catalogue — l'API Express reste alors une origine externe
(AWS, autre) derriere le proxy Cloudflare, avec `cloud-edge-cloudflare` pour le cache et le WAF.

- Application monopage : configurer le repli vers `index.html` pour les routes profondes.
- Variables `VITE_*` figees au build, comme partout.

## API Express — la limite a connaitre avant tout

**Une API Express ne se transporte pas telle quelle sur Workers.** Le runtime Workers n'est pas
Node : la couche de compatibilite Node (`nodejs_compat`) couvre une partie des API et **sa couverture
exacte est `À VÉRIFIER` dependance par dependance** — serveur HTTP longue duree, sockets TCP
arbitraires et modules natifs n'en font pas partie. Trois issues honnetes :

| Option | Quand | Consequence |
|---|---|---|
| Garder l'API en conteneur ailleurs (AWS…), Cloudflare en frontal | Defaut pour MERN/MEVN existant | Aucune reecriture ; voir `cloud-deploy-aws` + `cloud-edge-cloudflare` |
| Reecrire la couche HTTP pour Workers (framework concu pour le runtime, type Hono) | Nouvelle API, logique courte, equipe motivee | Reecriture reelle, pas un portage ; a chiffrer et a passer en ADR |
| Deplacer seulement une tranche edge (redirections, auth legere, cache API) en Workers | Optimisation ciblee | L'API d'origine reste la source de verite |

Le temps reel Socket.IO ne se transpose pas tel quel ; les primitives temps reel de la plateforme
(WebSockets Workers, Durable Objects) ont leur propre modele — **`À VÉRIFIER` et a prototyper avant
de s'engager**.

## Next full-stack sur Cloudflare

Le chemin actuel passe par **l'adaptateur OpenNext pour Cloudflare** (paquet `@opennextjs/cloudflare`
— nom et etat **`À VÉRIFIER` au moment de l'usage**, l'outillage Next-sur-Cloudflare a change
plusieurs fois de forme). Regles de prudence :

- La matrice des fonctionnalites Next prises en charge (ISR, revalidation, images, middleware) se
  verifie **version par version** dans la doc de l'adaptateur — ne jamais la supposer.
- Prisma sur Workers a ses propres contraintes de moteur (driver adapters) — `À VÉRIFIER` avec la
  version de Prisma du projet, et prototyper l'acces base avant de promettre quoi que ce soit.
- Le repli sans risque reste : Next en conteneur chez un hebergeur classique, Cloudflare en frontal.
  Si l'equipe veut Cloudflare-plateforme, l'ADR compare explicitement les deux.

## Donnees depuis Workers — selon l'ADR du SGBD

- **PostgreSQL / MySQL-MariaDB** : la base ne vit pas chez Cloudflare — elle reste chez le
  fournisseur choisi (RDS, flexible server…). **Hyperdrive** mutualise et accelere les connexions
  depuis Workers (PostgreSQL pris en charge ; l'etendue MySQL est **`À VÉRIFIER`**), sinon driver
  compatible fetch/WebSocket selon le fournisseur.
- **MongoDB** : pas d'offre MongoDB chez Cloudflare — Atlas reste la voie, via son API Data ou un
  driver compatible du runtime, **`À VÉRIFIER` selon la version** ; sinon l'API d'origine (hors
  Cloudflare) reste proprietaire de l'acces base.
- **D1 est du SQLite** : ce n'est **pas** un des trois SGBD du catalogue de ce plugin. L'utiliser,
  c'est changer de moteur — donc rouvrir l'ADR du SGBD, pas glisser discretement.
- **R2** (objets, compatible S3) et **KV** (cle-valeur, coherence eventuelle) completent, sans
  remplacer la base transactionnelle.

## Outillage, secrets, CI

- **Wrangler** et `wrangler.toml` versionnes — la configuration de deploiement est du code, relue en PR.
- Secrets par `wrangler secret put` ou variables chiffrees du tableau de bord — jamais dans
  `wrangler.toml` ni dans le depot.
- CI GitHub Actions : build puis `wrangler deploy` / deploiement Pages, jeton d'API Cloudflare a
  perimetre minimal stocke en secret d'environnement GitHub ; previsualisations par branche via Pages.
- On construit une fois, on promeut : la previsualisation qui a ete testee est celle qu'on promeut en
  production.

## Regles

- **Rien n'est deploye ni modifie (DNS, WAF, cache compris) sans confirmation explicite de l'utilisateur.**
- Les limites d'execution Workers (CPU, memoire, duree, taille de script) sont chiffrees dans la doc
  Cloudflare et **evoluent** : les verifier au moment de concevoir, ne jamais les reciter de memoire.
- Tout choix Cloudflare-plateforme (Workers, adaptateur Next, Hyperdrive, D1) se documente en ADR
  avec son cout de sortie — c'est la ou la reversibilite se perd le plus vite.
