import os, shutil, subprocess, tempfile, zipfile
from pathlib import Path
import config


def build(file):
    name = Path(file.filename or "").name
    if not name.lower().endswith(".zip"):
        return "Choose the .zip file with your source code"
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp) / "src", Path(tmp) / "out"
        out.mkdir()
        with zipfile.ZipFile(file.stream) as z:
            z.extractall(src)
        ymls = sorted(src.rglob("plugin.yml"), key=lambda p: len(p.parts))
        if not ymls:
            return "No plugin.yml in the zip"
        res = ymls[0].parent
        sources = [str(p) for p in src.rglob("*.java")]
        if not sources:
            return "No .java files in the zip"
        libs = [config.SERVER_JAR, *config.PLUGINS_DIR.glob("*.jar")]
        cp = os.pathsep.join(str(p) for p in libs if p.name != name[:-4] + ".jar")
        r = subprocess.run([config.JAVAC, "-encoding", "UTF-8", "--release", "21", "-cp", cp,
                            "-d", str(out), *sources], capture_output=True, text=True,
                           errors="replace", timeout=180)
        if r.returncode:
            return "BUILD ERROR\n" + r.stderr
        jar = Path(tmp) / "plugin.jar"
        with zipfile.ZipFile(jar, "w") as z:
            for c in out.rglob("*.class"):
                z.write(c, c.relative_to(out).as_posix())
            for f in res.rglob("*"):
                if f.is_file() and f.suffix not in (".java", ".class"):
                    z.write(f, f.relative_to(res).as_posix())
        try:
            config.PLUGINS_DIR.mkdir(parents=True, exist_ok=True)
            shutil.copy(jar, config.PLUGINS_DIR / (name[:-4] + ".jar"))
        except PermissionError:
            return "Jar is locked: stop the server first, then build again"
    return f"Built: plugins/{name[:-4]}.jar (restart the server)"


def jars():
    if not config.PLUGINS_DIR.exists():
        return []
    return sorted(p.name for p in config.PLUGINS_DIR.iterdir() if p.name.endswith((".jar", ".jar.kapali")))


def toggle(jar):
    if jar not in jars():
        raise ValueError("Plugin not found")
    new = jar.removesuffix(".kapali") if jar.endswith(".kapali") else jar + ".kapali"
    (config.PLUGINS_DIR / jar).rename(config.PLUGINS_DIR / new)


def upload(file):
    filename = Path(file.filename).name
    if not filename.endswith(".jar"):
        raise ValueError("Only .jar files are accepted")
    config.PLUGINS_DIR.mkdir(parents=True, exist_ok=True)
    file.save(config.PLUGINS_DIR / filename)


def delete(jar):
    if jar not in jars():
        raise ValueError("Plugin not found")
    try:
        (config.PLUGINS_DIR / jar).unlink()
    except PermissionError:
        raise ValueError("Jar is locked: stop the server first")
