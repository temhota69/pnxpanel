import shutil
import config

ALLOWED = ["pnx.yml", "ops.txt", "white-list.txt", "banned-players.json", "banned-ips.json",
           "server.properties"]


def path(name):
    if name not in ALLOWED:
        raise ValueError("This file cannot be edited")
    return config.SERVER_DIR / name


def read(name):
    return path(name).read_text(encoding="utf-8-sig", errors="replace")


def meta(name):
    p = path(name)
    bak = p.with_name(p.name + ".bak")
    st = p.stat() if p.exists() else None
    return {"size": st.st_size if st else 0, "modified": st.st_mtime if st else 0, "backup": bak.exists()}


def save(name, content):
    p = path(name)
    if p.exists():
        shutil.copy(p, p.with_name(p.name + ".bak"))
    p.write_text(content.replace("\r\n", "\n"), encoding="utf-8")


def restore(name):
    p = path(name)
    bak = p.with_name(p.name + ".bak")
    if not bak.exists():
        raise ValueError("No backup for this file")
    shutil.copy(bak, p)
