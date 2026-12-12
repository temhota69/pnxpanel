import secrets, time
from datetime import timedelta
from pathlib import Path
from flask import jsonify, redirect, render_template, request, session
from werkzeug.security import check_password_hash
import config, settings

fails = {}
PUBLIC = {"login", "static"}


def _password_ok(password):
    stored = settings.load()["password_hash"]
    return bool(stored) and check_password_hash(stored, password)


def setup(app):
    key = Path(__file__).with_name(".secret")
    if not key.exists():
        key.write_text(secrets.token_hex(32))
    app.secret_key = key.read_text()
    app.permanent_session_lifetime = timedelta(days=30)
    app.config.update(SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_NAME=f"pnx{config.PORT}")

    @app.before_request
    def guard():
        if request.endpoint in PUBLIC:
            return None
        if request.method == "POST" and request.headers.get("X-Panel") != "1":
            return "Forbidden", 403
        if not session.get("ok"):
            if request.path.startswith("/api/"):
                return jsonify(msg="Session expired"), 401
            return redirect("/login")
        return None

    @app.route("/login", methods=["GET", "POST"])
    def login():
        error = ""
        if request.method == "POST":
            ip, now = request.remote_addr, time.time()
            tries = [t for t in fails.get(ip, []) if now - t < 300]
            if len(tries) >= 5:
                error = "Too many attempts. Wait 5 minutes."
            elif _password_ok(request.form.get("password", "")):
                fails.pop(ip, None)
                session.permanent = bool(request.form.get("remember"))
                session["ok"] = True
                return redirect("/")
            else:
                fails[ip] = tries + [now]
                error = "Wrong password"
        return render_template("login.html", error=error)

    @app.post("/api/logout")
    def logout():
        session.clear()
        return jsonify(msg="Logged out")
