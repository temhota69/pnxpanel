import collections, re, subprocess, threading, time
import config, settings

ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")
JOIN = re.compile(r"Player connected: ([^,]+),|\]: (\S+) joined the game")
LEAVE = re.compile(r"Player disconnected: ([^,]+),|\]: (\S+) left the game")
LIST = re.compile(r"players online:?\s*(.*)$", re.I)
COUNT_ZERO = re.compile(r"There are 0/")

log = collections.deque(maxlen=1000)
online = set()
proc = None
started = 0
wanted = False
ready = False
lock = threading.Lock()
input_lock = threading.Lock()
_expect_names = [False]


def running():
    return proc is not None and proc.poll() is None


def starting():
    return running() and not ready


def java_command():
    j = settings.load()["java"]
    return [
        config.JAVA,
        f"-Xms{j['min_ram']}",
        f"-Xmx{j['max_ram']}",
        "-Dfile.encoding=UTF-8",
        "-Dstdout.encoding=UTF-8",
        *j["extra"].split(),
        "-jar",
        str(config.SERVER_JAR),
    ]


def _names(text):
    return {n.strip() for n in text.split(",") if n.strip()}


def _feed(clean):
    if _expect_names[0] and clean:
        _expect_names[0] = False
        if not clean.startswith(("[", ">")):
            online.clear()
            online.update(_names(clean))
            return
    m = LIST.search(clean)
    if m:
        text = m.group(1).strip()
        if text:
            online.clear()
            online.update(_names(text))
        else:
            _expect_names[0] = True
            if COUNT_ZERO.search(clean):
                online.clear()
        return
    m = JOIN.search(clean)
    if m:
        online.add((m.group(1) or m.group(2)).strip())
        return
    m = LEAVE.search(clean)
    if m:
        online.discard((m.group(1) or m.group(2)).strip())


def _read(p):
    global ready
    for line in p.stdout:
        clean = ANSI.sub("", line.rstrip())
        if not ready and ("Done (" in clean or "Done!" in clean):
            ready = True
        _feed(clean)
        log.append(clean)
    code = p.wait()
    online.clear()
    log.append(f"[panel] server stopped (code {code})")


def start():
    global proc, started, wanted, ready
    with lock:
        if running():
            return "Server is already running"
        if not config.SERVER_JAR.exists():
            return f"Server jar not found: {config.SERVER_JAR}"
        online.clear()
        try:
            proc = subprocess.Popen(java_command(), cwd=config.SERVER_DIR, stdin=subprocess.PIPE,
                                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                    text=True, encoding="utf-8", errors="replace", bufsize=1)
        except OSError as e:
            return f"Could not start Java ({config.JAVA}): {e}"
        started = time.time()
        wanted = True
        ready = False
        threading.Thread(target=_read, args=(proc,), daemon=True).start()
    return "Server is starting"


def command(text, silent=False):
    global wanted
    if text.strip().lstrip("/") == "stop":
        wanted = False
    if not running():
        return "Server is offline"
    with input_lock:
        proc.stdin.write(text.replace("\n", " ") + "\n")
        proc.stdin.flush()
        if not silent:
            log.append("> " + text)
    return "Command sent"


def stop():
    return command("stop")


def uptime():
    return int(time.time() - started) if running() else 0


def restart():
    if not running():
        return start()
    old = proc
    stop()

    def later():
        try:
            old.wait(timeout=90)
            start()
        except subprocess.TimeoutExpired:
            log.append("[panel] server did not stop, restart failed")
    threading.Thread(target=later, daemon=True).start()
    return "Restarting"


def crashed():
    return wanted and proc is not None and proc.poll() not in (None, 0)
