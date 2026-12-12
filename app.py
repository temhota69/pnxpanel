import argparse, shutil, zipfile
from flask import Flask, Response, jsonify, render_template, request, send_from_directory
import auth, backup, config, editor, first_run, packs, players, plugins, server, settings, watch

app = Flask(__name__)
auth.setup(app)

SETTING_KEYS = ("crash", "hours", "address", "java")


@app.errorhandler(ValueError)
@app.errorhandler(OSError)
@app.errorhandler(zipfile.BadZipFile)
def fail(e):
    return jsonify(msg=f"Error: {e}"), 400


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/state")
def state():
    disk = shutil.disk_usage(config.SERVER_DIR)
    return jsonify(running=server.running(), uptime=server.uptime(), log=list(server.log),
                   disk=round(disk.free / 1e9, 1), plugins=plugins.jars(), packs=packs.items(),
                   backups=backup.items(), files=editor.ALLOWED, online=players.online(),
                   starting=server.starting(), address=settings.load()["address"],
                   server_dir=str(config.SERVER_DIR), jar=config.SERVER_JAR.name)


@app.get("/api/file")
def file():
    name = request.args.get("f", "")
    return jsonify(content=editor.read(name), **editor.meta(name))


@app.get("/api/players")
def get_players():
    return jsonify(players.snapshot())


@app.get("/api/settings")
def get_settings():
    return jsonify(settings.public())


@app.get("/api/log.txt")
def download_log():
    return Response("\n".join(server.log) + "\n", mimetype="text/plain",
                    headers={"Content-Disposition": "attachment; filename=server-log.txt"})


@app.get("/backups/<name>")
def download(name):
    return send_from_directory(backup.folder(), name, as_attachment=True)


ACTIONS = {
    "settings": (lambda d: settings.save({k: d[k] for k in SETTING_KEYS if k in d}),
                 "Settings saved. Restart the server to apply Java changes."),
    "start": (lambda d: server.start(), None),
    "stop": (lambda d: server.stop(), None),
    "restart": (lambda d: server.restart(), None),
    "command": (lambda d: server.command(d["text"]), None),
    "save": (lambda d: editor.save(d["f"], d["content"]), "Saved (old copy kept as .bak)"),
    "restore": (lambda d: editor.restore(d["f"]), "Restored from backup"),
    "build": (lambda d: plugins.build(request.files["file"]), None),
    "plugins-upload": (lambda d: plugins.upload(request.files["file"]), "Plugin uploaded, restart the server"),
    "plugins-toggle": (lambda d: plugins.toggle(d["name"]), "Done, restart the server"),
    "plugins-delete": (lambda d: plugins.delete(d["name"]), "Deleted"),
    "packs-upload": (lambda d: packs.upload(request.files["file"]), "Pack uploaded, restart the server"),
    "packs-toggle": (lambda d: packs.toggle(d["name"]), "Done, restart the server"),
    "packs-delete": (lambda d: packs.delete(d["name"]), "Deleted"),
    "backups-create": (lambda d: backup.create(), "Backup created"),
    "backups-delete": (lambda d: backup.delete(d["name"]), "Deleted"),
    "backups-restore": (lambda d: backup.restore(d["name"]), None),
}


@app.post("/api/<action>")
def run(action):
    if action not in ACTIONS:
        return "Not found", 404
    fn, msg = ACTIONS[action]
    result = fn(request.get_json(silent=True) or {})
    return jsonify(msg=msg or result or "Done")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(prog="app.py", description="PNX Panel")
    parser.add_argument("--setup", action="store_true", help="run the first-time setup again")
    args = parser.parse_args()
    first_run.run(force=args.setup)
    watch.start_background()
    print(f"PNX Panel listening on port {config.PORT}")
    app.run(config.HOST, config.PORT, threaded=True)
