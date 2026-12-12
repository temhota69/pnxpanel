import json
import editor, server


def _lines(name):
    try:
        return [l.strip() for l in editor.read(name).splitlines() if l.strip()]
    except OSError:
        return []


def _banned():
    try:
        data = json.loads(editor.read("banned-players.json") or "[]")
    except (OSError, ValueError):
        return []
    if not isinstance(data, list):
        return []
    return [str(d.get("name", "?")) if isinstance(d, dict) else str(d) for d in data]


def online():
    return sorted(server.online) if server.running() else []


def snapshot():
    return {"ops": _lines("ops.txt"), "whitelist": _lines("white-list.txt"), "banned": _banned()}
