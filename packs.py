import zipfile
from pathlib import Path
import config


def folder():
    d = config.SERVER_DIR / "resource_packs"
    d.mkdir(exist_ok=True)
    return d


def items():
    return sorted(p.name for p in folder().iterdir() if p.name.endswith((".zip", ".mcpack", ".kapali")))


def upload(file):
    name = Path(file.filename or "").name
    if not name.lower().endswith((".zip", ".mcpack")):
        raise ValueError("Only .mcpack or .zip files are accepted")
    with zipfile.ZipFile(file.stream) as z:
        if not any(n.split("/")[-1] == "manifest.json" for n in z.namelist()):
            raise ValueError("No manifest.json in the pack")
    file.stream.seek(0)
    file.save(folder() / name)


def find(name):
    if name not in items():
        raise ValueError("Pack not found")
    return folder() / name


def toggle(name):
    p = find(name)
    p.rename(p.with_name(name.removesuffix(".kapali") if name.endswith(".kapali") else name + ".kapali"))


def delete(name):
    find(name).unlink()
