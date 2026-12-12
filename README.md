# PNX Panel

A web control panel for a PowerNukkitX (Minecraft Bedrock) server. It runs in your browser and lets you manage the server, players, plugins, resource packs, server files and backups without touching the terminal.

## Features

- **Console**: live server log with filtering and download, command input with history, quick commands.
- **Players**: online players and per-player actions (operator, kick, ban, gamemode, private message). Operator, whitelist and ban lists can be edited.
- **Plugins and resource packs**: upload, enable, disable and delete.
- **Build**: compile a plugin from a source `.zip` and place the jar into the plugins folder.
- **Files**: edit `pnx.yml`, `ops.txt`, `white-list.txt`, `banned-players.json`, `banned-ips.json` and `server.properties`. YAML files have an easy editor. Each save keeps a `.bak` copy that can be restored.
- **Backups**: create, download, restore and delete world backups.
- **Settings**: server address (shown with a copy button), automatic restart after a crash, scheduled restart every N hours, Java memory and extra JVM arguments.

The panel starts and stops the server itself. It does not use `baslat.bat`.

## Requirements

| Software | Version | Notes |
|---|---|---|
| Python | 3.10 or newer | |
| Java (JDK) | 21 | `java -version` must report 21 |
| PowerNukkitX | current release | `powernukkitx.jar` must be in the server folder |

The panel looks for `powernukkitx.jar` in the parent folders of the panel directory.

## Folder layout

```
server-folder/
├── powernukkitx.jar
├── worlds/
├── plugins/
├── ops.txt
├── white-list.txt
├── pnx.yml
└── panel/                 <- this repository
    ├── app.py
    ├── config.py
    ├── requirements.txt
    └── ...
```

## Installation

Windows (PowerShell):

```powershell
cd server-folder\panel
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Linux and macOS:

```bash
cd server-folder/panel
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## First run

Start the panel:

```powershell
python app.py
```

On the first run, the terminal asks for:

1. **Panel password**: at least 8 characters, entered twice. Input is hidden.
2. **Minimum RAM** for the server, for example `2G` or `1024M`.
3. **Maximum RAM** for the server. It cannot be lower than the minimum.
4. **Extra Java arguments**: optional, press Enter to skip.

The answers are saved to `panel-config.json`. The password is stored as a hash, never in plain text. Then open:

```
http://localhost:8080
```

To change the password or memory settings later, run:

```powershell
python app.py --setup
```

Java memory can also be changed from the Settings page. The change applies the next time the server starts.

## Remote access with Tailscale

The panel listens on all network interfaces on port 8080.

1. Install Tailscale on the computer running the panel and on the device you want to use. Both must be signed in to the same account.
2. Find the panel computer's Tailscale address:

   ```powershell
   tailscale ip -4
   ```

3. On the other device, open `http://100.x.y.z:8080` with that address.

If Windows Firewall blocks port 8080, allow it for the Tailscale network or mark the Tailscale network as private.

## Publishing to GitHub

Only the panel folder is a repository. Server files (worlds, the jar, plugins) stay outside it.

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

cd server-folder\panel
git init
git add .
git status
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

Check the `git status` output before committing. `panel-config.json` and `.secret` must not appear; the included `.gitignore` excludes them, along with `__pycache__`, backups and `.bak` files.

## Troubleshooting

| Problem | Solution |
|---|---|
| `Could not start Java` | Java is not installed or not on PATH. Run `java -version`. |
| `Server jar not found` | `powernukkitx.jar` is not in the server folder. |
| Port 8080 is in use | Change `PORT` in `config.py`. |
| Forgot the password | Run `python app.py --setup`. |
| Cannot connect over Tailscale | Check the firewall rule and that Tailscale is running on both devices. |
| Online player list is empty | The panel requests the list every 15 seconds while the server is running. Players appear once the server finishes starting. |

## Project files

| File | Purpose |
|---|---|
| `app.py` | Flask application, routes and entry point |
| `config.py` | Paths, host, port |
| `first_run.py` | Terminal setup on first run and with `--setup` |
| `settings.py` | Reads and writes `panel-config.json` |
| `auth.py` | Password login and session handling |
| `server.py` | Starts, stops and monitors the Java process; tracks online players |
| `watch.py` | Crash recovery, scheduled restart and player list refresh |
| `players.py` | Operator, whitelist and ban lists |
| `editor.py` | Allowed server files and `.bak` handling |
| `backup.py` | World backups |
| `plugins.py`, `packs.py` | Plugin and resource pack management |
| `templates/`, `static/` | Web interface |

## License

Add a license of your choice before publishing.
