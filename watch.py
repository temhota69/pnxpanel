import threading, time
import server, settings

_restarts = []
_last_auto = [0.0]


def _watch():
    s = settings.load()
    now = time.time()
    if s["hours"] and server.running() and server.uptime() >= s["hours"] * 3600 and now - _last_auto[0] > 600:
        _last_auto[0] = now
        server.command("say Server is restarting")
        server.restart()
    elif s["crash"] and server.crashed():
        _restarts[:] = [t for t in _restarts if now - t < 600]
        if len(_restarts) < 3:
            _restarts.append(now)
            server.log.append("[panel] crash detected, restarting")
            server.start()


def _loop():
    while True:
        time.sleep(15)
        try:
            if server.running() and server.ready:
                server.command("list", silent=True)
            _watch()
        except Exception as e:
            server.log.append(f"[panel] watch error: {e}")


def start_background():
    threading.Thread(target=_loop, daemon=True).start()
