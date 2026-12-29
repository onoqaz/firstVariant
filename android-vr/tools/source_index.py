#!/usr/bin/env python3
"""Local, exact-commit source retrieval. No network, embeddings or dependencies."""
import argparse
import hashlib
import json
import re
import sqlite3
import subprocess
import time
from pathlib import Path

SCHEMA = 1
MAX_BYTES = 1_000_000
LINES, OVERLAP = 72, 12
EXTENSIONS = {".md", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".rs",
              ".json", ".yaml", ".yml", ".html", ".css", ".scss", ".sh", ".txt",
              ".toml", ".ini", ".glsl", ".vert", ".frag", ".pipe"}
NAMES = {"Dockerfile", "Makefile", ".gitignore", ".dockerignore"}
EXCLUDED = {"package-lock.json", "pnpm-lock.yaml", "yarn.lock", "Cargo.lock"}


def git(*args):
    return subprocess.check_output(["git", *args])


def root():
    return Path(git("rev-parse", "--show-toplevel").decode().strip())


def read_tree(commit):
    result = {}
    for entry in git("ls-tree", "-r", "--full-tree", "-z", commit).split(b"\x00"):
        if not entry:
            continue
        meta, filename = entry.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        path = filename.decode("utf-8", errors="surrogateescape")
        if kind == "blob" and mode in {"100644", "100755"}:
            result[path] = oid
    return result


def eligible(path):
    p = Path(path)
    return p.name not in EXCLUDED and (p.suffix.lower() in EXTENSIONS or p.name in NAMES)


def blobs(oids):
    """Read unique changed objects in a single Git batch, not one process per file."""
    if not oids:
        return {}
    result = {}
    # cat-file --batch-check first avoids materializing large/generated blobs.
    check = subprocess.run(["git", "cat-file", "--batch-check"],
                           input=("".join(x + "\n" for x in oids)).encode(),
                           stdout=subprocess.PIPE, check=True).stdout
    wanted = []
    for row in check.decode().splitlines():
        sha, kind, size = row.split()
        if kind != "blob" or int(size) > MAX_BYTES:
            result[sha] = None
        else:
            wanted.append(sha)
    if not wanted:
        return result
    raw = subprocess.run(["git", "cat-file", "--batch"],
                         input=("".join(x + "\n" for x in wanted)).encode(),
                         stdout=subprocess.PIPE, check=True).stdout
    offset = 0
    for expected in wanted:
        end = raw.index(b"\n", offset)
        sha, kind, size = raw[offset:end].decode().split()
        if sha != expected or kind != "blob":
            raise RuntimeError("unexpected Git batch response")
        size = int(size)
        body = raw[end + 1:end + 1 + size]
        offset = end + 2 + size
        if b"\x00" in body:
            result[sha] = None
        else:
            try:
                result[sha] = body.decode("utf-8")
            except UnicodeDecodeError:
                result[sha] = None
    return result


def chunks(text):
    lines = text.splitlines()
    if not lines:
        return
    for start in range(0, len(lines), LINES - OVERLAP):
        end = min(len(lines), start + LINES)
        yield start + 1, end, "\n".join(lines[start:end])
        if end == len(lines):
            break


def open_db(path):
    db = sqlite3.connect(path, timeout=15)
    db.execute("PRAGMA journal_mode=WAL")
    old = db.execute("PRAGMA user_version").fetchone()[0]
    if old not in (0, SCHEMA):
        raise RuntimeError("Index schema changed; choose a new --db path.")
    db.executescript("""
        CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS manifest(path TEXT PRIMARY KEY, sha TEXT NOT NULL,
                                             status TEXT NOT NULL);
        CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(
            path, first_line UNINDEXED, last_line UNINDEXED, body,
            tokenize='unicode61 remove_diacritics 2');
    """)
    db.execute(f"PRAGMA user_version={SCHEMA}")
    return db


def sync(db, ref):
    start = time.perf_counter()
    commit = git("rev-parse", "--verify", ref + "^{commit}").decode().strip()
    # Serialize updates to the same cache; separate worktrees/refs default to separate caches.
    db.execute("BEGIN IMMEDIATE")
    old_commit = db.execute("SELECT value FROM meta WHERE key='commit'").fetchone()
    if old_commit and old_commit[0] == commit:
        total = db.execute("SELECT count(*) FROM manifest").fetchone()[0]
        indexed = db.execute("SELECT count(*) FROM manifest WHERE status='indexed'").fetchone()[0]
        return dict(commit=commit, total=total, indexed=indexed, unchanged=total,
                    changed=0, removed=0, seconds=round(time.perf_counter()-start, 4))
    current = read_tree(commit)
    old = dict(db.execute("SELECT path,sha FROM manifest"))
    changed = {p: sha for p, sha in current.items() if old.get(p) != sha}
    removed = set(old) - set(current)
    content = blobs(sorted({sha for p, sha in changed.items() if eligible(p)}))
    with db:
        for p in removed | set(changed):
            db.execute("DELETE FROM docs WHERE path=?", (p,))
            db.execute("DELETE FROM manifest WHERE path=?", (p,))
        for p, sha in changed.items():
            value = content.get(sha)
            status = "indexed" if value is not None else ("skipped-size-or-binary" if eligible(p) else "skipped-type")
            db.execute("INSERT INTO manifest VALUES(?,?,?)", (p, sha, status))
            if value is not None:
                db.executemany("INSERT INTO docs VALUES(?,?,?,?)",
                               ((p, first, last, txt) for first, last, txt in chunks(value)))
        db.execute("INSERT OR REPLACE INTO meta VALUES('commit',?)", (commit,))
    indexed = db.execute("SELECT count(*) FROM manifest WHERE status='indexed'").fetchone()[0]
    return dict(commit=commit, total=len(current), indexed=indexed,
                unchanged=len(current)-len(changed), changed=len(changed),
                removed=len(removed), seconds=round(time.perf_counter()-start, 4))


def query(db, words, limit, path, raw):
    expression = words if raw else " OR ".join('"' + w.replace('"', '""') + '"' for w in re.findall(r"[^\W_]+", words, flags=re.UNICODE))
    if not expression:
        raise ValueError("Search must contain text")
    sql = """SELECT path,first_line,last_line,snippet(docs,3,'[',']',' … ',36),bm25(docs,3,0,0,1)
             FROM docs WHERE docs MATCH ?"""
    args = [expression]
    if path:
        sql += " AND instr(path,?)>0"
        args.append(path)
    sql += " ORDER BY 5 LIMIT ?"
    args.append(limit)
    return [dict(path=p, line_start=a, line_end=b, excerpt=s) for p,a,b,s,_ in db.execute(sql,args)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD", help="Exact Git ref to index (committed data only)")
    parser.add_argument("--db", type=Path, help="SQLite index location; default under current worktree Git dir")
    subs = parser.add_subparsers(dest="cmd", required=True)
    subs.add_parser("sync")
    q = subs.add_parser("search")
    q.add_argument("query")
    q.add_argument("--limit", type=int, default=8, choices=range(1,41), metavar="1..40")
    q.add_argument("--path", help="Literal substring to filter paths")
    q.add_argument("--fts", action="store_true", help="Use explicit FTS5 query grammar")
    subs.add_parser("status")
    args = parser.parse_args()
    r = root()
    gitdir = Path(git("rev-parse", "--absolute-git-dir").decode().strip())
    path = args.db or gitdir / ("contact-source-" + hashlib.sha256(args.ref.encode()).hexdigest()[:12] + ".sqlite")
    if not path.is_absolute():
        path = r / path
    with open_db(path) as db:
        state = sync(db, args.ref)
        result = {"index": state}
        if args.cmd == "search":
            t = time.perf_counter()
            result["hits"] = query(db, args.query, args.limit, args.path, args.fts)
            result["search_seconds"] = round(time.perf_counter()-t, 4)
        elif args.cmd == "status":
            result["by_status"] = dict(db.execute("SELECT status,count(*) FROM manifest GROUP BY status"))
        print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
