# Les pièges de la pile — JavaScript et TypeScript

Compagnon de la skill `secure-coding`. Couvre les piles de la boîte M : MERN, MEVN et Next
full-stack, plus React Native côté mobile.

Chaque piège donne la forme fausse et la forme juste. La forme fausse n'est pas un épouvantail :
c'est ce qui s'écrit tout seul quand on va vite.

## Sommaire

1. Entrée — valider avant
2. Accès aux données — Prisma, Mongoose
3. Identité — Express, Next
4. Secret
5. Erreur
6. Dépendance
- Front — React, Vue
- Mobile — React Native, Expo
- Node — le serveur lui-même

## 1. Entrée — valider avant

**Le corps de requête recopié tel quel.** Le client envoie ce qu'il veut, y compris un champ que tu
n'attendais pas.

```ts
// Faux — l'appelant se nomme administrateur lui-même
await prisma.user.update({ where: { id }, data: req.body })

// Juste — seuls les champs déclarés passent
const Corps = z.object({ nom: z.string().max(120), email: z.string().email() }).strict()
await prisma.user.update({ where: { id }, data: Corps.parse(req.body) })
```

`.strict()` fait la différence : sans lui, zod ignore les champs en trop au lieu de les refuser.

**Les bornes oubliées.** `z.string()` accepte dix mégaoctets. Borne toujours : `.max(n)` sur les
chaînes, `.int().min().max()` sur les nombres, une taille limite sur les téléversements.

**La validation au milieu.** Valide au bord — dans le gestionnaire de route ou la server action. Une
validation faite trois couches plus bas laisse trois couches travailler sur de l'hostile.

## 2. Accès aux données — Prisma, Mongoose

**Le SQL construit à la main.**

```ts
// Faux — injection SQL directe
await prisma.$queryRawUnsafe(`SELECT * FROM "User" WHERE email = '${email}'`)

// Juste — le gabarit balisé paramètre chaque valeur
await prisma.$queryRaw`SELECT * FROM "User" WHERE email = ${email}`
```

Le client typé de Prisma paramètre toujours. `$queryRawUnsafe` est le seul chemin dangereux, et son
nom le dit.

**L'opérateur Mongo injecté.** En Mongo, une valeur peut être un objet, et un objet peut être un
opérateur.

```ts
// Faux — si le client envoie {"$ne": null}, la condition devient « n'importe qui »
await Utilisateur.findOne({ email: req.body.email, motDePasse: req.body.motDePasse })

// Juste — on exige des chaînes avant de chercher
const { email, motDePasse } = z.object({ email: z.string(), motDePasse: z.string() }).parse(req.body)
```

**La lecture par identifiant seul.**

```ts
// Faux — l'identifiant du voisin marche aussi
await prisma.facture.findUnique({ where: { id } })

// Juste — la propriété fait partie de la condition
await prisma.facture.findFirst({ where: { id, proprietaireId: session.userId } })
```

## 3. Identité — Express, Next

**La protection posée au mauvais étage, en Next.** Un `layout.tsx` ou un `middleware.ts` (`proxy.ts` depuis
Next 16) protège une navigation, pas un appel. Une server action et un route handler sont des points d'entrée publics :
ils vérifient eux-mêmes, à l'intérieur.

```ts
// Faux — la vérification vit dans la page qui appelle
export async function supprimerFacture(id: string) { await prisma.facture.delete({ where: { id } }) }

// Juste — l'action se défend seule
export async function supprimerFacture(id: string) {
  const session = await getSession()
  if (!session) throw new Error('non authentifié')
  await prisma.facture.deleteMany({ where: { id, proprietaireId: session.userId } })
}
```

**L'autorisation confondue avec l'authentification.** Un `requireAuth` global dit qui parle. Il ne
dit pas si cette personne a le droit sur cette ressource. Le second contrôle est par ressource.

**Le jeton dans `localStorage`.** Tout script injecté dans la page le lit. Un cookie `httpOnly`,
`secure`, `sameSite=lax` n'est pas lisible par le script — et il faut alors un jeton anti-CSRF sur
les écritures.

## 4. Secret

**Le préfixe qui publie.** En Next, toute variable `NEXT_PUBLIC_*` part dans le paquet envoyé au
navigateur. Une clé d'API mise là est publique, définitivement. Même règle pour Vite avec `VITE_*`.

**Le secret dans un composant client.** Ce qui est livré au navigateur est lisible. Un appel qui
exige une clé se fait côté serveur, jamais depuis le composant.

**Le `.env` versionné.** Seul `.env.example` se versionne, avec des valeurs vides.

## 5. Erreur

**L'erreur renvoyée entière.**

```ts
// Faux — la trace et le SQL partent chez l'appelant
catch (err) { res.status(500).json({ error: err }) }

// Juste — détail au journal, référence au client
catch (err) { logger.error({ err }, 'echec creation commande'); res.status(500).json({ type: 'about:blank', title: 'Erreur interne', ref: correlationId }) }
```

En Next, le `error.tsx` ne montre jamais `error.stack` en production.

**Le rejet non géré.** Un `await` sans `catch` dans un gestionnaire laisse la requête pendante et le
processus dans un état inconnu. Un gestionnaire d'erreur global, et on échoue fermé.

## 6. Dépendance

`npm ci` en intégration, jamais `npm install` : seul `ci` respecte le fichier de verrouillage, qui
se versionne. Les scripts d'installation d'un paquet s'exécutent avec tes droits — `--ignore-scripts`
quand la pile le permet.

Le seuil d'audit se lit dans la commande, pas dans le marqueur : voir le livre de recettes de
`implementation-plan`, qui donne la commande exacte et son code de sortie.

## Front — React, Vue

**L'injection de HTML.** `dangerouslySetInnerHTML` et `v-html` posent du HTML brut dans la page.
Seulement sur du contenu assaini par une bibliothèque dédiée, jamais sur une saisie d'usager.

**Le lien dont l'adresse vient du dehors.** Une adresse en `javascript:` exécute du code au clic.
Vérifie que le schéma est `http` ou `https` avant de la poser dans un `href`.

**L'ouverture dans un nouvel onglet.** `target="_blank"` sans `rel="noopener noreferrer"` donne à la
page ouverte un accès à la tienne.

## Mobile — React Native, Expo

**Le stockage local en clair.** `AsyncStorage` n'est pas chiffré. Un jeton, un identifiant, une
donnée de santé vont dans le magasin sécurisé du système : `expo-secure-store`, Keychain, Keystore.

**La clé dans le paquet livré.** Une application mobile se décompresse. Tout ce qui y est écrit est
lisible. Aucun secret ne voyage dans le paquet.

**Le lien profond.** Un paramètre reçu par lien profond vient du dehors : valide-le avant de
naviguer ou d'agir.

## Node — le serveur lui-même

**La commande système avec une chaîne.**

```ts
// Faux — un point-virgule dans le nom, et la commande change
exec(`convert ${fichier} sortie.png`)

// Juste — arguments séparés, aucun interpréteur entre les deux
execFile('convert', [fichier, 'sortie.png'])
```

**Le chemin de fichier venu du dehors.** `../../etc/passwd` est un nom de fichier valide. Normalise
le chemin, puis vérifie qu'il reste sous la racine autorisée.

**L'adresse fournie par l'usager, appelée par le serveur.** C'est la porte d'entrée vers le réseau
interne. Liste blanche d'hôtes, et refus des adresses privées.
