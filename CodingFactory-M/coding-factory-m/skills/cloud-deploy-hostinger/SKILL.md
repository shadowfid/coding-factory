---
name: cloud-deploy-hostinger
description: "Déployer MERN, MEVN ou Next sur Hostinger : front statique, API sur VPS (Docker Compose ou PM2 + Nginx), TLS, bases, CI par SSH, sauvegardes. À utiliser par cloud-engineer et devsecops-engineer quand la cible est Hostinger."
---

# Deployer sur Hostinger — MERN, MEVN, Next

Hostinger n'est pas un cloud a services manages comme AWS ou Cloudflare : c'est un **hebergeur** —
hebergement web mutualise, VPS, et des offres qui evoluent vite. Consequence structurante, a ecrire
dans l'ADR d'hebergement : **sur un VPS, l'exploitation t'appartient** — mises a jour systeme,
durcissement, sauvegardes, supervision. Le cout facture est plus bas ; le cout humain est plus haut.

> **Les offres Hostinger changent rapidement** (plans, support Node, paneaux, services manages
> eventuels). Chaque affirmation de cette skill sur une capacite d'offre est a reverifier dans la
> documentation Hostinger au moment de concevoir — en cas d'ecart, c'est la doc qui gagne, et
> l'ecart se note.

## Quel produit Hostinger pour quoi

| Besoin | Produit | Points d'attention |
|---|---|---|
| Front statique (build Vite React/Vue, export statique Next) | Hebergement web (mutualise/cloud) | Servir des fichiers statiques est le cas nominal ; routes SPA a rediriger vers `index.html` (`.htaccess`) |
| API Express, Next `next start`, temps reel Socket.IO | **VPS** | Processus Node persistant : c'est le terrain du VPS. Un plan mutualise n'est pas concu pour ca — si une offre Node manage existe sur le plan vise, `À VÉRIFIER` explicitement ses limites avant de s'y engager |
| Base de donnees | VPS (auto-geree) ou service externe | Voir plus bas |

**Defaut recommande pour MERN/MEVN/Next complet : un VPS.** Le mutualise ne sert que le front
statique, avec l'API ailleurs.

## VPS — deux modes d'exploitation

**Docker Compose (recommande)** : un `docker-compose.yml` versionne porte l'API (image Node
multi-stage), le front derriere Nginx, la base si elle est auto-hebergee, et les volumes. C'est
l'IaC du pauvre — mais versionnee, relue en PR, et reproductible sur un autre VPS, ce qui est
exactement le cout de sortie qu'on veut garder bas.

**Node + PM2 + Nginx (sans Docker)** : PM2 pour le processus et le redemarrage au boot, Nginx en
proxy inverse vers le port applicatif, la version de Node lue dans `.nvmrc`. Legitime sur un projet
simple ; documenter chaque etape d'installation dans le depot, sinon le VPS devient un artisanat
non reproductible.

Dans les deux cas :

- **TLS** par certbot/Let's Encrypt (ou proxy Cloudflare devant le VPS — combinaison naturelle avec
  `cloud-edge-cloudflare`, qui ajoute WAF et cache sans rien changer au VPS).
- **Durcissement minimal non negociable** : acces SSH par cle uniquement (mot de passe desactive),
  pare-feu (ufw) n'exposant que 80/443 et SSH, `fail2ban`, mises a jour de securite automatiques.
  La base de donnees n'est **jamais** exposee sur l'IP publique.
- `NODE_ENV=production`, secrets dans un `.env` sur le serveur (permissions restreintes), jamais
  dans le depot.

## Bases de donnees — selon l'ADR du SGBD

- **MariaDB/MySQL** : les plans d'hebergement web Hostinger incluent classiquement des bases
  MySQL/MariaDB (limites du plan `À VÉRIFIER`) ; sur VPS, MariaDB s'auto-heberge simplement.
- **PostgreSQL** : auto-heberge sur le VPS (paquet ou conteneur), ou service externe manage si
  l'equipe ne veut pas porter l'exploitation.
- **MongoDB** : auto-heberge sur le VPS, ou **MongoDB Atlas** en externe — attention : les
  transactions multi-documents exigent un replica set, qu'un `mongod` seul sur VPS n'a pas
  (voir `prisma-data-access`).
- Auto-heberger une base = **assumer les sauvegardes** : dump planifie (`pg_dump`, `mariadb-dump`,
  `mongodump`), copie **hors du VPS**, et restauration testee au moins une fois. Une sauvegarde
  Hostinger de plan (snapshots) ne remplace pas un dump testable — verifier ce que le plan inclut.

## Migrations Prisma

`prisma migrate deploy` en etape de deploiement, avant la bascule du trafic — jamais au demarrage de
chaque processus. Migration destructive = validation explicite de l'utilisateur.

## CI/CD — GitHub Actions vers le VPS

Pas d'OIDC ni de role manage ici : le deploiement passe par **SSH**.

- Cle SSH dediee au deploiement, restreinte a un utilisateur non-root, stockee en secret
  d'environnement GitHub (jamais la cle personnelle).
- Pipeline : build + tests + artefact (image poussee sur un registre, ou archive rsync) -> connexion
  SSH -> `docker compose pull && up -d` (ou rsync + `pm2 reload`) -> verification de sante -> retour
  arriere documente (image precedente conservee).
- On construit une fois, on promeut : le VPS ne compile pas — il recoit un artefact deja teste.
- Approbation d'environnement GitHub avant la production, comme sur les autres plateformes.

## Ce qui se remonte toujours

- Le choix Hostinger lui-meme (vs AWS/Cloudflare) est un **ADR** : cout facture bas contre
  exploitation a ta charge, pas de services manages, reversibilite portee par Docker Compose.
- Toute exposition publique nouvelle (port, sous-domaine), tout changement DNS : confirmation
  explicite de l'utilisateur.
- Une capacite d'offre Hostinger non verifiee dans leur documentation du moment : `À VÉRIFIER`,
  jamais affirmee de memoire.
