# -*- coding: utf-8 -*-
"""
Lecture des clés d'API et des réglages des serveurs MCP de Coding Factory.

Pourquoi ce fichier existe. Le `.mcp.json` du plugin relaie `${XAI_API_KEY}` et
`${MOONSHOT_API_KEY}`. Lancé depuis un terminal, Claude Code connaît ces variables et les
remplace. Lancée depuis le Dock, l'application de bureau ne lit pas `~/.zshrc` : elle passe
alors au serveur le texte `${XAI_API_KEY}` tel quel, et l'API répond « clé incorrecte ».
Constaté le 2026-11-22 : aucun agent externe ne pouvait joindre son API depuis le bureau.

Ordre de lecture d'une clé :
  1. la variable d'environnement, si elle porte une vraie valeur ;
  2. sinon le trousseau du Mac (service « coding-factory », compte = nom de la variable).

La clé n'est jamais écrite dans un fichier, jamais journalisée, jamais renvoyée dans un message.

Ranger une clé dans le trousseau, une fois, depuis un terminal qui la connaît déjà :
    security add-generic-password -U -s coding-factory -a XAI_API_KEY -w "$XAI_API_KEY"
"""

from __future__ import annotations

import os
import subprocess
import sys

SERVICE = "coding-factory"
SECURITY = "/usr/bin/security"   # chemin absolu : on ne laisse pas le PATH choisir qui lit le trousseau

_cache: dict[str, str] = {}


def _vraie_valeur(v: str | None) -> str:
    """Une variable non remplacée (« ${NOM} », « ${NOM:-} ») compte comme absente."""
    v = (v or "").strip()
    return "" if not v or v.startswith("${") else v


def reglage(nom: str, defaut: str = "") -> str:
    """Un réglage non secret (modèle, URL, limite), avec son défaut."""
    return _vraie_valeur(os.environ.get(nom)) or defaut


def _trousseau(nom: str) -> str:
    if sys.platform != "darwin" or not os.path.exists(SECURITY):
        return ""
    try:
        r = subprocess.run(
            [SECURITY, "find-generic-password", "-s", SERVICE, "-a", nom, "-w"],
            capture_output=True, text=True, timeout=10,
        )
    except (OSError, subprocess.SubprocessError):
        return ""
    return r.stdout.strip() if r.returncode == 0 else ""


def lire_cle(nom: str) -> str:
    """Rend la clé, ou lève une erreur qui dit quoi faire — sans jamais citer de valeur."""
    if nom in _cache:
        return _cache[nom]
    cle = _vraie_valeur(os.environ.get(nom)) or _trousseau(nom)
    if not cle:
        raise RuntimeError(
            f"{nom} introuvable : ni dans l'environnement, ni dans le trousseau du Mac. "
            f"Depuis un terminal qui connaît la clé, la ranger une fois avec : "
            f'security add-generic-password -U -s {SERVICE} -a {nom} -w "${nom}" '
            f"— puis relancer l'appel. Ne jamais la placer dans un fichier du dépôt."
        )
    _cache[nom] = cle
    return cle


def origine(nom: str) -> str:
    """D'où la clé serait lue : « environnement », « trousseau » ou « absente ». Pour un diagnostic."""
    if _vraie_valeur(os.environ.get(nom)):
        return "environnement"
    return "trousseau" if _trousseau(nom) else "absente"
