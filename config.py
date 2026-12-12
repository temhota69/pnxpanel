from pathlib import Path

HERE = Path(__file__).resolve().parent
SERVER_DIR = next((d for d in HERE.parents if (d / "powernukkitx.jar").exists()), HERE.parent)
SERVER_JAR = SERVER_DIR / "powernukkitx.jar"
PLUGINS_DIR = SERVER_DIR / "plugins"
PROJECTS_DIR = HERE / "projeler"
JAVA = "java"
JAVAC = "javac"
HOST = "0.0.0.0"
PORT = 8080
