# Serveurs MCP de Coding Factory

Trois wrappers minimaux (Grok, Kimi, Gemini), sur le modèle de `grok_mcp_server.py` de MSinfraAndCyber :
tes clés d'API restent sur ta machine et ne transitent par aucun tiers.

## Installation

Les serveurs demandent Python 3.10 ou plus, avec `mcp` 2 ou plus et `openai`. Une fois par poste,
sur Mac ou Linux :

```bash
python3 -m venv ~/.coding-factory/venv
```

```bash
~/.coding-factory/venv/bin/pip install "mcp>=2" openai
```

Sous Windows (PowerShell) :

```bash
py -3 -m venv "$HOME\.coding-factory\venv"
```

```bash
& "$HOME\.coding-factory\venv\Scripts\pip.exe" install "mcp>=2" openai
```

Voir « Interpréteur Python » plus bas.

## Clés d'API — dans le trousseau du Mac, jamais dans le dépôt

Un serveur lit sa clé dans cet ordre : la variable d'environnement, puis le trousseau du Mac
(`cle_api.py`). Le trousseau est nécessaire pour l'application de bureau : lancée depuis le Dock,
elle ne lit pas `~/.zshrc` et passe au serveur le texte `${XAI_API_KEY}` au lieu de la clé.

Ranger chaque clé une fois, depuis un terminal qui la connaît :

```bash
security add-generic-password -U -s coding-factory -a XAI_API_KEY -w "$XAI_API_KEY"
```

```bash
security add-generic-password -U -s coding-factory -a MOONSHOT_API_KEY -w "$MOONSHOT_API_KEY"
```

```bash
security add-generic-password -U -s coding-factory -a GEMINI_API_KEY -w "$GEMINI_API_KEY"
```

Le `.mcp.json` du plugin ne contient aucune valeur. Hors macOS, seule la variable d'environnement sert.

## Interpréteur Python

`.mcp.json` n'écrit aucun chemin : il lance `node lancer.mjs <serveur>.py`, et le lanceur cherche un
Python qui importe `mcp` (2 ou plus) et `openai`, dans cet ordre :

1. la variable `CODING_FACTORY_PYTHON` ;
2. `~/.coding-factory/venv` (l'emplacement conseillé) ;
3. un dossier `.venv` posé dans le dossier d'une des deux boîtes, ou d'une place de marché
   `codingfactory` connue de Claude Code ;
4. `python3` ou `python` du `PATH` (`py -3` sous Windows).

S'il n'en trouve aucun, le serveur ne démarre pas et le message dit quoi installer.

## Points à vérifier avant la première utilisation

Ces valeurs évoluent régulièrement et **ne doivent pas être considérées comme vérifiées** :

| Variable | Défaut du wrapper | À confirmer où |
|---|---|---|
| `GROK_MODEL` | `grok-4.5` | documentation xAI (verifie le 30/07/2026 : modele phare, oriente code et taches agentiques ; alias `grok-4.5-latest`) |
| `XAI_BASE_URL` | `https://api.x.ai/v1` | documentation xAI |
| `KIMI_MODEL` | `kimi-k3` | documentation Moonshot / Kimi (verifie le 30/07/2026 : modele phare ; variantes orientees code `kimi-k2.7-code` et `kimi-k2.7-code-highspeed`) |
| `MOONSHOT_BASE_URL` | `https://api.moonshot.ai/v1` | dépend de la région de ton compte (confirme le 30/07/2026 comme point d'entree de production) |
| `GEMINI_MODEL` | `gemini-4-neon` | documentation Google, « Choosing a model » (verifie le 24/11/2026 : genie logiciel complexe quand un agent attend la reponse ; 3 $ / 15 $ par million de jetons ; offre payante de l'API seulement). Moitie prix et offre gratuite : `gemini-4-hydrogen`. Plus profond et plus lent : `gemini-4-carbon` |
| `GEMINI_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta/openai/` | documentation Google, « OpenAI compatibility » |
| `GEMINI_MAX_TOKENS` | `65536` | plafond d'un appel simple des modeles Gemini 4 ; la reflexion du modele compte dedans |

**Gemini et les 60 secondes.** Google coupe une connexion restée 60 secondes sans aucun octet, et la
réflexion de `gemini-4-neon` à effort élevé dépasse souvent ce délai (constaté le 02/12/2026 :
« Server disconnected without sending a response »). Le wrapper Gemini lit donc la réponse en flux et
demande le résumé de réflexion, qui arrive dès les premières secondes et tient la connexion ; ce
résumé n'est ni rendu ni journalisé. Une coupure passagère est relancée une fois, et le pied le dit.

Si un appel échoue avec une erreur de modèle inconnu, c'est presque toujours l'une de ces
valeurs qu'il faut corriger — commence par là.

## Test manuel

```bash
node mcp-servers/lancer.mjs grok_code_mcp_server.py   # doit rester en attente sur stdio
```

## Ce qui ne doit jamais partir dans un prompt

Secrets, chaînes de connexion, jetons, données personnelles, code sous NDA.
Le wrapper ne filtre rien — c'est la responsabilité des agents, décrite dans la skill
`external-delegation`.
