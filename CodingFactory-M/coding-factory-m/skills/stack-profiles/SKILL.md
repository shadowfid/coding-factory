---
name: stack-profiles
description: "Profils des stacks MERN, MEVN et Next full-stack et des SGBD du catalogue : détection de la stack d'un dépôt, conventions et outillage. À charger quand la stack n'est pas déclarée dans coding-factory.json, ou qu'elle reste ambiguë."
---

# Profils de stack

## Detection de la stack

Ordre de priorite :

1. **`coding-factory.json` a la racine du depot** — source de verite si present.
2. **Inspection des fichiers** :

| Indice trouve | Conclusion |
|---|---|
| `next.config.js` / `next.config.ts` / dossier `app/` avec `layout.tsx` | Next full-stack |
| `package.json` avec `express` + `react` (sans `next`) | MERN |
| `package.json` avec `express` + `vue` | MEVN |
| `vite.config.*` + `react` ou `vue` | front Vite du profil MERN/MEVN |
| `prisma/schema.prisma` | Prisma — lire le `provider` du `datasource` pour le SGBD |
| `mongoose` dans les dependances | MongoDB via Mongoose |
| `app.json`, `app.config.*`, `metro.config.js` | mobile React Native / Expo |

3. **Si le doute persiste : demander a l'utilisateur.** Ne jamais deviner.

## Detection du SGBD

Trois moteurs au catalogue : **PostgreSQL**, **MariaDB/MySQL**, **MongoDB**. A lire dans cet ordre :
`coding-factory.json` (cle `backend.db`), le `provider` de `prisma/schema.prisma`
(`postgresql`, `mysql` — qui couvre MariaDB —, `mongodb`), la presence de Mongoose, la chaine de
connexion (`DATABASE_URL`). Si aucun indice : **demander**. Le choix du SGBD est un ADR
(voir `prisma-data-access`), pas un defaut implicite du « M » de MERN.

## Fichier `coding-factory.json`

Gabarit complet : `coding-factory.example.json`, dans le dossier du plugin. La skill `new-project`
le reprend dans le projet, puis le remplit. Ici, seulement les valeurs permises par pile :

Valeurs de `stack` : `mern`, `mevn`, `next-fullstack`.
Valeurs de `backend.db` : `postgres`, `mariadb`, `mongodb`.
Valeurs de `backend.orm` : `prisma` (defaut, les trois SGBD), `mongoose` (MongoDB seulement), `drizzle` (PostgreSQL/MariaDB, si le projet l'utilise deja).

> Note : `nodeVersion` est volontairement laisse a renseigner. Ne pas y inscrire une version supposee — la lire depuis `.nvmrc`, le champ `engines` du `package.json`, ou la demander.

## Profil A — MERN (Express + React + Node)

Monorepo `apps/api` + `apps/web` (+ `apps/mobile`), packages partages dans `packages/shared`.

- **Partage** : `packages/shared` referencable par l'API, le web et le mobile — schemas zod, types, constantes. C'est le principal avantage du tout-TypeScript, exploite-le.
- **Backend** : Express + TypeScript, validation zod, acces donnees Prisma (ou Mongoose sur MongoDB). Voir `node-backend-conventions`.
- **Web** : React + Vite + TypeScript. TanStack Query pour le cache serveur ; l'etat client reste local sauf necessite prouvee.
- **Mobile** : React Native / Expo. Partage de la logique metier et du client d'API avec le web — **jamais des composants d'UI**.
- **Tests** : Vitest (ou Jest si le projet l'utilise deja), Supertest (API), Testing Library (composants), Playwright (E2E web), Maestro par defaut (mobile).
- **Commandes** : `npm run build`, `npm run lint`, `npm test`, `npx tsc --noEmit`.

## Profil B — MEVN (Express + Vue + Node)

Identique au profil A cote serveur et mobile ; le front est Vue.

- **Web** : Vue 3 + Vite + TypeScript, Composition API avec `<script setup>` exclusivement — ne pas melanger avec l'Options API dans un meme projet. Etat global : Pinia si necessaire. Routage : Vue Router.
- **Cache serveur** : TanStack Query (Vue Query) par defaut, le meme outil qu'en React et en React Native. Un projet existant garde celui qu'il utilise deja, Pinia Colada par exemple, sans melanger les deux.
- **Tests** : Vitest + Vue Testing Library, Playwright en E2E.
- **Commandes** : identiques au profil A.

## Profil C — Next full-stack

Une seule application Next (App Router) porte le front **et** l'API : route handlers (`app/api/**`),
server actions pour les mutations, server components par defaut. Pas de serveur Express separe.

- **Frontiere client/serveur explicite** : modules serveur marques `server-only`, acces donnees uniquement dans `src/server/`, aucun secret dans un composant client ni dans une variable `NEXT_PUBLIC_*`. Voir `next-fullstack-conventions`.
- **Donnees** : Prisma sur les trois SGBD.
- **Tests** : Vitest + Testing Library, tests d'integration sur les route handlers, Playwright en E2E.
- **Commandes** : `npm run build`, `npm run lint`, `npm test`, `npx tsc --noEmit`.

## Regles communes aux trois profils

- **TypeScript strict partout** (`"strict": true`). Le JavaScript non type est reserve aux scripts jetables.
- Le **contrat d'API est la frontiere** entre serveur et clients : schemas zod partages (ou OpenAPI genere). Web et mobile ne connaissent du serveur que ce contrat — jamais un import de code serveur.
- La validation a l'execution est **obligatoire en entree de l'API** : un type TypeScript ne valide rien a l'execution.
- Les erreurs serveur suivent `application/problem+json` (RFC 9457) — les clients ont donc un seul format d'erreur a gerer.
- Aucun secret cote client, web ou mobile — `NEXT_PUBLIC_*` et `EXPO_PUBLIC_*` sont publics par construction.
- Les versions de Node, de frameworks et de paquets se **lisent dans le depot** (`package.json`, `.nvmrc`, lockfile), ne se recitent pas de memoire.
- Un seul gestionnaire de paquets par depot — celui du lockfile present (`package-lock.json` = npm, `pnpm-lock.yaml` = pnpm, `yarn.lock` = yarn). Ne pas en introduire un second.
