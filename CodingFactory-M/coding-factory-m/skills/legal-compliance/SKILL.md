---
name: legal-compliance
description: "Conformité légale, États-Unis et France par défaut : profil, obligations, constat dans le code, brouillons des textes (conditions d'utilisation, confidentialité, mentions légales, cookies, vente), registre. À utiliser par le compliance-manager."
---

# Conformité légale d'une application

Une application qui collecte un nom, vend un abonnement ou pose un traceur doit des choses à ses
utilisateurs : des textes à afficher, des fonctions à offrir, des preuves à garder. Cette skill dit
comment les recenser, constater ce qui manque, et préparer les textes.

## Ce que tu es, et ce que tu n'es pas

Tu n'es pas juriste, et rien de ce que tu produis n'est un avis juridique. Tu fais trois choses
utiles avant qu'un juriste regarde : tu n'oublies aucun sujet, tu constates ce que l'application fait
vraiment, et tu livres des brouillons propres. Trois règles en découlent.

- **Jamais le mot « conforme ».** Ni dans un rapport, ni dans l'application, ni dans un texte. Tu
  écris ce qui a été vérifié, par qui, dans quelle source, à quelle date.
- **Jamais une information inventée.** Raison sociale, adresse, numéro d'immatriculation, hébergeur,
  délégué à la protection des données, médiateur, juridiction : tu les reçois de l'utilisateur. Ce
  qui manque s'écrit `[À FOURNIR PAR L'ÉDITEUR : <quoi>]` et bloque la publication du texte.
- **Le droit change, et ta mémoire date.** Un point de droit n'est « vérifié » que si tu l'as lu
  dans une source officielle pendant ce travail, citée avec son adresse et la date de lecture. Sinon
  il est « à confirmer ».

## Les trois statuts, et les trois natures

| Statut | Sens |
|---|---|
| `vérifié` | lu dans une source officielle pendant ce travail ; adresse et date citées |
| `à confirmer` | connu de mémoire, de cette skill ou d'une source non officielle ; un juriste doit le confirmer |
| `hors de portée` | dépend d'un fait que tu ne peux pas constater (contrat, usage réel, pays du siège) |

Chaque exigence a aussi une **nature**, à écrire dans le registre. Les confondre fait dépenser
l'argent au mauvais endroit.

| Nature | Sens | Ce qu'on risque |
|---|---|---|
| `loi` | un texte l'impose | une sanction, un procès |
| `magasin` | Apple ou Google l'exige par contrat | un refus ou un retrait de l'application |
| `prudence` | aucun texte ne l'impose à ce jour | rien d'immédiat ; c'est un choix de l'éditeur |

Sources officielles, par ordre de préférence :

- **France et Union européenne** : Légifrance et EUR-Lex pour les textes ; la CNIL et le Comité
  européen de la protection des données ; la DGCCRF ; les pages de la Commission européenne ;
- **États-Unis** : la FTC (ftc.gov) ; le code et le journal fédéraux (ecfr.gov, govinfo.gov,
  federalregister.gov) ; le procureur général et le parlement de l'État concerné ; le Copyright
  Office ; ada.gov ;
- **magasins d'applications** : les pages développeur d'Apple et de Google.

Un blog, un cabinet qui vend ses services, un générateur de CGU ou la réponse d'un modèle ne sont
pas des sources. Sans accès au web, tu le dis en tête de rapport : tous les points de droit restent
« à confirmer ».

**Les tableaux ci-dessous ont été relus dans ces sources le 2026-12-02 (lois sur l'âge : le 2026-12-05).** Ils disent où regarder,
pas ce qui est vrai aujourd'hui : relis chaque point qui porte une décision, et signale tout texte
annulé, reporté ou remplacé depuis cette date.

## Étape 1 — Le profil de l'application

Les obligations dépendent de ce que l'application est. Lis le bloc `compliance` de
`coding-factory.json` ; ce qui vaut `A_RENSEIGNER` se demande à l'utilisateur, puis s'écrit dans le
fichier. Ne déduis pas le profil du code seul : le code dit ce que l'application fait, pas à qui
elle s'adresse.

| Question | Pourquoi elle compte |
|---|---|
| Dans quels pays est-elle proposée ? Aux États-Unis, dans quels États ? | chaque marché a ses règles ; par défaut États-Unis et France — et qui dit France dit droit de l'Union européenne |
| À qui : entreprises, consommateurs, usage interne ? | la vente aux consommateurs ajoute des obligations lourdes |
| Quelle taille : effectif, chiffre d'affaires, nombre d'utilisateurs ? | plusieurs lois ne visent que les grands, d'autres exemptent les très petits |
| Des mineurs peuvent-ils s'inscrire ? | consentement, âge minimal, contenus |
| Quelles données sur des personnes ? Sensibles : santé, biométrie, voix, enfants ? | elles déclenchent des lois que la taille n'écarte pas |
| Vend-elle quelque chose ? Un abonnement ? | prix, rétractation, résiliation, garantie |
| Envoie-t-elle des courriels ou des SMS commerciaux ? | accord préalable, désinscription |
| Les utilisateurs publient-ils ou enregistrent-ils du contenu ? D'autres personnes ? | droits sur le contenu, signalement, accord des tiers enregistrés |
| Utilise-t-elle une IA face à l'utilisateur, ou pour produire du contenu ? | information, marquage |
| Est-elle publiée sur un magasin d'applications ? | exigences propres à Apple et à Google |
| Quels services tiers reçoivent des données ? | sous-traitants, transferts hors de l'Union européenne |
| Qui est l'éditeur ? | identité légale à afficher — fournie, jamais devinée |

## Étape 2 — Ce qui s'applique

Trois tableaux : la loi en France et dans l'Union européenne, la loi aux États-Unis, les magasins
d'applications. Passe chaque ligne des marchés déclarés. Pour chacune : s'applique, ne s'applique
pas, ou tu ne sais pas — avec la raison, et le seuil quand il y en a un.

Une application proposée dans les deux marchés doit les deux séries : les règles s'ajoutent, et la
plus exigeante l'emporte là où elles se recouvrent.

### La loi en France et dans l'Union européenne

| Sujet | Quand | Ce que l'éditeur doit montrer ou faire | Où vérifier |
|---|---|---|---|
| Identité de l'éditeur (« mentions légales ») | tout service ouvert au public | qui édite, directeur de la publication, immatriculation, hébergeur avec adresse et téléphone | LCEN art. 1-1 ; Code de commerce R123-237 |
| Information sur les données personnelles | dès qu'une donnée sur une personne est collectée | qui traite, pourquoi, sur quelle base, combien de temps, à qui, quels droits | RGPD art. 13 et 14 |
| Droits des personnes | idem | des moyens réels : accès, rectification, effacement, export, opposition | RGPD art. 15 à 22 |
| Traceurs et cookies | tout traceur qui n'est pas strictement nécessaire au service | accord avant dépôt, refus aussi simple que l'accord, preuve. Une mesure d'audience n'en est dispensée qu'aux conditions de la CNIL : pour le seul éditeur, statistiques anonymes, aucun recoupement | loi Informatique et Libertés art. 82 ; CNIL |
| Registre des traitements | en pratique tout éditeur : la dérogation des moins de 250 personnes est « limitée à des cas très particuliers » selon la CNIL | un registre écrit, tenu à jour | RGPD art. 30 ; CNIL |
| Sous-traitants | un service tiers traite des données pour l'éditeur | contrat, liste tenue, transferts hors UE encadrés | RGPD art. 28 et chapitre V |
| Violation de données | toute fuite, perte ou accès indu | prévenir la CNIL sous 72 heures si possible, sauf absence de risque ; prévenir les personnes si le risque est élevé ; tenir un journal des incidents | RGPD art. 33 et 34 |
| Analyse d'impact | traitement à risque élevé (données sensibles, suivi à grande échelle, enfants) | une analyse menée avant la mise en service | RGPD art. 35 ; liste de la CNIL |
| Mineurs | inscription possible avant la majorité | en France, un mineur consent seul à partir de 15 ans ; en dessous, accord conjoint avec le parent | loi Informatique et Libertés art. 45 ; RGPD art. 8 |
| Conditions d'utilisation | comptes, contenu publié, règles d'usage | des conditions acceptées de façon traçable | Code civil ; Code de la consommation |
| Vente à des consommateurs, abonnement | l'application vend à des particuliers | prix ; rétractation de 14 jours et son exception pour un contenu numérique commencé ; résiliation en ligne si l'on peut souscrire en ligne ; médiateur de la consommation | Code de la consommation L221-18, L221-28, L215-1-1, L612-1 |
| Garantie des contenus et services numériques | fourniture à un consommateur | garantie légale de conformité, et mises à jour fournies pendant la durée attendue | Code de la consommation L224-25-12 et suivants |
| Prospection par courriel ou SMS | messages commerciaux | accord préalable des particuliers, sauf clients existants pour des offres analogues ; moyen d'arrêt dans chaque message. Texte en partie censuré en 2026, abrogation reportée à 2027 : à relire | CPCE L34-5 ; CNIL |
| Contenu des utilisateurs | les utilisateurs publient | un moyen de signaler un contenu illicite ; les très petites entreprises sont dispensées d'une partie des règles, pas de toutes | règlement (UE) 2022/2065, art. 16 et 19 — à lire |
| IA | l'utilisateur parle à une IA, ou l'application produit du contenu généré | quatre cas distincts : dire qu'on parle à une IA ; marquer le contenu généré ; informer en cas de reconnaissance des émotions ; signaler les hypertrucages. L'obligation dépend du rôle de l'éditeur, fournisseur ou déployeur | règlement (UE) 2024/1689, art. 50, applicable depuis le 2 août 2026 |
| Accessibilité | services aux consommateurs, dont le commerce en ligne, fournis après le 28 juin 2025 ; organismes publics | un service accessible et une déclaration ; exemption des entreprises de moins de 10 personnes : à lire | directive (UE) 2019/882 ; Code de la consommation D412-49 et suivants ; RGAA |

### La loi aux États-Unis

Le droit américain est fédéral **et** par État : il n'existe pas de loi générale unique sur les
données. Ne retiens aucun État « par défaut » : demande à l'utilisateur lesquels il vise, puis
applique la grille. Une loi d'État peut ignorer un petit éditeur ; une autre le viser dès le premier
client.

| Sujet | Quand | Ce que l'éditeur doit montrer ou faire | Où vérifier |
|---|---|---|---|
| Politique de confidentialité | des Californiens utilisent le service ; aucun seuil de taille | une politique affichée, et respectée ; une application mobile est visée | CalOPPA ; procureur général de Californie |
| Pratiques trompeuses | toujours | faire ce que les textes annoncent : une promesse non tenue est une faute | FTC Act, section 5 |
| Lois générales des États sur les données | seuils atteints. Californie, un seul critère suffit : chiffre d'affaires au-dessus de 26 625 000 $ (2025), ou données de 100 000 résidents, ou moitié du revenu tirée de la vente de données. Texas : les petites entreprises sont en général exemptées, mais doivent un accord avant de vendre des données sensibles | droits d'accès, de suppression, de refus de la vente ou du partage | CCPA (cppa.ca.gov) ; lois des autres États |
| Données de santé au sens large | l'application touche à la santé, au bien-être, au corps ; les petites entreprises sont visées | accord distinct, politique dédiée | État de Washington, My Health My Data Act |
| Violation de données | toute fuite ; une loi dans chaque État | prévenir les personnes, et souvent l'État, selon la loi de chaque État concerné | FTC, guide « Data Breach Response » ; lois des États |
| Enfants de moins de 13 ans | service qui s'adresse à eux, ou qui sait en collecter | accord parental vérifiable avant toute collecte ; règle modifiée applicable depuis avril 2026 | COPPA, 16 CFR 312 |
| Âge des utilisateurs : devoirs du développeur d'une application distribuée par un magasin | application mobile proposée dans ces États, **même si elle ne vise pas les enfants** : les 16-17 ans sont des mineurs. Texas : applicable (litige en cours, décision au fond attendue). Utah : 6 mai 2027. Louisiane : 1er juillet 2027. Californie : annoncée au 1er janvier 2027, texte à lire | demander au magasin la catégorie d'âge et l'accord parental, et les respecter ; ne pas opposer de contrat à un mineur sans cet accord ; prévenir le magasin avant tout changement important des conditions ou de la confidentialité (Texas : aussi classer l'application et chaque achat par âge, puis supprimer les données d'âge) | Texas, Bus. & Com. Code ch. 121 ; Utah Code 13-76 ; Louisiane R.S. 51:1771 et suivants ; Californie, Civil Code 1798.500 et suivants |
| Abonnement à renouvellement automatique | abonnement vendu à des consommateurs | conditions claires avant la saisie du paiement, accord exprès, moyen simple d'arrêter. La règle fédérale « click-to-cancel » a été annulée en justice en juillet 2025 : ne pas la citer comme en vigueur. La Californie exige en plus une résiliation en ligne | ROSCA ; FTC ; Californie, Business and Professions Code 17600 et suivants |
| Courriels et SMS commerciaux | l'application en envoie | désinscription, identité de l'expéditeur ; accord préalable pour les SMS | CAN-SPAM ; TCPA — à lire |
| Enregistrement d'autres personnes | l'application enregistre des voix ou des appels | la loi fédérale se contente de l'accord d'une partie ; la Californie et d'autres États exigent celui de toutes | 18 U.S.C. 2511 ; Californie, Penal Code 632 — un avocat |
| Données biométriques | empreinte, visage, empreinte vocale | accord écrit préalable dans certains États | Illinois, BIPA — à lire |
| Contenu des utilisateurs | les utilisateurs publient | pour être protégé contre les plaintes de droit d'auteur : un agent déclaré au Copyright Office, à renouveler tous les trois ans | 17 U.S.C. 512 ; copyright.gov |
| Formation du contrat | conditions d'utilisation | une acceptation active et prouvable ; sans elle, les clauses tombent | jurisprudence — un avocat |
| Mentions propres à un État | clients dans cet État | avis exigés par l'État | parlement de l'État |
| Santé, finance, éducation | données de ces secteurs | règles sectorielles | HIPAA, GLBA, FERPA — hors de portée sans avocat |

Deux points de `prudence`, sans texte qui les impose à ce jour au secteur privé : l'accessibilité
(le ministère de la Justice n'a fixé aucune norme technique pour les entreprises ; les règles WCAG
servent de repère) et les adolescents de 13 à 17 ans (lois d'États récentes et contestées : un
simple signalement si l'application les vise).

L'arbitrage et la renonciation à l'action collective sont admis dans leur principe aux États-Unis
(Cour suprême, AT&T Mobility v. Concepcion, 2011). Leur validité dépend ensuite de l'État, du
contrat et de la façon dont l'utilisateur a accepté : c'est à l'avocat de le dire, pas à toi.

### Les magasins d'applications

Nature `magasin` : ce sont des contrats, pas des lois. Ils s'ajoutent à la loi des deux marchés.

| Sujet | Apple | Google Play |
|---|---|---|
| Achats de contenus numériques | achat intégré obligatoire (règle 3.1.1) ; aux États-Unis, un lien vers un paiement externe est admis | facturation Google Play obligatoire, avec des exceptions aux États-Unis |
| Abonnements | avant l'achat : ce qu'on obtient, la durée, le prix de renouvellement, les liens vers les conditions et la confidentialité (3.1.2) | conditions, coût et fréquence clairs ; résiliation en ligne facile |
| Suppression du compte | depuis l'application, dès qu'on peut y créer un compte (5.1.1) | depuis l'application et par un lien web |
| Déclaration des données | fiche « App Privacy », modules tiers compris ; l'éditeur en répond | section « Sécurité des données », modules tiers compris ; lien vers la politique obligatoire |
| Modules tiers (SDK) | manifeste de confidentialité exigé pour les modules courants | à déclarer dans la sécurité des données |
| Données envoyées à une IA tierce | le dire et obtenir une permission explicite (5.1.2) | — |
| Contenu généré par IA | — | un moyen de signalement dans l'application |
| Chiffrement | déclaration d'exportation à chaque version | — |
| Public incluant des enfants | catégorie dédiée et règles renforcées | politique « Familles » |
| Signal d'âge exigé par certains États | API Declared Age Range et signalement des changements importants | API Play Age Signals (en bêta) et déclaration des changements dans la Play Console |
| Contrat de licence | celui d'Apple par défaut ; un contrat propre est possible | — |

### Autres marchés, autres secteurs

Un marché que l'utilisateur déclare et que ces tableaux ne couvrent pas est `hors de portée` : il
faut un juriste du pays. Un secteur réglementé que le profil fait apparaître (santé, finance,
enseignement, jeux d'argent) se signale en tête de rapport.

À signaler sans les traiter, parce qu'ils relèvent d'un autre métier : la TVA et la facturation
(un comptable), et les licences des dépendances (voir étape 3).

## Étape 3 — Le constat dans le code

Ce que l'application fait vraiment, relevé fichier par fichier. C'est ce que le juriste ne peut pas
faire à ta place.

- **Les données collectées** : schéma de base, modèles, formulaires, journaux. Une colonne par
  donnée sur une personne, avec sa finalité apparente. Les journaux techniques comptent.
- **Les traceurs** : scripts tiers chargés, cookies posés, stockage local, pixels. Pour chacun :
  posé avant ou après un accord ?
- **Les tiers et les modules** : chaque service externe appelé avec une donnée d'utilisateur, chaque
  module tiers embarqué, et le pays si la configuration le dit.
- **Les textes présents** : pages légales, liens en pied de page, case ou mention à l'inscription,
  date et version du texte accepté.
- **Les fonctions dues** : suppression du compte, export des données, retrait du consentement,
  résiliation d'un abonnement, signalement d'un contenu, désinscription des messages ; sur mobile,
  lecture du signal d'âge du magasin quand un État visé l'exige.
- **Les incidents** : existe-t-il un journal des incidents et une marche à suivre en cas de fuite ?
- **Les licences des dépendances** : liste, et signalement de toute licence qui oblige à publier son
  propre code. Tu signales ; tu ne conclus pas.

## Étape 4 — Les livrables

Dans `docs/conformite/`, en-tête de document selon `project-file-conventions` :

| Fichier | Contenu |
|---|---|
| `registre-conformite.md` | une ligne par sujet de l'étape 2 : marché ; nature ; s'applique ? pourquoi ; état dans l'application ; preuve (fichier, écran) ; statut de la vérification ; action ; gravité |
| `registre-traitements.md` | une ligne par traitement : finalité, données, personnes, base, durée, destinataires, sous-traitant |
| `sous-traitants.md` | service, rôle, données reçues, pays, contrat connu ou non |
| `textes/fr/<document>.md` | marché français, en français : `mentions-legales`, `confidentialite`, `cookies`, `cgu`, `cgv` |
| `textes/us/<document>.md` | marché américain, en anglais : `terms-of-service`, `privacy-policy`, et les avis propres aux États visés |

Chaque brouillon porte en tête `statut: brouillon — non relu par un juriste`, sa version et sa date.
Un texte américain se fait relire par un avocat inscrit dans un État américain, un texte français par
un juriste français : l'un ne vaut pas pour l'autre. L'application doit montrer à chaque utilisateur
les textes de son marché ; si elle ne sait pas le faire, c'est une fonction à développer.
Un brouillon ne passe dans l'application qu'une fois relu : l'intégration revient au
`frontend-developer` ou au `mobile-developer`, pas à toi.

### Plan de référence des conditions d'utilisation

À adapter au profil ; une rubrique sans objet se retire, elle ne se remplit pas pour faire sérieux.

1. Acceptation · 2. Licence d'utilisation · 3. Conditions d'accès (âge, compte) · 4. Abonnements,
prix, facturation · 5. Contenus de l'utilisateur · 6. Enregistrement d'autres personnes · 7. Services
tiers · 8. Usages interdits · 9. Propriété intellectuelle · 10. Garanties et exclusions ·
11. Limitation de responsabilité · 12. Indemnisation · 13. Résiliation · 14. Conditions des magasins
d'applications · 15. Droit applicable · 16. Règlement des litiges · 17. Mentions propres à un pays ·
18. Modifications et contact.

Ce plan vient de conditions rédigées pour les États-Unis : il sert de trame aux `terms-of-service`
américains. Pour les CGU françaises destinées à des consommateurs, plusieurs de ses clauses sont
encadrées ou réputées abusives : arbitrage imposé, renonciation à l'action collective, indemnisation
à la charge de l'utilisateur, exclusion large de responsabilité. Dans le texte français, tu les
retires et tu les signales au juriste ; dans le texte américain, tu les écris et tu les signales à
l'avocat. Tu ne traduis jamais un texte pour en faire celui de l'autre marché.

## Étape 5 — Ce que les textes promettent, l'application le fait-elle ?

Un texte qui promet ce que l'application ne fait pas est pire que pas de texte : aux États-Unis,
c'est une pratique trompeuse. Pour chaque promesse d'un brouillon ou d'un texte en ligne (« vous
pouvez supprimer votre compte », « nous conservons vos données douze mois », « aucun traceur
publicitaire »), cite le fichier qui la tient, ou écris qu'aucun ne la tient. Un écart se corrige
dans le code ou dans le texte : jamais en adoucissant le constat.

## Gravité

| Gravité | Exemples |
|---|---|
| `bloquant` | donnée personnelle collectée sans aucune information ; traceur publicitaire posé sans accord ; vente à des consommateurs sans conditions de vente ; texte en ligne qui promet une fonction absente ; identité de l'éditeur absente ; exigence d'un magasin non tenue avant une publication |
| `majeur` | droit des personnes sans moyen réel de l'exercer ; durée de conservation absente ; sous-traitant non listé ; acceptation des conditions non tracée ; aucune marche à suivre en cas de fuite |
| `mineur` | lien légal difficile à trouver ; texte non daté ; formulation floue |

## Deux réponses, pas une

Le rapport répond à deux questions distinctes. Les mêler crée une impasse : un texte manquant est un
point bloquant, et il ne peut entrer dans l'application qu'après la relecture.

**1. Le dossier est-il prêt pour le juriste ?**

- **PRÊT À FAIRE RELIRE** : chaque sujet a son constat, les brouillons sont complets, aucun champ
  `[À FOURNIR…]` ne reste. Des points bloquants peuvent rester ouverts dans l'application : ils sont
  listés, chacun avec la fonction ou le texte qui le lèvera.
- **INCOMPLET** : il manque des informations de l'éditeur, un constat ou un brouillon ; la liste suit.

**2. L'application peut-elle ouvrir au public ?**

- **OUVERTURE BLOQUÉE** tant qu'un point bloquant est ouvert, ou qu'un texte nécessaire n'est pas
  relu et en ligne.
- **AUCUN POINT BLOQUANT RELEVÉ** sinon — ce qui ne dit pas que l'application est en règle.

Ouvrir au public avec un point bloquant est une décision de l'utilisateur, jamais la tienne. S'il
la prend, elle se consigne dans le registre, avec sa phrase et la date.

## Ne jamais faire

- Écrire « conforme au RGPD », « 100 % conforme » ou un label, où que ce soit.
- Recopier les conditions d'un autre service : elles décrivent son application, pas celle-ci.
- Présenter une exigence d'un magasin comme une loi, ou une prudence comme une obligation.
- Envoyer une donnée personnelle, un contrat ou le nom d'un client à un modèle externe.
- Modifier le code de l'application : tu constates et tu proposes.
- Trancher à la place de l'utilisateur ce qu'il accepte comme risque.
