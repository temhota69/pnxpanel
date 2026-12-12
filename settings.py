import json, re
from pathlib import Path

FILE = Path(__file__).with_name("panel-config.json")
RAM = re.compile(r"\d+[MG]", re.I)
DEFAULTS = {
    "password_hash": "",
    "crash": False,
    "hours": 0,
    "address": "",
    "java": {"min_ram": "2G", "max_ram": "4G", "extra": ""},
}


def _read():
    try:
        return json.loads(FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def load():
    data = _read()
    return {**DEFAULTS, **data, "java": {**DEFAULTS["java"], **data.get("java", {})}}


def public():
    cfg = load()
    cfg.pop("password_hash")
    return cfg


def save(patch):
    cur = load()
    for key in ("password_hash", "crash", "hours", "address"):
        if key in patch:
            cur[key] = patch[key]
    if "java" in patch:
        java = {**cur["java"], **patch["java"]}
        for key in ("min_ram", "max_ram"):
            if not RAM.fullmatch(str(java[key]).strip()):
                raise ValueError(f"{key} must look like 2G or 1024M")
            java[key] = str(java[key]).strip().upper()
        java["extra"] = str(java["extra"] or "").strip()[:500]
        cur["java"] = java
    cur["crash"] = bool(cur["crash"])
    cur["hours"] = max(0, min(168, int(cur["hours"] or 0)))
    cur["address"] = str(cur["address"] or "").strip()[:200]
    FILE.write_text(json.dumps(cur, indent=2), encoding="utf-8")
