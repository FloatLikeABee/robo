#!/usr/bin/env python3
"""Serve Robodoo (Odoo 20) on a loopback port against the app-owned Postgres.

Runs under robodoo/.venv (has odoo + psycopg2). Generates an odoo.conf from the
ROBODOO_* env, initializes the database once if it is empty, then execs odoo-bin.
start-all.sh owns the Postgres cluster (role + empty db) before this runs.
"""
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ODOO = ROOT / "robodoo"
DATA = ODOO / "data" / "odoo"
CONF = ODOO / "data" / "odoo.conf"


def load_env_file():
    """Load ROBODOO_* from robodoo/.env (then robodoo.env) without overriding os.environ."""
    for path in (ODOO / ".env", ROOT / "robodoo.env"):
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def env(name, default):
    value = (os.environ.get(name) or "").strip()
    return value or default


def write_conf():
    DATA.mkdir(parents=True, exist_ok=True)
    addons = f"{ODOO/'addons'},{ODOO/'odoo'/'addons'}"
    name = env("ROBODOO_DB_NAME", "robodoo")
    conf = f"""[options]
admin_passwd = {env('ROBODOO_ADMIN_PASSWD', 'robodoo-master')}
db_host = {env('ROBODOO_DB_HOST', '127.0.0.1')}
db_port = {env('ROBODOO_DB_PORT', '5433')}
db_user = {env('ROBODOO_DB_USER', 'odoo')}
db_password = {env('ROBODOO_DB_PASSWORD', 'odoo')}
db_name = {name}
dbfilter = ^{name}$
http_interface = {env('ROBODOO_BIND', '127.0.0.1')}
http_port = {env('ROBODOO_PORT', '7031')}
data_dir = {DATA}
addons_path = {addons}
list_db = False
workers = 0
"""
    CONF.write_text(conf, encoding="utf-8")


def db_initialized():
    """True if the Odoo schema already exists in the target database."""
    import psycopg2
    try:
        con = psycopg2.connect(
            host=env("ROBODOO_DB_HOST", "127.0.0.1"),
            port=env("ROBODOO_DB_PORT", "5433"),
            user=env("ROBODOO_DB_USER", "odoo"),
            password=env("ROBODOO_DB_PASSWORD", "odoo"),
            dbname=env("ROBODOO_DB_NAME", "robodoo"),
        )
    except psycopg2.Error:
        return False
    try:
        cur = con.cursor()
        cur.execute("SELECT to_regclass('public.ir_module_module')")
        return cur.fetchone()[0] is not None
    finally:
        con.close()


def main():
    load_env_file()
    py = sys.executable
    odoo_bin = str(ODOO / "odoo-bin")
    write_conf()
    if not db_initialized():
        print("Robodoo: initializing database (first run, no demo data)...", flush=True)
        rc = subprocess.run(
            [py, odoo_bin, "-c", str(CONF), "-d", env("ROBODOO_DB_NAME", "robodoo"),
             "-i", "base", "--stop-after-init", "--without-demo=all"],
            cwd=str(ODOO),
        ).returncode
        if rc != 0:
            sys.exit(rc)
    os.chdir(str(ODOO))
    os.execv(py, [py, odoo_bin, "-c", str(CONF)])


if __name__ == "__main__":
    main()
