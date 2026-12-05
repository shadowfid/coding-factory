#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Serveur MCP Grok (xAI) orienté génération de code — Coding Factory.

Même esprit que grok_mcp_server.py de MSinfraAndCyber, mais dédié à la génération de
code plutôt qu'au raisonnement adverse : prompt système orienté production de fichiers,
sortie longue, température basse.

Si tu utilises déjà le serveur Grok de MSinfraAndCyber, tu peux t'en tenir à lui et
retirer cette entrée du .mcp.json — mais son outil grok_chat est généraliste et donne
de moins bons résultats sur des fichiers longs.

À VÉRIFIER avant la première utilisation, car ces valeurs évoluent :
  - le nom du modèle (variable d'environnement GROK_MODEL)
  - l'URL de base de l'API xAI
  - les limites de tokens en sortie
Consulter la documentation xAI officielle plutôt que de se fier à ces valeurs par défaut.

Dépendances : mcp >= 2 (MCPServer) + openai
Transport : stdio
"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer
from openai import OpenAI

from cle_api import lire_cle, reglage

# La clé se lit à l'appel, pas au démarrage : voir cle_api.py (environnement, puis trousseau).
BASE_URL = reglage("XAI_BASE_URL", "https://api.x.ai/v1")
MODEL = reglage("GROK_MODEL", "grok-4.5")
MAX_TOKENS = int(reglage("GROK_MAX_TOKENS", "16000"))

SYSTEM_PROMPT = (
    "Tu es un générateur de code intégré à une chaîne de développement existante.\n"
    "Règles absolues :\n"
    "1. N'invente aucune dépendance, aucun paquet, aucune méthode. Utilise uniquement "
    "ce qui figure dans le contexte fourni.\n"
    "2. Si une information nécessaire manque, écris-le explicitement au lieu de supposer.\n"
    "3. Respecte le style du code de référence fourni.\n"
    "4. N'inclus jamais de secret, de chaîne de connexion ni d'URL de production.\n"
    "5. Réponds par un bloc de code par fichier, précédé du chemin du fichier. "
    "Pas de préambule, pas de conclusion."
)

mcp = MCPServer("grok-code")


def _client() -> OpenAI:
    return OpenAI(api_key=lire_cle("XAI_API_KEY"), base_url=BASE_URL)


@mcp.tool()
def grok_generate_code(prompt: str, temperature: float = 0.2) -> str:
    """Génère du code avec Grok (xAI).

    Le prompt doit contenir : les contraintes, la liste des dépendances réellement
    disponibles, des extraits de code de référence, et une seule tâche précise.
    Ne jamais y inclure de secret ni de donnée personnelle.

    Retourne le texte brut du modèle. L'appelant reste responsable de vérifier que
    le code compile, que les dépendances existent et que les conventions sont tenues.
    """
    resp = _client().chat.completions.create(
        model=MODEL,
        temperature=temperature,
        max_tokens=MAX_TOKENS,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
    )
    out = resp.choices[0].message.content or ""
    if resp.choices[0].finish_reason == "length":
        out += (
            "\n\n[AVERTISSEMENT DU WRAPPER MCP] Réponse tronquée : la limite de tokens "
            "en sortie a été atteinte. Le code ci-dessus est incomplet — redécouper la tâche."
        )
    return out


if __name__ == "__main__":
    mcp.run()
