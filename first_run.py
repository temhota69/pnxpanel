import getpass, re
from werkzeug.security import generate_password_hash
import settings

RAM = re.compile(r"(\d+)([MG])", re.I)


def _mb(value):
    m = RAM.fullmatch(value.strip())
    if not m:
        return None
    n = int(m.group(1))
    return n * 1024 if m.group(2).upper() == "G" else n


def _ram(label, default):
    while True:
        raw = (input(f"{label} [{default}]: ").strip() or default).upper()
        if _mb(raw):
            return raw
        print("Enter a number followed by M or G, for example 2G or 1024M.")


def _password():
    while True:
        first = getpass.getpass("Panel password (at least 8 characters): ")
        if len(first) < 8:
            print("The password is too short.")
            continue
        if first != getpass.getpass("Repeat the password: "):
            print("The passwords do not match.")
            continue
        return first


def run(force=False):
    cfg = settings.load()
    if cfg["password_hash"] and not force:
        return
    print("\nPNX Panel setup\n")
    password = _password()
    min_ram = _ram("Minimum RAM for the server", cfg["java"]["min_ram"])
    while True:
        max_ram = _ram("Maximum RAM for the server", cfg["java"]["max_ram"])
        if _mb(max_ram) >= _mb(min_ram):
            break
        print("The maximum must be at least the minimum.")
    extra = input("Extra Java arguments (optional, press Enter to skip): ").strip()
    settings.save({
        "password_hash": generate_password_hash(password),
        "java": {"min_ram": min_ram, "max_ram": max_ram, "extra": extra},
    })
    print("\nSetup saved.\n")
