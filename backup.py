import shutil, time, zipfile
import config, server


def folder():
    d = config.SERVER_DIR / "yedekler"
    d.mkdir(exist_ok=True)
    return d


def items():
    return sorted((p.name for p in folder().glob("*.zip")), reverse=True)


def create():
    if server.running():
        raise ValueError("Stop the server first to avoid a broken backup")
    if not (config.SERVER_DIR / "worlds").is_dir():
        raise ValueError("No worlds folder")
    name = time.strftime("world-%Y%m%d-%H%M%S")
    shutil.make_archive(str(folder() / name), "zip", config.SERVER_DIR, "worlds")
    return name


def delete(name):
    if name not in items():
        raise ValueError("Backup not found")
    (folder() / name).unlink()


def restore(name):
    if server.running():
        raise ValueError("Stop the server before restoring")
    if name not in items():
        raise ValueError("Backup not found")
    tmp = config.SERVER_DIR / ".restore-tmp"
    if tmp.exists():
        shutil.rmtree(tmp)
    with zipfile.ZipFile(folder() / name) as z:
        names = z.namelist()
        if not names or not all(n.startswith("worlds/") for n in names):
            raise ValueError("This backup does not contain a worlds folder")
        z.extractall(tmp)
    cur = config.SERVER_DIR / "worlds"
    if cur.exists():
        cur.rename(config.SERVER_DIR / time.strftime("worlds.before-restore-%Y%m%d-%H%M%S"))
    (tmp / "worlds").rename(cur)
    shutil.rmtree(tmp, ignore_errors=True)
    return "Backup restored, start the server when ready"
