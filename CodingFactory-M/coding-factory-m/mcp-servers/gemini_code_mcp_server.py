#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Serveur MCP Gemini (Google) orienté génération de code — Coding Factory.

Même principe que les wrappers Grok et Kimi : un fichier court, que TU peux auditer, et ta clé
GEMINI_API_KEY ne quitte jamais ta machine vers un tiers inconnu.

L'API Gemini expose un point d'entrée compatible avec le SDK OpenAI : on change base_url.

Choix du modèle par défaut — gemini-4-neon, vérifié le 2026-11-24 dans la documentation Google
(« Choosing a model ») : conçu pour le génie logiciel complexe quand un agent attend la réponse ;
3 $ en entrée et 15 $ en sortie par million de jetons ; réservé à l'offre payante de l'API.
Les deux autres choix se règlent par GEMINI_MODEL :
  - gemini-4-hydrogen : moitié prix, plus rapide, offre gratuite ; code courant ;
  - gemini-4-carbon   : plus lent et plus profond ; audits, vérification longue.

À VÉRIFIER avant la première utilisation, car ces valeurs évoluent : le nom du modèle, l'URL de
base, la limite de jetons en sortie. Consulter la documentation Google plutôt que ces défauts.

Dépendances : mcp >= 2 (MCPServer) + openai
Transport : stdio
"""

from __future__ import annotations

import hashlib
import json
import re
import time
from datetime import datetime, timezone
from urllib.parse import urlparse

from mcp.server.mcpserver import MCPServer
from openai import APIConnectionError, BadRequestError, OpenAI

from cle_api import lire_cle, reglage

# --- Configuration, entièrement pilotée par l'environnement -----------------
# La clé se lit à l'appel, pas au démarrage : voir cle_api.py (environnement, puis trousseau).
BASE_URL = reglage("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai/")
MODEL = reglage("GEMINI_MODEL", "gemini-4-neon")
# La réflexion du modèle compte dans cette limite : trop basse, elle coupe le code avant la fin.
# 65 536 est le plafond d'un appel simple des modèles Gemini 4.
MAX_TOKENS = int(reglage("GEMINI_MAX_TOKENS", "65536"))
# Journal des appels, une ligne JSON par appel ; vide = pas de journal. Sert aux pilotes de
# mesure : jetons, modèle réel et sortie brute (pour mesurer ce que l'agent a réécrit).
USAGE_LOG = reglage("GEMINI_USAGE_LOG", "")
HOST = urlparse(BASE_URL).hostname or "?"
EFFORTS = ("low", "medium", "high", "xhigh")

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

mcp = MCPServer("gemini-code")


def _client() -> OpenAI:
    # Pas de relance automatique : une coupure se traite ici, à effort réduit (voir _appeler).
    return OpenAI(api_key=lire_cle("GEMINI_API_KEY"), base_url=BASE_URL, max_retries=0)


class _Reponse:
    """Ce qu'on garde d'une réponse reçue en flux."""

    def __init__(self) -> None:
        self.texte, self.modele, self.fin, self.usage = "", None, None, None


def _est_reflexion(delta) -> bool:
    """Un morceau de résumé de réflexion porte extra_content.google.thought."""
    extra = getattr(delta, "extra_content", None) or (getattr(delta, "model_extra", None) or {}).get("extra_content")
    return bool(isinstance(extra, dict) and (extra.get("google") or {}).get("thought"))


def _appeler(demande: dict, effort: str | None) -> _Reponse:
    """Un appel en flux, avec le résumé de réflexion demandé à Google.

    Constaté le 2026-12-02 : Google coupe la connexion après 60 secondes sans aucun octet. Or la
    réflexion de gemini-4-neon à effort high dépasse souvent ce délai avant le premier mot : sans
    flux, et même en flux simple, la demande tombe (« Server disconnected »). En demandant le
    résumé de réflexion (`include_thoughts`), des morceaux arrivent dès les premières secondes et
    la connexion tient. Ces morceaux ne servent qu'à cela : ils ne sont ni rendus ni journalisés.

    `thinking_level` remplace `reasoning_effort` : Google interdit de passer les deux."""
    reflexion = {"include_thoughts": True}
    if effort:
        reflexion["thinking_level"] = effort
    options = dict(demande, stream=True, stream_options={"include_usage": True},
                   extra_body={"extra_body": {"google": {"thinking_config": reflexion}}})
    r = _Reponse()
    morceaux = []
    for bloc in _client().chat.completions.create(**options):
        r.modele = getattr(bloc, "model", None) or r.modele
        if getattr(bloc, "usage", None):
            r.usage = bloc.usage
        for choix in bloc.choices or []:
            if choix.delta and choix.delta.content and not _est_reflexion(choix.delta):
                morceaux.append(choix.delta.content)
            if choix.finish_reason:
                r.fin = choix.finish_reason
    # La réflexion arrive entre balises ; la balise fermante peut tomber dans un morceau de texte.
    texte = re.sub(r"<thought>.*?</thought>", "", "".join(morceaux), flags=re.S)
    r.texte = re.sub(r"^\s*</thought>", "", texte).lstrip("\n")
    return r


def _valeur(v) -> str:
    """Un champ absent de la réponse s'écrit « ? », jamais une valeur inventée."""
    return "?" if v is None else str(v)


def _journaliser(ligne: dict) -> None:
    if not USAGE_LOG:
        return
    with open(USAGE_LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(ligne, ensure_ascii=False) + "\n")


@mcp.tool()
def gemini_generate_code(prompt: str, effort: str = "high") -> str:
    """Génère du code avec Gemini (Google).

    Le prompt doit contenir : les contraintes, la liste des dépendances réellement
    disponibles, des extraits de code de référence, et une seule tâche précise.
    Ne jamais y inclure de secret ni de donnée personnelle.

    `effort` règle la profondeur de réflexion du modèle : low, medium, high (défaut) ou xhigh.
    Garder high ; xhigh seulement pour un problème que high n'a pas résolu, car il coûte plus
    de jetons et de temps. Si la connexion tombe, le wrapper relance une fois au même effort et
    l'écrit dans le pied (`effort=high-au-2e-essai`).
    La température n'est pas réglable ici : Gemini garde la sienne.

    Retourne le texte brut du modèle, suivi d'un pied [WRAPPER MCP] : modèle réellement
    servi, hôte, jetons consommés, raison de fin et durée. `jetons_sortie` ne compte que le texte
    rendu ; la réflexion (`jetons_reflexion`) est facturée en plus, au prix de la sortie. L'appelant reste responsable de vérifier que
    le code compile, que les dépendances existent et que les conventions sont tenues.
    """
    if effort not in EFFORTS:
        raise ValueError(f"effort inconnu : {effort!r}. Valeurs admises : {', '.join(EFFORTS)}.")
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
            resp = _appeler(demande, effort)
            ligne["effort"] = effort
        except BadRequestError as e:
            # Tous les modèles n'acceptent pas tous les niveaux (xhigh : Neon et Hydrogen seulement).
            # On relance une fois au niveau par défaut du modèle, et on le dit.
            if "reasoning" not in str(e).lower() and "thinking" not in str(e).lower():
                raise
            resp = _appeler(demande, None)
            ligne["effort"] = "defaut du modele"
        except APIConnectionError:
            # Une coupure passagère arrive (constaté le 2026-12-02, juste après un long appel).
            # On relance une fois, au même effort, et on le dit dans le pied.
            resp = _appeler(demande, effort)
            ligne["effort"] = effort + " au 2e essai"
    except Exception as e:
        ligne["duree_s"] = round(time.monotonic() - debut, 1)
        ligne["erreur"] = f"{getattr(e, 'status_code', None) or type(e).__name__}: {e}"[:500]
        _journaliser(ligne)
        raise
    duree = round(time.monotonic() - debut, 1)
    out = resp.texte
    finish = resp.fin
    usage = resp.usage
    details = getattr(usage, "prompt_tokens_details", None) if usage else None
    sortie_details = getattr(usage, "completion_tokens_details", None) if usage else None
    entree = getattr(usage, "prompt_tokens", None) if usage else None
    sortie = getattr(usage, "completion_tokens", None) if usage else None
    caches = (getattr(details, "cached_tokens", None) or 0) if usage else None
    total = getattr(usage, "total_tokens", None) if usage else None
    reflexion = getattr(sortie_details, "reasoning_tokens", None) if sortie_details else None
    if reflexion is None and None not in (total, entree, sortie) and total >= entree + sortie:
        # Constaté le 2026-11-24 : le point d'entrée compatible OpenAI ne détaille pas la réflexion.
        # Elle est facturée comme de la sortie ; on la retrouve par différence avec le total.
        reflexion = total - entree - sortie
    ligne.update(
        modele=resp.modele,
        jetons_entree=entree,
        jetons_sortie=sortie,
        jetons_caches=caches,
        jetons_reflexion=reflexion,
        jetons_total=total,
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
        f"\n\n[WRAPPER MCP] modele={_valeur(resp.modele)} hote={HOST} "
        f"jetons_entree={_valeur(entree)} jetons_sortie={_valeur(sortie)} "
        f"jetons_caches={_valeur(caches)} jetons_reflexion={_valeur(reflexion)} jetons_total={_valeur(total)} "
        f"fin={_valeur(finish)} duree_s={duree} "
        f"effort={str(ligne['effort']).replace(' ', '-')}"
    )
    return out


if __name__ == "__main__":
    mcp.run()
