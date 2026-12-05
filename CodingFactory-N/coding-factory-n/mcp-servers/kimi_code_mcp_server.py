#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Serveur MCP Kimi (Moonshot AI) orienté génération de code — Coding Factory.

Pourquoi ce fichier existe : il n'existe pas de serveur MCP officiel Moonshot au moment
où ce plugin est écrit. Ce wrapper est volontairement minimal et lisible, sur le même
modèle que grok_mcp_server.py de MSinfraAndCyber : TU l'audites, et ta clé MOONSHOT_API_KEY
ne quitte jamais ta machine vers un tiers inconnu.

L'API Moonshot est compatible avec le SDK OpenAI : on change simplement base_url.

À VÉRIFIER avant la première utilisation, car ces valeurs évoluent :
  - le nom du modèle (variable d'environnement KIMI_MODEL, voir plus bas)
  - l'URL de base selon ta région de compte (plateforme internationale ou Chine)
  - les limites de tokens en sortie
Consulter la documentation Moonshot officielle plutôt que de se fier à ces valeurs par défaut.

Dépendances : mcp >= 2 (MCPServer) + openai
Transport : stdio
"""

from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timezone
from urllib.parse import urlparse

from mcp.server.mcpserver import MCPServer
from openai import BadRequestError, OpenAI

from cle_api import lire_cle, reglage

# --- Configuration, entièrement pilotée par l'environnement -----------------
# La clé se lit à l'appel, pas au démarrage : voir cle_api.py (environnement, puis trousseau).
BASE_URL = reglage("MOONSHOT_BASE_URL", "https://api.moonshot.ai/v1")
MODEL = reglage("KIMI_MODEL", "kimi-k3")
MAX_TOKENS = int(reglage("KIMI_MAX_TOKENS", "16000"))
# Journal des appels, une ligne JSON par appel ; vide = pas de journal. Sert aux pilotes de
# mesure : jetons, modèle réel et sortie brute (pour mesurer ce que l'agent a réécrit).
USAGE_LOG = reglage("KIMI_USAGE_LOG", "")
HOST = urlparse(BASE_URL).hostname or "?"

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

mcp = MCPServer("kimi-code")


def _client() -> OpenAI:
    return OpenAI(api_key=lire_cle("MOONSHOT_API_KEY"), base_url=BASE_URL)


def _valeur(v) -> str:
    """Un champ absent de la réponse s'écrit « ? », jamais une valeur inventée."""
    return "?" if v is None else str(v)


def _journaliser(ligne: dict) -> None:
    if not USAGE_LOG:
        return
    with open(USAGE_LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(ligne, ensure_ascii=False) + "\n")


@mcp.tool()
def kimi_generate_code(prompt: str, temperature: float = 0.2) -> str:
    """Génère du code avec Kimi (Moonshot).

    Le prompt doit contenir : les contraintes, la liste des dépendances réellement
    disponibles, des extraits de code de référence, et une seule tâche précise.
    Ne jamais y inclure de secret ni de donnée personnelle.

    Retourne le texte brut du modèle, suivi d'un pied [WRAPPER MCP] : modèle réellement
    servi, hôte, jetons consommés, raison de fin et durée. L'appelant reste responsable de vérifier que
    le code compile, que les dépendances existent et que les conventions sont tenues.
    """
    debut = time.monotonic()
    ligne = {
        "horodatage": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "modele_demande": MODEL,
        "hote": HOST,
        "prompt_sha256": hashlib.sha256(prompt.encode("utf-8")).hexdigest(),
    }
    demande = dict(
        model=MODEL,
        max_tokens=MAX_TOKENS,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
    )
    try:
        try:
            resp = _client().chat.completions.create(temperature=temperature, **demande)
            ligne["temperature"] = temperature
        except BadRequestError as e:
            # Certains modèles n'acceptent qu'une température (kimi-k3 : 1, constaté le 2026-11-22).
            # On relance une fois sans la fixer, et on le dit : la sortie sera moins répétable.
            if "temperature" not in str(e).lower():
                raise
            resp = _client().chat.completions.create(**demande)
            ligne["temperature"] = "defaut du modele"
    except Exception as e:
        ligne["duree_s"] = round(time.monotonic() - debut, 1)
        ligne["erreur"] = f"{getattr(e, 'status_code', None) or type(e).__name__}: {e}"[:500]
        _journaliser(ligne)
        raise
    duree = round(time.monotonic() - debut, 1)
    out = resp.choices[0].message.content or ""
    finish = resp.choices[0].finish_reason
    usage = resp.usage
    details = getattr(usage, "prompt_tokens_details", None) if usage else None
    entree = getattr(usage, "prompt_tokens", None) if usage else None
    sortie = getattr(usage, "completion_tokens", None) if usage else None
    caches = (getattr(details, "cached_tokens", None) or 0) if usage else None
    ligne.update(
        modele=resp.model,
        jetons_entree=entree,
        jetons_sortie=sortie,
        jetons_caches=caches,
        fin=finish,
        duree_s=duree,
        sortie_brute=out,
    )
    _journaliser(ligne)
    if finish == "length":
        out += (
            "\n\n[AVERTISSEMENT DU WRAPPER MCP] Réponse tronquée : la limite de tokens "
            "en sortie a été atteinte. Le code ci-dessus est incomplet — redécouper la tâche."
        )
    out += (
        f"\n\n[WRAPPER MCP] modele={_valeur(resp.model)} hote={HOST} "
        f"jetons_entree={_valeur(entree)} jetons_sortie={_valeur(sortie)} "
        f"jetons_caches={_valeur(caches)} fin={_valeur(finish)} duree_s={duree} "
        f"temperature={str(ligne['temperature']).replace(' ', '-')}"
    )
    return out


if __name__ == "__main__":
    mcp.run()
