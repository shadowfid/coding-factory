#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Collecteur d'evenements pour la console temps reel de Coding Factory.

Appele par les hooks du plugin. Lit l'evenement JSON sur stdin, en extrait un
resume court, et l'ajoute en une ligne a .coding-factory/live/events.jsonl
dans le projet courant.

Trois regles de conception, dans cet ordre de priorite :

1. NE JAMAIS FAIRE ECHOUER LA SESSION. Le script sort toujours en 0, quoi qu'il
   arrive. Un collecteur d'observabilite qui casse la session qu'il observe est
   pire qu'une absence d'observabilite.
2. NE JAMAIS ECRIRE DE SECRET. On ne recopie que des champs connus, tronques.
   Le contenu des fichiers et les sorties d'outils ne sont jamais journalises.
   Seule exception, bornee : les appels à la skill unlazy (portes), dont on extrait
   l'identifiant, le titre tronque et le verdict de chaque porte — pas la sortie.
3. NE JAMAIS RALENTIR. Lecture de stdin plafonnee, ecriture en append, aucune
   dependance externe.

Une seule chose s'imprime sur stdout, et seulement a SessionStart : une alerte
courte si la skill unlazy est absente du poste — ou, sur Windows, si unlazy.skillDir
garde un ~ que cmd.exe ne developpera pas. Ce qu'un hook SessionStart ecrit
sur stdout devient du contexte pour Claude, qui doit le dire a l'utilisateur.
Un seul test d'existence de fichier, rien dans le journal, code 0 quoi qu'il arrive.

Une seconde ligne peut suivre, toujours a SessionStart : le nombre de worktrees de
chantier dont la branche est deja integree, a partir de trois (skill worktrees).
Lecture seule, bornee a trois secondes ; silence a la moindre erreur.
"""

import json
import os
import sys
import time

MAX_STDIN = 256 * 1024      # tool_output peut peser tres lourd : on le tronque
MAX_FIELD = 300             # longueur max d'un champ recopie


def clip(value, n=MAX_FIELD):
    if value is None:
        return None
    s = str(value).replace("\n", " ").strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def summarize_input(tool_name, tool_input):
    """Resume court et sans secret de l'entree d'un outil."""
    if not isinstance(tool_input, dict):
        return None
    if tool_name in ("Agent", "Task"):
        return clip(tool_input.get("description") or tool_input.get("prompt"), 160)
    if tool_name in ("Write", "Edit", "Read", "NotebookEdit"):
        return clip(tool_input.get("file_path"))          # chemin seul, jamais le contenu
    if tool_name == "Bash":
        return clip(tool_input.get("description") or tool_input.get("command"), 160)
    if tool_name in ("Glob", "Grep"):
        return clip(tool_input.get("pattern"))
    return None


# ---------------------------------------------------------------------------
# Portes de la skill unlazy. Le hook PostToolUse ecoute aussi l'outil Bash, mais on ne
# journalise QUE les appels à la skill : un Bash ordinaire ne produit aucune ligne.
# On lit la sortie de la commande pour en tirer l'etat des portes — jamais la
# sortie brute : seulement les identifiants, les titres (tronques) et le resume.
# ---------------------------------------------------------------------------

GATE_TOOLS = ("gate-check.mjs", "gate-lint.mjs", "dispatch-check.mjs", "lots-check.mjs")
MAX_GATES = 40


def is_gate_command(command):
    return isinstance(command, str) and any(t in command for t in GATE_TOOLS)


def gate_mode(command):
    if "gate-lint.mjs" in command:
        return "lint"
    if "dispatch-check.mjs" in command:
        return "dispatch"
    if "lots-check.mjs" in command:
        return "partition"
    for flag, mode in (("--reverify", "reverify"), ("--status", "status"), ("--approve", "approve"),
                       ("--claim", "claim"), ("--release", "release"), ("--log", "journal"),
                       ("--bind", "bind"), ("--list-scopes", "scopes")):
        if flag in command:
            return mode
    return "run"


def gate_ledgers(command):
    import re
    found = re.findall(r"[\w./\\-]+\.md", command)
    seen = []
    for f in found:
        if f not in seen:
            seen.append(f)
    return [clip(f, 80) for f in seen[:3]]


def gate_scope(command):
    import re
    m = re.search(r"--scope\s+([A-Za-z0-9][A-Za-z0-9._-]*)", command)
    return m.group(1) if m else None


def response_text(tool_response):
    if isinstance(tool_response, dict):
        return "\n".join(str(tool_response.get(k) or "") for k in ("stdout", "stderr"))
    if isinstance(tool_response, str):
        return tool_response
    return ""


def summarize_gates(command, tool_response):
    """Resume sans secret d'un appel à la skill unlazy : portes, resume, verdict."""
    import re
    text = response_text(tool_response)
    portes = []
    resume = None
    ok = None
    approvals = 0
    # Le bilan final du checker (HANDOFF > UNMET > ALL MET) prime sur tout marqueur intermediaire.
    bilan = None
    for line in text.splitlines():
        s = line.strip()
        m = re.match(r"^(PASS|FAIL)\s+([^\s:]+:[^\s:]+):\s*(.*)$", s)  # identifiant qualifie <fichier>:<porte>
        if m and len(portes) < MAX_GATES:
            portes.append({"id": clip(m.group(2), 60), "ok": m.group(1) == "PASS", "titre": clip(m.group(3), 120)})
            continue
        if s.startswith("ALL MET"):
            if bilan is None:
                bilan = (clip(s, 80), True)
        elif s.startswith("HANDOFF REQUIRED"):
            bilan = (clip(s, 120), False)
        elif s.startswith("UNMET:"):
            if bilan is None or bilan[1] is True:
                bilan = (clip(s, 80), False)
        elif s.startswith("APPROVAL REQUIRED"):
            approvals += 1
        elif s.startswith("LINT OK"):
            resume, ok = clip(s, 60), True
        elif s.startswith("LINT FINDINGS"):
            resume, ok = clip(s, 60), False
        elif s.startswith("CLAIMED"):
            resume, ok = clip(s, 120), True
        elif s.startswith("CLAIM REFUSED"):
            resume, ok = clip(s, 80), False
        elif s.startswith("released"):
            resume, ok = clip(s, 80), True
        elif s.startswith("appended to"):
            resume, ok = "journal ecrit", True
        elif s.startswith(("OPEN ", "STARTED ", "SEALED ", "COMPLETE ")):
            resume, ok = clip(s, 80), True
        elif s.startswith("ABANDONED"):
            resume, ok = clip(s, 80), False
        elif s.startswith("PARTITION OK"):
            resume, ok = "PARTITION OK", True
        elif s.startswith("PARTITION REFUSEE"):
            resume, ok = clip(s, 100), False
    if bilan is not None:
        resume, ok = bilan
    elif resume is None and approvals:
        resume, ok = "approbation requise — commande non executee", False
    if resume is None:
        resume = "sortie non reconnue"
        ok = False
    event = {"mode": gate_mode(command), "resume": resume, "ok": ok}
    ledgers = gate_ledgers(command)
    if ledgers:
        event["ledger"] = " ".join(ledgers)
    scope = gate_scope(command)
    if scope:
        event["scope"] = scope
    if portes:
        event["portes"] = portes
    m = re.search(r"""--log\s+(?:"([^"]*)"|'([^']*)'|(\S+))""", command)
    if m:
        event["detail"] = clip(m.group(1) or m.group(2) or m.group(3), 160)
    else:
        event["detail"] = resume
    return event


# ---------------------------------------------------------------------------
# Alerte a l'ouverture de seance : la skill unlazy est-elle sur ce poste ? Et, sur
# Windows, unlazy.skillDir garde-t-il un ~ que cmd.exe ne developpera pas ?
# Ce qu'un hook SessionStart imprime sur stdout devient du contexte pour Claude.
# Un seul test d'existence de fichier ; rien si la skill est la (sauf ce ~ sous
# Windows) ; jamais sur un autre evenement ; rien dans le journal.
# ---------------------------------------------------------------------------

UNLAZY_DEFAULT_SKILL_DIR = "~/.claude/skills/unlazy"
UNLAZY_INSTALL_CMD = "npx skills add Leonxlnx/unlazy -g"
MAX_CONFIG = 1024 * 1024    # coding-factory.json pese quelques Ko ; on borne quand meme


def unlazy_skill_dir(data):
    """Valeur brute de unlazy.skillDir dans le coding-factory.json du projet, sinon le defaut.

    Racine du projet : CLAUDE_PROJECT_DIR, puis le cwd de l'evenement, puis le dossier
    courant. CODING_FACTORY_LIVE_DIR n'entre pas en jeu : il ne dit que ou va le journal.
    """
    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
    try:
        with open(os.path.join(root, "coding-factory.json"), "r", encoding="utf-8") as f:
            cfg = json.loads(f.read(MAX_CONFIG))
        raw = cfg.get("unlazy", {}).get("skillDir")
        if isinstance(raw, str) and raw.strip():
            return raw.strip()
    except Exception:
        pass                # fichier absent, illisible ou cle mal formee : le defaut
    return UNLAZY_DEFAULT_SKILL_DIR


def unlazy_alert(data):
    """Le texte de l'alerte si la skill manque — ou si, sur Windows, skillDir garde un ~ — sinon None."""
    raw = unlazy_skill_dir(data)
    skill_dir = os.path.expanduser(raw)
    tilde_under_cmd = sys.platform == "win32" and raw.startswith("~")
    if os.path.isfile(os.path.join(skill_dir, "scripts", "gate-check.mjs")):
        if not tilde_under_cmd:
            return None
        # La skill est la, mais cmd.exe ne developpe pas le ~ : la premiere porte dont la
        # commande cite <skill-dir> echouera. Message court, sans commande d'installation.
        return "\n".join([
            "Coding Factory — sur Windows, cmd.exe ne développe pas le « ~ » de unlazy.skillDir "
            "(valeur configurée : « " + clip(raw, 200) + " »).",
            "La skill Unlazy est bien là, mais les portes dont la commande cite <skill-dir> "
            "échoueront sous cmd.exe.",
            "Mets un chemin complet dans coding-factory.json, par exemple "
            "C:\\Users\\<nom>\\.claude\\skills\\unlazy.",
            "Consigne à Claude : Dis-le à l'utilisateur dès ta première réponse, et redis-le "
            "tant que c'est vrai.",
        ])
    lines = [
        "Coding Factory — la skill Unlazy est absente de ce poste.",
        "Elle est attendue ici : " + clip(skill_dir, 200)
        + " (réglage unlazy.skillDir de coding-factory.json : « " + clip(raw, 200) + " »).",
        "Pour l'installer, au choix :",
        "  - " + UNLAZY_INSTALL_CMD,
        "  - ou copier le dossier de la skill dans ~/.claude/skills/unlazy",
        "  - ou renseigner un autre chemin dans la clé unlazy.skillDir de coding-factory.json.",
    ]
    if tilde_under_cmd:
        lines.append("Sur Windows, cmd.exe ne développe pas le « ~ » : mets un chemin complet dans "
                     "coding-factory.json, par exemple C:\\Users\\<nom>\\.claude\\skills\\unlazy.")
    lines.append("Consigne à Claude : Dis-le à l'utilisateur dès ta première réponse, et redis-le "
                 "tant que c'est vrai. Les portes ne peuvent pas tourner sans lui.")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Alerte a l'ouverture de seance : des worktrees de chantier dont la branche est deja
# integree attendent-ils d'etre clos ? (skill worktrees). Lecture seule : quelques
# commandes git, bornees dans le temps et en nombre ; rien si moins de trois ; rien a
# la moindre erreur. Le compte est volontairement prudent : seules les fusions vraies
# sont comptees (pas les squash), et un worktree verrouille ou jamais utilise ne compte pas.
# ---------------------------------------------------------------------------

WORKTREES_SEUIL = 3         # en dessous, on ne dit rien
WORKTREES_MAX = 60          # au-dela, on arrete de compter : l'ouverture de seance ne doit pas attendre
WORKTREES_DELAI = 2         # secondes, par commande git
WORKTREES_BUDGET = 3        # secondes, pour tout le compte : le hook en a cinq


def _git(cwd, *args):
    import subprocess
    r = subprocess.run(["git", "-C", cwd] + list(args), capture_output=True, text=True,
                       timeout=WORKTREES_DELAI)
    return r.returncode, r.stdout


def _depot(data):
    """Le depot du projet : la racine de la seance si elle porte un .git, sinon son 04-CODE."""
    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
    for d in (root, os.path.join(root, "04-CODE")):
        if os.path.exists(os.path.join(d, ".git")):
            return d
    return None


def _tete_jamais_bougee(chemin):
    """Vrai si le worktree vient d'etre ouvert : toutes les lignes de son journal de tete portent le meme commit."""
    try:
        with open(os.path.join(chemin, ".git"), "r", encoding="utf-8") as f:
            gitdir = f.read(4096).strip()
        if not gitdir.startswith("gitdir:"):
            return False
        gitdir = os.path.join(chemin, gitdir[7:].strip())
        with open(os.path.join(gitdir, "logs", "HEAD"), "r", encoding="utf-8", errors="replace") as f:
            tetes = {l.split(" ")[1] for l in f.read(MAX_CONFIG).splitlines() if l.count(" ") >= 1}
        return len(tetes) == 1
    except Exception:
        return False


def worktrees_alert(data):
    """Une ligne si au moins WORKTREES_SEUIL worktrees de chantier ont leur tete dans la reference d'integration."""
    depot = _depot(data)
    if not depot:
        return None
    code, out = _git(depot, "worktree", "list", "--porcelain")
    if code != 0:
        return None
    blocs = [b for b in out.strip().split("\n\n") if b.startswith("worktree ")]
    if len(blocs) < WORKTREES_SEUIL + 1:        # le premier est le checkout principal
        return None
    principal = os.path.realpath(blocs[0].splitlines()[0][9:])
    cfg = {}
    try:
        with open(os.path.join(principal, "coding-factory.json"), "r", encoding="utf-8") as f:
            w = json.loads(f.read(MAX_CONFIG)).get("worktrees")
        if isinstance(w, dict):
            cfg = w
    except Exception:
        pass
    def texte(v):
        return v.strip() if isinstance(v, str) and v.strip() else None
    dossier = texte(cfg.get("dossier")) or os.path.join("..", os.path.basename(principal) + "-wt")
    dossier = os.path.realpath(os.path.join(principal, dossier))
    ref = texte(cfg.get("integration"))
    if not ref:
        for candidat in ("main", "master"):
            if _git(principal, "rev-parse", "--verify", "--quiet", candidat + "^{commit}")[0] == 0:
                ref = candidat
                break
    if not ref:
        return None
    n = 0
    debut = time.time()
    for bloc in blocs[1:WORKTREES_MAX + 1]:
        if time.time() - debut > WORKTREES_BUDGET:
            break                   # compte partiel : il reste prudent, jamais gonfle
        lignes = bloc.splitlines()
        chemin = os.path.realpath(lignes[0][9:])
        if any(l.startswith(("locked", "prunable", "bare")) for l in lignes):
            continue
        if os.path.commonpath([chemin, dossier]) != dossier:
            continue
        tete = next((l[5:] for l in lignes if l.startswith("HEAD ")), None)
        if not tete or _tete_jamais_bougee(chemin):
            continue
        if _git(principal, "merge-base", "--is-ancestor", tete, ref)[0] == 0:
            n += 1
    if n < WORKTREES_SEUIL:
        return None
    return ("Coding Factory — " + str(n) + " worktrees de chantier ont leur branche déjà intégrée dans « "
            + clip(ref, 80) + " » (dossier " + clip(dossier, 200) + "). Les clore : skill `worktrees` "
            "(état des lieux, archivage des preuves de portes, puis retrait). Consigne à Claude : "
            "dis-le à l'utilisateur dans ta première réponse ; ne retire rien sans son accord.")


def print_context(text):
    """Imprime sur stdout en UTF-8 quoi qu'en dise la console : a SessionStart, c'est du contexte pour Claude."""
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    print(text)
    sys.stdout.flush()


def main():
    raw = sys.stdin.read(MAX_STDIN)
    data = json.loads(raw)

    event = {
        "ts": time.time(),
        "event": data.get("hook_event_name"),
        "session": clip(data.get("session_id"), 40),
        "agent_id": clip(data.get("agent_id"), 40),
        "agent": clip(data.get("agent_type"), 60),
        "tool": clip(data.get("tool_name"), 60),
    }

    tool_name = data.get("tool_name")
    tool_input = data.get("tool_input")

    # L'outil Bash n'est journalise que pour les commandes de la skill unlazy (portes).
    # Tout autre Bash sort ici sans rien ecrire : pas de flux illisible, pas de ralentissement.
    if tool_name == "Bash":
        command = tool_input.get("command") if isinstance(tool_input, dict) else None
        if not is_gate_command(command) or data.get("hook_event_name") != "PostToolUse":
            return
        event["event"] = "Gate"
        event.update(summarize_gates(command, data.get("tool_response")))
        event = {k: v for k, v in event.items() if v is not None}
        if event.get("agent") == "":
            event.pop("agent")
        write_event(data, event)
        return

    detail = summarize_input(tool_name, tool_input)
    if detail:
        event["detail"] = detail

    # Sur le tool Agent, l'evenement est emis dans le contexte de l'APPELANT :
    # agent_type designe qui appelle, pas qui est appele. On capture donc
    # separement l'agent cible, sans quoi PostToolUse ne dit pas qui a fini.
    if tool_name in ("Agent", "Task") and isinstance(tool_input, dict):
        event["target"] = clip(tool_input.get("subagent_type"), 60)

    # Le texte des demandes et des reponses peut contenir n'importe quoi, un secret colle
    # compris : il n'est journalise que si l'utilisateur l'a demande (CODING_FACTORY_LIVE_TEXTE=1).
    if texte_autorise():
        # Sur SubagentStop, le dernier message de l'agent resume ce qu'il a fait.
        if data.get("hook_event_name") == "SubagentStop":
            event["detail"] = clip(data.get("last_assistant_message"), 240)

        if data.get("hook_event_name") == "UserPromptSubmit":
            event["detail"] = clip(data.get("prompt"), 240)

    if data.get("hook_event_name") == "SessionEnd":
        event["detail"] = clip(data.get("session_end_reason"), 60)

    # A l'ouverture de seance, et seulement la : si la skill unlazy manque, ou si son
    # chemin garde un ~ sous Windows, on le dit a Claude sur stdout. Une erreur ici ne
    # bloque ni le journal ni la session.
    if data.get("hook_event_name") == "SessionStart":
        try:
            alert = unlazy_alert(data)
            if alert:
                print_context(alert)
        except Exception:
            pass
        try:
            alert = worktrees_alert(data)
            if alert:
                print_context(alert)
        except Exception:
            pass

    # On retire les champs absents, mais on garde les chaines vides telles quelles
    # sauf pour l'agent : un agent_type vide n'est pas une information, et il ferait
    # echouer l'appariement cote console.
    if event.get("agent") == "":
        event.pop("agent")
    event = {k: v for k, v in event.items() if v is not None}

    write_event(data, event)


def texte_autorise():
    return os.environ.get("CODING_FACTORY_LIVE_TEXTE", "").strip().lower() in ("1", "oui", "true", "yes")


def projet_de_la_fabrique(root):
    """Vrai si root porte coding-factory.json (a la racine ou dans 04-CODE/) ou un journal deja ouvert."""
    return any(os.path.exists(os.path.join(root, *p)) for p in (
        ("coding-factory.json",), ("04-CODE", "coding-factory.json"), (".coding-factory",)))


def write_event(data, event):
    # Ordre de resolution de la racine, du plus explicite au plus fragile.
    # CODING_FACTORY_LIVE_DIR permet de forcer l'emplacement quand Claude Code
    # ne tourne pas depuis la racine du projet — c'est le cas le plus frequent
    # de journal ecrit au mauvais endroit.
    forced = os.environ.get("CODING_FACTORY_LIVE_DIR")
    root = forced or os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
    # Installe au niveau utilisateur, le crochet tourne dans toutes les sessions. Il n'ecrit
    # que dans un projet de la fabrique : jamais de dossier .coding-factory/ ailleurs.
    if not forced and not projet_de_la_fabrique(root):
        return
    outdir = forced if forced else os.path.join(root, ".coding-factory", "live")
    os.makedirs(outdir, exist_ok=True)

    with open(os.path.join(outdir, "events.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(event, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        # Silence volontaire : voir la regle 1. Le detail va dans le journal de
        # debogage de Claude Code si la session tourne avec --debug-file.
        print("coding-factory: evenement non journalise", file=sys.stderr)
    sys.exit(0)
